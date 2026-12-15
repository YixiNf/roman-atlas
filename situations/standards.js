// A small map symbol, with the same design in the atlas and both replays.
// Colour marks the side of the conflict. The device identifies the force.
const standards=(()=>{
 const dye={
  rome:['#661315','#b33024','#811618'],east:['#40174e','#843b91','#50195f'],
  rival:['#043c49','#167389','#074961'],ally:['#71360e','#bc7020','#874515']
 };
 const pattern={
  star:'M24 11 27 20 35 23.5 27 27 24 36 21 27 13 23.5 21 20Z M16 15l3 3-3 3-3-3Z M32 15l3 3-3 3-3-3Z M16 27l3 3-3 3-3-3Z M32 27l3 3-3 3-3-3Z',
  tanit:'M20 15a4 4 0 1 1 8 0 4 4 0 1 1-8 0 M12 16l5 5h14l5-5-1 7-9 1 8 12H14l8-12-9-1Z',
  cross:'M20.5 12h7l-1 9 8-1v7l-8-1 1 10h-7l1-10-8 1v-7l8 1Z',
  crescent:'M33 14a12 12 0 1 0 0 19 10 10 0 1 1 0-19Z',
  lion:'M12 23l-2-6 4 1q3-4 6-1l3-1-2 5q1 5-4 7l-1 4h6l-1 2H10l1-3h2l1-4Z M22 24Q24 14 37 12l-5 5 5-1-6 5 4-1q-4 6-13 4 M20 25h11q5 1 5-4 4 5-1 7l1 4 2 2h-7l1-2-3-4h-5l1 4 2 2h-5l-2-4Z',
  plain:'M10 18l14 7 14-7v5l-14 7-14-7Z'
 };
 const sprites=new Map();
 function shape(ctx,path,fill,stroke,width=1){
  const p=new Path2D(path);
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p)}
  if(fill){ctx.fillStyle=fill;ctx.fill(p)}
 }
 function eagle(ctx,two,gold){
  ctx.save();
  for(let i=0;i<2;i++){
   // Open gaps between the primary feathers survive at phone size.
   shape(ctx,'M23 22Q17 22 10 13L12 20 9 18Q10 23 17 25L10 24Q12 28 18 27L13 30 18 30 22 27 20 31 16 33 19 34 23 30Z',gold);
   if(two)shape(ctx,'M24 24 24 18 22 14 23 12 18 13 16 16 20 16 21 19 19 21Z',gold);
   ctx.translate(48,0);ctx.scale(-1,1);
  }
  if(!two)shape(ctx,'M20 23Q25 19 22 16L17 17 19 13 27 12 26 15 29 21 27 24Z',gold);
  shape(ctx,'M19 21L24 20 29 21Q29 26 25.5 30L28 36 24 35 20 36 22.5 30Q19 26 19 21',gold);
  ctx.restore();
 }
 function sprite(row){
  const type=row.emblem??(row.side==='rome'?'eagle':row.side==='east'?'double':'plain');
  const key=row.side+type;
  if(sprites.has(key))return sprites.get(key);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=144;
  const ctx=canvas.getContext('2d');
  ctx.scale(3,3);ctx.lineJoin='round';ctx.lineCap='round';
  const [shade,light,dark]=dye[row.side],gold='#ffe49b',rim='#fff1cc',wood='#593119';
  const cloth=ctx.createLinearGradient(5,15,43,12);
  for(const [p,c] of [[0,shade],[.23,light],[.74,dark],[1,light]])cloth.addColorStop(p,c);
  const hem=type==='plain'?'V44L24 36 6 44':type==='star'?'V39H6':'V38Q33 40 24 45Q15 40 6 38';
  const flag='M6 8H42'+hem+'Z';
  shape(ctx,flag,shade,rim,3);
  shape(ctx,flag,cloth,shade,1.3);
  ctx.save();ctx.translate(24,24);ctx.scale(.90,.90);ctx.translate(-24,-24);
  shape(ctx,flag,null,'#f5c86e',.95);
  ctx.restore();
  if(type==='star'){
   for(const x of [12,24,36])shape(ctx,'M'+(x-2)+' 40h4l-2 6Z',x===24?gold:'#b44d2f',rim,1.6);
  }
  if(type==='double'||type==='eagle')eagle(ctx,type==='double',gold);
  else shape(ctx,pattern[type],gold);
  if(type==='star')shape(ctx,'M24 20l3 4-3 4-3-4Z','#af4027');
  if(type==='lion')shape(ctx,'M14 21h2v2h-2ZM18 21h2v2h-2Z',shade);
  const bar='M2.5 6.5H45.5 M24 7V2';
  shape(ctx,bar,null,rim,5);shape(ctx,bar,null,wood,3.35);shape(ctx,bar,null,'#ffd984',1.5);
  shape(ctx,'M24 1l3 3-3 4-3-4Z',gold,wood,1.3);
  sprites.set(key,canvas);
  return canvas;
 }
 function icon(row){
  const el=document.createElement('canvas');
  el.setAttribute('aria-hidden','true');
  el.width=el.height=144;
  el.getContext('2d').drawImage(sprite(row),0,0);
  return el;
 }
 // Share an anchor when forces meet, but give each its own piece of cloth.
 // Try the last clear spot first so small movements do not flip the flag.
 const offsets=[[0,-.67],[-.60,-.56],[.60,-.56],[-.73,0],[.73,0],[-.62,.57],[.62,.57],[0,.73],[0,-.9]];
 function place([x,y],size,free,slot=0){
  for(const i of [slot,...offsets.keys()]){
   const [dx,dy]=offsets[i],a=x+(dx-.5)*size,b=y+(dy-.5)*size;
   if(free(a,b,size))return [a,b,size,i];
  }
  // A cluster next to an event card may only leave room on one side.
  for(let r=size*.66;r<=150;r+=5){
   const steps=Math.ceil(r/4);
   for(let i=0;i<steps;i++){
    const a=x+Math.sin(i*2*Math.PI/steps)*r-size/2,b=y-Math.cos(i*2*Math.PI/steps)*r-size/2;
    if(free(a,b,size))return [a,b,size,0];
   }
  }
 }
 function pole(ctx,[x,y],[a,b,s]){
  ctx.save();ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a+s/2,b+s/2);
  ctx.strokeStyle='#fff0cf';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle='#56341c';ctx.lineWidth=2.5;ctx.stroke();
  ctx.strokeStyle='#e8b765';ctx.lineWidth=1;ctx.stroke();ctx.restore();
 }
 function draw(ctx,units,w,h,captions){
  const size=h<180||w<420&&units.length>2?28:w<450||h<220?34:44,placed=[];
  const free=(a,b,s)=>a>=1&&a+s<w-1&&b>=1&&b+s<h-1&&
   !captions.some(([l,t,r,d])=>a<r&&a+s>l&&b<d&&b+s>t)&&
   !placed.some(([x,y])=>Math.abs(a-x)<s&&Math.abs(b-y)<s);
  for(const unit of units){
   const {row,pos}=unit;
   const box=place(pos,size,free,unit.slot);
   if(!box)continue;
   unit.slot=box[3];
   pole(ctx,pos,box);
   placed.push([...box,row]);
  }
  for(const [x,y,s,,row] of placed)ctx.drawImage(sprite(row),x,y,s,s);
 }
 return {icon,place,pole,draw};
})();
