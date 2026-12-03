export function httpsURL(value,base){
  const url=new URL(value,base);
  if(url.protocol!=='https:'||url.username||url.password)throw Error('订阅与插件地址必须是无账号信息的 HTTPS URL');
  return url.href;
}
export function versionParts(version){
  if(typeof version!=='string'||! /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))throw Error('版本格式不合法：'+version);
  const parts=version.split('.').map(Number);if(parts.some(n=>!Number.isSafeInteger(n)))throw Error('版本数字过大');return parts;
}
export function compareVersions(a,b){const x=versionParts(a),y=versionParts(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1;return 0;}
export function parseManifest(text,base){
  if(new TextEncoder().encode(text).length>1048576)throw Error('订阅清单超过 1 MiB');
  const data=JSON.parse(text);
  if(!data||!Array.isArray(data.plugins)||data.plugins.length>500)throw Error('清单需要 plugins 数组，最多 500 项');
  const ids=new Set();
  const plugins=data.plugins.map((p,index)=>{
    if(!p||typeof p.id!=='string'||! /^[a-z0-9][a-z0-9._-]{0,63}$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||typeof p.url!=='string'||!p.url.trim())throw Error('清单第 '+(index+1)+' 项字段不合法');
    if(ids.has(p.id))throw Error('清单含重复 ID：'+p.id);ids.add(p.id);versionParts(p.version);
    return {...p,url:httpsURL(p.url,base)};
  });
  return {name:typeof data.name==='string'?data.name:'插件订阅',description:typeof data.description==='string'?data.description:'',plugins};
}
export function checkIdentity(meta,expected,previous){
  versionParts(meta.version);
  if(expected&&(meta.id!==expected.id||meta.version!==expected.version))throw Error('清单与插件 ID/版本不一致，未覆盖已有插件');
  if(previous&&compareVersions(meta.version,previous.meta.version)<0)throw Error('拒绝降级：已安装 '+previous.meta.version+'，清单为 '+meta.version);
}
export async function importBatch(items,installer,onResult=()=>{}){
  const results=[];
  for(const item of items){let result;try{result={item,...await installer(item)};}catch(error){result={item,status:'failed',error:error.message||String(error)};}results.push(result);onResult(result);}
  return results;
}
