// Activity markers and travel directions are independent of political control.
const peoples=(()=>{
 const land=new Path2D(geoData.activityLand);
 const enabled=()=>$('showPowers').checked&&$('showPeoples').checked;
 const hits=[];
 const buttons=new Map();
 let groups=[],routes=[],pins=[];
 function update(){
  // Political seats follow the dated boundary snapshot within an episode.
  const territoryYear=courtYear();
  const present=r=>{
   const y=r.radius===0?territoryYear:year;
   return r.a<=y&&y<=r.b;
  };
  groups=geoData.peoples.filter(present);
  routes=geoData.routes.filter(present);
  for(const [group,button] of buttons){
   if(!present(group)){button.remove();buttons.delete(group)}
  }
  for(const group of groups){
   if(buttons.has(group))continue;
   const button=document.createElement('button');
   button.textContent=group.name;
   button.style.setProperty('--tint',group.color);
   button.hidden=true;
   // Pointer capture lets a drag starting on a name still pan the map.
   button.onpointerdown=e=>map.onpointerdown(e);
   button.onclick=()=>{select(group);labelsInView()};
   buttons.set(group,button);
   $('groupNames').append(button);
  }
 }
 function shade(){
  if(!enabled()||!groups.length)return;
  border.save();
  border.clip(land,'evenodd');
  for(const {at:[x,y],color,radius:r} of groups){
   if(!r)continue;
   const tint=border.createRadialGradient(x,y,0,x,y,r);
   tint.addColorStop(0,color+'b3');
   tint.addColorStop(.56,color+'87');
   tint.addColorStop(1,color+'00');
   border.fillStyle=tint;
   border.fillRect(x-r,y-r,r*2,r*2);
  }
  border.restore();
 }
 function trace({a,arrival,color,points}){
  // Interpolate along the schematic path. Seeking back reconstructs the
  // same partial path without accumulating points or using a wall clock.
  const progress=year>=arrival?1:((reduceMotion?Math.floor(t):t)-toTime(a))/(toTime(arrival)-toTime(a));
  const pts=points.map(p=>point(...p));
  const lengths=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let left=progress*lengths.reduce((sum,v)=>sum+v,0);
  if(left<6)return;
  // Keep the head visible beside the destination marker.
  if(progress===1&&left>22&&pins.some(({x,y})=>Math.hypot(x-pts.at(-1)[0],y-pts.at(-1)[1])<8))left-=10;
  let [x,y]=pts[0],angle=0;
  labels.save();
  labels.beginPath();labels.moveTo(x,y);
  for(const [i,length] of lengths.entries()){
   if(!length)continue;
   const dx=pts[i+1][0]-x,dy=pts[i+1][1]-y;
   angle=Math.atan2(dy,dx);
   x+=dx*Math.min(1,left/length);y+=dy*Math.min(1,left/length);
   labels.lineTo(x,y);
   left-=length;
   if(left<=0)break;
  }
  labels.lineJoin='round';
  labels.lineWidth=4;labels.strokeStyle='#fff5dacf';labels.stroke();
  labels.lineWidth=2;labels.strokeStyle=color;labels.setLineDash([5,3]);labels.stroke();
  labels.setLineDash([]);labels.translate(x,y);labels.rotate(angle);
  labels.beginPath();labels.moveTo(2,0);labels.lineTo(-9,-5);labels.lineTo(-6,0);labels.lineTo(-9,5);labels.closePath();
  labels.lineWidth=2;labels.strokeStyle='#fff5da';labels.stroke();
  labels.fillStyle=color;labels.fill();
  labels.restore();
 }
 function draw(){
  hits.length=0;
  pins=[];
  if(!enabled())return;
  for(const group of groups){
   if(!group.radius&&(view.s<group.zoom||administration.replaces(group)))continue;
   const [x,y]=point(...group.at);
   if(x>=5&&x<=W-5&&y>=5&&y<=H-5)pins.push({group,x,y});
  }
  // The main view may show only a court, even if groups elsewhere are active.
  const activity=$('legend').querySelector('.peopleKey:not(.sites)');
  const sites=$('legend').querySelector('.sites');
  if(activity&&sites){
   const hideActivity=!routes.length&&!pins.some(p=>p.group.radius);
   const hideSites=!pins.some(p=>!p.group.radius);
   if(activity.hidden!==hideActivity||sites.hidden!==hideSites){
    activity.hidden=hideActivity;
    sites.hidden=hideSites;
    labelLegend();
   }
  }
  for(const route of routes)trace(route);
 }
 function names(can,reserve){
  const root=$('groupNames');
  root.hidden=!enabled()||!$('labels').checked;
  if(!enabled())return;
  const shown=new Set();
  const size=small()?11:view.s>.37?14:view.s>.2?13:12;
  labels.save();
  labels.font='bold '+size+'px "Songti SC",STSong,"Noto Serif CJK SC","Noto Serif SC",SimSun,serif';
  for(const pin of pins){
   const {group,x,y}=pin,{name,color,zoom,radius}=group;
   const clear=can(x-5,y-5,10,10);
   const w=labels.measureText(name).width+7,h=size+6;
   const gap=clear?7:16,dx=w/2+gap,dy=h/2+gap;
   const slots=[[0,-dy],[0,dy],[dx,0],[-dx,0]];
   // Offset long labels away from screen edges and the mobile zoom controls.
   for(const offset of [w*.36,dx]){
    slots.push([offset,-dy],[-offset,-dy],[offset,dy],[-offset,dy]);
   }
   // Close courts may share a single event marker. Try the narrow space
   // between that marker and its card before dropping the second name.
   if(!radius)for(const a of [dx,-dx,dx+9,-dx-9]){
    slots.push([a,-h/2],[a,h/2],[a,-h],[a,h],[a,-dy-h],[a,dy+h]);
   }
   slots.push([0,-dy-h],[0,dy+h],[-w*.36,-dy-h],[w*.36,-dy-h]);
   const slot=$('labels').checked&&view.s>=zoom&&slots.find(([a,b])=>
    can(x+a-w/2,y+b-h/2,w,h)&&!pins.some(p=>p!==pin&&Math.abs(p.x-x-a)<w/2+5&&Math.abs(p.y-y-b)<h/2+5));
   if(slot){
    const [a,b]=slot,tx=x+a,ty=y+b;
    if(a&&b||Math.abs(b)>dy||!clear)labelLeader(x,y,tx,ty,w,h,color);
    reserve(tx-w/2,ty-h/2,w,h);
    const button=buttons.get(group);
    button.style.fontSize=size+'px';
    button.style.transform='translate('+Math.round(tx)+'px,'+Math.round(ty)+'px) translate(-50%,-50%)';
    shown.add(group);
    hits.push({group,x:tx,y:ty,w,h});
   }
   if(!clear)continue;
   const r=small()?4.5:5.5;
   labels.beginPath();
   if(radius){
    labels.moveTo(x,y-r);labels.lineTo(x+r,y);labels.lineTo(x,y+r);labels.lineTo(x-r,y);labels.closePath();
   }else labels.rect(x-3.5,y-3.5,7,7);
   labels.lineWidth=3;labels.strokeStyle='#fff7df';labels.stroke();labels.fillStyle=color;labels.fill();
   reserve(x-r-2,y-r-2,2*r+4,2*r+4);
   hits.push({group,x,y,w:18,h:18});
  }
  for(const [group,button] of buttons)button.hidden=!shown.has(group);
  labels.restore();
 }
 function hit(x,y){
  return hits.find(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(y-p.y)<=p.h/2)?.group;
 }
 function select(group){
  pause();
  selection={pos:group.at,title:group.name,period:rangeName(group.a,group.b),
   color:group.color,relation:group.note,url:group.url,detail:group.radius?'查看族群史料':'查看地方史料'};
 }
 return {update,shade,draw,names,hit,select,
  locations:()=>pins.map(p=>[p.x,p.y,p.group.radius?10:20]),
  visible:()=>enabled()&&groups.length,
  hasRoutes:()=>enabled()&&routes.length,
  moving:()=>enabled()&&!reduceMotion&&routes.some(r=>year<r.arrival)};
})();
