// Presets use the same projected kilometres as the Roman camera path.
const views={
 all:[850,-410,7390,5410],
 med:[285,115,5740,2720],
 east:[2440,465,4010,3290],
 west:[-805,-1400,2610,2070],
 north:[1070,-1780,3840,3010]
};
let chosenView='rome';
function regionalView(){
 const [x,y,w,h]=views[chosenView];
 const panel=portrait()||$('story').classList.contains('compact')?0:$('story').offsetWidth+24;
 const tools=chosenView==='west'&&portrait()?18:0;
 const s=Math.min((W-panel-28-tools)/w,(H-Math.min(84,H*.21))/h);
 return constrain({x:x+(tools-panel*.44)/s,y:y-(portrait()?15:0)/s,s});
}
for(const button of $('views').children)button.onclick=()=>{
 clearTip();
 const key=button.dataset.view;
 setFollow(key==='rome',key);
 moveTo(key==='rome'?automatic():regionalView());
};

const neighbours=(()=>{
 const {powers,powerNames}=geoData;
 // The base palette is fixed across every border change. Only a dated
 // dependency changes a polity's colour to a tint of its suzerain.
 function mixColor(hex,target,amount){
  const rgb=[1,3,5].map((pos,i)=>Math.round(parseInt(hex.slice(pos,pos+2),16)*(1-amount)+target[i]*amount));
  return 'rgb('+rgb.join(',')+')';
 }
 const outline=color=>mixColor(color,[31,26,23],.51);
 const colors=powerNames.map(([,color])=>[color,outline(color)]);
 const relations=geoData.subjects.map(([a,b,child,parent,kind,shade,url])=>{
  const base=typeof parent==='string'?palette[parent][0]:colors[parent][0];
  const fill=mixColor(base,[255,247,217],[.29,.51,.4][shade]);
  return {a,b,child,parent,kind,url,base,colors:[fill,outline(base)]};
 });
 const subjects=new Map();
 const enabled=()=>$('showPowers').checked;
 const nameOf=r=>powerNames[r[2]][0];
 const colorOf=r=>subjects.get(r[2])?.colors??colors[r[2]];
 let current=[],leaving=[],entering=new Set(),started=-500;
 function update(animate,mapYear=year){
  const next=powers.filter(([a,b])=>a<=mapYear&&mapYear<=b).sort((a,b)=>a[3]-b[3]);
  subjects.clear();
  for(const rel of relations){
   if(mapYear<rel.a||mapYear>rel.b)continue;
   const parent=typeof rel.parent==='string'?active:next;
   if(parent.some(r=>r[2]===rel.parent)&&next.some(r=>r[2]===rel.child))subjects.set(rel.child,rel);
  }
  if(next.some((r,i)=>current[i]!==r)||next.length!==current.length){
   leaving=current.filter(r=>!next.includes(r));
   entering=new Set(next.filter(r=>!current.includes(r)));
   current=next;
   started=animate&&!reduceMotion?performance.now():-500;
  }
  if(!animate)started=-500;
 }
 function draw(now){
  if(!enabled())return false;
  const mix=playing?clamp((now-started)/Math.min(260,320/timelineRate()),0,1):1;
  // Roman fills and outlines have already been drawn. Keep the smaller
  // polities ahead of larger neighbours where the source maps overlap.
  border.save();
  border.globalCompositeOperation='destination-over';
  border.lineJoin='round';
  border.lineWidth=1.05/view.s;
  function paint(r,alpha){
   const [fill,line]=colorOf(r),path=shapeOf(r);
   border.strokeStyle=line;
   border.globalAlpha=.79*alpha;
   border.stroke(path);
   border.fillStyle=fill;
   border.globalAlpha=.6*alpha;
   border.fill(path,'evenodd');
  }
  for(const r of current)paint(r,entering.has(r)?mix:1);
  if(mix<1)for(const r of leaving)paint(r,1-mix);
  border.restore();
  return mix<1;
 }
 const named=[];
 const contains=(r,x,y)=>border.isPointInPath(shapeOf(r),x*dpr,y*dpr,'evenodd');
 const inRome=(x,y)=>$('territory').checked&&active.some(r=>contains(r,x,y));
 function hit(x,y){
  if(!enabled())return;
  const label=named.find(box=>Math.abs(x-box.x)<=box.w/2&&Math.abs(y-box.y)<=box.h/2);
  if(label)return label.record;
  if(inRome(x,y))return;
  return current.find(r=>contains(r,x,y));
 }
 function names(can,reserve,text){
  named.length=0;
  if(!enabled()||!$('labels').checked)return;
  const used=new Set();
  for(let i=current.length-1;i>=0;i--){
   const r=current[i],name=nameOf(r),area=r[3]*view.s**2;
   if(used.has(name)||area<(chosenView==='west'?175:small()?430:1000))continue;
   const size=small()?11:area>22000?16:area>6500?14:12;
   labels.font='bold '+size+'px "Songti SC","Noto Serif CJK SC",serif';
   const w=labels.measureText(name).width+10,h=size+8;
   const [,line]=colorOf(r);
   const anchors=r[5].map(p=>point(...p));
   if(area>8000){
    const [x,y]=anchors[0];
    for(const [dx,dy] of [[0,-h],[0,h],[-w*.6,0],[w*.6,0]]){
     anchors.push([x+dx,y+dy]);
    }
   }
   for(const [x,y] of anchors){
    if(!can(x-w/2,y-h/2,w,h)||inRome(x,y)||!contains(r,x,y))continue;
    reserve(x-w/2,y-h/2,w,h);
    named.push({record:r,x,y,w,h});
    text(name,x,y,line,'#fff7e5e6',3);
    used.add(name);
    break;
   }
  }
 }
 function select(r,x,y){
  pause();
  const link=subjects.get(r[2]);
  const dependents=[...subjects.values()].filter(rel=>rel.parent===r[2]).map(rel=>powerNames[rel.child][0]);
  let relation='';
  if(link){
   const parent=link.parent==='r'?polity(year):link.parent==='e'?'东罗马帝国':powerNames[link.parent][0];
   relation=link.kind+' · 宗主为'+parent;
  }else if(dependents.length)relation='属国与纳贡方 · '+dependents.join('、');
  selection={pos:[view.x+(x-W/2)/view.s,view.y+(y-H/2)/view.s],title:nameOf(r),
   period:rangeName(r[0],r[1]||-1),color:colorOf(r)[0],record:r,relation,
   detail:link?'查看关系来源':'查看疆域资料',
   url:link?.url??'https://github.com/Seshat-Global-History-Databank/cliopatria'};
 }
 return {update,draw,names,hit,select,subjects};
})();
