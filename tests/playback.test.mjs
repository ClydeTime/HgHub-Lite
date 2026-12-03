import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareHLS,streamIssue,videoError} from '../src/playback.js';
test('PPnix preparation uses verified 16-byte key and resolves relative resources',async()=>{
  let saved;
  const url=await prepareHLS({url:'https://www.ppnix.com/info/m3u8/8458/1080P.m3u8'},'local.ppnix',async r=>r.binary?{status:200,headers:{},encoding:'base64',data:Buffer.alloc(32,65).toString('base64')}:{status:200,headers:{},data:'#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="../key"\n#EXTINF:6,\npart.ts\n#EXT-X-ENDLIST'},async data=>{saved=data;return {url:'/media/'+data.id+'/index.m3u8'};});
  assert.match(url,/^\/media\/[a-f0-9]{32}\/index.m3u8$/);
  assert.deepEqual(saved.keys,[Array(16).fill(65)]);
  assert.match(saved.playlist,/URI="key-0"/);assert.match(saved.playlist,/https:\/\/www.ppnix.com\/info\/m3u8\/8458\/part.ts/);
});
test('repair does not modify other sources and rejects malformed keys and error pages',async()=>{
  const stream={url:'https://example.com/video.m3u8'};
  assert.equal(await prepareHLS(stream,'other',()=>{throw Error('unexpected');}),stream.url);
  for(const data of ['<html>error</html>','#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="../key"']){
    await assert.rejects(()=>prepareHLS({url:'https://www.ppnix.com/info/m3u8/1/1.m3u8'},'local.ppnix',async r=>({status:200,headers:{},data:r.binary?Buffer.alloc(15).toString('base64'):data,encoding:r.binary?'base64':undefined}),()=>{throw Error('must not register');}),/不是 HLS|密钥长度/);
  }
});
test('playback explains concrete unsupported requirements and ignores empty headers',()=>{
  const s={format:'hls',url:'https://example.com/1.m3u8'};
  assert.equal(streamIssue({...s,headers:{referer:''}},{Referer:'https://example.com'}),'');
  assert.match(streamIssue({...s,headers:{Cookie:'a=b'}}),/请求头/);
  assert.match(streamIssue({...s,transforms:{}}),/字节变换/);
  assert.match(videoError({code:3}),/解码/);
});
