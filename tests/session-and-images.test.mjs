import test from 'node:test';
import assert from 'node:assert/strict';
import {createCipheriv} from 'node:crypto';
import {createSession} from '../src/http-session.js';
import {imageRequest,decodeImage,fetchImage} from '../src/image-resources.js';
import {needsConsent,canBrowse,assertConsent} from '../src/content-access.js';

test('Cookie jars respect host, path, expiry, explicit headers and plugin isolation',()=>{
  const session=createSession(),other=createSession(),url='https://api.example.com/login';
  session.receive(url,['sid=guest; Secure; HttpOnly; Path=/v1','shared=yes; Domain=example.com; Path=/','expired=x; Max-Age=0','bad=x; Domain=com']);
  assert.equal(session.headers('https://api.example.com/v1/play',{}).Cookie,'sid=guest; shared=yes');
  assert.equal(session.headers('https://cdn.example.com/v1/play',{}).Cookie,'shared=yes');
  assert.equal(session.headers('https://api.example.com/other',{}).Cookie,'shared=yes');
  assert.equal(session.headers('https://unrelated.net/',{}).Cookie,undefined);
  assert.equal(other.headers('https://api.example.com/v1/play',{}).Cookie,undefined);
  assert.deepEqual(session.headers(url,{cookie:'manual=yes'}),{cookie:'manual=yes'});
  assert.equal(session.headers(url,{},'omit').Cookie,undefined);
  session.receive(url,['ignored=x; Path=/'],'omit');
  assert.doesNotMatch(session.headers(url,{}).Cookie,/ignored|expired|bad/);
  session.receive(url,['shared=deleted; Domain=example.com; Path=/; Max-Age=0']);
  assert.equal(session.headers(url,{}).Cookie,undefined);
});

test('empty Referer covers load directly; meaningful headers retain case-insensitive precedence',()=>{
  assert.equal(imageRequest({url:'https://image.example/a.jpg',headers:{Referer:''}}).direct,true);
  const req=imageRequest({url:'https://image.example/a.jpg',headers:{referer:'',authorization:'item'}},{Referer:'https://site.example/',Authorization:'default'});
  assert.deepEqual(req.headers,{authorization:'item'});assert.equal(req.direct,false);
  assert.throws(()=>imageRequest('http://image.example/a.jpg'),/HTTPS/);
});

const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0a8AAAAASUVORK5CYII=','base64');
test('generic AES-CBC covers decode independent synthetic PNG vectors with both padding modes',()=>{
  for(const padding of ['none','pkcs7']){
    const key=Buffer.alloc(16,9),iv=Buffer.alloc(16,3);
    const plain=padding==='none'?Buffer.concat([png,Buffer.alloc((16-png.length%16)%16)]):png;
    const cipher=createCipheriv('aes-128-cbc',key,iv);cipher.setAutoPadding(padding==='pkcs7');
    const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
    const decoded=decodeImage(encrypted,{type:'aes-cbc',key:key.toString('base64'),iv:iv.toString('base64'),padding});
    assert.equal(decoded.type,'image/png');assert.deepEqual(Buffer.from(decoded.bytes),plain);
  }
  assert.throws(()=>decodeImage(new TextEncoder().encode('<html>blocked</html>')),/不是可识别/);
  assert.throws(()=>decodeImage(png,{type:'plugin'}),/尚不支持/);
  assert.throws(()=>decodeImage(new Uint8Array(2097153)),/2 MiB/);
});

test('image bridge preserves binary bytes and strips credentials on cross-origin redirect',async()=>{
  const requests=[];
  const out=await fetchImage(imageRequest({url:'https://api.example/a',headers:{Authorization:'secret',Referer:'https://api.example/'}}),async req=>{
    requests.push(req);
    return requests.length===1?{status:302,headers:{location:'https://cdn.example/image'}}:{status:200,headers:{},encoding:'base64',data:png.toString('base64')};
  });
  assert.equal(out.type,'image/png');assert.deepEqual(Buffer.from(out.bytes),png);
  assert.equal(requests[1].headers.authorization,undefined);assert.equal(requests[1].credentials,'omit');assert.equal(requests[1].binary,true);
});

test('adult content is hidden until explicit per-source consent and hides again on revocation',()=>{
  const adult={meta:{mature:true},status:'ready'},ordinary={meta:{},status:'ready'};
  assert.equal(needsConsent(adult),true);assert.equal(canBrowse(adult),false);assert.throws(()=>assertConsent(adult),/隐藏/);
  assert.equal(canBrowse(ordinary),true);
  adult.matureConsent=true;assert.equal(canBrowse(adult),true);
  assert.equal(canBrowse({...adult,matureConsent:'true'}),false);
  adult.matureConsent=false;assert.equal(canBrowse(adult),false);assert.equal(canBrowse(ordinary),true);
});
