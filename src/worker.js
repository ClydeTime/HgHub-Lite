// A trusted-plugin compatibility worker, NOT the isolated HPP engine.
let plugin, meta, settings, current, nextRPC=0;
const pending=new Map();
class PluginError extends Error {constructor(code,message){super(message);this.code=code;}}
function rpc(op,args){return new Promise((resolve,reject)=>{const id=++nextRPC;pending.set(id,{resolve,reject});postMessage({rpc:id,op,args});});}
const unsupported=name=>()=>{throw new PluginError('UNSUPPORTED',name+' 尚未移植');};
const apiNames=['http.fetch','settings.get','settings.getAll','storage.get','storage.set','storage.delete','storage.clear','storage.keys'];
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
      if(meta.kind && meta.kind!=='source')throw Error('此版本仅支持点播源，不支持解析器');
      for(const r of meta.requires || [])if(r.type!=='api'||!apiNames.includes(r.name))throw Error('不支持必需能力：'+r.name);
      settings={};for(const s of meta.settings||[])settings[s.key]=s.default;
      Object.assign(settings,m.settings||{});
      const hg={PluginError,env:{protocol:'1.0.0',app:{name:'HG Proxy Lite (partial HPP)',version:'0.2.0'},plugin:{id:meta.id,version:meta.version},platform:'ios',locale:'zh-CN',features:[],media:m.media},
        settings:{get:key=>settings[key],getAll:()=>({...settings})},
        storage:Object.fromEntries(['get','set','delete','clear','keys'].map(op=>[op,(...args)=>rpc('storage',{op,args})])),
        endpoint:{current:null,url:unsupported('endpoints')},log:console,
        crypto:new Proxy({}, {get:(_,key)=>unsupported('crypto.'+String(key))}),
        codec:new Proxy({}, {get:(_,key)=>unsupported('codec.'+String(key))}),
        html:{parse:unsupported('html.parse')},cookies:new Proxy({}, {get:(_,key)=>unsupported('cookies.'+String(key))}),webview:{open:unsupported('webview')},
        http:{async fetch(request){
          if(request.responseType==='bytes'||(request.charset && !/^utf-?8$/i.test(request.charset)))throw Error('仅支持 UTF-8 text/json 请求');
          if(request.credentials && request.credentials!=='omit')throw Error('未移植自动 Cookie 罐，请使用 credentials: omit');
          if(request.retry || request.cache)throw Error('未移植 HTTP 缓存/重试');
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
            const result=await rpc('fetch',{url:target,method,headers:requestHeaders,body,timeoutMs:request.timeoutMs,maxBytes:request.maxBytes});
            if(request.signal?.aborted)throw new PluginError('CANCELLED','请求已取消');
            if([301,302,303,307,308].includes(result.status) && result.headers.location && request.redirect!=='manual' && ['GET','HEAD'].includes(method)){
              if(hop===5)throw Error('重定向超过 5 次');
              const next=new URL(result.headers.location,target);
              if(next.origin!==new URL(target).origin)requestHeaders=Object.fromEntries(Object.entries(requestHeaders).filter(([k])=>! /^(cookie|authorization)$/i.test(k)));
              target=next.href;continue;
            }
            result.ok=result.status>=200&&result.status<300;
            if(request.responseType==='json'){try{result.data=JSON.parse(result.data);}catch{throw new PluginError('UPSTREAM_CHANGED','响应不是有效 JSON');}}
            return result;
          }
        }}
      };
      plugin=await imported.default(hg);
      if(typeof plugin?.media?.getDetail!=='function'||typeof plugin?.media?.resolvePlayback!=='function')throw Error('缺少 media.getDetail / resolvePlayback');
      if(plugin.endpoints)throw Error('暂不支持 endpoints 线路初始化');
      const methods=[];for(const [space,obj] of Object.entries(plugin))if(obj && typeof obj==='object')for(const [name,fn] of Object.entries(obj))if(typeof fn==='function')methods.push(space+'.'+name);
      value={meta,methods};
    }else{
      const [space,name]=m.method.split('.');
      if(typeof plugin?.[space]?.[name]!=='function')throw Error('插件没有 '+m.method);
      current=new AbortController();
      value=await plugin[space][name](m.params,{requestId:String(m.id),deadline:Date.now()+20000,signal:current.signal});
    }
    postMessage({id:m.id,value});
  }catch(e){postMessage({id:m.id,error:(e.code?e.code+': ':'')+(e.message||String(e))});}
};
