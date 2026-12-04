import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';

function host(t,fetch=()=>({status:200,data:'ok',headers:{}})){
  // Node has no browser Blob-module imports. Only adapt that transport; run the real worker.
  const worker=new Worker(`const {parentPort}=require('node:worker_threads');
    global.self=global;global.postMessage=m=>parentPort.postMessage(m);
    global.Blob=class {constructor(parts){this.code=parts.join('');}};
    URL.createObjectURL=b=>'data:text/javascript;base64,'+Buffer.from(b.code).toString('base64');
    URL.revokeObjectURL=()=>{};
    import(${JSON.stringify(new URL('../src/worker.js',import.meta.url).href)}).then(()=>{
      parentPort.on('message',data=>self.onmessage({data}));parentPort.postMessage({ready:true});
    });`,{eval:true});
  t.after(()=>worker.terminate());
  let id=0;const calls=new Map();let ready;
  const started=new Promise(resolve=>ready=resolve);
  worker.on('message',async m=>{
    if(m.ready)return ready();
    if(m.rpc){try{worker.postMessage({rpc:m.rpc,value:await fetch(m.args)});}catch(e){worker.postMessage({rpc:m.rpc,error:e.message});}return;}
    const p=calls.get(m.id);if(!p)return;clearTimeout(p.timer);calls.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.value);
  });
  return async(op,extra={})=>{await started;return new Promise((resolve,reject)=>{const n=++id,timer=setTimeout(()=>reject(Error('Worker timeout')),3000);calls.set(n,{resolve,reject,timer});worker.postMessage({id:n,op,...extra});});};
}
const meta=`export const meta={id:'fixture.source',name:'Fixture',version:'1.0.0',protocol:1,mature:true,requires:[{type:'api',name:'crypto.hmac'},{type:'api',name:'html.parse'}]};`;
const media=`media:{getDetail(){},resolvePlayback(){}}`;

test('resolver-only plugins initialize and resolve without pretending to be a media source',async t=>{
  const call=host(t);
  const result=await call('init',{code:`export const meta={id:'fixture.resolver',name:'Resolver',version:'1.0.0',protocol:1,kind:'resolver',matches:['*.example.com']};export default ()=>({resolver:{resolve:()=>({streams:[{format:'progressive',url:'https://cdn.example.com/test.mp4'}]})}});`});
  assert.ok(result.methods.includes('resolver.resolve'));
  assert.equal((await call('call',{method:'resolver.resolve',params:{url:'https://video.example.com/'}})).streams[0].format,'progressive');
});

test('required crypto/HTML APIs and mature metadata initialize and execute',async t=>{
  const call=host(t);
  await call('init',{code:meta+`export default hg=>({${media},home:{getSections:()=>({title:hg.html.parse('<b>Ready</b>').first('b').text(),hash:hg.codec.hexEncode(hg.crypto.hmac('sha256','key','data'))})}})`});
  assert.deepEqual(await call('call',{method:'home.getSections'}),{title:'Ready',hash:'5031fe3d989c6d1537a013fa6e739da23463fdaec3b70137d828e36ace221bd0'});
});

test('endpoint initialization rebuilds factory with selected origin and rejects cross-origin paths',async t=>{
  const call=host(t);
  const code=meta+`export default hg=>{const captured=hg.endpoint.current;return {${media},endpoints:{list:()=>[{id:'a',url:'https://a.example'},{id:'b',url:'https://b.example'}]},home:{getSections:({path})=>({captured,url:hg.endpoint.url(path)})}}}`;
  const init=await call('init',{code,endpointId:'b'});
  assert.equal(init.endpointId,'b');assert.equal(init.endpoints.length,2);
  const page=await call('call',{method:'home.getSections',params:{path:'/index?x=1'}});
  assert.equal(page.captured.id,'b');assert.equal(page.url,'https://b.example/index?x=1');
  await assert.rejects(call('call',{method:'home.getSections',params:{path:'//evil.example/'}}),/同源/);
  await assert.rejects(call('call',{method:'home.getSections',params:{path:'/\\evil.example/'}}),/同源/);
});

test('safe retries, cross-origin redirect header stripping, JSON and optional cache',async t=>{
  const requests=[];
  const call=host(t,args=>{requests.push(args);return requests.length===1?{status:503,data:'busy',headers:{}}:requests.length===2?{status:302,data:'',headers:{location:'https://b.example/api'}}:{status:200,data:'{"ready":true}',headers:{}};});
  await call('init',{code:meta+`export default hg=>({${media},home:{getSections:()=>hg.http.fetch({url:'https://a.example/api',retry:1,cache:{ttlSec:300},responseType:'json',headers:{Cookie:'a=b',Authorization:'Bearer x'}})}})`});
  assert.deepEqual((await call('call',{method:'home.getSections'})).data,{ready:true});
  assert.equal(requests.length,3);assert.equal(requests[2].url,'https://b.example/api');assert.deepEqual(requests[2].headers,{});
});

test('guest Set-Cookie is sent on the next request without borrowing host cookies',async t=>{
  const call=host(t,args=>args.url.endsWith('/guest')?{status:200,data:'{}',headers:{},setCookies:['session=guest-test; HttpOnly; Secure; Path=/']}:{status:args.headers.Cookie==='session=guest-test'?200:401,data:'{}',headers:{},setCookies:[]});
  await call('init',{code:meta+`export default hg=>({${media},home:{async getSections(){await hg.http.fetch({url:'https://api.example.com/guest',method:'POST'});return hg.http.fetch({url:'https://api.example.com/play',responseType:'json'});}}})`});
  assert.equal((await call('call',{method:'home.getSections'})).status,200);
});
