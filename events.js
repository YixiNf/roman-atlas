function makeCallouts(events,local=null){
 const root=$('callouts');
 const notes=[],visible=new Set();
 const lastByPower=new Map();
 events.forEach(([date,title,,px,py,,place,summary,frame,power],index)=>{
  if(!place)return;
  // Measure each reading window in playback seconds. A delayed border
  // change extends the same note instead of triggering it a second time.
  const start=local?local.times[index]:soundtrack.seconds(toTime(date));
  const change=frame?soundtrack.seconds(toTime(frame)):start;
  const until=local?.times[index+1]??local?.duration;
  const end=local?until+2.7:Math.max(start+3+summary.length*.1,change+3);
  const button=document.createElement('button');
  const polity=power==null?null:geoData.powerNames[power];
  const caption=polity?.[0]??place;
  const color=polity?.[1]??(date>=476?'#563453':'#792f23');
  button.className='eventBubble'+(date>=476&&!polity?' east':'');
  if(polity)button.style.setProperty('--wine',color);
  const stamp=yearName(date)+(local?events[index][10]:'');
  button.title='回到'+stamp+' · '+title;
  button.setAttribute('aria-label',caption+' '+stamp+' '+summary);
  button.innerHTML='<span><b></b><time></time>'+icon('right')+'</span><strong></strong>';
  button.querySelector('b').textContent=caption;
  button.querySelector('time').textContent=stamp;
  button.querySelector('strong').textContent=summary;
  button.onclick=()=>local?situations.jump(index):readEvent(index);
  const note={button,index,date,px,py,start,color,baseEnd:end,minEnd:local?until:Math.max(start+1.25,change+.55),
   inView:false,end:start,opacity:1,slot:-1};
  // A linked successor at the same site supersedes the earlier account.
  if(power!=null){
   const key=[power,px,py].join('/');
   const earlier=lastByPower.get(key);
   if(earlier)earlier.until=start;
   lastByPower.set(key,note);
  }
  notes.push(note);
 });
 // A tight zoom may hide the other events in a burst. Keep a historical
 // limit as well, so zooming in cannot revive decades-old news.
 for(const [i,note] of notes.entries()){
  if(local){
   const next=notes[i+1];
   note.deadline=next&&Math.hypot(next.px-note.px,next.py-note.py)<50?next.start:note.baseEnd;
   continue;
  }
  const limit=toTime(note.date)+20;
  if(i+2<notes.length&&toTime(notes[i+2].date)<=limit){
   note.deadline=Math.max(note.minEnd,soundtrack.seconds(limit));
  }else note.deadline=note.baseEnd;
  if(note.until!==undefined)note.deadline=Math.min(note.deadline,note.until);
 }
 // Replay arrivals for this viewport in chronological order. A busier
 // screen shortens only the remaining time, never reviving an expired note.
 function schedule(){
  let live=[];
  for(const note of notes){
   if(!note.inView){note.end=note.start;continue}
   const at=note.start;
   live=live.filter(item=>item.end>at&&item.deadline>at);
   note.end=note.baseEnd;
   note.rate=1;
   live.push(note);
   const rate=Math.min(3.4,1+.7*(live.length-1));
   for(const item of live){
    if(rate<=item.rate)continue;
    item.end=Math.max(item.minEnd,at+(item.end-at)*item.rate/rate);
    item.rate=rate;
   }
  }
  for(const note of notes)note.end=Math.min(note.end,note.deadline);
 }
 function update(){
  const now=local?scene.elapsed:soundtrack.seconds(t);
  let changed=false;
  for(const note of notes){
   const {button,start,end}=note;
   if(now<start||now>=end){
    if(visible.delete(note)){
     button.remove();
     note.slot=-1;
     changed=true;
    }
    continue;
   }
   if(!visible.has(note)){
    visible.add(note);
    root.append(button);
    changed=true;
   }
   const opacity=reduceMotion?1:Math.min(1,(end-now)/Math.min(.45,(end-start)*.2));
   if(note.opacity!==opacity){
    note.opacity=opacity;
    button.style.opacity=opacity;
    changed=true;
   }
  }
  return changed;
 }
 function position(note,x,y,points,pins,can,placed,radius){
  const w=note.button.offsetWidth,h=note.button.offsetHeight;
  const gap=small()?radius+9:32;
  const left=clamp(x-w/2,10,W-w-10);
  const side=clamp(y-h/2,10,H-h-10),right=x+gap,west=x-gap-w;
  const positions=[[left,y-gap-h],[left,y+gap],[right,side],[west,side]];
  for(const a of [x-w+15,x-15,right,west])positions.push([a,y-gap-h],[a,y+gap]);
  for(const offset of [h+9,2*(h+9),3*(h+9)]){
   for(const a of [left,west,right,west-offset,right+offset]){
    const ax=clamp(a,10,W-w-10);
    positions.push([ax,Math.max(10,side-offset)],[ax,Math.min(H-h-10,side+offset)]);
   }
  }
  const fits=([a,b])=>can(a,b,w,h)&&!points.some(([px,py])=>
   px>a-radius-4&&px<a+w+radius+4&&py>b-radius-4&&py<b+h+radius+4);
  // Prefer a clear line to the anchor, especially for nearby events.
  const clearPath=([a,b])=>{
   const dx=clamp(x,a+6,a+w-6)-x,dy=clamp(y,b+2,b+h-2)-y;
   const length=Math.hypot(dx,dy);
   for(let d=12;d<length;d+=8){
    const px=x+dx*d/length,py=y+dy*d/length;
    if(placed.some(([l,t,r,b])=>px>l&&px<r&&py>t&&py<b))return false;
   }
   return true;
  };
  const avoidsPins=([a,b])=>!pins.some(([px,py,pad=10])=>px>a-pad&&px<a+w+pad&&py>b-pad&&py<b+h+pad);
  if(!camAnim&&note.slot>=0&&fits(positions[note.slot])&&avoidsPins(positions[note.slot])&&clearPath(positions[note.slot]))return positions[note.slot];
  note.slot=positions.findIndex(p=>fits(p)&&avoidsPins(p)&&clearPath(p));
  if(note.slot<0)note.slot=positions.findIndex(p=>fits(p)&&clearPath(p));
  if(note.slot<0)note.slot=positions.findIndex(fits);
  if(note.slot>=0||!note.button.classList.contains('stamp'))return positions[note.slot];
  // On very short screens a free gap can fall between the usual slots.
  let best,distance=Infinity;
  for(let a=Math.max(9,left-160);a<W-w-7&&a<=left+160;a+=8){
   for(let b=Math.max(9,side-160);b<H-h-5&&b<=side+160;b+=6){
    const d=(a-left)**2+(b-side)**2;
    if(d<distance&&fits([a,b])){best=[a,b];distance=d}
   }
  }
  return best;
 }
 function place(can,reserve){
  let changed=false;
  for(const note of notes){
   const [x,y]=point(note.px,note.py);
   const inView=x>=0&&y>=0&&x<=W&&y<=H;
   if(note.inView!==inView){note.inView=inView;changed=true}
  }
  if(changed){schedule();update()}
  const enabled=visible.size&&$('showEvents').checked&&!selection;
  root.hidden=!enabled;
  if(!enabled)return;
  const order=[...visible];
  const crowded=(small()&&order.length>=4)||(chosenView==='all'&&order.length>1);
  if(local||!playing||crowded)order.sort((a,b)=>(b.index===eventIdx)-(a.index===eventIdx));
  const points=order.map(({px,py})=>point(px,py));
  const pins=peoples.locations().concat(neighbours.locations());
  const center=centerIndex();
  if($('cities').checked&&center>=0)points.push(point(cities[center][1],cities[center][2]));
  const placed=[];
  const radius=crowded?7:11;
  const pad=crowded?4:6;
  for(const [i,note] of order.entries()){
   const {button,index,color,opacity}=note;
   const [x,y]=points[i];
   button.setAttribute('aria-current',String(index===eventIdx));
   // Keep a dated, clickable marker even in a crowded phone viewport.
   let fit;
   const compact=crowded&&(index!==eventIdx||H<220||small()&&chosenView==='all');
   for(let level=compact?1:0;level<=2;level++){
    button.classList.toggle('brief',level>=1);
    button.classList.toggle('stamp',level===2);
    fit=position(note,x,y,points,pins,can,placed,radius);
    if(fit)break;
   }
   button.style.visibility=fit?'visible':'hidden';
   if(!fit)continue;
   const [a,b]=fit,w=button.offsetWidth,h=button.offsetHeight;
   button.style.transform='translate('+Math.round(a)+'px,'+Math.round(b)+'px)';
   reserve(a-pad,b-pad,w+pad*2,h+pad*2);
   placed.push([a,b,a+w,b+h]);
   const endX=clamp(x,a+6,a+w-6),endY=clamp(y,b+2,b+h-2);
   labels.save();
   labels.globalAlpha=opacity;
   labels.beginPath();labels.moveTo(x,y);labels.lineTo(endX,endY);
   labels.lineWidth=3;labels.strokeStyle='#fff3d6';labels.stroke();
   labels.lineWidth=1.5;labels.strokeStyle=color;labels.stroke();
   labels.beginPath();labels.arc(x,y,radius,0,Math.PI*2);
   labels.fillStyle='#fff0d8c9';labels.fill();
   labels.lineWidth=4;labels.strokeStyle='#ffefd4';labels.stroke();
   labels.lineWidth=1.8;labels.strokeStyle=color;labels.stroke();
   labels.beginPath();labels.arc(x,y,radius/2.75,0,Math.PI*2);labels.fillStyle=color;labels.fill();
   labels.restore();
   reserve(x-radius-2,y-radius-2,2*radius+4,2*radius+4);
  }
 }
 return {update,place};
}
let callouts=makeCallouts(events);

function readEvent(index){
 const [date]=events[index];
 if(!portrait())fold(false);
 go(date,index);
}

function buildCatalog(){
 const entries=$('entries'),filter=$('eventSearch'),onlyNotes=$('onlyNotes');
 function list(){
  const query=filter.value.trim().replace(/\s+/g,'');
  const dateQuery=query.match(/^(?:公元)?(前|-)?(\d+)年?$/);
  const fragment=document.createDocumentFragment();
  let start=-1,total=0;
  events.forEach(([y,title,body,,,,place,summary],i)=>{
   if(onlyNotes.checked&&!place)return;
   if(dateQuery){
    const n=Number(dateQuery[2]);
    if(Math.abs(y)!==n||dateQuery[1]&&y>0||query.startsWith('公元')&&!dateQuery[1]&&y<0)return;
   }else if(query&&![title,body,place,summary].some(s=>s?.includes(query)))return;
   const era=currentEra(y);
   if(era!==start){
    const h=document.createElement('h3');h.textContent=eras[era][1];fragment.append(h);start=era;
   }
   const b=document.createElement('button');
   const date=document.createElement('span');date.textContent=yearName(y);
   b.append(date,title);b.id='event'+i;
   if(i===(scene?chosenEvent(year):eventIdx))b.className='now';
   if(place){
    const region=document.createElement('small');
    region.innerHTML=icon('pin');region.append(place);b.append(region);
   }
   b.onclick=()=>{$('catalog').close();setFollow(true);readEvent(i)};
   fragment.append(b);total++;
  });
  $('totalEvents').textContent=total+' 条';
  entries.replaceChildren(fragment);
  if(!total)entries.textContent='没有匹配的事件，请换个关键词。';
  entries.scrollTop=0;
 }
 filter.oninput=list;onlyNotes.onchange=list;
 $('openTimeline').onclick=()=>{
  list();openDialog('catalog');
  $('event'+(scene?chosenEvent(year):eventIdx))?.scrollIntoView({block:'center'});
 };
}
