// The motion is tied to the episode playhead, including when seeking backwards.
// Only named points are sites in the source. Other vertices shape the line.
const marches=(()=>{
 const context=$('forcePaths').getContext('2d'),root=$('forceMarkers');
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
 // Keep the atlas, the single-unit record and the two-sided replay on the
 // same path, even when only one of the armies has begun to move.
 function sample({row,lengths},fraction,smooth=true){
  const along=fraction*lengths.at(-1);
  const i=lengths.findLastIndex(d=>d<=along),a=row.path[i],b=row.path[i+1];
  const size=row.path.slice(0,i+1).findLast(pt=>pt[3])?.[3]??row.strength;
  const f=b&&smooth?(along-lengths[i])/(lengths[i+1]-lengths[i]):0;
  const world=f?[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]:a;
  return {i,world,size};
 }
 function at(mark,progress,smooth=true){
  const [first,last]=mark.row.motion??[0,1];
  return sample(mark,clamp((progress-first)/(last-first),0,1),smooth);
 }
 function location(mark){
  const {start,end}=mark.row;
  const now=at(mark,(scene.elapsed-start)/(end-start)/.7,!reduceMotion);
  return {...now,pos:point(...now.world)};
 }
 function create(row){
  const button=document.createElement('button');
  button.className='unitFlag';
  button.setAttribute('aria-haspopup','dialog');
  button.append(standards.icon(row));
  button.onclick=()=>roster.open(scene.story,row);
  root.append(button);
  return {...trail(row),button};
 }
 function sync(){
  trails.sync();
  if(!scene&&!marks.length&&!framed.length)return;
  framed=scene&&$('showForces').checked?scene.story.forces.filter(r=>r.index===scene.index):[];
  const rows=framed.filter(r=>r.year===year);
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
  const shortDuel=framed.filter(r=>r.path.length>1).length>=2&&Math.max(r-l,b-t)<100&&!framed.every(inCity);
  const focus=moving?Math.min(shortDuel?2.8:1.35,Math.max(base,Math.min(sx,sy)*.65)):base;
  const s=Math.min(sx,sy,focus);
  const cx=clamp(x-offset*.46/s,r-(right-W/2)/s,l+(W/2-left)/s);
  const cy=clamp(y+Math.min(H*.045,22)/s,b-(bottom-H/2)/s,t+(H/2-top)/s);
  return constrain({x:cx,y:cy,s});
 }
 function pins(){
  return marks.flatMap(({row})=>row.path.filter(p=>p[2]).map(p=>point(...p)));
 }
 function corridor(units=marks,project=p=>point(...p),w=W,h=H){
  const samples=[];
  for(const {row} of units){
   const points=row.path.map(project);
   for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
    const n=Math.ceil(Math.hypot(dx,dy)/15);
    for(let j=0;j<n;j++){
     const a=x+dx*j/n,b=y+dy*j/n;
     if(a>=0&&a<=w&&b>=0&&b<=h)samples.push([a,b,4]);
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
 function route(ctx,points,color,past=false){
  ctx.lineJoin=ctx.lineCap='round';
  line(ctx,points,'#fff3cfeb',past?3.8:5.2);
  line(ctx,points,color,past?1.7:2.2,past?[]:[5,5]);
  // One small chevron on the last long segment preserves direction when paused.
  const at=points.findLastIndex(([x,y],i)=>i&&Math.hypot(x-points[i-1][0],y-points[i-1][1])>35);
  if(at<1)return;
  const [x,y]=points[at],dx=x-points[at-1][0],dy=y-points[at-1][1];
  ctx.save();ctx.translate(x-dx*.42,y-dy*.42);ctx.rotate(Math.atan2(dy,dx));
  const arrow=[[-4,-4],[2,0],[-4,4]];
  line(ctx,arrow,'#fff7dc',past?4:5);line(ctx,arrow,color,past?2:2.6);ctx.restore();
 }
 function paint(){
  clear(context);
  for(const {row,now} of marks){
   const color=colors[row.side],points=row.path.map(p=>point(...p));
   route(context,points,color);
   if(!reduceMotion&&points.length>1){
    line(context,[...points.slice(0,now.i+1),now.pos],color,2.6);
   }
   for(const [i,p] of points.entries())if(row.path[i][2])dot(context,...p,3,'#fff5de',color);
  }
  for(const {now,box} of marks)if(box)standards.pole(context,now.pos,box);
 }
 function moveFlag({button,box}){
  button.style.transform='translate('+box[0]+'px,'+box[1]+'px)';
 }
 function place(can,reserve,sites,samples){
  if(!marks.length)return;
  root.hidden=!!selection;
  const size=H<260?29:small()?35:44;
  const free=(x,y,s)=>can(x+1,y+1,s-2,s-2);
  for(const m of marks){
   const {row,button}=m;
   const now=location(m);
   if(m.now?.size!==now.size){
    button.setAttribute('aria-label',[row.date,row.unit,now.size,row.name,'查看部队记录'].join('，'));
   }
   m.now=now;
   const [x,y]=m.origin=now.pos;
   const visible=!selection&&x>=0&&x<=W&&y>=0&&y<=H;
   m.box=visible&&standards.place(now.pos,size,free,playing&&!camAnim?m.box?.[3]:0);
   button.style.visibility=m.box?'visible':'hidden';
   if(!m.box)continue;
   const [a,b]=m.box;
   button.style.width=button.style.height=size+'px';
   moveFlag(m);
   reserve(a-3,b-3,size+6,size+6);
  }
  for(const [x,y] of sites)reserve(x-5,y-5,10,10);
  for(const [x,y] of samples)reserve(x-3,y-3,6,6);
  paint();
 }
 function advance(){
  let moved=false;
  for(const m of marks){
   if(m.row.path.length===1||!m.now)continue;
   const now=location(m),dx=now.pos[0]-m.now.pos[0],dy=now.pos[1]-m.now.pos[1];
   if(!dx&&!dy)continue;
   if(now.size!==m.now.size||Math.hypot(now.pos[0]-m.origin[0],now.pos[1]-m.origin[1])>6){
    labelsInView();return;
   }
   if(m.box){
    m.box[0]+=dx;m.box[1]+=dy;moveFlag(m);
   }
   moved=true;m.now=now;
  }
  if(moved)paint();
 }
 return {context,colors,sync,active:()=>framed.length>0,camera,pins,corridor,place,advance,bounds,route,line,dot,inCity,cityShore,trail,at,sample};
})();
