/* Egern's native script API uses a module export and a request context. */
export default async function(ctx) {
  const headerObject=(headers,required=[])=>{
    const result={};
    if (typeof headers.forEach === 'function') headers.forEach((value,key)=>{result[key]=value;});
    else for (const [key,value] of Object.entries(headers)) result[key]=String(value);
    if (typeof headers.get === 'function') for (const key of required) {
      const value=headers.get(key);
      if (value!=null) result[key]=value;
    }
    return result;
  };
  const request=ctx.request;
  const response=await handleHG({url:request.url,method:request.method,
    headers:headerObject(request.headers,['origin','x-hg-token']),body:request.method==='POST'?await request.text():undefined},{
    app:'Egern',
    store:{read:key=>ctx.storage.get(key),write:(value,key)=>{ctx.storage.set(key,value);return true;}},
    send:async ({url,method,headers,body,timeoutMs,binary})=>{
      const res=await ctx.http[method](url,{headers,body,timeout:timeoutMs,redirect:'manual',credentials:'omit'});
      const setCookies=typeof res.headers.getAll==='function'?res.headers.getAll('set-cookie'):typeof res.headers.getSetCookie==='function'?res.headers.getSetCookie():undefined;
      return {status:res.status,headers:headerObject(res.headers,['location','content-type','set-cookie']),setCookies,body:binary?await res.arrayBuffer():await res.text(),url:res.url};
    }
  });
  return response.forward||ctx.respond(response);
}
