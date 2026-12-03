import {CookieJar} from 'tough-cookie';

// One jar per plugin worker. Never share the proxy app's global Cookie store.
export function createSession() {
  const jar=new CookieJar(undefined,{rejectPublicSuffixes:true,allowSpecialUseDomain:false});
  return {
    headers(url,headers,credentials='include') {
      const outgoing={...headers};
      if(credentials!=='omit'&&!Object.keys(outgoing).some(k=>k.toLowerCase()==='cookie')){
        let cookie='';try{cookie=jar.getCookieStringSync(url);}catch{}
        if(cookie)outgoing.Cookie=cookie;
      }
      return outgoing;
    },
    receive(url,cookies,credentials='include') {
      if(credentials==='omit')return;
      for(const cookie of cookies||[]){
        if(typeof cookie!=='string'||cookie.length>4096)continue;
        try{jar.setCookieSync(cookie,url,{ignoreError:true});}catch{}
      }
      const all=jar.serializeSync().cookies;
      if(all.length>128){
        for(const c of all.slice(0,all.length-128))jar.store.removeCookie(c.domain,c.path,c.key,()=>{});
      }
    }
  };
}
