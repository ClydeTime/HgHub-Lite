// Local acceptance harness; production runs the same script inside Surge/Loon.
import http from 'node:http';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=new URL('../dist/',import.meta.url),store=new Map(),port=Number(process.env.PORT||8787);
const script=await readFile(new URL('hghub.min.js',root),'utf8');
const {host}=JSON.parse(await readFile(new URL('build-info.json',root),'utf8'));
const server=http.createServer(async(req,res)=>{
  if(req.url.startsWith('/download/')){
    const name=req.url.slice('/download/'.length);
    if(!['hghub.js','hghub.min.js','HGhub.sgmodule','HGhub.plugin','demo.js','demo.min.js'].includes(name)){res.writeHead(404);return res.end();}
    let body=await readFile(new URL(name,root),'utf8');
    if(!name.endsWith('.js'))body=body.replace(/script-path=[^\s,]+/,()=>`script-path=http://${req.headers.host}/download/hghub.min.js`);
    res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'});return res.end(body);
  }
  const chunks=[];for await(const c of req)chunks.push(c);
  const client=Object.fromEntries(['get','head','post','put','patch','delete'].map(method=>[method,async(options,callback)=>{
    try{const r=await fetch(options.url,{method:method.toUpperCase(),headers:options.headers,body:options.body,redirect:'manual',signal:AbortSignal.timeout(options.timeout*1000)});callback(null,{status:r.status,headers:{...Object.fromEntries(r.headers),'set-cookie':r.headers.getSetCookie()}},options['binary-mode']?new Uint8Array(await r.arrayBuffer()):await r.text());}catch(e){callback(e.message);}
  }]));
  vm.runInNewContext(script,{$request:{url:'https://'+host+req.url,method:req.method,headers:{...req.headers,...(req.headers.origin?{origin:'https://'+host}:{})},body:Buffer.concat(chunks).toString()},$persistentStore:{read:k=>store.get(k)||null,write:(v,k)=>{store.set(k,v);return true;}},$httpClient:client,setTimeout,clearTimeout,console,$done:({response:r})=>{res.writeHead(r.status,r.headers);res.end(r.body);}}, {timeout:2000});
});
server.listen(port,'0.0.0.0',()=>console.log(`Preview http://localhost:${port}\nLAN installation http://<PC-LAN-IP>:${port}/download/HGhub.sgmodule or HGhub.plugin\nServer is only needed for preview and initial script download.`));
