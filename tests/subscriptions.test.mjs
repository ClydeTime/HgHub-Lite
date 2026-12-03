import test from 'node:test';
import assert from 'node:assert/strict';
import {parseManifest,compareVersions,checkIdentity,importBatch,httpsURL} from '../src/subscriptions.js';
const item={id:'example.source',name:'Example',version:'1.2.0',url:'source.js'};
const base='https://gitea.com/WEP-56/HGhub-Plugin/raw/branch/main/manifest.json';
test('relative plugin URLs use final manifest URL directory, not site root',()=>{
  const result=parseManifest(JSON.stringify({name:'test',plugins:[item,{...item,id:'other',url:'../next.js'}]}),base);
  assert.equal(result.plugins[0].url,'https://gitea.com/WEP-56/HGhub-Plugin/raw/branch/main/source.js');
  assert.equal(result.plugins[1].url,'https://gitea.com/WEP-56/HGhub-Plugin/raw/branch/next.js');
});
test('manifest validation rejects duplicates, invalid fields, too many entries and non-HTTPS',()=>{
  for(const plugins of [[item,item],[{...item,version:'01.2.0'}],[{...item,url:'javascript:alert(1)'}],[{...item,url:'https://user:password@host.example/a.js'}],Array(501).fill(item)])assert.throws(()=>parseManifest(JSON.stringify({plugins}),base));
  assert.throws(()=>parseManifest('{broken',base));assert.throws(()=>parseManifest(JSON.stringify({plugins:{}}),base));assert.throws(()=>httpsURL('http://example.com'));
});
test('numeric versions compare correctly and downgrade is blocked',()=>{
  assert.equal(compareVersions('1.10.0','1.9.9'),1);assert.equal(compareVersions('1.0.0','1.0.0'),0);
  assert.throws(()=>checkIdentity({id:item.id,version:'1.1.0'},undefined,{meta:item}));
});
test('manifest identity is checked against actual metadata before install',()=>{
  assert.throws(()=>checkIdentity({...item,id:'swapped'},item));
  assert.throws(()=>checkIdentity({...item,version:'1.3.0'},item));
  assert.doesNotThrow(()=>checkIdentity(item,item));
});
test('batch continues after a failed item, and distinguishes incompatible files',async()=>{
  const calls=[],seen=[];
  const results=await importBatch([{id:'bad'},{id:'unsupported'},{id:'ok'}],async p=>{calls.push(p.id);if(p.id==='bad')throw Error('download failed');return {status:p.id==='ok'?'ready':'incompatible',error:p.id==='unsupported'?'html.parse missing':undefined};},r=>seen.push(r.status));
  assert.deepEqual(calls,['bad','unsupported','ok']);assert.deepEqual(seen,['failed','incompatible','ready']);assert.equal(results[0].error,'download failed');
});
test('relative resolution uses redirect destination and preserves query',()=>{
  const m=parseManifest(JSON.stringify({plugins:[{...item,url:'source.js?rev=2'}]}),'https://cdn.example/release/v2/list');
  assert.equal(m.plugins[0].url,'https://cdn.example/release/v2/source.js?rev=2');
});
