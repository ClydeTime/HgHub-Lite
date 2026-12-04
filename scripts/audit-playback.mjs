// Explicit live audit of trusted, locally downloaded plugins. Adult sources are skipped.
// Usage: node --use-env-proxy scripts/audit-playback.mjs output/subscription
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {Worker} from 'node:worker_threads';
import {randomBytes,createDecipheriv} from 'node:crypto';
import {proxyHarness} from './proxy-harness.mjs';
const folder=process.argv[2];if(!folder)throw Error('Provide the trusted local plugin directory');
const proxy=await proxyHarness();
function pluginHost(){
  const worker=new Worker(`const {parentPort}=require('node:worker_threads');global.self=global;global.postMessage=m=>parentPort.postMessage(m);global.Blob=class {constructor(parts){this.code=parts.join('');}};URL.createObjectURL=b=>'data:text/javascript;base64,'+Buffer.from(b.code).toString('base64');URL.revokeObjectURL=()=>{};import(${JSON.stringify(new URL('../src/worker.js',import.meta.url).href)}).then(()=>{parentPort.on('message',data=>self.onmessage({data}));parentPort.postMessage({ready:true});});`,{eval:true});
  let id=0,ready;const pending=new Map(),started=new Promise(r=>ready=r),storage=new Map();
  worker.on('message',async m=>{if(m.ready)return ready();if(m.rpc){try{let value;if(m.op==='fetch')value=await proxy.api('fetch',m.args);else if(m.op==='storage'){const {op,args}=m.args;const key=args[0];if(op==='get')value=storage.get(key);else if(op==='set')storage.set(key,args[1]);else if(op==='delete')storage.delete(key);else if(op==='clear')storage.clear();else if(op==='keys')value=[...storage.keys()];}worker.postMessage({rpc:m.rpc,value});}catch(e){worker.postMessage({rpc:m.rpc,error:e.message});}return;}const p=pending.get(m.id);if(!p)return;clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.value);});
  return {stop:()=>worker.terminate(),call:async(op,args)=>{await started;return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject,timer:setTimeout(()=>reject(Error('Plugin timeout')),22000)});worker.postMessage({id:n,op,...args});});}};
}
async function inspectMedia(s,meta){
  if(s.kind==='page'||s.kind==='external')return {kind:s.kind,host:new URL(s.url).hostname,action:'open-page-or-resolver'};
  if(s.transforms||s.transform)return {kind:'transform',status:'unsupported'};
  if(s.format==='progressive'){
    const probe=await proxy.api('playback',{action:'probe',stream:{...s,headers:{...meta.defaultHeaders,...s.headers}}});
    if(probe.kind==='page')return {kind:'page',detectedFrom:'html-response',host:new URL(probe.url).hostname,action:'open-page-or-resolver'};
    if(probe.format)s={...s,format:probe.format};
  }
  const id=randomBytes(16).toString('hex');
  const prepared=await proxy.api('playback',{action:'create',id,pluginId:meta.id,stream:{...s,headers:{...meta.defaultHeaders,...s.headers}}});
  try{
    let path=prepared.url,manifest,keyBytes,keyData;
    for(let depth=0;depth<4;depth++){
      const r=await proxy.request(path);if(r.forward){
        const decrypt=meta.id==='local.ppnix'&&keyData;
        const upstream=await fetch(r.forward.url,{headers:{...r.forward.headers,...(!decrypt?{Range:'bytes=0-4095'}:{})},signal:AbortSignal.timeout(15000)});
        let count=0;const chunks=[],reader=upstream.body.getReader();
        while(count<(decrypt?4194304:4096)){const next=await reader.read();if(next.done)break;count+=next.value.length;chunks.push(next.value);}await reader.cancel();
        const sample=Buffer.concat(chunks),mime=upstream.headers.get('content-type')||'';
        if(!upstream.ok)throw Error('Media HTTP '+upstream.status);
        if(/text\/html|application\/json/i.test(mime)||/^\s*<(?:!doctype|html)/i.test(sample.toString('utf8',0,100)))throw Error('Media returned a document instead of video ('+mime+')');
        if(!count)throw Error('Empty media response');
        let decryptedPackets;
        if(decrypt){
          if(count>=4194304)throw Error('Encrypted segment exceeds audit size budget');
          const explicit=/#EXT-X-KEY:[^\n]*IV=0x([\da-f]+)/i.exec(manifest)?.[1];
          const sequence=BigInt(/#EXT-X-MEDIA-SEQUENCE:(\d+)/.exec(manifest)?.[1]||0);
          const iv=Buffer.from((explicit||sequence.toString(16)).padStart(32,'0'),'hex');
          const decipher=createDecipheriv('aes-128-cbc',keyData,iv),plain=Buffer.concat([decipher.update(sample),decipher.final()]);
          if(plain.length%188)throw Error('Decrypted MPEG-TS length invalid');
          for(let i=0;i<plain.length;i+=188)if(plain[i]!==0x47)throw Error('Decrypted MPEG-TS packet invalid');
          decryptedPackets=plain.length/188;
        }
        return {kind:s.format,status:upstream.status,sampleBytes:count,contentType:mime,keyBytes,decryptedPackets,manifestBytes:manifest?.length};
      }
      if(r.status!==200)throw Error(r.body);
      if(typeof r.body!=='string')return {kind:s.format,status:r.status,sampleBytes:r.body.length};
      manifest=r.body;
      const key=/URI="([^\"]*\/key\?[^\"]+)"/.exec(manifest)?.[1];
      if(key){const k=await proxy.request(key);if(k.status!==200)throw Error(k.body);keyData=Buffer.from(k.body);keyBytes=keyData.length;}
      const line=manifest.split('\n').find(l=>l.startsWith('/media/'));if(!line)throw Error('HLS has no media URI');path=line;
    }throw Error('HLS nesting exceeded audit budget');
  }finally{await proxy.api('playback',{action:'release',id});}
}
const allNames=['kanju','cxkjg','ppnix','kanmovie','pianku','dapian','kxyy'];
const names=process.argv[3]?process.argv[3].split(',').filter(n=>allNames.includes(n)):allNames;
const results=[];
for(const name of names){
  const host=pluginHost(),row={name,checks:[]};
  try{
    const code=await readFile(resolve(folder,name+'.js'),'utf8');const inspected=await host.call('init',{code,inspect:true});if(inspected.meta.mature){row.skipped='mature';continue;}
    const {meta}=await host.call('init',{code,media:{formats:['hls','progressive'],codecs:['h264']}});row.initialized=true;
    const home=await host.call('call',{method:'home.getSections',params:{limit:12}});const items=(home.items||[]).flatMap(s=>s.items||[]);row.homeItems=items.length;
    const wanted=items.find(i=>/四渡|吞天巨蛙|画地为牢/.test(i.title));const picks=[items[0],wanted,...(name==='ppnix'?[{id:'/movie/8458.html'}]:[])].filter((v,i,a)=>v&&a.indexOf(v)===i);
    for(const item of picks){
      const detail=await host.call('call',{method:'media.getDetail',params:{id:item.id}});row.playlists=(row.playlists||0)+(detail.playlists||[]).length;
      for(const list of (detail.playlists||[]).slice(0,6)){
        const ep=list.episodes?.[0];if(!ep||ep.locked)continue;
        try{const info=await host.call('call',{method:'media.resolvePlayback',params:{mediaId:item.id,episodeId:ep.id,playlistId:list.id,reason:'play',codecs:['h264']}});for(const stream of (info.streams||[]).slice(0,2)){try{row.checks.push({...await inspectMedia(stream,meta),line:list.label});}catch(e){row.checks.push({origin:new URL(stream.url).origin,line:list.label,error:e.message.slice(0,250)});}}}
        catch(e){row.checks.push({error:e.message.slice(0,250)});}
      }
    }
  }catch(e){row.error=e.message;}finally{await host.stop();results.push(row);console.log(JSON.stringify(row));}
}
await mkdir('output',{recursive:true});await writeFile('output/playback-audit'+(process.argv[3]?'-'+names.join('-'):'')+'.json',JSON.stringify({build:proxy.config.build,results},null,2));
