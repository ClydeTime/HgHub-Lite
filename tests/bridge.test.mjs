import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../dist/hghub.js',import.meta.url),'utf8');
const config=JSON.parse(source.match(/const HG_CONFIG=(.+);/)[1]);
function request(path,{body,headers={},loon=false,upstream}={}){
  let calls=0;
  return new Promise(resolve=>{
    const context={$request:{url:'https://'+config.host+path,method:body===undefined?'GET':'POST',headers:{'X-HG-Token':config.token,...headers},body:body===undefined?undefined:JSON.stringify(body)},$persistentStore:{read:()=>null,write:()=>true},setTimeout,clearTimeout,$httpClient:{get:(options,callback)=>{calls++;upstream?.(options);callback(null,{status:302,headers:{Location:'https://blocked.example/','Set-Cookie':'secret'}},'');}},$done:r=>resolve({...r,calls})};
    if(loon)context.$loon={};vm.runInNewContext(source,context);
  });
}
test('embedded page and assets are returned without upstream traffic',async()=>{for(const p of ['/','/app.js','/worker.js','/style.css']){const r=await request(p);assert.equal(r.response.status,200);assert.equal(r.calls,0);assert.ok(r.response.body.length>100);}});
test('token and origin block cross-origin bridge access',async()=>{for(const headers of [{'X-HG-Token':'bad'},{Origin:'https://evil.example'}]){const r=await request('/api/fetch',{body:{url:'https://raw.githubusercontent.com/a'},headers});assert.equal(r.response.status,403);assert.equal(r.calls,0);}});
test('rejects HTTP, private addresses, credentials, deceptive hosts',async()=>{for(const url of ['http://raw.githubusercontent.com/a','https://127.0.0.1','https://raw.githubusercontent.com.evil.example/a','https://raw.githubusercontent.com@evil.example/a','https://raw.githubusercontent.com\\@evil.example/a']){const r=await request('/api/fetch',{body:{url}});assert.equal(r.response.status,400,url);assert.equal(r.calls,0);}});
test('Surge uses seconds; Loon milliseconds; redirect/cookie handling disabled',async()=>{for(const loon of [false,true]){const r=await request('/api/fetch',{loon,body:{url:'https://raw.githubusercontent.com/a',timeoutMs:3000,headers:{Host:'evil','Content-Length':'1',Referer:'https://example.com'}},upstream:o=>{assert.equal(o.timeout,loon?3000:3);assert.equal(o['auto-redirect'],false);assert.equal(o['auto-cookie'],false);assert.equal(o.headers.Host,undefined);assert.equal(o.headers.Referer,'https://example.com');}});const data=JSON.parse(r.response.body);assert.equal(data.status,302);assert.equal(data.headers.location,'https://blocked.example/');assert.equal(data.headers['set-cookie'],undefined);}});
test('host updates reject wildcards and loopback literals',async()=>{for(const hosts of [['*'],['127.0.0.1'],['foo.local']])assert.equal((await request('/api/hosts',{body:{hosts}})).response.status,400);assert.equal((await request('/api/hosts',{body:{hosts:['api.example.com']}})).response.status,200);});
test('unknown routes and methods do not fall through to network',async()=>{assert.equal((await request('/absent')).response.status,404);assert.equal((await request('/api/fetch')).response.status,405);});
