async(page)=>{
  if(!['localhost','127.0.0.1'].includes(new URL(page.url()).hostname))throw Error('Run only against the isolated acceptance server; this fixture resets its browser storage');
  const base=new URL(page.url()).origin;
  const videoURL='https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
  await page.goto(base);
  const sourceCode=`export const meta={id:'fixture.media',name:'播放验收',version:'1.0.0',protocol:1,defaultHeaders:{Referer:'https://example.com/'}};
    export default ()=>({home:{getSections:()=>({items:[{title:'测试片段',items:[{id:'one',title:'播放链路检查'}]}]})},media:{
    getDetail:()=>({id:'one',title:'播放链路检查',description:'影片描述。'.repeat(120),playlists:[{id:'main',episodes:[{id:'page',label:'网页线路'},{id:'video',label:'直接视频'},{id:'none',label:'无匹配解析器'},{id:'html',label:'误标网页'}]}]}),
    resolvePlayback:({episodeId})=>({streams:[episodeId==='html'?{format:'progressive',url:'https://example.com/'}:episodeId==='video'?{format:'progressive',url:'${videoURL}'}:{kind:'page',url:episodeId==='none'?'https://unmatched.example.com/':'https://example.com/watch',headers:{Cookie:'secret'}}]})}});`;
  const resolverCode=`export const meta={id:'fixture.resolver',name:'测试解析器',version:'1.0.0',protocol:1,kind:'resolver',matches:['example.com']};
    export default ()=>({resolver:{resolve:({url,headers})=>{if(url!=='https://example.com/watch'||headers.cookie||headers.authorization)throw Error('Resolver contract failed');return {streams:[{url:'${videoURL}',format:'progressive',headers:{Referer:'https://example.com/'}}]};}}});`;
  await page.evaluate(({sourceCode,resolverCode})=>{
    localStorage.clear();
    localStorage.setItem('hg.plugins',JSON.stringify([
      {meta:{id:'fixture.media',name:'播放验收',version:'1.0.0'},status:'ready',code:sourceCode},
      {meta:{id:'fixture.resolver',name:'测试解析器',version:'1.0.0',kind:'resolver',matches:['example.com']},status:'ready',code:resolverCode}
    ]));
  },{sourceCode,resolverCode});
  await page.reload();
  await page.getByRole('button',{name:'打开详情：播放链路检查',exact:true}).first().click();
  await page.setViewportSize({width:390,height:844});
  const description=page.locator('#film-description');
  if(!await description.evaluate(e=>e.scrollHeight>e.clientHeight))throw Error('Description not collapsed');
  await page.getByRole('button',{name:'展开简介'}).click();
  if(await description.evaluate(e=>e.scrollHeight>e.clientHeight+1))throw Error('Description not expanded');
  await page.getByRole('button',{name:'收起简介'}).click();
  await page.getByRole('button',{name:'网页线路',exact:true}).click();
  if(await page.getByRole('button',{name:'上一集',exact:true}).isVisible())throw Error('Previous shown on first episode');
  await page.getByRole('link',{name:'打开来源网页'}).waitFor();
  if(await page.locator('video').isVisible())throw Error('Page stream shows empty player');
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'output/playwright/page-playback.png'});
  await page.getByRole('button',{name:'使用 测试解析器'}).click();
  await page.waitForFunction(()=>document.querySelector('video')?.getAttribute('src')?.startsWith('/media/'));
  await page.locator('video').evaluate(v=>{v.muted=true;v.play().catch(()=>{});});
  await page.waitForFunction(()=>document.querySelector('video').currentTime>0.4,null,{timeout:20000});
  const resolver=await page.locator('video').evaluate(v=>({currentTime:v.currentTime,readyState:v.readyState,error:v.error?.code||null}));
  await page.getByRole('button',{name:'下一集',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('video')?.getAttribute('src')?.startsWith('/media/'));
  await page.locator('video').evaluate(v=>{v.muted=true;v.play().catch(()=>{});});
  await page.waitForFunction(()=>document.querySelector('video').currentTime>0.4,null,{timeout:20000});
  await page.locator('video').evaluate(v=>{v.currentTime=3;});
  await page.waitForFunction(()=>document.querySelector('video').currentTime>=3&&document.querySelector('video').readyState>=2);
  const direct=await page.locator('video').evaluate(v=>({currentTime:v.currentTime,duration:v.duration,readyState:v.readyState,error:v.error?.code||null}));
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hg.history'))?.[0]?.episodeId==='video');
  await page.locator('video').evaluate(v=>{v.currentTime=v.duration-0.25;});
  await page.getByText(/未安装匹配的解析器/).waitFor();
  if(await page.locator('video').isVisible())throw Error('Unsupported page displays player');
  await page.getByRole('button',{name:'上一集',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('video')?.getAttribute('src')?.startsWith('/media/'));
  const controlRow=await page.locator('.playback-controls').evaluate(e=>{
    const boxes=[...e.children].filter(n=>!n.hidden).map(n=>n.getBoundingClientRect());
    return boxes.every(b=>Math.abs(b.top-boxes[0].top)<4);
  });
  if(!controlRow)throw Error('Playback controls not aligned');
  await page.screenshot({path:'output/playwright/playback-040.png'});
  await page.getByRole('button',{name:'误标网页',exact:true}).click();
  await page.getByRole('link',{name:'打开来源网页'}).waitFor();
  if(await page.locator('video').isVisible())throw Error('Mislabeled HTML shows empty player');
  const dimensions=[];
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:844});
    const size=await page.evaluate(()=>({viewport:innerWidth,content:document.documentElement.scrollWidth}));
    if(size.content>size.viewport)throw Error('Horizontal overflow at '+width);
    dimensions.push(size);
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'我的',exact:true}).click();
  await page.getByRole('button',{name:/播放链路检查 · 直接视频/}).click();
  await page.waitForFunction(()=>document.querySelector('video')?.getAttribute('src')?.startsWith('/media/'));
  await page.getByRole('button',{name:'我的',exact:true}).click();
  if(await page.getByRole('switch').count()!==1)throw Error('Not a single global switch');
  await page.getByRole('button',{name:'首页',exact:true}).click();
  await page.locator('#source-switch').click();
  if(await page.locator('.source-line').count()!==1)throw Error('Resolver offered as a browse source');
  return {resolver,direct,dimensions,globalSwitch:true,resolverExcludedFromSources:true};
}
