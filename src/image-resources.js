import {cbc} from '@noble/ciphers/aes.js';

export function imageRequest(ref,defaults={}) {
  const resource=typeof ref==='string'?{url:ref}:ref;
  if(!resource||typeof resource.url!=='string')throw Error('缺少封面地址');
  const url=new URL(resource.url);
  if(url.protocol!=='https:'||url.username||url.password)throw Error('封面必须使用 HTTPS');
  const headers={};
  for(const group of [defaults,resource.headers||{}])for(const [key,value] of Object.entries(group)){
    if(typeof value!=='string')throw Error('封面请求头格式无效');
    headers[key.toLowerCase()]=value;
  }
  // An empty Referer means no referrer. <img referrerpolicy=no-referrer> already does that.
  if(headers.referer==='')delete headers.referer;
  delete headers.range;
  return {url:url.href,headers,transform:resource.transform,direct:!resource.transform&&!Object.keys(headers).length};
}

export function decodeImage(bytes,transform) {
  if(!(bytes instanceof Uint8Array)||bytes.length>2097152)throw Error('封面超过 2 MiB 或二进制响应无效');
  if(transform){
    if(transform.type!=='aes-cbc'||!['pkcs7','none',undefined].includes(transform.padding))throw Error('尚不支持此封面变换');
    const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    bytes=cbc(decode(transform.key),decode(transform.iv),{disablePadding:transform.padding==='none'}).decrypt(bytes);
  }
  const starts=values=>values.every((v,i)=>bytes[i]===v);
  const ascii=(start,end)=>String.fromCharCode(...bytes.slice(start,end));
  const type=starts([137,80,78,71,13,10,26,10])?'image/png':starts([255,216,255])?'image/jpeg':
    ['GIF87a','GIF89a'].includes(ascii(0,6))?'image/gif':ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'?'image/webp':
    ascii(4,8)==='ftyp'&&/^(avif|avis)$/.test(ascii(8,12))?'image/avif':null;
  if(!type)throw Error('封面响应不是可识别的图片');
  return {bytes,type};
}

export async function fetchImage(request,fetchResource) {
  let url=request.url,headers=request.headers;
  for(let hop=0;hop<=5;hop++){
    const response=await fetchResource({url,headers,binary:true,credentials:'omit',maxBytes:2097152});
    if([301,302,303,307,308].includes(response.status)&&response.headers.location){
      if(hop===5)throw Error('封面重定向次数过多');
      const next=new URL(response.headers.location,url);
      if(next.origin!==new URL(url).origin)headers=Object.fromEntries(Object.entries(headers).filter(([k])=>! /^(cookie|authorization)$/i.test(k)));
      url=imageRequest(next.href).url;continue;
    }
    if(response.status<200||response.status>=300)throw Error('封面 HTTP '+response.status);
    if(response.encoding!=='base64')throw Error('代理未返回二进制封面');
    return decodeImage(Uint8Array.from(atob(response.data),c=>c.charCodeAt(0)),request.transform);
  }
}
