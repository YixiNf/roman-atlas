// One fixed staff and one flexible cloth, shared by the atlas and both replays.
// The staff is part of the artwork. Never draw a leader from it to the path.
const standards=(()=>{
 const dye={rome:'#a01418',east:'#69185c',rival:'#11566a',ally:'#964518'};
 const special={star:'#123d72',cross:'#ffeed3',crescent:'#005143',lion:'#9d3419'};
 const ink={rome:'#681311',east:'#491c59',rival:'#083e4e',ally:'#643408'};
 function icon(row){
  const type=row.emblem??(row.side==='rome'?'eagle':row.side==='east'?'double':'plain');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','armyIcon');
  svg.setAttribute('viewBox','0 0 112 144');
  svg.setAttribute('aria-hidden','true');
  svg.style.color=special[type]??dye[row.side];
  svg.innerHTML='<use href="#raStaff"/><use class="silk" href="#ra-'+type+'"/>';
  return svg;
 }
 function mount(row,root,interactive=false){
  const button=document.createElement(interactive?'button':'span');
  button.className=interactive?'unitFlag':'replayFlag';
  const caption=document.createElement('span');
  caption.className='flagName';
  caption.style.color=ink[row.side];
  caption.textContent=row.labels.join('\n');
  if(row.labels.length>3)caption.classList.add('longList');
  button.append(icon(row),caption);
  root.append(button);
  return {row,button,caption};
 }
 function move({box,button}){
  button.style.transform='translate('+box[0]+'px,'+box[1]+'px)';
 }
 // Separate forces converging at the same site horizontally. Spread the
 // displacement over both flags and keep the heels level with the path.
 function layout(marks,size,can,reserve){
  const order=marks.slice().sort((a,b)=>a.pos[0]-b.pos[0]||a.row.path[0][0]-b.row.path[0][0]);
  const slots=order.map(({pos:[x,y]},i)=>{
   const near=order.some(({pos:[a,b]},j)=>i!==j&&Math.abs(a-x)<size+3&&Math.abs(b-y)<size*1.3);
   return {x,y,w:near?Math.round(size*.79):size};
  });
  for(let pass=0;pass<slots.length;pass++){
   for(const [i,a] of slots.entries())for(let j=i+1;j<slots.length;j++){
    const b=slots[j],gap=(a.w+b.w)/2+3;
    if(Math.abs(a.y-b.y)>Math.max(a.w,b.w)*1.29||b.x-a.x>=gap)continue;
    const push=(gap-b.x+a.x)/2;
    a.x-=push;b.x+=push;
   }
  }
  for(const [i,m] of order.entries()){
   const {x,y,w}=slots[i];
   m.box=null;
   // At the screen edge shrink first, then move the complete upright icon.
   const widths=[w,Math.round(.8*w),Math.min(20,w)];
   fit:for(const radius of [0,5,12,20,29,39,48]){
    for(const width of widths){
     const h=Math.round(width*144/112);
     for(const [dx,dy] of radius?[[0,-1],[-1,0],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]:[[0,0]]){
      const left=x+dx*radius-width/2,top=y+dy*radius-h;
      if(!can(left,top,width,h))continue;
      m.box=[left,top,width,h];
      break fit;
     }
    }
   }
   const el=m.button;
   el.style.visibility=m.box?'visible':'hidden';
   if(!m.box)continue;
   const [a,b,width,h]=m.box;
   el.style.width=width+'px';el.style.height=h+'px';
   move(m);
   reserve(a-1,b-1,width+2,h+1);
  }
 }
 function names(marks,can,reserve,samples=[]){
  // Place larger formations first. On a very small map a short unit name
  // can stand in for the full list, which remains available in the record.
  const priority=m=>m.row.labels.length*10+Math.max(...m.row.labels.map(s=>s.length));
  for(const m of marks.slice().sort((a,b)=>priority(b)-priority(a))){
   if(!m.box)continue;
   const {row,caption}=m;
   const full=row.labels.join('\n');
   if(caption.textContent!==full)caption.textContent=full;
   let ok=label(m);
   if(!ok&&row.unit.length<full.length){
    caption.textContent=row.unit;
    ok=label(m);
   }
   caption.style.visibility=ok?'inherit':'hidden';
  }
  function label(m){
   const {caption,box:[x,y,w,h]}=m;
   const tw=caption.offsetWidth,th=caption.offsetHeight;
   const mid=(h-th)/2;
   const options=[[w+3,mid],[-tw-3,mid],[w+3,h-th],[-tw-3,h-th],[w+3,0],[-tw-3,0],
    [(w-tw)/2,-th-3],[(w-tw)/2,h+5],[w/2+9,h+4],[w/2-9-tw,h+4]];
   for(const a of [w+3,-tw-3,0,w-tw]){
    options.push([a,-th-4],[a,h+6]);
   }
   const fits=([a,b])=>can(x+a-2,y+b-2,tw+4,th+4);
   const clear=([a,b])=>fits([a,b])&&!samples.some(([u,v])=>u>x+a-4&&u<x+a+tw+4&&v>y+b-4&&v<y+b+th+4);
   let i=m.preferred<2&&clear(options[m.preferred])?m.preferred:options.findIndex(clear);
   if(i<0)i=options.findIndex(fits);
   // In a tight cluster choose the nearest free rectangle around the flag.
   if(i<0){
    let best=Infinity;
    for(let dx=-tw-40;dx<=w+40;dx+=3){
     for(let dy=-th-40;dy<=h+40;dy+=3){
      const distance=Math.hypot(dx+(tw-w)/2,dy-mid);
      if(distance>=best||!fits([dx,dy]))continue;
      best=distance;
      i=options.push([dx,dy])-1;
     }
    }
   }
   if(i<0)return false;
   m.preferred=i;
   const [a,b]=options[i];
   caption.style.left=a+'px';caption.style.top=b+'px';
   caption.style.textAlign=a+tw<=0?'right':'left';
   reserve(x+a-4,y+b-3,tw+8,th+6);
   return true;
  }
 }
 function replay(marks,w,h){
  const occupied=[];
  const can=(x,y,a,b)=>x>=1&&y>=1&&x+a<=w-1&&y+b<=h-1&&
   !occupied.some(([l,t,r,d])=>x<r&&x+a>l&&y<d&&y+b>t);
  const reserve=(x,y,a,b)=>occupied.push([x,y,x+a,y+b]);
  layout(marks,h<225?27:w<420?30:37,can,reserve);
  names(marks,can,reserve);
  return occupied;
 }
 return {icon,mount,layout,names,move,replay};
})();
