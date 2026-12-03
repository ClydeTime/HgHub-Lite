import {httpsURL,parseManifest,compareVersions,checkIdentity,importBatch} from './subscriptions.js';
const TOKEN=__HG_TOKEN__;
const $=s=>document.querySelector(s),content=$('#content'),message=$('#message');
const read=(key,fallback)=>JSON.parse(localStorage.getItem('hg.'+key)||JSON.stringify(fallback));
const write=(key,value)=>localStorage.setItem('hg.'+key,JSON.stringify(value));
let installed=read('plugins',[]),favorites=read('favorites',[]),active=null,view='home',sequence=0;
let pendingSubscriptionMigration;
const workers=new Map();
function tell(text,error=false){message.textContent=text;message.className=error?'error':'';}
function el(tag,text,props={}){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;Object.assign(e,props);return e;}
function button(text,fn,primary=false){const b=el('button',text,{className:primary?'primary':''});b.onclick=()=>run(async()=>{b.disabled=true;try{await fn();}finally{b.disabled=false;}});return b;}
async function run(fn){try{await fn();}catch(e){tell(e.message||String(e),true);}}
async function api(path,data){const res=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:{'X-HG-Token':TOKEN,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const json=await res.json();if(!res.ok||json.error)throw Error(json.error||'桥接失败');return json;}
async function readSubscriptions(){
  if(!pendingSubscriptionMigration){
    pendingSubscriptionMigration=(async()=>{
      const key='hg.subscriptions',raw=localStorage.getItem(key);
      if(raw===null)return;
      const legacy=JSON.parse(raw);
      if(!Array.isArray(legacy))throw Error('旧订阅数据格式不正确');
      if(legacy.length)await api('subscriptions',{action:'migrate',subscriptions:legacy});
      if(localStorage.getItem(key)===raw)localStorage.removeItem(key);
    })().finally(()=>{pendingSubscriptionMigration=undefined;});
  }
  await pendingSubscriptionMigration;
  return (await api('subscriptions')).subscriptions;
}
const videoProbe=document.createElement('video');
const media={codecs:[['h264','video/mp4; codecs="avc1.42E01E"'],['hevc','video/mp4; codecs="hvc1.1.6.L93.B0"']].filter(([,mime])=>videoProbe.canPlayType(mime)).map(([c])=>c),formats:['progressive',...(videoProbe.canPlayType('application/vnd.apple.mpegurl')?['hls']:[])]};
async function load(entry,{inspect=false}={}){
  const worker=new Worker('/worker.js',{type:'module'}),pending=new Map();let id=0,dead=false;
  const handle={entry,methods:[],stop(){dead=true;worker.terminate();for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('插件已停止；重新选择来源以加载'));}pending.clear();},call(op,extra={}){
    if(dead)return Promise.reject(Error('插件已停止；重新选择来源以加载'));
    return new Promise((resolve,reject)=>{const callId=++id;const timer=setTimeout(()=>{handle.stop();tell('插件执行超时，已终止；请重新选择来源',true);},op==='init'?5000:20000);pending.set(callId,{resolve,reject,timer});worker.postMessage({id:callId,op,...extra});});
  }};
  worker.onerror=e=>{tell(e.message,true);handle.stop();};
  worker.onmessage=async({data:m})=>{
    if(m.rpc){try{
      let value;if(m.op==='fetch')value=await api('fetch',m.args);
      else if(m.op==='storage'){
        if(!entry.meta?.id)throw Error('工厂初始化期间不支持 storage');
        const key='store.'+entry.meta.id,data=read(key,{}),{op,args}=m.args;
        for(const [k,v] of Object.entries(data))if(v.expiresAt && v.expiresAt<Date.now())delete data[k];
        if(op==='get')value=data[args[0]]?.value;
        if(op==='keys')value=Object.keys(data).filter(k=>k.startsWith(args[0]||''));
        if(op==='set'){if(args[1] instanceof Uint8Array)throw Error('本版 storage 仅支持 JSON 数据');data[args[0]]={value:args[1],expiresAt:args[2]?.ttlSec?Date.now()+args[2].ttlSec*1000:0};if(JSON.stringify(data).length>1048576)throw Error('插件存储超过 1 MiB');write(key,data);}
        if(op==='delete'){delete data[args[0]];write(key,data);}
        if(op==='clear')write(key,{});
      }else throw Error('Unknown worker operation');
      worker.postMessage({rpc:m.rpc,value});
    }catch(e){worker.postMessage({rpc:m.rpc,error:e.message});}return;}
    const p=pending.get(m.id);if(!p)return;clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(m.error)):p.resolve(m.value);
  };
  try{const result=await handle.call('init',{code:entry.code,settings:entry.settings||{},media,inspect});entry.meta=result.meta;handle.methods=result.methods;if(inspect){handle.stop();return handle;}workers.get(entry.meta.id)?.stop();workers.set(entry.meta.id,handle);return handle;}catch(e){handle.stop();throw e;}
}
function invoke(method,params={}){if(!active)throw Error('请先选择内容源');return active.call('call',{method,params});}
function sourceOptions(){const select=$('#sources');select.replaceChildren();for(const p of installed.filter(p=>!p.status||p.status==='ready'))select.append(el('option',p.meta.name,{value:p.meta.id}));if(active)select.value=active.entry.meta.id;}
async function choose(id){tell('正在加载来源…');const entry=installed.find(x=>x.meta.id===id);if(!entry)throw Error('来源已移除');active=await load(entry);write('active',id);sourceOptions();await show('home');}
function coverURL(ref){const url=typeof ref==='string'?ref:ref?.url;if(typeof url!=='string'||!url.startsWith('https://')||ref?.headers||ref?.transform||Object.keys(active?.entry.meta.defaultHeaders||{}).length)return null;return url;}
function renderCards(items,parent){const grid=el('div',undefined,{className:'grid'});for(const item of items){const b=button('',()=>detail(item.id));b.className='card';const url=coverURL(item.cover);if(url){const img=el('img',undefined,{src:url,alt:'',loading:'lazy'});img.onerror=()=>img.replaceWith(el('span',item.title?.slice(0,1)||'HG',{className:'tile'}));b.append(img);}else b.append(el('span',item.title?.slice(0,1)||'HG',{className:'tile'}));b.append(el('strong',item.title||item.id));if(item.badge)b.append(el('span',item.badge,{className:'muted'}));grid.append(b);}parent.append(grid);}
function empty(title,body){const box=el('div',undefined,{className:'empty'});box.append(el('h2',title),el('p',body));content.append(box);}
async function show(next){
  view=next;const generation=++sequence;content.querySelector('video')?.pause();content.replaceChildren();tell('');
  document.querySelectorAll('nav button').forEach(b=>b.dataset.view===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(view==='plugins')return pluginPage(generation);
  if(view==='library'){
    if(!favorites.length)return empty('还没有收藏','打开内容详情，点击收藏。');
    for(const f of favorites){const row=el('div',undefined,{className:'panel row'});row.append(el('strong',f.title),button('打开',async()=>{if(active?.entry.meta.id!==f.pluginId)await choose(f.pluginId);await detail(f.id);}),button('移除',()=>{favorites=favorites.filter(x=>x!==f);write('favorites',favorites);return show('library');}));content.append(row);}return;
  }
  if(!active)return empty('从一个内容源开始','进入插件页导入 HPP 文件，或安装公开测试片源。');
  if(view==='search'){
    if(!active.methods.includes('search.search'))return empty('此来源不支持搜索','请选择另一个来源。');
    const form=el('form',undefined,{className:'row'}),q=el('input',undefined,{placeholder:'搜索当前来源',type:'search',ariaLabel:'搜索关键词'}),results=el('div');let query='';
    form.append(q,el('button','搜索',{type:'submit',className:'primary'}));
    const search=async(cursor)=>{const source=active;const page=await invoke('search.search',{query,cursor,limit:30});if(generation!==sequence||source!==active)return;renderCards(page.items||[],results);if(!(page.items||[]).length&&!cursor)results.append(el('p','没有匹配内容'));if(page.next){const more=button('加载更多',async()=>{await search(page.next);more.remove();});results.append(more);}};
    form.onsubmit=e=>{e.preventDefault();run(async()=>{query=q.value.trim();if(!query)return;results.replaceChildren();await search();});};content.append(form,results);return;
  }
  if(!active.methods.includes('home.getSections'))return empty('此来源没有首页','可尝试搜索。');
  tell('正在读取内容…');
  const home=async cursor=>{const source=active;const page=await invoke('home.getSections',{cursor,limit:30});if(generation!==sequence||source!==active)return;
    for(const section of page.items||[]){content.append(el('h2',section.title||'推荐'));renderCards(section.items||[],content);}
    if(page.next){const more=button('加载更多分区',async()=>{await home(page.next);more.remove();});content.append(more);}
    if(!(page.items||[]).length&&!cursor)empty('暂无内容','可尝试搜索或更换来源。');tell('');};await home();
}
async function detail(id){
  const source=active,generation=++sequence;tell('正在读取详情…');const data=await invoke('media.getDetail',{id});if(generation!==sequence||source!==active)return;
  content.querySelector('video')?.pause();content.replaceChildren(button('返回浏览',()=>show('home')),el('h2',data.title),el('p',data.description||''));tell('');
  const favorite=button('收藏',()=>{const f={pluginId:source.entry.meta.id,id,title:data.title};if(!favorites.some(x=>x.pluginId===f.pluginId&&x.id===id)){favorites.push(f);write('favorites',favorites);}tell('已收藏');});content.append(favorite);
  const playerArea=el('div'),choices=el('div',undefined,{className:'row'}),video=el('video',undefined,{controls:true,playsInline:true,preload:'metadata'});video.setAttribute('playsinline','');video.onerror=()=>tell('播放失败：检查地址、网络、编码和防盗链要求',true);playerArea.append(choices,video);content.append(playerArea);let playbackSeq=0;
  for(const list of data.playlists||[]){content.append(el('h3',list.label||'播放列表'));const episodes=el('div',undefined,{className:'episodes'});content.append(episodes);
    const add=items=>{for(const ep of items){const b=button(ep.label||ep.title||String(ep.index),async()=>{
      const turn=++playbackSeq;video.pause();video.removeAttribute('src');video.load();choices.replaceChildren();tell('正在解析播放地址…');
      const resolved=await source.call('call',{method:'media.resolvePlayback',params:{mediaId:id,episodeId:ep.id,playlistId:list.id,reason:'play',codecs:media.codecs}});
      if(generation!==sequence||turn!==playbackSeq)return;
      const valid=(resolved.streams||[]).filter(s=>(!s.kind||s.kind==='media')&&['hls','progressive'].includes(s.format)&&!Object.keys({...source.entry.meta.defaultHeaders,...s.headers}).length&&!s.transforms&&!s.transform&&typeof s.url==='string'&&s.url.startsWith('https://')&&media.formats.includes(s.format));
      if(!valid.length)throw Error('无可直接播放的 HTTPS 流：本版不支持自定义媒体请求头、解析器、DASH、字节变换；HLS 需 Safari');
      const select=el('select',undefined,{ariaLabel:'播放清晰度'});valid.forEach((s,i)=>select.append(el('option',s.label||s.format+' '+(i+1),{value:String(i)})));
      const progressKey='progress.'+source.entry.meta.id+'.'+id+'.'+ep.id;
      const play=()=>{video.src=valid[Number(select.value)].url;video.onloadedmetadata=()=>{const t=read(progressKey,0);if(t>0&&t<video.duration-5)video.currentTime=t;};video.play().catch(()=>tell('地址已就绪，点击播放器开始播放'));};
      video.ontimeupdate=()=>{if(video.currentTime>0)write(progressKey,Math.floor(video.currentTime));};select.onchange=play;choices.append(select);play();tell('');
    });if(ep.locked){b.disabled=true;b.title=ep.lockReason||'不可播放';}episodes.append(b);}};add(list.episodes||[]);
    if(list.next && source.methods.includes('media.listEpisodes')){let cursor=list.next;const more=button('更多分集',async()=>{const page=await source.call('call',{method:'media.listEpisodes',params:{mediaId:id,playlistId:list.id,cursor,limit:50}});add(page.items||[]);cursor=page.next;if(!cursor)more.remove();});episodes.append(more);}
  }
}
async function install(code,settings={},options={}){
  if(new TextEncoder().encode(code).length>2097152)throw Error('插件超过 2 MiB');
  const entry={code,settings,source:options.source};await load(entry,{inspect:true});
  const index=installed.findIndex(x=>x.meta.id===entry.meta.id),previous=installed[index];
  checkIdentity(entry.meta,options.expected,previous);
  if(index>=0)entry.settings={...installed[index].settings,...settings};
  let handle;
  try{if(entry.meta.mature)throw Error('该插件标记为 mature，本版不自动启用');handle=await load(entry);entry.status='ready';}
  catch(e){if(previous&&previous.status!=='incompatible'){throw Error('更新未启用，保留旧版：'+e.message);}entry.status='incompatible';entry.error=e.message;}
  if(index>=0)installed[index]=entry;else installed.push(entry);
  write('plugins',installed);if(active?.entry.meta.id===entry.meta.id)active=handle||null;
  if(options.batch){sourceOptions();return {status:entry.status,error:entry.error};}
  if(handle){write('active',entry.meta.id);active=handle;sourceOptions();await show('home');tell('已安装 '+entry.meta.name);}
  else{sourceOptions();await show('plugins');tell('文件已保存，但不能启用：'+entry.error,true);}
}
async function allowDownloadHost(url){const host=new URL(httpsURL(url)).hostname;const status=await api('status');if(!status.allowed.includes(host))await api('hosts',{hosts:[...status.allowed,host]});}
async function downloadText(url,maxBytes=2097152){
  let target=httpsURL(url);
  for(let hop=0;hop<=5;hop++){
    const response=await api('fetch',{url:target,maxBytes});
    if([301,302,303,307,308].includes(response.status)&&response.headers.location){if(hop===5)throw Error('下载重定向超过 5 次');target=httpsURL(response.headers.location,target);continue;}
    if(response.status<200||response.status>=300)throw Error('下载失败 HTTP '+response.status);
    return {text:response.data,url:target};
  }
}
async function importURL(url){
  const source=httpsURL(url.trim());await allowDownloadHost(source);tell('正在读取订阅或插件…');const result=await downloadText(source);
  if(/^[\s\uFEFF]*[\[{]/.test(result.text))return previewSubscription(parseManifest(result.text.replace(/^\uFEFF/,''),result.url),source);
  await install(result.text,{}, {source:result.url});
}
function saveSubscription(url,manifest){return api('subscriptions',{action:'save',subscription:{url,name:manifest.name,lastChecked:Date.now()}});}
async function refreshSubscription(url){await allowDownloadHost(url);const result=await downloadText(url,1048576);const manifest=parseManifest(result.text.replace(/^\uFEFF/,''),result.url);await saveSubscription(url,manifest);previewSubscription(manifest,url);}
function previewSubscription(manifest,url){
  ++sequence;content.querySelector('video')?.pause();content.replaceChildren();tell('已读取 '+manifest.plugins.length+' 个插件；尚未下载或执行插件代码');
  content.append(button('返回插件中心',()=>show('plugins')),el('h2',manifest.name),el('p',manifest.description),el('p',url,{className:'muted'}));
  const picks=[];
  for(const item of manifest.plugins){const previous=installed.find(p=>p.meta.id===item.id);const comparison=previous?compareVersions(item.version,previous.meta.version):1;
    const box=el('div',undefined,{className:'panel'}),label=el('label'),check=el('input',undefined,{type:'checkbox',checked:comparison>0,disabled:comparison<0});
    const state=!previous?'未安装':comparison>0?'可更新':comparison<0?'旧版本，禁止降级':(previous.status==='incompatible'?'已保存，未兼容':'已安装，同版本');
    label.append(check,document.createTextNode(item.name+' · '+item.version+' · '+state));box.append(label,el('p',item.description||item.id),el('p',new URL(item.url).hostname,{className:'muted'}));content.append(box);picks.push({item,check});
  }
  const consent=el('input',undefined,{type:'checkbox'}),label=el('label','我信任所选插件，并授权列表显示的下载域名');label.prepend(consent);content.append(label);
  const results=el('div',undefined,{role:'status'});
  content.append(button('保存订阅',async()=>{await saveSubscription(url,manifest);tell('订阅已保存；刷新会重新读取清单，不会自动执行更新');}),button('导入所选插件',async()=>{
    if(!consent.checked)throw Error('请先确认信任所选插件');const selected=picks.filter(p=>p.check.checked&&!p.check.disabled).map(p=>p.item);if(!selected.length)throw Error('请至少选择一个插件');
    await saveSubscription(url,manifest);results.replaceChildren();tell('正在逐项安装，请等待结果…');
    const rows=await importBatch(selected,async item=>{await allowDownloadHost(item.url);const result=await downloadText(item.url);return install(result.text,{}, {source:result.url,expected:item,batch:true});},r=>results.append(el('p',r.item.name+'：'+(r.status==='ready'?'已安装，初始化通过（未验证内容接口/播放）':r.status==='incompatible'?'已保存，暂不兼容：'+r.error:'失败：'+r.error))));
    const ready=rows.filter(r=>r.status==='ready').length,incompatible=rows.filter(r=>r.status==='incompatible').length;sourceOptions();tell('完成：可启用 '+ready+'，暂不兼容 '+incompatible+'，失败 '+(rows.length-ready-incompatible));
  },true),results);
}
async function pluginPage(generation){
  const panel=el('div',undefined,{className:'panel'});panel.append(el('h2','导入内容源'),el('p','只导入你信任的 HPP JavaScript。此版运行格式兼容子集，Worker 不等同于 HGhub 的 Rust 安全沙箱。',{className:'muted'}));
  const trust=el('input',undefined,{type:'checkbox',id:'trust'}),trustLabel=el('label','我已审查或信任该插件代码');trustLabel.prepend(trust);panel.append(trustLabel);
  const trusted=()=>{if(!trust.checked)throw Error('请先确认信任插件代码');};
  const file=el('input',undefined,{type:'file',accept:'.js,text/javascript',ariaLabel:'选择 HPP 插件'});file.onchange=()=>run(async()=>{trusted();const f=file.files[0];if(f)await install(await f.text());});panel.append(file);
  const url=el('input',undefined,{type:'url',placeholder:'HTTPS 插件或 manifest.json 订阅地址',ariaLabel:'插件或订阅地址'}),row=el('div',undefined,{className:'row'});
  row.append(url,button('从网址导入',async()=>{trusted();await importURL(url.value);}));panel.append(row);
  const code=el('textarea',undefined,{placeholder:'粘贴单文件 HPP 插件代码',ariaLabel:'插件代码'});panel.append(code,button('安装粘贴代码',async()=>{trusted();await install(code.value);}),button('安装公开测试片源',async()=>install(await(await fetch('/demo.js')).text()),true));content.append(panel);
  const subs=el('div',undefined,{className:'panel'});subs.append(el('h2','已保存的订阅'));
  const loading=el('p','正在读取代理软件中的订阅…');subs.append(loading);content.append(subs);
  try{
    const subscriptions=await readSubscriptions();
    if(generation!==sequence)return;
    loading.remove();
    if(!subscriptions.length)subs.append(el('p','从网址导入 manifest.json 后，可保存订阅并手动刷新。'));
    for(const sub of subscriptions){const row=el('div',undefined,{className:'panel'});row.append(el('strong',sub.name),el('p',sub.url,{className:'muted'}),el('p','上次读取：'+new Date(sub.lastChecked).toLocaleString()),button('刷新订阅',()=>refreshSubscription(sub.url)),button('移除订阅',async()=>{await api('subscriptions',{action:'remove',url:sub.url});return show('plugins');}));subs.append(row);}
  }catch(e){if(generation!==sequence)return;loading.textContent='无法读取订阅：'+(e.message||String(e));}
  for(const entry of installed){const box=el('div',undefined,{className:'panel'});box.append(el('h2',entry.meta.name),el('p',entry.meta.id+' · '+entry.meta.version,{className:'muted'}));
    if(entry.error)box.append(el('p','暂不兼容：'+entry.error));
    const fields=[];for(const s of entry.meta.settings||[]){const label=el('label',s.label||s.key);let input;
      if(s.type==='select'){input=el('select');for(const option of s.options||[])input.append(el('option',option.label,{value:option.value}));}
      else input=el('input',undefined,{type:s.type==='switch'?'checkbox':s.type==='number'?'number':s.type==='password'?'password':'text'});
      const value=entry.settings?.[s.key]??s.default;if(s.type==='switch')input.checked=!!value;else input.value=value??'';label.append(input);box.append(label);fields.push({s,input});}
    box.append(button('保存设置',async()=>{entry.settings=Object.fromEntries(fields.map(({s,input})=>[s.key,s.type==='switch'?input.checked:s.type==='number'?Number(input.value):input.value]));write('plugins',installed);if(active?.entry.meta.id===entry.meta.id)active=await load(entry);tell('设置已保存');}),button('移除插件',async()=>{workers.get(entry.meta.id)?.stop();workers.delete(entry.meta.id);installed=installed.filter(x=>x!==entry);write('plugins',installed);localStorage.removeItem('hg.store.'+entry.meta.id);if(active?.entry.meta.id===entry.meta.id)active=null;sourceOptions();await show('plugins');}));content.append(box);
  }
  const box=el('div',undefined,{className:'panel'}),hosts=el('textarea',undefined,{ariaLabel:'允许请求的域名'});box.append(el('h2','允许请求的域名'),el('p','仅给插件实际需要的 API 和下载域名授权，一行一个。视频直接通过 Safari 播放，不需要加在这里。',{className:'muted'}),hosts,button('保存域名',async()=>{await api('hosts',{hosts:[...new Set(hosts.value.split(/\s+/).filter(Boolean).map(x=>x.toLowerCase()))]});tell('域名已保存');}));content.append(box);const status=await api('status');hosts.value=status.allowed.join('\n');
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>run(()=>show(b.dataset.view)));
$('.brand').onclick=e=>{e.preventDefault();run(()=>show('home'));};
$('#sources').onchange=()=>run(()=>choose($('#sources').value));
run(async()=>{const status=await api('status');$('#connection').textContent=status.app+' · 已连接';sourceOptions();const usable=installed.filter(p=>!p.status||p.status==='ready');if(usable.length){const selected=read('active',usable[0].meta.id);await choose(usable.some(p=>p.meta.id===selected)?selected:usable[0].meta.id);}else await show('plugins');});
