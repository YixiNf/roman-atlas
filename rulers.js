let currentRulers=[];
const sideLabel={W:'西',E:'东'};
function rulerRole(r){
 if(!r.source)return r.name;
 if(currentRulers.length===2)return (r.side==='E'?'东部':'西部')+(r.name==='空位'?'帝位空缺':'皇帝');
 if(year===1448||year===1067)return '摄政';
 if(year===1453)return '末帝';
 if(courtYear()===1204)return '流亡领袖';
 if(year>=1205&&courtYear()<1261)return year<1208?'尼西亚领袖':'尼西亚皇帝';
 if(r.name==='伊琳娜'||r.name==='狄奥多拉')return '女皇';
 return year<395?'罗马皇帝':'东罗马皇帝';
}
function coin(r){
 const span=document.createElement('span');
 span.className='coin '+r.side+(r.source?'':' symbol');
 span.setAttribute('aria-hidden','true');
 const bust=document.createElement('span');
 bust.className='bust '+r.mark;
 span.append(bust);
 return span;
}
function updateRulers(){
 const reign=datedEvent()?.[13]??year;
 // Alexios V ruled between the palace coup and the sack. The annual
 // series follows the exiles, so represent this brief reign with a crown.
 const group=year===1204&&courtYear()<1204?[{
  name:'阿莱克修斯五世',side:'E',mark:geoData.rulers[0].mark,
  source:['世界历史百科 · 1204 年君士坦丁堡之劫','https://www.worldhistory.org/article/1188/1204-the-sack-of-constantinople/'],
  note:'1204 年初即位，4 月十字军攻破城墙后出逃。此处以王冠代替人物剪影。'
 }]:geoData.rulers.filter(r=>r.begin<=reign&&reign<=r.end);
 if(group.length===2&&group[0].side==='E')group.reverse();
 const split=group.length===2;
 currentRulers=group;
 const key=group.map(r=>r.name+r.side+rulerRole(r)).join('/');
 if($('portraits').dataset.key===key)return;
 $('portraits').dataset.key=key;
 $('story').classList.toggle('split',split);
 $('story').classList.toggle('beforeEmpire',!group[0].source);
 $('portraits').replaceChildren(...group.map(coin));
 const title=group.map(r=>rulerRole(r)+(r.source&&r.name!=='空位'?' · '+r.name:'')).join('，');
 $('portraits').setAttribute('aria-label','查看'+title);
 $('portraits').title=title;
 const names=$('rulerNames');
 names.replaceChildren();
 for(const ruler of group){
  const label=document.createElement('span');
  label.className='ruler '+ruler.side;
  const role=rulerRole(ruler);
  if(split||['摄政','末帝','流亡领袖','尼西亚领袖','尼西亚皇帝'].includes(role)){
   const tag=document.createElement('b');
   tag.textContent=split?sideLabel[ruler.side]:role.replace('尼西亚皇帝','尼西亚');
   label.append(tag);
  }
  label.append(ruler.source?ruler.name:'政体说明');
  names.append(label);
 }
 if(!split)names.insertAdjacentHTML('beforeend',icon('right'));
}
function showRulers(){
 $('rulerTitle').textContent=(year<0?'公元':'公元 ')+yearName(year)+' · '+(year<-27?'政体':'帝位');
 $('rulers').querySelector('.rulerNote').hidden=year<-27;
 const list=$('rulerList');
 list.replaceChildren();
 for(const ruler of currentRulers){
  const entry=document.createElement('section');
  entry.append(coin(ruler));
  const content=document.createElement('div');
  const name=document.createElement('h3');
  name.textContent=ruler.name==='空位'?'帝位空缺':ruler.name;
  if(ruler.source){
   const role=document.createElement('small');
   role.textContent=ruler.name==='空位'?'西部':rulerRole(ruler);
   content.append(role);
  }
  content.append(name);
  if(ruler.note){
   const p=document.createElement('p');p.textContent=ruler.note;content.append(p);
  }
  if(ruler.source){
   const a=document.createElement('a');
   a.textContent=ruler.source[0]+' ↗';a.href=ruler.source[1];a.target='_blank';a.rel='noopener noreferrer';
   content.append(a);
  }
  entry.append(content);list.append(entry);
 }
 openDialog('rulers');
}
$('rulerNames').onclick=$('portraits').onclick=showRulers;
