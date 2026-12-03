export function streamIssue(s,defaults={},formats=['hls','progressive']){
  if(s.kind&&s.kind!=='media')return '来源返回的是解析器，尚不能直接播放';
  if(s.transforms||s.transform)return '此流需要媒体字节变换，当前播放器尚不支持';
  const headers=Object.fromEntries(Object.entries(defaults||{}).map(([k,v])=>[k.toLowerCase(),v]));
  for(const [k,v] of Object.entries(s.headers||{}))headers[k.toLowerCase()]=v;
  if(Object.values(headers).some(v=>v!==''&&v!=null))return '此流需要自定义媒体请求头，Safari 原生播放器无法直接附加';
  if(!/^https:\/\//i.test(s.url||''))return '来源没有提供 HTTPS 媒体地址';
  if(!formats.includes(s.format))return s.format==='hls'?'当前浏览器不支持原生 HLS，请使用 Safari':'当前浏览器不支持此媒体格式：'+s.format;
  return '';
}
export function videoError(error){return ({1:'播放已取消',2:'视频下载失败，请检查分片域名的网络连接',3:'视频解码失败：可能是编码不支持或分片/密钥无效',4:'媒体无法加载：来源格式、密钥或访问要求不受支持'})[error?.code]||'播放失败：媒体地址暂时不可用';}

// PPnix sends a 32-byte key while its AES-128 segments use the first 16.
// Scope this repair to the verified provider; never truncate arbitrary keys.
export async function prepareHLS(stream,pluginId,fetchResource,register){
  if(pluginId!=='local.ppnix'||new URL(stream.url).origin!=='https://www.ppnix.com')return stream.url;
  async function get(url,binary=false){
    for(let hop=0;hop<6;hop++){
      if(new URL(url).protocol!=='https:')throw Error('HLS 资源跳转到了非 HTTPS 地址');
      const r=await fetchResource({url,binary,credentials:'omit',maxBytes:1048576});
      if([301,302,303,307,308].includes(r.status)&&r.headers.location){url=new URL(r.headers.location,url).href;continue;}
      if(r.status!==200)throw Error('HLS 资源返回 HTTP '+r.status);
      return {...r,url};
    }throw Error('HLS 重定向次数过多');
  }
  const response=await get(stream.url);
  if(!response.data.trimStart().startsWith('#EXTM3U'))throw Error('来源返回的不是 HLS 播放列表');
  const keys=[],lines=[];
  for(const line of response.data.split(/\r?\n/)){
    if(/^#EXT-X-KEY:/.test(line)&&/METHOD=AES-128(?:,|$)/.test(line)){
      const match=/URI="([^"]+)"/.exec(line);if(!match)throw Error('HLS 缺少密钥地址');
      const keyURL=new URL(match[1],response.url).href;
      const key=await get(keyURL,true);
      if(key.encoding!=='base64')throw Error('代理未返回二进制密钥');
      let bytes=Uint8Array.from(atob(key.data),c=>c.charCodeAt(0));
      if(bytes.length===32&&keyURL==='https://www.ppnix.com/info/m3u8/key')bytes=bytes.slice(0,16);
      if(bytes.length!==16)throw Error('AES-128 密钥长度无效：'+bytes.length+' 字节');
      const index=keys.push(Array.from(bytes))-1;lines.push(line.replace(match[0],`URI="key-${index}"`));
    }else if(line&&!line.startsWith('#'))lines.push(new URL(line,response.url).href);
    else lines.push(line.replace(/URI="([^"]+)"/g,(_,uri)=>`URI="${new URL(uri,response.url).href}"`));
  }
  if(!keys.length)return stream.url;
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const result=await register({id,playlist:lines.join('\n'),keys});return result.url;
}
