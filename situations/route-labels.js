// Sample by distance travelled. Extra waypoints along a coast must not
// give that stretch more arrows or more chances to receive a label.
const routeLabels=(()=>{
 function sample(points,spacing,phase,visit){
  let length=0;
  for(let i=1;i<points.length;i++)
   length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
  const step=length/Math.max(1,Math.ceil(length/spacing));
  let at=step*phase;
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y,span=Math.hypot(dx,dy);
   for(;at<span;at+=step)visit(x+dx*at/span,y+dy*at/span,dx/span,dy/span);
   at-=span;
  }
  return length;
 }
 function arrows(ctx,points,color){
  ctx.save();ctx.beginPath();
  const length=sample(points,178,.58,(x,y,u,v)=>{
   ctx.moveTo(x-3*u+3*v,y-3*v-3*u);
   ctx.lineTo(x+2*u,y+2*v);
   ctx.lineTo(x-3*u-3*v,y-3*v+3*u);
  });
  ctx.lineJoin=ctx.lineCap='round';
  ctx.globalAlpha=Math.max(.8,ctx.globalAlpha);
  ctx.strokeStyle='#fff4dc';ctx.lineWidth=length<14?3:4;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=length<14?1.55:2;ctx.stroke();
  ctx.restore();
 }
 function place(ctx,paths,width,height,can,reserve){
  if(!paths.length)return;
  const size=width<560||height<320?11:12,leading=size+2;
  ctx.save();
  ctx.font='600 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#fff7e6f2';
  ctx.globalAlpha=.94;
  const roads=[],routes=[];
  for(const {row,points} of paths){
   const anchors=[];
   const length=sample(points,9,.5,(x,y,u,v)=>{
    if(x<0||y<0||x>width||y>height)return;
    roads.push([x,y]);
    anchors.push({x,y,u,v});
   });
   if(anchors.length&&length>=8)routes.push({row,anchors});
  }
  // Newer marches get the clearest stretches. Steep roads take a short
  // horizontal inscription alongside, so Chinese text never turns over.
  for(const {row,anchors} of routes.reverse()){
   const names=row.labels??[row.unit];
   const formats=[names.concat(row.date)];
   if(names.length===1)formats.unshift([names[0]+' · '+row.date]);
   ctx.fillStyle=marches.colors[row.side];
   const mid=Math.floor(anchors.length/2);
   layouts:for(const lines of formats){
    const w=Math.max(...lines.map(s=>ctx.measureText(s).width))+6,h=leading*lines.length+3;
    if(anchors.length*9<w*(lines.length===1 ? .88 : .32))continue;
    for(let i=0;i<anchors.length;i++){
     const p=anchors[mid+(i%2?-(i+1)/2:i/2)];
     if(!can(p.x-1,p.y-1,2,2))continue;
     const steep=Math.abs(p.v)>.7;
     if(steep&&lines.length===1)continue;
     const c=steep?1:Math.abs(p.u),s=steep?0:p.u<0?-p.v:p.v;
     const bw=c*w+Math.abs(s)*h,bh=Math.abs(s)*w+c*h;
     const offset=steep?w/2+6+h/2*Math.abs(p.u/p.v):-s*(h/2+6);
     for(const side of [-1,1]){
      const x=p.x+offset*side;
      const y=p.y+(steep?0:c*(h/2+6))*side;
      const left=x-bw/2,top=y-bh/2;
      if(left<5||top<5||left+bw>width-5||top+bh>height-5||!can(left,top,bw,bh))continue;
      // Test the actual tilted text against roads, then reserve its bounding
      // box for other labels. This keeps a bend from cutting through a date.
      if(roads.some(([a,b])=>Math.abs((a-x)*c+(b-y)*s)<w/2+2&&Math.abs((b-y)*c-(a-x)*s)<h/2+2))continue;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(s,c));
      for(const [j,line] of lines.entries()){
       const baseline=(j-(lines.length-1)/2)*leading;
       ctx.strokeText(line,0,baseline);ctx.fillText(line,0,baseline);
      }
      ctx.restore();reserve(left-4,top-3,bw+8,bh+6);
      break layouts;
     }
    }
   }
  }
  ctx.restore();
 }
 return {arrows,place};
})();
