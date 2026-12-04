export function mergeHeaders(defaults={},specific={}){
  const headers={};for(const input of [defaults,specific])for(const [k,v] of Object.entries(input||{}))headers[k.toLowerCase()]=v;
  for(const k of Object.keys(headers))if(headers[k]===''||headers[k]==null)delete headers[k];return headers;
}
export function streamIssue(s,defaults={},formats=['hls','progressive']){
  if(['page','external'].includes(s.kind))return '';
  if(s.kind&&s.kind!=='media')return '来源返回了未知播放类型：'+s.kind;
  if(s.transforms||s.transform)return '此流需要媒体字节变换，当前播放器尚不支持';
  if(!/^https?:\/\//i.test(s.url||''))return '来源没有提供 HTTP(S) 媒体地址';
  if(!formats.includes(s.format))return s.format==='hls'?'当前浏览器不支持原生 HLS，请使用 Safari':'当前浏览器不支持此媒体格式：'+s.format;
  return '';
}
export function matchingResolvers(stream,entries){
  const host=new URL(stream.url).hostname.toLowerCase();
  return entries.filter(e=>e.meta.kind==='resolver'&&e.status==='ready'&&(stream.resolverId?e.meta.id===stream.resolverId:(e.meta.matches||[]).some(p=>p==='*'||p.toLowerCase()===host||p.startsWith('*.')&&host.endsWith(p.slice(1).toLowerCase())&&host!==p.slice(2).toLowerCase())));
}
export function resolverHeaders(defaults,headers){return Object.fromEntries(Object.entries(mergeHeaders(defaults,headers)).filter(([k])=>!['cookie','authorization','proxy-authorization'].includes(k)));}
export function externalURL(value){const u=new URL(value);if(!['https:','http:','magnet:','ed2k:','rtsp:','rtmp:'].includes(u.protocol))throw Error('不支持此外部地址协议');return u.href;}
export function videoError(error){return ({1:'播放已取消',2:'视频下载失败，请检查分片域名的网络连接',3:'视频解码失败：可能是编码不支持或分片/密钥无效',4:'媒体无法加载：来源格式、密钥或访问要求不受支持'})[error?.code]||'播放失败：媒体地址暂时不可用';}
export async function preparePlayback(stream,provider,register){
  const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const media={url:stream.url,format:stream.format,headers:mergeHeaders(provider.meta.defaultHeaders,stream.headers)};
  if(media.format==='progressive'){
    const detected=await register({action:'probe',stream:media});
    if(detected.kind==='page')return {kind:'page',url:detected.url};
    if(detected.format==='hls')return {kind:'media',format:'hls',url:stream.url,headers:media.headers};
  }
  return register({action:'create',id,pluginId:provider.meta.id,stream:media});
}
