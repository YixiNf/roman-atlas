const eras=[[-753,'王政时期','王政'],[-509,'罗马共和国','共和'],[-27,'罗马帝国','帝国'],[395,'东罗马早期','东罗马早期'],[718,'东罗马中期','中期'],[1204,'东罗马晚期','晚期']];
const maxTime=toTime(1453);
const percent=val=>(100*val/maxTime)+'%';
const currentEra=y=>eras.findLastIndex(([start])=>y>=start);
const chosenEvent=y=>events.findLastIndex(([n])=>n<=y);
const elRatio=$('axis').style;
const playButton=$('play'),scrubber=$('scrub');
let frame=0,last=0,prevEra=-1,isReady=false,layout;
function fold(yes){
 $('story').classList.toggle('compact',yes);
 const title=yes?'展开事件':'收起事件';
 $('fold').title=title;$('fold').setAttribute('aria-label',title);$('fold').setAttribute('aria-expanded',!yes);
}
function showTimeline(){
 let ruler='',stops='';
 const width=$('time').clientWidth;
 const marks=width<465?[-753,1,500,1000,1453]:width<740?[-753,-400,1,400,800,1200,1453]:[-753,-500,-250,1,250,500,750,1000,1250,1453];
 const stride=width<465?100:width<750?50:25;
 for(let i=-700;i<1450;i+=stride){
  if(marks.some(y=>Math.abs(y-i)<stride*.5))continue;
  ruler+='<b style="left:'+percent(toTime(i||1))+'"></b>';
 }
 for(const y of marks){
  const x=percent(toTime(y));
  const cls=y===-753?'begin':y===1453?'end':'';
  ruler+='<b class="major" style="left:'+x+'"></b><span class="'+cls+'" style="left:'+x+'">'+(y<0?'前 ':y===1?'公元 ':'')+Math.abs(y)+'</span>';
 }
 for(const n of [-509,-338,-264,-146,-27,117,330,395,476,565,636,718,961,1025,1071,1204,1261,1354]){
  if(width<620&&[-338,330,565,636,961,1071,1261].includes(n))continue;
  stops+='<b style="left:'+percent(toTime(n))+'" data-t="'+toTime(n)+'"></b>';
 }
 $('ticks').innerHTML=ruler;$('stops').innerHTML=stops;
 const group=$('epochs');group.innerHTML='';
 eras.forEach(([y,name,shortName],idx)=>{
  const end=idx===eras.length-1?maxTime:toTime(eras[idx+1][0]);
  const btn=document.createElement('button');
  btn.style.flexGrow=end-toTime(y);btn.textContent=width<660?(idx===3?'东罗马':shortName):name;
  btn.title=name+' · '+yearName(y);btn.setAttribute('aria-label',btn.title);btn.onclick=()=>go(y);group.append(btn);
 });
 prevEra=-1;
}
function labelLegend(){
 const items=[...$('legend').children].filter(item=>!item.hidden&&!item.classList.contains('note'));
 $('political').setAttribute('aria-label',mapDate()+'，'+items.map(item=>item.textContent).join('、'));
}
function showLegendDate(){
 const legend=$('legend'),stamp=legend.querySelector('.note');
 if(stamp)stamp.textContent=(legend.classList.contains('handover')?'':'疆域　')+mapDate();
 labelLegend();
}
function transferLegend([place,from,to]){
 function owner(key,y){
  const [name,fill]=typeof key==='string'
   ?[key==='n'&&y>=1261?'东罗马':palette[key][2],palette[key][0]]
   :neighbours.swatch(key,y);
  return '<span><i style="background:'+fill+'"></i>'+name+'</span>';
 }
 return '<span class="transfer"><strong>'+place+'</strong><span>'+owner(from,year===1?-1:year-1)
  +'<span class="arrow">→</span>'+owner(to,year)+'</span></span>';
}
function drawLegend(){
 let legend='';
 const shown=new Set(),territoryYear=courtYear();
 if($('territory').checked){
  for(const r of active){
   const [color,line,name]=palette[r[2]];
   if(shown.has(r[2]))continue;
   shown.add(r[2]);
   const title=r[2]==='r'?polity(territoryYear):r[2]==='n'&&territoryYear>=1261?'东罗马':name;
   legend+='<span class="stat"><b style="--fill:'+color+'cc;--stroke:'+line+'"></b>'+title+'</span>';
  }
  legend+=administration.key();
  if(annual(year)<borders[0][0])legend+='<span class="limit">建城初期 · 城界未详</span>';
  else if(!active.length)legend+='<span class="limit">'+(year===1453?'5 月 29 日 · 君士坦丁堡陷落':'本年缺少适用的疆域图')+'</span>';
 }
 if($('showPowers').checked){
  legend+='<span class="stat powerKey"><b></b>周边势力</span>';
  if(peoples.visible()){
   legend+='<span class="stat peopleKey" hidden><b></b>族群活动'+(peoples.hasRoutes()?'<span> · 虚线示方向</span>':'')+'</span>';
   legend+='<span class="stat peopleKey sites" hidden><b></b>地方标记</span>';
  }
  if(neighbours.subjects.size){
   const {base,colors}=neighbours.subjects.values().next().value;
   legend+='<span class="stat subjectKey"><b style="--parent:'+base+';--subject:'+colors[0]+'"></b>宗主与属国</span>';
  }
 }
 if($('cities').checked){
  if(centerIndex()>=0)legend+='<span class="stat citykey"><span class="center" style="color:'+(territoryYear>=395?palette.e[1]:palette.r[1])+'">★</span>重点城市</span>';
  legend+='<span class="stat citykey"><b class="city"></b>古城</span>';
 }
 if($('peak').checked&&year!==117)legend+='<span class="stat"><b class="outline"></b>117 年</span>';
 // A year can have a second handover elsewhere, even when the selected
 // headline is a battle. Inside a story show only the current beat.
 let changes=[];
 if($('territory').checked&&$('showPowers').checked){
  const local=datedEvent()?.[8];
  changes=scene?(local?[local]:[]):geoData.yearly[year]??[];
 }
 if($('territory').checked&&active.length)legend+='<span class="note"></span>';
 for(const change of changes)legend+=transferLegend(change);
 $('legend').classList.toggle('handover',changes.length>0);
 $('legend').innerHTML=legend;$('legend').hidden=!legend;
 showLegendDate();
}
function refresh(index){
 $('year').textContent=Math.abs(year);$('ad').textContent=year<0?'公元前':'公元';
 $('period').textContent=polity(courtYear());
 updateRulers();
 $('period').style.color=courtYear()>=476&&courtYear()<1453?'#664075':'';
 $('date').setAttribute('aria-label','当前为'+yearName(year)+'，跳转年份');
 $('timelineYear').textContent=yearName(year);
 scrubber.setAttribute('aria-valuetext',yearName(year));
 showYearStories();
 scrubber.setAttribute('aria-valuetext',yearName(year));
 $('forward').disabled=scene?scene.index===scene.story.entries.length-1:year===1453;
 $('back').disabled=scene?scene.index===0:year===-753;
 const era=currentEra(year);
 if(era!==prevEra){
  [...$('epochs').children].forEach((btn,i)=>btn.classList.toggle('here',i===era));prevEra=era;
 }
 for(const b of $('stops').children)b.classList.toggle('past',+b.dataset.t<=t);
 const list=scene?.story.entries??events;
 eventIdx=scene?scene.index:index;
 const [date,headline,copy,,,url,,,,,when]=list[eventIdx];
 $('headline').textContent=headline;$('copy').textContent=copy;$('eventSource').href=url;
 if(scene){
  const stamp=document.createElement('time'),place=document.createElement('span');
  stamp.textContent=(date===year?'':'此前　')+yearName(date)+when;
  place.textContent=list[eventIdx][6];
  $('eventYear').replaceChildren(stamp,place);
 }else $('eventYear').textContent=date===year?'本年大事':'此前大事　'+yearName(date);
 $('count').textContent=eventIdx+1+' / '+list.length;
 $('count').title=scene?'查看本篇事件':'查看通史事件';
 $('count').setAttribute('aria-label',$('count').title+'，第 '+(eventIdx+1)+' 条，共 '+list.length+' 条');
 $('prev').disabled=eventIdx===0&&(!!scene||year===date);$('next').disabled=eventIdx===list.length-1;
 drawLegend();
}
function seek(value,mode='jump',index){
 const old=year;t=clamp(value,0,maxTime);year=toYear(t);
 marches.sync();
 if(mode!=='play'&&mode!=='initial'){lyrics.clear();watchingTransition=false}
 if(year>=627)watchingTransition=false;
 if((old<627)!==(year<627))soundtrack.updateTitle(year);
 scrubber.value=t;elRatio.setProperty('--ratio',percent(t));
 const changed=year!==old||mode==='initial'||index!==undefined;
 if(changed){
  // A long district name can wrap the phone legend and resize the map.
  // Repainting the same date must not dismiss the selection that caused it.
  if(mode!=='initial'||year!==old||index!==undefined)clearTip();
  const at=datedEvent()?.[12]??annual(year);
  const next=recordsFor(year,at);
  if(next.length!==active.length||next.some((v,i)=>active[i]!==v)){
   active=next;
   changedAt=mode==='play'&&!reduceMotion?performance.now():-Infinity;
  }
  neighbours.update(at);
  administration.update(at);
  peoples.update();
  refresh(index??(old===year?eventIdx:chosenEvent(year)));
 }
 const notesChanged=callouts.update()||peoples.moving();
 if(mode!=='play')changedAt=-Infinity;
 if($('follow').checked){
  const target=automatic();
  if(scene&&index!==undefined&&mode==='play')moveTo(target,true,Math.min(1250,2200/Number($('speed').value)));
  else if(mode==='jump'||mode==='initial'||mode==='drag'||mode==='step')moveTo(target,mode==='jump');
  else if(!camAnim&&(Math.abs(view.s-target.s)*3500>.3||Math.abs(view.x-target.x)*view.s>.25||Math.abs(view.y-target.y)*view.s>.25)){
   view=target;displayMap();
  }else if(changed||notesChanged){
   if(changed)drawBoundaries(performance.now());
   labelsInView();
  }
 }else if(changed||notesChanged||mode!=='play'){
  if(changed||mode!=='play')drawBoundaries(performance.now());
  labelsInView();
 }
 if(mode==='play'&&!camAnim)marches.advance();
}
function playState(on,choosing=false){
 $('forceMarkers').classList.toggle('running',on);
 playing=on;soundtrack.transport(on,choosing);playButton.innerHTML=icon(on?'pause':'play');
 showYearStories();
 const ended=scene&&scene.elapsed>=scene.story.duration;
 playButton.title=on?'暂停':ended?'重播局势':!scene&&year===1453?'从头播放':'播放';playButton.setAttribute('aria-label',playButton.title);
}
function pause(choosing=false){cancelAnimationFrame(frame);playState(false,choosing);changedAt=-Infinity;if(isReady)drawBoundaries(performance.now())}
function go(y,index){pause();if(scene)situations.leave();clearTip();seek(toTime(y),'jump',index);playState(false)}
function tick(now){
 const dt=clamp((now-last)/1000,0,.1);last=now;
 if(scene)situations.advance(dt);
 else{
  const next=soundtrack.time(dt);
  if(!situations.check(next))seek(next,'play');
 }
 if(!playing)return;
 if(!scene&&t>=maxTime){pause();return}
 frame=requestAnimationFrame(tick);
}
function start(fromBeginning=false){
 clearTip();layerMenu(false);
 if(fromBeginning&&scene){
  setFollow(true);situations.leave(0);
  if(playing)return;
 }
 if(playing)pause();
 if(scene&&scene.elapsed>=scene.story.duration)situations.jump(0);
 if(fromBeginning||(!scene&&t>=maxTime)){setFollow(true);seek(0,'drag')}
 else labelsInView();
 playState(true);last=performance.now();frame=requestAnimationFrame(tick);
}
playButton.onclick=()=>playing?pause():start();
$('start').onclick=()=>start(true);
function setReading(on){
 reading=on;
 $('slowRead').setAttribute('aria-pressed',String(reading));
 $('slowRead').title=reading?'关闭慢读，恢复原有节奏':'慢读，自动放慢事件密集的段落';
 if(!isReady)return;
 notice(reading?'慢读已开启 · 密集事件自动放慢':'已恢复原有节奏');
 if(scene)situations.showClock();
 soundtrack.changeSpeed();
 labelsInView();
}
$('slowRead').onclick=()=>setReading(!reading);
function nudge(step){
 if(scene){situations.jump(scene.index+Math.sign(step));return}
 pause();seek(Math.floor(t)+step,'step');playState(false)
}
$('back').onclick=()=>nudge(-1);$('forward').onclick=()=>nudge(1);
$('prev').onclick=()=>scene?situations.jump(scene.index-1):readEvent(year===events[eventIdx][0]?eventIdx-1:eventIdx);
$('next').onclick=()=>scene?situations.jump(scene.index+1):readEvent(eventIdx+1);
$('fold').onclick=()=>{fold(!$('story').classList.contains('compact'));if($('follow').checked)moveTo(automatic());else labelsInView()};
$('spot').onclick=()=>{
 pause();
 if(scene){situations.jump(scene.index);return}
 const [y,title,,x,yPos,url]=events[eventIdx];
 if(small()&&!portrait())fold(true);
 if(year!==y)seek(toTime(y),'drag',eventIdx);
 selection={pos:[x,yPos],title,detail:yearName(y)+' · 史料',url};
 const s=Math.max(.48,view.s);
 moveTo(constrain({x:x-(small()?0:125/s),y:yPos-30/s,s}));
};
scrubber.oninput=()=>{pause();clearTip();$('hoverDate').hidden=true;seek(Math.round(+scrubber.value),'drag')};
// Use the drawn rail for both preview and selection. Native thumb insets
// can translate a tap several years away on a 2,206-year timeline.
let timeDrag=null;
function timelinePoint(x,snap){
 const box=scrubber.getBoundingClientRect(),cursor=clamp(x-box.left,0,box.width);
 const match=snap?nearestStop(x):null;
 const value=cursor<=5?0:cursor>=box.width-5?maxTime:match??Math.round(cursor/box.width*maxTime);
 return {value,match,cursor,width:box.width};
}
function scrubTime(x){
 if(Math.abs(x-timeDrag.start)>4)timeDrag.moved=true;
 const {value,match}=timelinePoint(x,!timeDrag.moved);
 const index=match!==null?chosenEvent(toYear(value)):undefined;
 if(t!==value||index!==undefined&&eventIdx!==index)seek(value,'drag',index);
}
scrubber.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 e.preventDefault();scrubber.focus({preventScroll:true});scrubber.setPointerCapture(e.pointerId);
 pause();clearTip();$('hoverDate').hidden=true;
 timeDrag={id:e.pointerId,start:e.clientX,moved:false};
 scrubTime(e.clientX);
};
scrubber.onpointerup=scrubber.onpointercancel=scrubber.onlostpointercapture=e=>{
 if(timeDrag?.id!==e.pointerId)return;
 if(e.type==='pointerup')scrubTime(e.clientX);
 timeDrag=null;
};
function nearestStop(x){
 let min=7,value=null;
 for(const b of $('stops').children){
  const r=b.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-x);
  if(d<min){min=d;value=+b.dataset.t}
 }
 return value;
}
scrubber.onpointermove=e=>{
 if(timeDrag?.id===e.pointerId){scrubTime(e.clientX);return}
 if(e.buttons||e.pointerType!=='mouse')return;
 const {value,match,cursor,width}=timelinePoint(e.clientX,true);
 const hover=$('hoverDate');hover.hidden=Math.abs(cursor-t/maxTime*width)<($('yearStories').hidden?85:165);
 const display=toYear(value);
 hover.textContent=yearName(display)+(match!==null?' · '+events[chosenEvent(display)][1]:'');
 const margin=hover.offsetWidth/2;
 hover.style.left=clamp(cursor,margin,width-margin)+'px';
};
scrubber.onpointerleave=()=>$('hoverDate').hidden=true;
function openDialog(id){
 pause(id==='storyMenu');
 if(id!=='districtList')clearTip();
 labelsInView();layerMenu(false);$(id).showModal();
}
// Share the reading position without copying unrelated URL parameters.
function positionLink(){
 const url=new URL(location.href);
 url.search='';url.hash='';
 if(scene){
  url.searchParams.set('episode',geoData.stories.indexOf(scene.story)+1);
  url.searchParams.set('event',scene.story.ids[scene.index]);
 }else{
  url.searchParams.set('year',year);
  if(chosenEvent(year)!==eventIdx)url.searchParams.set('event',events[eventIdx][10]);
  if(views[chosenView])url.searchParams.set('view',chosenView);
 }
 if(reading)url.searchParams.set('read',1);
 return url.href;
}
let noticeTimer;
function notice(message){
 $('mapNotice').textContent=message;
 clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>{$('mapNotice').textContent=''},1800);
}
async function copyAtlasLink(url,success){
 try{
  await navigator.clipboard.writeText(url);
 }catch{
  // Embedded players may not grant clipboard access.
  $('shareURL').value=url;openDialog('shareDialog');$('shareURL').select();
  return;
 }
 success();
}
$('copyLink').onclick=()=>copyAtlasLink(positionLink(),()=>notice(scene?'已复制局势事件链接':'已复制年份链接'));
$('date').onclick=()=>{
 $('eraSelect').value=year<0?-1:1;$('wantedYear').value=Math.abs(year);
 $('eraSelect').onchange();openDialog('jump');$('wantedYear').select();
};
$('eraSelect').onchange=()=>$('wantedYear').max=$('eraSelect').value==='1'?1453:753;
$('jumpForm').onsubmit=e=>{e.preventDefault();$('jump').close();go(+$('wantedYear').value*+$('eraSelect').value)};
$('openAbout').onclick=()=>openDialog('about');
for(const btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
for(const dialog of document.querySelectorAll('dialog')){
 dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const b=dialog.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
 };
 for(const a of dialog.querySelectorAll('a')){a.target='_blank';a.rel='noopener noreferrer'}
}
function layerMenu(show){$('layers').hidden=!show;$('openLayers').setAttribute('aria-expanded',show)}
$('openLayers').onclick=()=>layerMenu($('layers').hidden);
$('closeLayers').onclick=()=>layerMenu(false);
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#layers,#openLayers'))layerMenu(false);
 if(selection&&!e.target.closest('#tip,#places,#districtKey,#districtList')){clearTip();labelsInView()}
});
for(const input of $('layers').querySelectorAll('input[type=checkbox]'))input.onchange=()=>{
 clearTip();
 if(input.id==='follow'){setFollow(input.checked);if(input.checked)moveTo(automatic());return}
 if(input.id==='territory')$('showDistricts').disabled=!input.checked;
 if(['territory','showDistricts','showPowers'].includes(input.id))administration.update(datedEvent()?.[12]??annual(year));
 if(input.id==='showPowers')$('showPeoples').disabled=!input.checked;
 if(input.id==='showForces'||input.id==='keepTrails'){
  $('keepTrails').disabled=!$('showForces').checked;
  marches.sync();
 }
 drawLegend();
 if((input.id==='showPowers'||input.id==='showForces'&&scene)&&$('follow').checked)moveTo(automatic());
 else{drawBoundaries(performance.now());labelsInView()}
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()
};
document.onfullscreenchange=()=>{
 const full=!!document.fullscreenElement,b=$('full');b.innerHTML=icon(full?'exit':'full');b.title=full?'退出全屏':'全屏';b.setAttribute('aria-label',b.title);
};
document.onkeydown=e=>{
 if(!isReady||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;
 if(e.key==='Escape'){clearTip();layerMenu(false);labelsInView();return}
 if(e.target.matches('select,input:not(#scrub):not(#episodeScrub)'))return;
 if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();playButton.click();return}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();nudge((e.key==='ArrowRight'?1:-1)*(e.shiftKey?10:1))}
 if(e.key==='Home'||e.key==='End'){
  e.preventDefault();
  if(scene)situations.jump(e.key==='Home'?0:scene.story.entries.length-1);
  else go(e.key==='Home'?-753:1453);
 }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing||$('storyMenu').open)pause();soundtrack.stopPreview()}});
function resize(){

 W=map.clientWidth;H=map.clientHeight;
 if(!W||!H)return;
 dpr=Math.min(window.devicePixelRatio||1,2);
 for(const c of [terrain,border,marches.context,trails.context,labels]){c.canvas.width=Math.round(W*dpr);c.canvas.height=Math.round(H*dpr)}
 const mode=portrait()?'stack':small()||H<395?'fold':'float';
 if(mode!==layout){layout=mode;fold(mode==='fold')}
 if(!$('follow').checked)view=chosenView?regionalView():constrain(view);
 showTimeline();seek(t,'initial');
 if(!$('follow').checked)drawTerrain();
 $('load').hidden=true;isReady=true;
}
relief.decode().then(()=>{
 const query=new URLSearchParams(location.search);
 if(query.get('read')==='1')setReading(true);
 const firstYear=Number(query.get('year')),preset=query.get('view');
 if(Number.isInteger(firstYear)&&firstYear!==0&&firstYear>=-753&&firstYear<=1453)t=toTime(firstYear);
 if(Object.hasOwn(views,preset))setFollow(false,preset);
 buildCatalog();resize();
 const story=geoData.stories[Number(query.get('episode'))-1];
 const event=Number(query.get('event')??1);
 const index=story?story.ids.indexOf(event):events.findIndex(entry=>entry[10]===event);
 if(story?.entries[index]){
  const force=story.forces.filter(r=>r.index===index)[Number(query.get('force'))-1];
  if(force){situations.showForce(story,force);roster.open(story,force)}
  else{
   situations.openEvent(story,index);
   if(query.get('compare')==='1')trails.openComparison();
  }
 }
 else if(query.has('event')&&events[index]?.[0]===firstYear)seek(t,'initial',index);
 if(year===1453)playState(false);
 new ResizeObserver(resize).observe($('field'));
 new ResizeObserver(()=>{if(isReady)labelsInView()}).observe($('lyrics'));
 // The map works on the embedded overview while the detailed terrain streams in.
 const detail=new Image();detail.fetchPriority='low';
 detail.onload=()=>{relief=detail;if(isReady){drawTerrain();roster.redraw();trails.redraw()}};
 detail.src='./terrain.webp';}).catch(err=>{
 $('load').hidden=false;$('load').textContent='地图加载失败，请用新版浏览器重新打开。';console.error(err)
});
