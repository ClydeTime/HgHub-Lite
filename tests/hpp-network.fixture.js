export const meta={id:'test.network',name:'网络与存储验收',version:'1.0.0',protocol:1};
export default hg=>({
  home:{async getSections(){
    await hg.storage.set('check.temporary','ok',{ttlSec:60});
    if(await hg.storage.get('check.temporary')!=='ok')throw Error('storage get/set failed');
    if(!(await hg.storage.keys('check.')).includes('check.temporary'))throw Error('storage keys failed');
    await hg.storage.delete('check.temporary');
    if(await hg.storage.get('check.temporary')!==undefined)throw Error('storage delete failed');
    const r=await hg.http.fetch({url:'https://raw.githubusercontent.com/Minireel/HGhub/9a2585edd21ed6117625d97894290d6c6558f2b5/package.json',responseType:'json',credentials:'omit'});
    if(!r.ok||r.data.name!=='huangguo-client')throw Error('JSON bridge failed');
    return {items:[{id:'ok',title:'网络与存储通过',items:[{id:'ok',title:r.data.name+' '+r.data.version}]}],next:null};
  }},
  media:{getDetail:({id})=>({id,title:'验收',playlists:[]}),resolvePlayback(){throw Error('测试源不提供播放');}}
});
