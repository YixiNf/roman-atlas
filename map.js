const {events,cities,regions,borders}=geoData;
const featuredCities=cities.flatMap((city,i)=>city[6]?[i]:[]);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const toTime=y=>y<0?y+753:y+752;
const toYear=t=>t<753?Math.floor(t)-753:Math.floor(t)-752;
// At 1×, advance half a second on the original score timeline per real second.
const timelineRate=()=>Number($('speed').value)*.5;
let reading=false,watchingTransition=false;
// Lengthen short gaps without changing the historical dates or song cues.
// Each row maps between the original playhead and the reading clock. Using
// the inverse on playback keeps the same place when the reader switches.
function readingClock(entries,times,duration,unit=1){
 const spans=[];
 for(const [i,entry] of entries.entries()){
  const at=times[i],prior=spans.at(-1);
  if(at>=duration)break;
  if(prior&&prior.at===at){
   prior.budget+=unit*(2+(entry[7]||entry[1]).length/5);
   continue;
  }
  const words=entry[1].length+entry[2].length;
  const intro=i===0&&unit===1?2:0;
  spans.push({at,budget:unit*(clamp(2+words/6,8,12)+intro)});
 }
 let total=0;
 for(const [i,span] of spans.entries()){
  const gap=(spans[i+1]?.at??duration)-span.at;
  const length=Math.max(gap,span.budget);
  span.start=total;span.ratio=length/gap;total+=length;
 }
 function forward(at){
  if(at>=duration)return total;
  const span=spans.findLast(s=>s.at<=at);
  return span?span.start+(at-span.at)*span.ratio:at;
 }
 function inverse(time){
  if(time>=total)return duration;
  const span=spans.findLast(s=>s.start<=time);
  return span?span.at+(time-span.start)/span.ratio:time;
 }
 return {forward,inverse,total};
}
const yearName=y=>(y<0?'前 ':'')+Math.abs(y)+' 年';
const rangeName=(a,b)=>a===b?yearName(a):yearName(a).replace(' 年','')+' – '+yearName(b);
const palette={
 r:['#bb4032','#8b3024','罗马'],w:['#bb4032','#8b3024','西罗马'],e:['#875294','#532f6c','东罗马'],
 n:['#875294','#532f6c','尼西亚'],t:['#3b61ac','#203f72','特拉比松'],i:['#c3882e','#885417','伊庇鲁斯']
};
function polity(y){
 return y<-509?'罗马王政':y<-27?'罗马共和国':y<395?'罗马帝国':y<476?'东西分治':y<1204?'东罗马帝国':y<1261?'继承政权':y<1453?'东罗马帝国':'东罗马覆亡';
}
// Half-open intervals. A scene has its own slot within the displayed
// year. The chronicle uses the completed year, including all its events.
const annual=y=>y*100+99;
const recordsFor=(y,at=annual(y))=>borders.filter(([a,b])=>a<=at&&at<b);
const paths=new Map();
function shapeOf(record){
 if(!paths.has(record))paths.set(record,new Path2D(record[4]));
 return paths.get(record);
}
const largest=recordsFor(117)[0];
const map=$('places'), terrain=$('terrain').getContext('2d',{alpha:false}), border=$('political').getContext('2d'), labels=map.getContext('2d');
let relief=new Image();
relief.src='data:image/webp;base64,'+geoData.terrain;
const grid=new Path2D();
for(const line of geoData.graticule){
 grid.moveTo(...line[0]);for(const pt of line)grid.lineTo(...pt);
}
let W=0,H=0,dpr=1,view,camAnim=0,hitCities=[],selection=null,active=[],changedAt=-Infinity,fadeFrame=0;
let t=0,year=toYear(t),playing=false,eventIdx=0,scene=null;
function datedEvent(){
 const entry=scene?.story.entries[scene.index];
 return entry?.[0]===year?entry:null;
}
function mapDate(y=year,when=scene?.when){
 return yearName(y)+(when?' '+when:'');
}
// The court changes with the local handover, not on 1 January.
function courtYear(){
 if(year===476&&active.some(r=>r[2]==='w')||
    year===1204&&active.some(r=>r[2]==='e')||
    year===1261&&active.some(r=>r[2]==='t')||
    year===1453&&active.length)return year-1;
 return year;
}
const portrait=()=>matchMedia("(max-width:1100px) and (min-height:556px) and (orientation:portrait)").matches;
const small=()=>W<=760||innerHeight<=555;
// This camera path changes scale without interpolating any political geometry.
const shots=[
 [-753,-452,-222,440,350],[-505,-462,-219,555,440],[-385,-456,-215,775,560],[-338,-420,-205,920,650],
 [-290,-305,-135,1320,1060],[-224,-260,-140,1840,1360],[-210,-910,-90,2950,1580],
 [-198,-990,-70,3210,1650],[-150,-625,40,4150,2120],[-92,-330,120,4980,2590],
 [-45,-100,0,5340,3450],[30,50,-10,5530,3780],[99,185,-15,5750,3960],[135,185,-15,5750,3960],
 [188,60,-20,5500,3930],[462,60,-20,5500,3930],[502,738,467,3410,3000],
 [525,595,467,3940,2980],[555,0,438,5230,2980],[610,0,438,5230,2980],
 [656,575,125,3520,2080],[876,710,5,3250,1760],[1025,835,-10,3040,1660],
 [1117,850,-10,2780,1590],[1204,1020,-15,2510,1440],[1250,1020,-15,2510,1440],
 [1280,732,0,1860,1190],[1350,675,0,1680,1160],[1415,625,0,1320,1070],[1453,625,0,1230,1040]
].map(([y,...v])=>[toTime(y),...v]);
function automatic(){
 if(scene)return situations.camera();
 const next=shots.findIndex(p=>p[0]>=t),a=shots[Math.max(0,next-1)],b=shots[next];
 let mix=a===b?0:(t-a[0])/(b[0]-a[0]);mix=mix*mix*(3-2*mix);
 let [x,y,w,h]=a.slice(1).map((v,i)=>v+(b[i+1]-v)*mix);
 if($('showPowers').checked){
  // Leave room for the neighbours, especially when Rome is a single city.
  const early=clamp((-year-270)/185,0,1);
  x+=early*370;
  y+=early*175;
  w=Math.max(w*1.15,1450+early*1220);
  h=Math.max(h*1.15,1120+early*720);
  // Keep Epirus and the southern Black Sea coast in the main frame as
  // the empire contracts. Episode close-ups have their own camera.
  if(year>=1261){
   w=Math.max(w,2110);
   x=Math.max(x,1930-w/2);
  }
 }
 const overlay=!portrait()&&W>540&&!$('story').classList.contains('compact');
 const side=overlay?Math.min(W*(small() ? .44 : .27),$('story').offsetWidth+22):0;
 const scale=Math.min((W-side*.88-(small()?12:40))/w,(H-(small()?30:18))/h);
 const s=scale;
 // Keep the focal point below the row of view buttons on short phones.
 const inset=portrait()?clamp((250-H)*.28,0,18):0;
 return constrain({x:x-side*.42/s,y:y-inset/s,s});
}
function constrain(v){
 const s=clamp(v.s,Math.max(W/11600,H/6800),3.6),dx=Math.max(0,5800-W/(2*s)),dy=Math.max(0,3400-H/(2*s));
 return {x:clamp(v.x,-dx,dx),y:clamp(v.y,-dy,dy),s};
}
function point(x,y){return [(x-view.x)*view.s+W/2,(y-view.y)*view.s+H/2]}
function earth(ctx){
 ctx.setTransform(dpr*view.s,0,0,dpr*view.s,dpr*(W/2-view.x*view.s),dpr*(H/2-view.y*view.s));
}
function clear(ctx){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)}
function drawTerrain(){
 earth(terrain);
 terrain.imageSmoothingQuality='low';
 terrain.drawImage(relief,-5800,-3400,11600,6800);
 terrain.lineWidth=.75/view.s;
 terrain.strokeStyle='rgba(84,75,50,.115)';terrain.stroke(grid);
 const limit=(small()?51:97)/view.s;
 const km=[2000,1000,500,250,200,100,50,25,20,10,5,1].find(k=>k<=limit);
 $('scale').firstElementChild.textContent=km+' km';
 $('scale').lastElementChild.style.width=(km*view.s)+'px';
}
function drawBoundaries(now){
 clear(border);earth(border);
 // Only the new outlines settle in. Keeping the old owner painted for a
 // crossfade can outlast a whole year at the higher playback speeds.
 const f=clamp((now-changedAt)/Math.min(190,190/timelineRate()),0,1);
 if($('territory').checked){
  for(const r of active){
   const [color,line]=palette[r[2]],path=shapeOf(r);
   border.fillStyle=color;
   border.globalAlpha=.72;
   border.fill(path,'evenodd');
   administration.paint(r);
   border.lineJoin='round';
   border.globalAlpha=.86;
   border.lineWidth=(2.4+1.5*(1-f))/view.s;border.strokeStyle='#ffe2b8';border.stroke(path);
   border.lineWidth=1.28/view.s;border.strokeStyle=line;border.stroke(path);
  }
 }
 border.globalAlpha=1;
 if($('peak').checked&&year!==117){
  border.strokeStyle='#782b14';border.lineWidth=1.6/view.s;border.setLineDash([5/view.s,4/view.s]);border.stroke(shapeOf(largest));border.setLineDash([]);
 }
 neighbours.draw();
 peoples.shade();
 if(f<1&&!fadeFrame){
  fadeFrame=requestAnimationFrame(time=>{fadeFrame=0;drawBoundaries(time)});
 }
}
function cityName(i){
 if(i===1&&year<330)return '拜占庭';
 if(i===5&&year<410)return '伦迪尼乌姆';
 if(i===14)return '塞萨洛尼基';
 return cities[i][0];
}
function centerIndex(){
 if(courtYear()===1453)return -1;
 if(courtYear()>=1204&&courtYear()<1261)return 10;
 if(year>=330)return 1;
 return 0;
}
function cityVisible(i){
 if(year<cities[i][4]||year>=(cities[i][5]??Infinity))return false;
 if(i===2&&((year>=-146&&year<-29)||year>=698))return false;
 if(i===25&&year>=-396||i===26&&year>850||i===23&&year>700||i===27&&year>=700)return false;
 if(i===9&&year<285&&view.s<.29)return false;
 return true;
}
function labelLeader(x,y,tx,ty,w,h,color){
 labels.save();labels.beginPath();labels.moveTo(x,y);
 labels.lineTo(clamp(x,tx-w/2+3,tx+w/2-3),clamp(y,ty-h/2+3,ty+h/2-3));
 labels.globalCompositeOperation='destination-over';
 labels.lineWidth=1;labels.strokeStyle=color;labels.stroke();
 labels.lineWidth=2.6;labels.strokeStyle='#fff5df';labels.stroke();labels.restore();
}
function labelsInView(){
 clear(labels);
 administration.highlight();
 peoples.draw();
 const blocked=[],reserve=(x,y,w,h)=>blocked.push([x,y,x+w,y+h]);
 const can=(x,y,w,h)=>x>7&&y>8&&x+w<W-7&&y+h<H-5&&!blocked.some(([a,b,c,d])=>x<c&&x+w>a&&y<d&&y+h>b);
 for(const id of ['story','legend','maptools','compass','scale','lyrics','views']){
  const el=$(id);
  if(portrait()&&(id==='story'||id==='legend'))continue;
  reserve(el.offsetLeft-4,el.offsetTop-4,el.offsetWidth+8,el.offsetHeight+8);
 }
 const overlays=blocked.slice();
 const visible=(x,y)=>!overlays.some(([a,b,c,d])=>x>a&&x<c&&y>b&&y<d);
 const pins=marches.pins(),corridor=marches.corridor();
 marches.place(can,reserve);
 marches.names(can,reserve,pins,corridor);
 callouts.place(can,reserve,pins,corridor);
 for(const [x,y] of corridor)reserve(x-3,y-3,6,6);
 if(selection?.record&&!selection.district){
  labels.save();earth(labels);
  labels.lineWidth=2/view.s;labels.strokeStyle='#fff4cd';labels.stroke(shapeOf(selection.record));
  labels.restore();
 }
 const text=(name,x,y,ink,halo,weight,angle=0)=>{
  labels.save();labels.translate(x,y);labels.rotate(angle*Math.PI/180);labels.textAlign='center';labels.textBaseline='middle';labels.lineJoin='round';
  labels.strokeStyle=halo;labels.lineWidth=weight;labels.strokeText(name,0,0);labels.fillStyle=ink;labels.fillText(name,0,0);labels.restore();
 };
 const s=view.s,fs=small()?12:W>=1320?14:13;
 // On narrow maps a single town can use up the entire space available
 // for a successor state or a court without a recorded border.
 const compactEast=small()&&chosenView==='rome'&&courtYear()>=1204;
 const center=centerIndex(),order=[center,0,1,2,3,4,7,5,8,9,6,11,29,10,13,14,16,20,12,18,15,17,19,21,22,23,24,25,26,27];
 const shown=new Set();
 hitCities=[];
 function showCity(i){
  if(i<0||shown.has(i)||!cityVisible(i))return;
  shown.add(i);
  const cap=i===center,city=cities[i],name=cityName(i);
  if(!cap&&!city[6]&&![0,1,2,3,4,7,29].includes(i)){
   if(i>10&&i!==11&&i!==13&&s<.245)return;
   if(i>18&&s<.45)return;
   if(s<.13&&i>8)return;
   if(s<.1&&i>5)return;
  }
  const [x,y]=point(city[1],city[2]),r=cap?9:3.4;
  const shared=!can(x-r,y-r,r*2,r*2);
  if(shared){
   // An event or a march at the exact city site can share its point.
   // Keep the name clickable beside that point without painting a second dot.
   if(!city[6]||x<10||y<10||x>W-10||y>H-10||!visible(x,y))return;
  }
  const size=cap?fs+4:fs;
  labels.font=(cap?'bold ':'600 ')+size+'px "Songti SC","Noto Serif CJK SC",serif';
  let w=labels.measureText(name).width,h=size+2,dx=w/2+r+5,dy=h/2+r+4;
  if(shared||selection?.title===name){dx+=11;dy+=11}
  let positions=[[dx,0],[-dx,0],[0,-dy],[0,dy]];
  if(shared)positions.push([dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy],[dx+26,0],[-dx-26,0],
   [-dx/2,dy+5],[dx/2,dy+5],[-dx/2,-dy-5],[dx/2,-dy-5],[0,-dy-22],[0,dy+22]);
  if(i===2||i===8||i===3||i===5)positions=[[-dx,0],[0,dy],[dx,0],[0,-dy]];
  if(i===0||i===1)positions=[[dx,0],[0,-dy],[0,dy],[-dx,0]];
  const fit=positions.find(([a,b])=>can(x+a-w/2-3,y+b-h/2-2,w+6,h+4));
  if(!fit)return;
  const tx=x+fit[0],ty=y+fit[1];
  reserve(tx-w/2-5,ty-h/2-4,w+10,h+8);reserve(x-r-3,y-r-3,2*r+6,2*r+6);
  const dark=cap?'#5b160d':'#38281d';
  if(shared)labelLeader(x,y,tx,ty,w,h,dark);
  text(name,tx,ty+1,dark,'#fff3dcdc',cap?3.8:3);
  hitCities.push({i,x,y,tx,ty,w,h});
  if(shared)return;
  labels.beginPath();labels.arc(x,y,r,0,Math.PI*2);
  labels.fillStyle=cap?(courtYear()>=395?palette.e[1]:'#802820'):'#443022';labels.fill();
  labels.lineWidth=cap?1.6:1.4;labels.strokeStyle='#ffefd3';labels.stroke();
  if(cap){
   labels.beginPath();
   for(let n=0;n<10;n++){
    const angle=Math.PI*(n/5-.5),radius=n%2?2.9:6.8;
    labels.lineTo(x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
   }
   labels.fillStyle='#ffdf98';labels.fill();
  }
 }
 // Keep the featured city readable when an army leaves or arrives there.
 if($('cities').checked)for(const i of featuredCities)showCity(i);
 if(compactEast){
  peoples.names(can,reserve);
  neighbours.names(can,reserve,text,'successors');
 }
 trails.paint();
 trails.captions(can,reserve);
 if($('cities').checked)for(const i of order)showCity(i);
 if(!compactEast)peoples.names(can,reserve);
 neighbours.names(can,reserve,text,compactEast?'others':'all');
 administration.names(can,reserve,text);
 if($('labels').checked)for(const [name,px,py,angle,kind] of regions){
  if(kind===1&&s<.44||kind===4&&s<.32||kind===5&&s<.56||kind===2&&s<.124||kind===3&&s<.14)continue;
  const [x,y]=point(px,py);
  if(x<0||x>W||y<0||y>H)continue;
  if(kind>=2&&administration.replacesRegion(name,x,y))continue;
  const sea=kind<2,size=sea&&kind===0?(small()?15:19):kind===1?14:kind===3?17:kind===2?(s<.19?14:16):14;
  labels.font=(sea?'500 ':'600 ')+size+'px "Songti SC","Noto Serif CJK SC",serif';
  const spaced=[...name].join(sea&&kind===0?'    ':'  '),width=labels.measureText(spaced).width+8;
  const theta=Math.abs(angle)*Math.PI/180;
  const w=width*Math.cos(theta)+size*Math.sin(theta),h=width*Math.sin(theta)+(size+1)*Math.cos(theta);
  if(!can(x-w/2,y-h/2,w,h))continue;
  reserve(x-w/2-4,y-h/2-4,w+8,h+8);
  text(spaced,x,y,sea?'#234f59':'rgba(67,42,23,.86)',sea?'#c1dbd277':'#f8eac685',2,angle);
 }
 if(selection?.title)drawTip();
}
function drawTip(){
 const {pos,title,url,detail}=selection,[x,y]=point(...pos),el=$('tip');
 if(x<0||x>W||y<0||y>H){el.hidden=true;return}
 labels.beginPath();labels.arc(x,y,14,0,Math.PI*2);labels.strokeStyle='#fff8e2';labels.lineWidth=4;labels.stroke();labels.lineWidth=2;labels.strokeStyle='#812018';labels.stroke();
 el.hidden=false;el.innerHTML='<strong>'+title+'</strong><a rel="noopener noreferrer" target="_blank" href="'+url+'">'+detail+' ↗</a>';
 if(selection.description){
  const desc=document.createElement('div');
  desc.textContent=selection.description;
  el.lastElementChild.before(desc);
 }
 if(selection.period){
  const dot=document.createElement('b'),period=document.createElement('div');
  dot.style.background=selection.color;el.firstElementChild.prepend(dot);
  if(selection.relation){
   const relation=document.createElement('div');
   relation.className='relation';relation.textContent=selection.relation;
   el.lastElementChild.before(relation);
  }
  period.className='powerPeriod';period.textContent=(selection.record?'本期疆域':'图示时段')+'　'+selection.period;
  el.lastElementChild.before(period);
 }
 const pad=el.offsetWidth/2+8;
 el.style.left=clamp(x,pad,W-pad)+'px';el.style.top=clamp(y,el.offsetHeight+21,H-4)+'px';
}
function clearTip(){selection=null;administration.hover();$('tip').hidden=true}
function hit(x,y){return hitCities.find(p=>Math.hypot(x-p.x,y-p.y)<12||Math.abs(x-p.tx)<p.w/2+4&&Math.abs(y-p.ty)<p.h/2+4)}
function displayMap(){
 drawTerrain();drawBoundaries(performance.now());labelsInView();
}
function moveTo(target,animate=true,duration=450){
 cancelAnimationFrame(camAnim);camAnim=0;
 if(!animate||!view||reduceMotion){view=target;displayMap();return}
 const from=view,then=performance.now();
 const distance=Math.hypot(from.x-target.x,from.y-target.y);
 const lift=scene?Math.min(1.8,distance*Math.min(from.s,target.s)/W*.7):0;
 function step(now){
  const u=clamp((now-then)/duration,0,1),v=u*u*(3-2*u);
  const s=from.s*Math.pow(target.s/from.s,v)/(1+lift*4*v*(1-v));
  view=constrain({x:from.x*(1-v)+target.x*v,y:from.y*(1-v)+target.y*v,s});
  displayMap();
  camAnim=u<1?requestAnimationFrame(step):0;
 }
 // Paint the new political layer with its caption, before the camera pans.
 step(then);
}
function setFollow(on,key=on?'rome':''){
 if(scene&&key&&key!=='rome')situations.leave();
 chosenView=key;
 for(const btn of $('views').children)btn.setAttribute('aria-pressed',btn.dataset.view===key);
 $('follow').checked=on;$('recenter').setAttribute('aria-pressed',on);
 showYearStories();
}
function manual(v,animate=false){setFollow(false);moveTo(constrain(v),animate)}
function zoom(f,x=W/2,y=H/2,animate=false){
 const s=constrain({...view,s:view.s*f}).s;
 manual({x:view.x+(x-W/2)*(1/view.s-1/s),y:view.y+(y-H/2)*(1/view.s-1/s),s},animate);
}
const pointers=new Map();
const pos=e=>{const box=map.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]};
let anchor=null,moved=false;
function resetAnchor(){
 if(!pointers.size){anchor=null;return}
 const [a,b=a]=pointers.values();
 anchor={...view,cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2,dist:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
}
map.onpointerdown=e=>{
 if(e.button!==0)return;
 map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,pos(e));
 moved=pointers.size>1;resetAnchor();
};
map.onpointermove=e=>{
 const [x,y]=pos(e);
 if(!pointers.has(e.pointerId)){
  const city=hit(x,y),other=!city&&(peoples.hit(x,y)||trails.hit(x,y));
  const power=!city&&!other&&neighbours.hit(x,y);
  let district;
  if(e.pointerType==='mouse'&&!playing&&!selection&&!camAnim&&!pointers.size&&!other){
   if(city)district=administration.city(...point(...cities[city.i].slice(1,3)));
   else district=power?administration.client(power):administration.hit(x,y,true);
  }
  map.style.cursor=city||other||power||district||administration.ownerAt(x,y)?'pointer':'grab';
  if(administration.hover(district))labelsInView();
  return;
 }
 pointers.set(e.pointerId,[x,y]);
 if(!moved&&Math.hypot(x-anchor.cx,y-anchor.cy)<4)return;
 moved=true;clearTip();map.style.cursor='grabbing';
 const [a,b=a]=pointers.values();
 const dist=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));
 const s=constrain({...view,s:anchor.s*dist/anchor.dist}).s;
 manual({x:anchor.x+(anchor.cx-W/2)/anchor.s-((a[0]+b[0]-W)/2)/s,y:anchor.y+(anchor.cy-H/2)/anchor.s-((a[1]+b[1]-H)/2)/s,s});
};
map.onpointerleave=()=>{if(administration.hover())labelsInView()};
map.onpointerup=map.onpointercancel=e=>{
 pointers.delete(e.pointerId);resetAnchor();map.style.cursor='grab';
 if(e.type==='pointercancel'||moved)return;
 const [x,y]=pos(e),p=hit(x,y),group=peoples.hit(x,y),trail=trails.hit(x,y);clearTip();
 if(p){
  pause();const item=cities[p.i];
  const coords=item.slice(1,3),centre=point(...coords);
  selection={pos:coords,title:cityName(p.i),url:item[3],description:item[6],detail:'查看古地名记录',
             district:administration.city(...centre)};
 }else if(group){
  peoples.select(group);
 }else if(trail){
  roster.open(scene.story,trail);return;
 }else{
  const r=neighbours.hit(x,y);
  if(r)neighbours.select(r,x,y);
  else{
   const district=administration.hit(x,y);
   if(district)administration.select(district);
  }
 }
 labelsInView();
};
map.onwheel=e=>{e.preventDefault();clearTip();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.0025),...pos(e))};
map.ondblclick=e=>{clearTip();zoom(1.65,...pos(e),true)};
$('zoomIn').onclick=()=>{clearTip();zoom(1.45,W/2,H/2,true)};
$('zoomOut').onclick=()=>{clearTip();zoom(1/1.45,W/2,H/2,true)};
$('recenter').onclick=()=>{clearTip();setFollow(true);moveTo(automatic())};
