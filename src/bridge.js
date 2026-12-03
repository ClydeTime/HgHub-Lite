/* HG Proxy Lite: standalone Surge/Loon request handler. Generated assets are prepended. */
(async function () {
  const req = $request;
  const headers = Object.fromEntries(Object.entries(req.headers || {}).map(([k,v]) => [k.toLowerCase(),v]));
  let finished = false;
  function reply(status, body, type = 'application/json; charset=utf-8') {
    if (finished) return;
    finished = true;
    $done({response:{status,headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'none'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; connect-src 'self'; img-src https: data:; media-src https:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'Referrer-Policy':'no-referrer'},body:typeof body === 'string' ? body : JSON.stringify(body)}});
  }
  try {
    // Do not depend on URL/TextEncoder: proxy JavaScriptCore hosts do not guarantee them.
    const match = /^https?:\/\/([^/]+)(\/[^?#]*)?(?:[?#].*)?$/.exec(req.url);
    if (!match || match[1].toLowerCase().replace(/:443$/,'') !== HG_CONFIG.host) return reply(404,{error:'Unknown host'});
    const path = match[2] || '/';
    if (req.method === 'GET' && HG_ASSETS[path]) return reply(200,HG_ASSETS[path].body,HG_ASSETS[path].type);
    if (!path.startsWith('/api/')) return reply(404,{error:'Not found'});
    if (headers['x-hg-token'] !== HG_CONFIG.token) return reply(403,{error:'Invalid bridge token'});
    if (headers.origin && headers.origin !== 'https://' + HG_CONFIG.host) return reply(403,{error:'Origin denied'});
    const storeKey = 'hghub-lite.allowed-hosts.v1';
    let allowed = JSON.parse($persistentStore.read(storeKey) || '["raw.githubusercontent.com"]');
    if (path === '/api/status' && req.method === 'GET') return reply(200,{app:typeof $loon !== 'undefined' ? 'Loon' : 'Surge',version:'0.2.0',allowed});
    if (req.method !== 'POST') return reply(405,{error:'POST required'});
    if (typeof req.body !== 'string' || req.body.length > 1048576) return reply(413,{error:'Request exceeds 1 MiB'});
    const input = JSON.parse(req.body);
    if (path === '/api/hosts') {
      if (!Array.isArray(input.hosts) || input.hosts.length > 100 || input.hosts.some(h => typeof h !== 'string' || !/^(?=.{1,253}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(h) || /(?:^|\.)(?:localhost|local|test|internal)$/.test(h) || /^[\d.]+$/.test(h))) throw Error('请填写公网域名，一行一个；不支持 IP 或通配符');
      if (!$persistentStore.write(JSON.stringify(input.hosts),storeKey)) throw Error('保存域名失败');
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
    const result = await new Promise((resolve,reject) => {
      const timer = setTimeout(() => reject(Error('Upstream timeout')),timeoutMs + 500);
      $httpClient[method]({url,headers:outgoing,body:input.body,
        timeout:typeof $loon !== 'undefined' ? timeoutMs : timeoutMs / 1000,
        'auto-redirect':false,'auto-cookie':false},(err,res,data) => {
        clearTimeout(timer);
        if (err) return reject(Error(String(err)));
        const body = data == null ? '' : String(data);
        if (encodeURIComponent(body).replace(/%[A-F\d]{2}/gi,'x').length > maxBytes) return reject(Error('Upstream response too large'));
        const clean = {};
        for (const [key,value] of Object.entries(res.headers || {})) if (key.toLowerCase() !== 'set-cookie') clean[key.toLowerCase()] = String(value);
        resolve({status:Number(res.status || res.statusCode),headers:clean,data:body,url,fromCache:false,setCookies:[]});
      });
    });
    reply(200,result);
  } catch (e) { reply(400,{error:e.message || String(e)}); }
})();
