// The motion is tied to the episode playhead, including when seeking backwards.
// Only named points are sites in the source. Other vertices shape the line.
const marches=(()=>{
 const context=$('forcePaths').getContext('2d'),root=$('forceMarkers'),control=$('openForces');
 const colors={rome:'#8a2c23',east:'#633374',rival:'#155466',ally:'#895312'};
 const inCity=row=>row.year>=1203&&row.path.every(([x,y])=>Math.hypot(x-cities[1][1],y-cities[1][2])<11);
 let marks=[],framed=[];
 function trail(row){
  const lengths=[0];
  const {path}=row;
  for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1];
   lengths.push(lengths[i-1]+Math.hypot(path[i][0]-x,path[i][1]-y));
  }
  return {row,lengths};
 }
 function location(mark){
  const {row,lengths}=mark;
  const fraction=clamp((scene.elapsed-row.start)/(row.end-row.start)/.7,0,1);
  const along=fraction*lengths.at(-1);
  const i=lengths.findLastIndex(d=>d<=along),a=row.path[i],b=row.path[i+1];
  const size=row.path.slice(0,i+1).findLast(pt=>pt[3])?.[3]??row.strength;
  const f=b&&!reduceMotion?(along-lengths[i])/(lengths[i+1]-lengths[i]):0;
  const pos=f?[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]:a;
  return {i,pos:point(...pos),world:pos,size};
 }
 function create(row){
  const button=document.createElement('button');
  button.className='forceTag';
  button.style.setProperty('--unit',colors[row.side]);
  button.setAttribute('aria-haspopup','dialog');
  button.title=yearName(row.year)+' · '+row.name+'　查看行迹与史料';
  button.innerHTML='<i>'+icon('standard')+'</i><span><b></b><small></small></span>';
  button.querySelector('b').textContent=row.unit;
  let inset;
  if(row.path.length>1&&inCity(row)){
   const canvas=document.createElement('canvas');
   canvas.setAttribute('aria-hidden','true');
   canvas.width=300;canvas.height=144;
   inset=canvas.getContext('2d');
   button.append(canvas);
  }
  button.onclick=()=>roster.open(scene.story,row);
  root.append(button);
  return {...trail(row),button,inset,size:button.querySelector('small')};
 }
 function sync(){
  if(!scene&&!marks.length&&!framed.length)return;
  const entries=scene?scene.story.forces.filter(r=>r.index===scene.index):[];
  framed=$('showForces').checked?entries:[];
  const rows=entries.filter(r=>r.year===year);
  const count=rows.length?String(rows.length):'';
  if(control.lastElementChild.textContent!==count)control.lastElementChild.textContent=count;
  if(!$('showForces').checked)rows.length=0;
  if(rows.length===marks.length&&rows.every((r,i)=>r===marks[i].row))return;
  root.replaceChildren();
  marks=rows.map(create);
  root.hidden=context.canvas.hidden=!marks.length;
  clear(context);
 }
 function bounds(points){
  const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
  return [Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)];
 }
 function cityShore(ctx,project,w,h){
  ctx.fillStyle='#a4c6c7';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#eddfc4';ctx.strokeStyle='#af966a';ctx.lineWidth=1;
  for(const ring of geoData.cityInset.coast){
   ctx.beginPath();
   for(const p of ring)ctx.lineTo(...project(p));
   ctx.closePath();ctx.fill();ctx.stroke();
  }
 }
 // The Bosporus and Golden Horn collapse to a few pixels on the regional
 // map. Keep the real anchor there and put the short movement in the tag.
 function drawInset(ctx,row,world){
  const [l,r,t,b]=bounds(row.path);
  const scale=Math.min(18,124/Math.max(1,r-l),48/Math.max(1,b-t));
  const project=([x,y])=>[(x-(l+r)/2)*scale+75,(y-(t+b)/2)*scale+36];
  ctx.setTransform(2,0,0,2,0,0);
  cityShore(ctx,project,150,72);
  const points=row.path.map(project),color=colors[row.side];
  route(ctx,points,color);
  dot(ctx,...points[0],3,'#fff7db',color);
  dot(ctx,...points.at(-1),3,'#fff7db',color);
  dot(ctx,...project(world),5,color);
  ctx.fillStyle='#503725';ctx.font='11px "PingFang SC",sans-serif';
  ctx.strokeStyle='#fff7e1';ctx.lineWidth=2.5;
  ctx.strokeText('近景',5,66);ctx.fillText('近景',5,66);
 }
 // Fit both the event and its approach. Keep the event near the middle when
 // there is room, leaving the original card, lyrics and transport unobscured.
 function camera(entry,offset,base){
  const all=framed.flatMap(row=>row.path);
  const [x,y]=entry.slice(3,5);
  const [l,r,t,b]=bounds([[x,y],...all]);
  const left=offset+Math.min(65,(W-offset)*.15),right=W-Math.min(85,(W-offset)*.17);
  const top=Math.min(H*.26,95),bottom=H-Math.min(H*.32,138);
  const sx=(right-left)/Math.max(1,r-l),sy=(bottom-top)/Math.max(1,b-t);
  const moving=framed.some(row=>row.path.length>1);
  const focus=moving?Math.min(1.35,Math.max(base,Math.min(sx,sy)*.65)):base;
  const s=Math.min(sx,sy,focus);
  const cx=clamp(x-offset*.46/s,r-(right-W/2)/s,l+(W/2-left)/s);
  const cy=clamp(y+Math.min(H*.045,22)/s,b-(bottom-H/2)/s,t+(H/2-top)/s);
  return constrain({x:cx,y:cy,s});
 }
 function pins(){
  return marks.flatMap(({row})=>row.path.filter(p=>p[2]).map(p=>point(...p)));
 }
 function corridor(){
  const samples=[];
  for(const {row} of marks){
   const points=row.path.map(p=>point(...p));
   for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
    const n=Math.ceil(Math.hypot(dx,dy)/15);
    for(let j=0;j<n;j++){
     const a=x+dx*j/n,b=y+dy*j/n;
     if(a>=0&&a<=W&&b>=0&&b<=H)samples.push([a,b,4]);
    }
   }
  }
  return samples;
 }
 function line(ctx,points,color,width,dash=[]){
  if(points.length<2)return;
  ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
 }
 function dot(ctx,x,y,r,color,outline='#fff7dc'){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1.7;ctx.strokeStyle=outline;ctx.stroke();
 }
 function route(ctx,points,color){
  ctx.lineJoin=ctx.lineCap='round';
  line(ctx,points,'#fff3cfeb',5.2);
  line(ctx,points,color,2.2,[5,5]);
  // One small chevron on the last long segment preserves direction when paused.
  const at=points.findLastIndex(([x,y],i)=>i&&Math.hypot(x-points[i-1][0],y-points[i-1][1])>35);
  if(at<1)return;
  const [x,y]=points[at],dx=x-points[at-1][0],dy=y-points[at-1][1];
  ctx.save();ctx.translate(x-dx*.42,y-dy*.42);ctx.rotate(Math.atan2(dy,dx));
  const arrow=[[-4,-4],[2,0],[-4,4]];
  line(ctx,arrow,'#fff7dc',5);line(ctx,arrow,color,2.6);ctx.restore();
 }
 function paint(){
  clear(context);
  for(const {row,now} of marks){
   const color=colors[row.side],points=row.path.map(p=>point(...p));
   route(context,points,color);
   if(!reduceMotion&&now.i<points.length){
    line(context,[...points.slice(0,now.i+1),now.pos],color,2.6);
   }
   for(const [i,p] of points.entries())if(row.path[i][2])dot(context,...p,3,'#fff5de',color);
  }
  for(const {row,now,box,inset,button} of marks){
   if(inset&&box&&button.dataset.size==='inset')drawInset(inset,row,now.world);
   const color=colors[row.side],[x,y]=now.pos;
   if(box){
    const [a,b,w,h]=box;
    const lead=[[x,y],[clamp(x,a+5,a+w-5),clamp(y,b+5,b+h-5)]];
    line(context,lead,'#fff3d9',3.5);line(context,lead,color,1.5);
   }
   dot(context,x,y,7,color);
   dot(context,x,y,1.7,'#ffdea0',color);
  }
 }
 function fit(mark,can,samples){
  const [x,y]=mark.now.pos;
  if(x<0||x>W||y<0||y>H)return null;
  const {button}=mark;
  const avoid=pins();
  // A tag keeps its side while there is room, so a moving unit can be clicked.
  const levels=mark.inset&&H>=320?['inset','full','short','flag']:['full','short','flag'];
  for(const level of levels){
   button.dataset.size=level;
   const w=button.offsetWidth,h=button.offsetHeight,gap=small()?17:23;
   const east=x+gap,west=x-w-gap,north=y-h-gap,south=y+gap;
   const midX=clamp(x-w/2,10,W-w-10),midY=clamp(y-h/2,10,H-h-10);
   const boxes=[[east,midY],[west,midY],[midX,south],[midX,north],[east,north],[west,north],[east,south],[west,south]];
   for(const k of [1,2])for(const a of [midX,east,west])boxes.push([a,north-(h+7)*k],[a,south+(h+7)*k]);
   const free=([a,b])=>can(a,b,w,h)&&!avoid.some(([px,py])=>px>a-4&&px<a+w+4&&py>b-4&&py<b+h+4);
   const open=([a,b])=>free([a,b])&&!samples.some(([x,y])=>x>a-4&&x<a+w+4&&y>b-4&&y<b+h+4);
   if(!camAnim&&boxes[mark.slot]&&open(boxes[mark.slot]))return [...boxes[mark.slot],w,h];
   let slot=boxes.findIndex(open);
   if(slot<0)slot=boxes.findIndex(free);
   if(slot>=0){mark.slot=slot;return [...boxes[slot],w,h]}
   // A narrow strip can remain open between the chapter balloon and lyrics.
   // Prefer a short tether to a large detour around the other unit.
   if(small()||level==='flag'){
    let best,dist=level==='flag'?Infinity:100**2;
    const step=level==='flag'?7:12;
    for(let a=Math.max(9,midX-165);a<=Math.min(W-w-8,midX+165);a+=step){
     for(let b=Math.max(9,midY-125);b<=Math.min(H-h-6,midY+125);b+=step){
      const d=(a-midX)**2+(b-midY)**2;
      if(d>=dist||x>a-13&&x<a+w+13&&y>b-13&&y<b+h+13||!free([a,b]))continue;
      best=[a,b,w,h];dist=d;
     }
    }
    if(best)return best;
   }
  }
  return null;
 }
 function place(can,reserve){
  if(!marks.length)return;
  root.hidden=!!selection;
  const samples=corridor();
  for(const m of marks){
   const {row,button}=m;
   m.now=location(m);
   const label=m.now.size;
   if(m.size.textContent!==label)m.size.textContent=label;
   button.setAttribute('aria-label',row.name+'，'+label+'，查看部队记录');
   const last=m.box;
   m.box=selection?null:fit(m,can,samples);
   m.origin=m.now.pos;
   button.style.visibility=m.box?'visible':'hidden';
   if(!m.box)continue;
   const [a,b,w,h]=m.box;
   button.style.transition=playing&&!camAnim&&!reduceMotion&&last&&Math.hypot(a-last[0],b-last[1])<28?'transform .14s linear':'';
   button.style.transform='translate('+Math.round(a)+'px,'+Math.round(b)+'px)';
   reserve(a-4,b-4,w+8,h+8);
  }
  for(const [x,y] of pins())reserve(x-5,y-5,10,10);
  for(const [x,y] of samples)reserve(x-3,y-3,6,6);
  paint();
 }
 function advance(){
  let moved=false;
  for(const m of marks){
   if(m.row.path.length===1||!m.now)continue;
   const now=location(m);
   if(m.now.pos[0]===now.pos[0]&&m.now.pos[1]===now.pos[1])continue;
   if(now.size!==m.now.size||Math.hypot(now.pos[0]-m.origin[0],now.pos[1]-m.origin[1])>18){
    labelsInView();return;
   }
   moved=true;m.now=now;
  }
  if(moved)paint();
 }
 return {context,colors,sync,active:()=>framed.length>0,camera,pins,place,advance,bounds,route,dot,inCity,cityShore};
})();
