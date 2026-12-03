import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,createHmac} from 'node:crypto';
import {cryptoAPI as crypto,codecAPI as codec,htmlAPI as html} from '../src/host-apis.js';

test('synchronous hashes and HMAC match independent Node crypto vectors',()=>{
  for(const name of ['md5','sha1','sha256','sha512']){
    for(const text of ['', '你好 HGhub', 'a'.repeat(200)]){
      assert.equal(codec.hexEncode(crypto.digest(name,codec.utf8Encode(text))),createHash(name).update(text).digest('hex'));
      assert.equal(codec.hexEncode(crypto.hmac(name,codec.utf8Encode('key'),codec.utf8Encode(text))),createHmac(name,'key').update(text).digest('hex'));
    }
  }
  assert.throws(()=>crypto.digest('invalid',new Uint8Array()));
  assert.equal(crypto.randomBytes(32).length,32);
  assert.match(crypto.randomUUID(),/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/);
});

test('codec handles Unicode, URL-safe base64 and invalid hex',()=>{
  const bytes=codec.utf8Encode('中文 / + 🎬');
  assert.equal(codec.utf8Decode(codec.base64Decode(codec.base64Encode(bytes,{urlSafe:true,pad:false}))),'中文 / + 🎬');
  assert.deepEqual(codec.hexDecode(codec.hexEncode(bytes)),bytes);
  assert.throws(()=>codec.hexDecode('0x11'));
  assert.equal(codec.decodeText(Uint8Array.of(0xd6,0xd0,0xce,0xc4),'gbk'),'中文');
});

test('HTML wrappers support actual source selector and node patterns without execution',()=>{
  const doc=html.parse('<section><a class="item" href="/1"> A <b>B</b> C &amp; D</a><a href="/2">Second</a><script>globalThis.executed=true</script></section>');
  assert.equal(doc.tag,'#document');
  assert.equal(doc.first('section:has(a.item)').children().length,3);
  assert.equal(doc.select('a[href^="/"]:not(.missing)').length,2);
  const item=doc.first('a.item');
  assert.equal(item.text(),'A B C & D');
  assert.equal(item.ownText(),'A C & D');
  assert.equal(item.attr('href'),'/1');
  assert.equal(item.attr('missing'),null);
  assert.equal(item.attrs().class,'item');
  assert.equal(item.parent().tag,'section');
  assert.match(item.html(),/<b>B<\/b>/);
  assert.match(item.outerHtml(),/^<a /);
  assert.equal(globalThis.executed,undefined);
  assert.equal(doc.first('.missing'),null);
  assert.throws(()=>doc.select('['));
});
