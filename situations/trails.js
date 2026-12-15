// A chapter is replayable in either direction. Derive the visible journeys
// from the playhead, including after a jump straight to a shared event.
const trails=(()=>{
 const {colors,line,dot,route}=marches;
 const context=$('trailPaths').getContext('2d'),control=$('openTrails');
 const book=$('trailBook'),list=$('trailList'),chart=$('trailMap');
 const compare=$('compareTrails'),player=$('trailPlayer'),run=$('trailRun'),time=$('trailTime');
 const overlay=$('trailReplay').getContext('2d'),flags=$('trailFlags');
 const ends=row=>row.path[0][2]+' → '+row.path.at(-1)[2];
 const summary=row=>[row.date,row.unit,row.strength,ends(row)].join(' · ');
 let chapter,index,stamp,enabled,seen=[],past=[],overview=[],selected,focus=[];
 let frame=0,progress=0,projectReplay,tracks=[],siteLabels=[];
 function sync(){
  const on=$('showForces').checked&&$('keepTrails').checked;
  if(scene?.story===chapter&&(!scene||index===scene.index&&stamp===year&&on===enabled))return;
  chapter=scene?.story;index=scene?.index;stamp=year;enabled=on;
  seen=chapter?chapter.forces.filter(r=>r.path.length>1&&r.index<=index):[];
  control.disabled=!seen.length;
  control.title=seen.length?'查看本篇行军图':'本篇尚无行军路线';
  past=on?seen.filter(r=>r.index<index||r.year!==year).map(row=>({row})):[];
  context.canvas.hidden=!past.length;
  clear(context);
 }
 // Past routes form a quiet underlay. The line itself opens its record.
 function paint(){
  if(!past.length)return;
  clear(context);
  context.save();
  context.globalAlpha=.47;context.lineJoin=context.lineCap='round';
  for(const item of past){
   item.points=item.row.path.map(p=>point(...p));
   line(context,item.points,'#fff0cc',3);
   line(context,item.points,colors[item.row.side],1.45);
   routeLabels.arrows(context,item.points,colors[item.row.side]);
  }
  context.restore();
 }
 function captions(can,reserve){
  routeLabels.place(context,past,W,H,can,reserve);
 }
 function hit(x,y,paths=past){
  if(paths===past&&selection)return;
  let best,dist=6;
  for(const {row,points} of paths){
   if(!points)continue;
   for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],dx=points[i][0]-a,dy=points[i][1]-b;
    const f=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
    const d=Math.hypot(x-a-f*dx,y-b-f*dy);
    if(d<=dist){best=row;dist=d}
   }
  }
  return best;
 }
 // The overview has its own frame so an earlier campaign remains readable
 // after the main camera has moved to a different theatre.
 function open(initial){
  $('trailChapter').textContent=chapter.name;
  list.replaceChildren();
  for(const row of seen){
   const btn=document.createElement('button');
   btn.style.setProperty('--unit',colors[row.side]);
   btn.innerHTML='<span><time></time><strong></strong><small></small></span>'+icon('right');
   btn.prepend(standards.icon(row));
   btn.querySelector('strong').textContent=row.labels.join('\n');
   btn.querySelector('time').textContent=row.date;
   btn.querySelector('small').textContent=ends(row);
   btn.onclick=()=>choose(row);
   list.append(btn);
  }
  openDialog('trailBook');
  choose(initial,!!initial);
  if(initial)return;
  const first=seen.find(row=>row.index===index);
  if(first)reveal(first);
  else list.scrollTop=list.scrollHeight;
 }
 function reveal(row){
  list.children[seen.indexOf(row)]?.scrollIntoView({block:'center',inline:'nearest'});
 }
 // Units can share a scene despite arriving months apart. Only offer a
 // simultaneous replay for opposite sides whose movement windows overlap.
 function opponents(at){
  const rows=seen.filter(r=>r.index===at);
  const overlaps=(a,b)=>(a.motion?.[0]??0)<(b.motion?.[1]??1)&&(b.motion?.[0]??0)<(a.motion?.[1]??1);
  return rows.some(a=>a.side==='rival'&&rows.some(b=>b.side!=='rival'&&overlaps(a,b)))?rows:[];
 }
 function choose(row,paired=false){
  stop();
  progress=0;
  selected=row;
  const others=opponents(row?.index??index),opposed=others.length>0;
  compare.hidden=!opposed;
  compare.setAttribute('aria-pressed',String(paired&&opposed));
  focus=paired&&opposed?others:row?[row]:[];
  player.hidden=overlay.canvas.hidden=focus.length<2;
  run.hidden=reduceMotion;
  time.value=0;
  $('allTrails').hidden=$('trailSource').hidden=!row;
  const info=$('trailSummary');
  info.replaceChildren();
  if(!row){
   info.textContent=opposed?'本幕可同步回放双方行程':'点路线或部队查看行程';
  }
  for(const r of focus){
   const title=document.createElement('strong');
   title.style.color=colors[r.side];
   title.textContent=r.date+' · '+r.labels.join('、')+' · '+r.strength;
   info.append(title);
   if(focus.length===1){
    const desc=document.createElement('span');
    desc.textContent=r.path.filter(p=>p[2]).map(p=>p[2]+(p[3]?'（'+p[3]+'）':'')).join(' → ');
    info.append(desc);
   }
  }
  info.scrollTop=0;
  for(const [i,btn] of [...list.children].entries()){
   btn.setAttribute('aria-pressed',String(seen[i]===row));
   btn.classList.toggle('paired',focus.length>1&&focus.includes(seen[i]));
  }
  chart.setAttribute('aria-label',(row?focus:seen).map(summary).join('。'));
  if(row)reveal(row);
  redraw();
  if(focus.length>1&&!reduceMotion)play();
 }
 // This local clock never changes the chapter, the song or the map date.
 // Redraw only the moving flags on top of the static relief.
 function stop(){
  cancelAnimationFrame(frame);frame=0;
  flags.classList.remove('running');
  run.innerHTML=progress===1?icon('restart')+'重播':icon('play')+(progress?'继续':'播放');
 }
 function play(){
  if(progress===1)progress=0;
  flags.classList.add('running');
  const from=performance.now()-progress*9000;
  run.innerHTML=icon('pause')+'暂停';
  function tick(now){
   if(!book.open||player.hidden){stop();return}
   progress=clamp((now-from)/9000,0,1);
   time.value=Math.round(progress*1000);
   drawReplay();
   if(progress<1)frame=requestAnimationFrame(tick);
   else stop();
  }
  frame=requestAnimationFrame(tick);
 }
 function drawReplay(){
  const ctx=overlay;
  ctx.clearRect(0,0,chart.clientWidth,chart.clientHeight);
  for(const track of tracks){
   const {row,points}=track,{i,world}=marches.at(track,progress);
   const [begin,end]=row.motion??[0,1];
   track.button.classList.toggle('marching',progress>=begin&&progress<end);
   track.pos=projectReplay(world);
   line(ctx,[...points.slice(0,i+1),track.pos],colors[row.side],3);
  }
  const occupied=standards.replay(tracks,chart.clientWidth,chart.clientHeight);
  // The relief and route stay cached. Only redraw place names that are clear
  // of the moving standards, without changing their anchors as troops pass.
  ctx.font='600 13px "Songti SC",serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle='#fff6e1ef';ctx.fillStyle='#543d2b';
  for(const [x,y,dx,name] of siteLabels){
   if(occupied.some(([l,t,r,b])=>x+dx>l&&x-dx<r&&y+10>t&&y-10<b))continue;
   ctx.strokeText(name,x,y);ctx.fillText(name,x,y);
  }
 }
 function redraw(){
  if(!book.open)return;
  const ctx=chart.getContext('2d'),w=chart.clientWidth,h=chart.clientHeight;
  if(!w||!h)return;
  chart.width=Math.round(w*dpr);chart.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const rows=selected?focus:seen;
  const [l,r,t,b]=marches.bounds(rows.flatMap(row=>row.path));
  const city=rows.every(marches.inCity);
  const extra=focus.length>1?Math.min(16,h*.08):0;
  const scale=Math.min(city?105:selected?40:6,Math.max(w*.6,w-88)/Math.max(1,r-l),Math.max(h*.38,h-66-2*extra)/Math.max(1,b-t));
  const project=([x,y])=>[(x-(l+r)/2)*scale+w/2,(y-(t+b)/2)*scale+h/2+extra];
  if(city)marches.cityShore(ctx,project,w,h);
  else{
   ctx.fillStyle='#a7c4c4';ctx.fillRect(0,0,w,h);
   ctx.drawImage(relief,...project([-5800,-3400]),11600*scale,6800*scale);
   if(scale>6){
    // At the scale of a single engagement the relief cannot show local
    // topography. Soften it behind the diagram instead of implying detail.
    ctx.fillStyle='rgba(249,240,215,'+Math.min(.74,(scale-6)/20)+')';
    ctx.fillRect(0,0,w,h);
   }
  }
  overview=[];
  const used=[];
  for(const row of rows){
   const color=colors[row.side],points=row.path.map(project);
   if(focus.length>1)ctx.globalAlpha=.72;
   route(ctx,points,color,true);
   ctx.globalAlpha=1;
   dot(ctx,...points[0],3.8,'#fff5de',color);
   dot(ctx,...points.at(-1),4.5,color);
   if(!selected)overview.push({row,points});
   else for(const [i,p] of points.entries())if(row.path[i][2]){
    dot(ctx,...p,3.5,color);
    used.push([...p,row.path[i][2]]);
   }
  }
  const captions=city?geoData.cityInset.labels:cities.flatMap((c,i)=>cityVisible(i)?[[c[1],c[2],cityName(i)]]:[]);
  flags.replaceChildren();
  const occupied=used.map(([x,y])=>[x-13,y-13,x+13,y+13]);
  if(!selected){
   for(const {points} of overview){
    for(const [x,y] of [points[0],points.at(-1)])occupied.push([x-6,y-6,x+6,y+6]);
   }
   routeLabels.place(ctx,overview,w,h,(x,y,a,c)=>!occupied.some(([l,t,r,b])=>x<r&&x+a>l&&y<b&&y+c>t),
    (x,y,a,c)=>occupied.push([x,y,x+a,y+c]));
  }
  if(focus.length>1){
   // Leave space for the flags between named stops.
   tracks=focus.map(row=>({...marches.trail(row),...standards.mount(row,flags),points:row.path.map(project)}));
   for(const [a,c] of marches.corridor(tracks,project,w,h))occupied.push([a-11,c-11,a+11,c+11]);
  }
  ctx.font='600 13px "Songti SC",serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle='#fff6e1ef';
  const named=new Set();
  siteLabels=[];
  for(const [x,y,name] of [...used,...captions.map(c=>[...project(c),c[2]])]){
   if(named.has(name)||x<0||x>w||y<0||y>h)continue;
   const dx=ctx.measureText(name).width/2+4;
   const mid=clamp(x,dx+5,w-dx-5);
   for(const [a,c] of [[mid,y-25],[mid,y+25],[x+dx+16,y],[x-dx-16,y],[mid,y-38],[mid,y+38],[x,y]]){
    if(a-dx<3||a+dx>w-3||c<11||c>h-11||occupied.some(([l,t,r,b])=>a+dx>l&&a-dx<r&&c+10>t&&c-10<b))continue;
    if(focus.length>1)siteLabels.push([a,c,dx,name]);
    else{ctx.fillStyle='#543d2b';ctx.strokeText(name,a,c);ctx.fillText(name,a,c)}
    occupied.push([a-dx,c-11,a+dx,c+11]);named.add(name);break;
   }
  }
  if(focus.length>1){
   overlay.canvas.width=chart.width;overlay.canvas.height=chart.height;
   overlay.setTransform(dpr,0,0,dpr,0,0);
   projectReplay=project;
   drawReplay();
  }
 }
 chart.onpointermove=e=>{chart.style.cursor=hit(e.offsetX,e.offsetY,overview)?'pointer':''};
 chart.onclick=e=>{
  const row=hit(e.offsetX,e.offsetY,overview);
  if(row)choose(row);
 };
 control.onclick=()=>open(null);
 function openComparison(){
  const [first]=opponents(index);
  if(first)open(first);
 }
 $('allTrails').onclick=()=>choose(null);
 compare.onclick=()=>choose(selected??opponents(index)[0],focus.length<2);
 run.onclick=()=>frame?stop():play();
 let noticeTimer;
 $('shareTrails').onclick=()=>{
  const url=new URL(positionLink());
  url.searchParams.set('event',chapter.ids[selected.index]);
  url.searchParams.set('compare','1');
  return copyAtlasLink(url.href,()=>{
   $('trailNotice').textContent='已复制链接';
   clearTimeout(noticeTimer);
   noticeTimer=setTimeout(()=>{$('trailNotice').textContent='行程示意'},1800);
  });
 };
 time.oninput=()=>{
  progress=time.valueAsNumber/1000;
  stop();drawReplay();
 };
 book.addEventListener('close',stop);
 $('trailSource').onclick=()=>{book.close();roster.open(chapter,selected)};
 new ResizeObserver(()=>{
  redraw();
  if(book.open&&selected)reveal(selected);
 }).observe(chart);
 return {context,sync,paint,captions,hit,redraw,openComparison};
})();
