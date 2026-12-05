import {createSession} from './http-session.js';
import {cryptoAPI,codecAPI,htmlAPI} from './host-apis.js';
// A trusted-plugin compatibility worker, NOT the isolated HPP engine.
let plugin, meta, settings, current, nextRPC=0;
const pending=new Map();
class PluginError extends Error {constructor(code,message){super(message);this.code=code;}}
function rpc(op,args){return new Promise((resolve,reject)=>{const id=++nextRPC;pending.set(id,{resolve,reject});postMessage({rpc:id,op,args});});}
const unsupported=name=>()=>{throw new PluginError('UNSUPPORTED',name+' 尚未移植');};
const apiNames=[...Object.keys(cryptoAPI).map(k=>'crypto.'+k),...Object.keys(codecAPI).map(k=>'codec.'+k),'html.parse','endpoint.url','http.fetch','settings.get','settings.getAll','storage.get','storage.set','storage.delete','storage.clear','storage.keys'];
self.onmessage=async ({data:m})=>{
  if(m.rpc){const p=pending.get(m.rpc);if(p){pending.delete(m.rpc);m.error?p.reject(new PluginError('NETWORK',m.error)):p.resolve(m.value);}return;}
  try{
    let value;
    if(m.op==='init'){
      const moduleURL=URL.createObjectURL(new Blob([m.code],{type:'text/javascript'}));
      let imported;
      try{imported=await import(moduleURL);}finally{URL.revokeObjectURL(moduleURL);}
      meta=imported.meta;
      if(!meta || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(meta.id) || typeof meta.name!=='string' || !/^\d+\.\d+\.\d+$/.test(meta.version) || meta.protocol!==1)throw Error('插件元信息不合法；只接受 protocol: 1');
      if(m.inspect){postMessage({id:m.id,value:{meta,methods:[]}});return;}
      if(meta.kind && !['source','resolver'].includes(meta.kind))throw Error('不支持此插件类型');
      if(meta.kind==='resolver'&&(!Array.isArray(meta.matches)||!meta.matches.every(p=>typeof p==='string')))throw Error('解析器缺少 matches 主机列表');
      for(const r of meta.requires || [])if(r.type!=='api'||!apiNames.includes(r.name))throw Error('不支持必需能力：'+r.name);
      settings={};for(const s of meta.settings||[])settings[s.key]=s.default;
      Object.assign(settings,m.settings||{});
      let endpoint=null;const session=createSession();
      const hg={PluginError,env:{protocol:'1.0.0',app:{name:'HG Proxy Lite (partial HPP)',version:'0.3.0'},plugin:{id:meta.id,version:meta.version},platform:'ios',locale:'zh-CN',features:[],media:m.media},
        settings:{get:key=>settings[key],getAll:()=>({...settings})},
        storage:Object.fromEntries(['get','set','delete','clear','keys'].map(op=>[op,(...args)=>rpc('storage',{op,args})])),
        endpoint:{get current(){return endpoint;},url:path=>{if(!endpoint)throw Error('没有可用线路');if(!/^\/(?!\/)/.test(path)||path.includes('\\'))throw Error('线路路径必须是同源绝对路径');const url=new URL(path,endpoint.url);if(url.origin!==endpoint.url)throw Error('线路路径跨域');return url.href;}},log:console,
        crypto:cryptoAPI,
        codec:codecAPI,
        html:htmlAPI,cookies:new Proxy({}, {get:(_,key)=>unsupported('cookies.'+String(key))}),webview:{open:unsupported('webview')},
        http:{async fetch(request){
          if(request.credentials&&!['include','omit'].includes(request.credentials))throw Error('无效 credentials');
          const binary=request.responseType==='bytes'||!!(request.charset&&!/^utf-?8$/i.test(request.charset));
          // Cache is optional; this host always fetches fresh responses.
          if(request.signal?.aborted)throw new PluginError('CANCELLED','请求已取消');
          const url=new URL(request.url);for(const [k,v] of Object.entries(request.query||{}))if(v!==undefined)url.searchParams.append(k,String(v));
          let body=request.body;const headers={...request.headers};
          const setType=type=>{if(!Object.keys(headers).some(k=>k.toLowerCase()==='content-type'))headers['Content-Type']=type;};
          if(body && typeof body==='object'){
            if('json' in body){body=JSON.stringify(body.json);setType('application/json');}
            else if('form' in body){body=new URLSearchParams(body.form).toString();setType('application/x-www-form-urlencoded');}
            else throw Error('不支持二进制请求体');
          }
          let target=url.href;const method=request.method||'GET';let requestHeaders=headers;
          for(let hop=0;hop<=5;hop++){
            let result;const attempts=['GET','HEAD'].includes(method)?Math.min(2,Math.max(0,Number(request.retry)||0)):0;for(let attempt=0;;attempt++){try{result=await rpc('fetch',{url:target,method,headers:session.headers(target,requestHeaders,request.credentials),body,timeoutMs:request.timeoutMs,maxBytes:request.maxBytes,binary,credentials:request.credentials||'include'});session.receive(target,result.setCookies,request.credentials);if(result.status>=500&&attempt<attempts)continue;break;}catch(e){if(attempt>=attempts)throw e;}}
            if(request.signal?.aborted)throw new PluginError('CANCELLED','请求已取消');
            if([301,302,303,307,308].includes(result.status) && result.headers.location && request.redirect!=='manual' && ['GET','HEAD'].includes(method)){
              if(hop===5)throw Error('重定向超过 5 次');
              const next=new URL(result.headers.location,target);
              if(next.origin!==new URL(target).origin)requestHeaders=Object.fromEntries(Object.entries(requestHeaders).filter(([k])=>! /^(cookie|authorization)$/i.test(k)));
              target=next.href;continue;
            }
            result.ok=result.status>=200&&result.status<300;
            if(result.encoding==='base64'){const bytes=codecAPI.base64Decode(result.data);result.data=request.responseType==='bytes'?bytes:codecAPI.decodeText(bytes,request.charset||'utf-8');delete result.encoding;}
            if(request.responseType==='json'){try{result.data=JSON.parse(result.data);}catch{throw new PluginError('UPSTREAM_CHANGED','响应不是有效 JSON');}}
            return result;
          }
        }}
      };
      plugin=await imported.default(hg);
      if(meta.kind==='resolver'){if(typeof plugin?.resolver?.resolve!=='function')throw Error('缺少 resolver.resolve');}
      else if(typeof plugin?.media?.getDetail!=='function'||typeof plugin?.media?.resolvePlayback!=='function')throw Error('缺少 media.getDetail / resolvePlayback');
      let endpoints=[];if(plugin.endpoints){endpoints=await plugin.endpoints.list({refresh:false},{requestId:String(m.id),deadline:Date.now()+20000,signal:new AbortController().signal});if(!Array.isArray(endpoints)||!endpoints.length)throw Error('插件未提供可用线路');const ids=new Set();for(const e of endpoints){if(!e||typeof e.id!=='string'||!e.id||ids.has(e.id)||typeof e.url!=='string')throw Error('线路 ID / URL 无效或重复');ids.add(e.id);const u=new URL(e.url);if(u.protocol!=='https:'||u.origin!==e.url||u.username||u.password)throw Error('线路必须是 HTTPS origin');}endpoint=endpoints.find(e=>e.id===m.endpointId)||endpoints[0];plugin=await imported.default(hg);}
      const methods=[];for(const [space,obj] of Object.entries(plugin))if(obj && typeof obj==='object')for(const [name,fn] of Object.entries(obj))if(typeof fn==='function')methods.push(space+'.'+name);
      value={meta,methods,endpoints,endpointId:endpoint?.id};
    }else{
      const [space,name]=m.method.split('.');
      if(typeof plugin?.[space]?.[name]!=='function')throw Error('插件没有 '+m.method);
      current=new AbortController();
      value=await plugin[space][name](m.params,{requestId:String(m.id),deadline:Date.now()+20000,signal:current.signal});
    }
    postMessage({id:m.id,value});
  }catch(e){postMessage({id:m.id,error:(e.code?e.code+': ':'')+(e.message||String(e))});}
};
