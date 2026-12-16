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
 function swatch(id,at){
  const relation=relations.find(r=>r.child===id&&r.a<=at&&at<=r.b);
  return [powerNames[id][0],relation?.colors[0]??colors[id][0]];
 }
 const subjects=new Map();
 const enabled=()=>$('showPowers').checked;
 const nameOf=r=>powerNames[r[2]][0];
 const successor=r=>powerNames[r[2]][2]==='successor';
 const colorOf=r=>subjects.get(r[2])?.colors??colors[r[2]];
 const romanClient=r=>typeof subjects.get(r[2])?.parent==='string';
 let current=[];
 function clients(){
  if(!enabled())return [];
  return current.filter(romanClient).map(record=>({
   record,name:nameOf(record),relation:subjects.get(record[2])
  }));
 }
 function update(at){
  current=powers.filter(([a,b])=>a<=at&&at<b).sort((a,b)=>a[3]-b[3]);
  subjects.clear();
  for(const rel of relations){
   if(year<rel.a||year>rel.b)continue;
   const parent=typeof rel.parent==='string'?active:current;
   if(parent.some(r=>r[2]===rel.parent)&&current.some(r=>r[2]===rel.child))subjects.set(rel.child,rel);
  }
 }
 function draw(){
  if(!enabled())return;
  // Roman fills and outlines have already been drawn. Keep the smaller
  // polities ahead of larger neighbours where the source maps overlap.
  border.save();
  border.globalCompositeOperation='destination-over';
  border.lineJoin='round';
  border.lineWidth=1.05/view.s;
  for(const r of current){
   const [fill,line]=colorOf(r),path=shapeOf(r);
   if(romanClient(r)&&administration.enabled()){
    // An inner broken line distinguishes client kingdoms from provinces
    // without covering their neighbour's fill or the imperial outline.
    border.save();border.clip(path,'evenodd');
    border.globalAlpha=.94;
    border.strokeStyle='#fff1cc';
    border.lineWidth=3.7/view.s;
    border.setLineDash([3.6/view.s,2.8/view.s]);
    border.stroke(path);border.restore();
   }
   border.strokeStyle=line;
   border.globalAlpha=.79;
   border.stroke(path);
   border.fillStyle=fill;
   border.globalAlpha=.6;
   border.fill(path,'evenodd');
  }
  border.restore();
 }
 const named=[];
 const contains=(r,x,y)=>border.isPointInPath(shapeOf(r),x*dpr,y*dpr,'evenodd');
 const inRome=(x,y)=>$('territory').checked&&active.some(r=>contains(r,x,y));
 function locations(){
  if(!enabled()||courtYear()<1261)return [];
  // Allow for the name's height and the padding around the event bubble.
  return current.filter(successor).map(r=>[...point(...r[5][0]),20]);
 }
 function hit(x,y){
  if(!enabled())return;
  const label=named.find(box=>Math.abs(x-box.x)<=box.w/2&&Math.abs(y-box.y)<=box.h/2);
  if(label)return label.record;
  if(inRome(x,y))return;
  return current.find(r=>contains(r,x,y));
 }
 // A city on the other side of a border still belongs there when
 // surrounding fills are switched off.
 const atCity=(x,y)=>current.find(r=>contains(r,x,y));
 function names(can,reserve,text,group){
  if(group!=='others')named.length=0;
  if(!enabled()||!$('labels').checked)return;
  const used=new Set();
  const regional=(!chosenView||chosenView==='rome')&&courtYear()>=1056;
  const minArea=chosenView==='west'?175:regional?(small()?175:500):small()?430:1000;
  for(let i=current.length-1;i>=0;i--){
   const r=current[i],name=nameOf(r),area=r[3]*view.s**2;
   const priority=regional&&successor(r);
   if(group!=='all'&&priority!==(group==='successors'))continue;
   if(used.has(name)||area<(priority?45:minArea))continue;
   const size=small()?11:area>22000?16:area>6500?14:12;
   labels.font='bold '+size+'px "Songti SC","Noto Serif CJK SC",serif';
   const w=labels.measureText(name).width+10,h=size+8;
   const [,line]=colorOf(r);
   const anchors=r[5].map(p=>point(...p));
   // A nearby city can occupy both centre points of a small principality.
   // Try short offsets too, but keep the label centre inside its borders.
   if(regional||area>8000){
    const [x,y]=anchors[0];
    if(regional)anchors.push([x,y+h*.6],[x,y-h*.6],[x-w*.3,y],[x+w*.3,y]);
    anchors.push([x,y-h],[x,y+h],[x-w*.6,y],[x+w*.6,y]);
   }
   const fits=([x,y])=>can(x-w/2,y-h/2,w,h);
   let slot=anchors.find(p=>fits(p)&&!inRome(...p)&&contains(r,...p));
   // A small surviving territory may have only enough room for its city.
   // Keep the name nearby with a short leader, never under another label.
   if(!slot&&priority){
    const dx=w/2+12;
    const offsets=[[-dx,0],[dx,0],[0,h],[0,-h],[-dx,h],[dx,h],[-dx,-h],[dx,-h],[0,2*h],[0,-2*h]];
    for(const [x,y] of anchors){
     if(x<5||x>W-5||y<5||y>H-5||inRome(x,y)||!contains(r,x,y))continue;
     slot=offsets.map(([a,b])=>[x+a,y+b]).find(fits);
     if(!slot)continue;
     labelLeader(x,y,...slot,w,h,line);
     break;
    }
   }
   if(!slot)continue;
   const [x,y]=slot;
   reserve(x-w/2,y-h/2,w,h);
   named.push({record:r,x,y,w,h});
   text(name,x,y,line,'#fff7e5e6',3);
   used.add(name);
  }
 }
 function periodOf(r){
  if(r[0]%100||r[1]%100)return mapDate();
  // A client may retain exactly the same outline before and after its
  // dependence. Bound the caption to the phase whose tint is visible.
  let start=r[0]/100,end=r[1]/100-1;
  for(const {child,a,b} of relations){
   if(child!==r[2])continue;
   if(year<a)end=Math.min(end,a-1);
   else if(year>b)start=Math.max(start,b+1);
   else{start=Math.max(start,a);end=Math.min(end,b)}
  }
  return rangeName(start||1,end||-1);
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
   period:periodOf(r),color:colorOf(r)[0],record:r,relation,
   district:administration.client(r),
   detail:link?'查看关系来源':'查看疆域资料',
   url:link?.url??powerNames[r[2]][3]??'https://github.com/Seshat-Global-History-Databank/cliopatria'};
 }
 return {update,draw,names,hit,select,subjects,locations,swatch,clients,atCity};
})();
