/* HG Proxy Lite: shared request handler. Generated assets are prepended. */
async function handleHG(req, {app, store, send}) {
  const headers = Object.fromEntries(Object.entries(req.headers || {}).map(([k,v]) => [k.toLowerCase(),v]));
  function reply(status, body, type = 'application/json; charset=utf-8') {
    return {status,headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'none'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; connect-src 'self'; img-src https: data:; media-src https:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'Referrer-Policy':'no-referrer'},body:typeof body === 'string' ? body : JSON.stringify(body)};
  }
  try {
    // Do not depend on URL/TextEncoder: proxy JavaScriptCore hosts do not guarantee them.
    const match = /^https:\/\/([^/?#]+)(\/[^?#]*)?(?:[?#].*)?$/i.exec(req.url);
    if (!match || match[1].toLowerCase().replace(/:443$/,'') !== HG_CONFIG.host) return reply(404,{error:'Unknown host'});
    const path = match[2] || '/';
    if (req.method === 'GET' && Object.prototype.hasOwnProperty.call(HG_ASSETS,path)) return reply(200,HG_ASSETS[path].body,HG_ASSETS[path].type);
    if (!path.startsWith('/api/')) return reply(404,{error:'Not found'});
    if (headers['x-hg-token'] !== HG_CONFIG.token) return reply(403,{error:'Invalid bridge token'});
    if (headers.origin && headers.origin !== 'https://' + HG_CONFIG.host) return reply(403,{error:'Origin denied'});
    if (path === '/api/subscriptions') return subscriptionStore(req,store,reply);
    const storeKey = 'hghub-lite.allowed-hosts.v1';
    const allowed = JSON.parse(store.read(storeKey) || '["raw.githubusercontent.com"]');
    if (path === '/api/status' && req.method === 'GET') return reply(200,{app,version:HG_CONFIG.version,allowed});
    if (req.method !== 'POST') return reply(405,{error:'POST required'});
    if (typeof req.body !== 'string' || req.body.length > 1048576) return reply(413,{error:'Request exceeds 1 MiB'});
    const input = JSON.parse(req.body);
    if (path === '/api/hosts') {
      if (!Array.isArray(input.hosts) || input.hosts.length > 100 || input.hosts.some(h => typeof h !== 'string' || !/^(?=.{1,253}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(h) || /(?:^|\.)(?:localhost|local|test|internal)$/.test(h) || /^[\d.]+$/.test(h))) throw Error('请填写公网域名，一行一个；不支持 IP 或通配符');
      if (!store.write(JSON.stringify(input.hosts),storeKey)) throw Error('保存域名失败');
      return reply(200,{ok:true});
    }
    if (path !== '/api/fetch') return reply(404,{error:'Unknown API'});
    function checkURL(url) {
      if (typeof url !== 'string' || url.length > 8192 || /[\s\\]/.test(url)) throw Error('Invalid URL');
      const m = /^https:\/\/([a-z0-9.-]+)(?::443)?(?:[/?#]|$)/i.exec(url);
      if (!m || !allowed.includes(m[1].toLowerCase()) || /^[\d.]+$/.test(m[1])) throw Error('域名未授权或不是 HTTPS；请在插件页添加准确域名');
      return url;
    }
    const url = checkURL(input.url);
    const method = (input.method || 'GET').toLowerCase();
    if (!['get','head','post','put','patch','delete'].includes(method)) throw Error('Unsupported method');
    if (input.body != null && typeof input.body !== 'string') throw Error('Only text request bodies supported');
    if (['get','head'].includes(method) && input.body != null) throw Error('GET/HEAD cannot have a body');
    const outgoing = {};
    for (const [k,v] of Object.entries(input.headers || {})) {
      if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(k) || typeof v !== 'string' || /[\r\n]/.test(v)) throw Error('Invalid header');
      if (!/^(host|connection|content-length|accept-encoding|transfer-encoding|proxy-.*|x-hg-token)$/i.test(k)) outgoing[k] = v;
    }
    const timeoutMs = Math.min(15000,Math.max(1000,Number(input.timeoutMs) || 15000));
    const maxBytes = Math.min(2097152,Math.max(1,Number(input.maxBytes) || 2097152));
    let timer;
    try {
      const result = await Promise.race([
        new Promise((_,reject) => { timer = setTimeout(() => reject(Error('Upstream timeout')),timeoutMs + 500); }),
        send({url,method,headers:outgoing,body:input.body == null ? undefined : input.body,timeoutMs})
      ]);
      if (result.url && result.url !== url) throw Error('Upstream followed an unexpected redirect');
      const body = result.body == null ? '' : String(result.body);
      if (encodeURIComponent(body).replace(/%[A-F\d]{2}/gi,'x').length > maxBytes) throw Error('Upstream response too large');
      const clean = Object.fromEntries(Object.entries(result.headers || {})
        .filter(([key])=>key.toLowerCase() !== 'set-cookie').map(([key,value])=>[key.toLowerCase(),String(value)]));
      return reply(200,{status:Number(result.status),headers:clean,data:body,url,fromCache:false,setCookies:[]});
    } finally { clearTimeout(timer); }
  } catch (e) { return reply(400,{error:e.message || String(e)}); }
}

function subscriptionStore(req,store,reply) {
  const key='hghub.sub', maxRecords=100;
  const records=JSON.parse(store.read(key)??'[]');
  function subscriptionURL(url) {
    if (typeof url!=='string' || url.length>8192 || /[\s\\\u0000-\u001f\u007f]/.test(url) ||
        !/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#]|$)/i.test(url)) throw Error('订阅地址必须是无账号信息的 HTTPS URL');
    return url;
  }
  function record(value) {
    const url=subscriptionURL(value?.url);
    if (typeof value.name!=='string' || !Number.isSafeInteger(value.lastChecked) || value.lastChecked<0 ||
        value.lastChecked>8640000000000000) throw Error('订阅记录格式不正确');
    return {url,name:value.name.trim().slice(0,256)||'插件订阅',lastChecked:value.lastChecked};
  }
  if (!Array.isArray(records)) throw Error('代理内的订阅数据格式不正确');
  if (req.method==='GET') return reply(200,{subscriptions:records});
  if (req.method!=='POST') return reply(405,{error:'GET or POST required'});
  if (typeof req.body!=='string' || req.body.length>1048576) return reply(413,{error:'Request exceeds 1 MiB'});
  const input=JSON.parse(req.body);
  const next=new Map(records.map(s=>[s.url,s]));
  switch (input?.action) {
    case 'save': {
      const sub=record(input.subscription);
      next.set(sub.url,sub);
      break;
    }
    case 'remove':
      next.delete(subscriptionURL(input.url));
      break;
    case 'migrate':
      if (!Array.isArray(input.subscriptions) || input.subscriptions.length>maxRecords) throw Error('一次最多迁移 100 条订阅');
      for (const value of input.subscriptions) {
        const sub=record(value);
        if (!next.has(sub.url)) next.set(sub.url,sub);
      }
      break;
    default: throw Error('未知订阅操作');
  }
  const subscriptions=[...next.values()], saved=JSON.stringify(subscriptions);
  if (subscriptions.length>maxRecords || encodeURIComponent(saved).replace(/%[A-F\d]{2}/gi,'x').length>65536)
    throw Error('订阅存储已满（最多 100 条或 64 KiB）');
  if (!store.write(saved,key)) throw Error('无法写入代理软件的订阅存储');
  return reply(200,{subscriptions});
}
