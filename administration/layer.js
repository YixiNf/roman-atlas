// The political layer owns the shoreline. Administrative masks can only
// divide an existing Roman fill. No district creates an event or a pin.
const administration=(()=>{
 const {units,frames,paths,edges,tints,sources,fringes}=geoData.districts;
 const enabled=()=>$('territory').checked&&$('showDistricts').checked;
 const rims=new Map();
 const areas=new Map(),lines=new Map(),lookup=new Map();
 const shape=id=>{
  if(!areas.has(id))areas.set(id,new Path2D(paths[id]));
  return areas.get(id);
 };
 const touches=(path,x,y)=>border.isPointInPath(path,x*dpr,y*dpr,'evenodd');
 const contains=(r,x,y)=>touches(shapeOf(r.owner),x,y)&&touches(shape(r.unit.path),x,y);
 const title=u=>u.name+(['本土分区','行省群','征服区','首都辖区'].includes(u.kind)?'':u.kind);
 const visible=()=>enabled()&&current.length>0;
 const namesInUse=new Set(),printed=new Set();
 let current=[],groups=[],layers=[],clients=[],marker='';
 // Cache the combined paths while the camera pans. Administrative rules
 // update on the same beat as the political layer, never on a separate timer.
 function update(at){
  if(!enabled()){
   current=[];layers=[];groups=[];clients=[];namesInUse.clear();return;
  }
  const owners=new Map(active.map(r=>[r[2],r]));
  clients=neighbours.clients().map(({record,name,relation})=>({
   owner:owners.get(relation.parent),record,frame:[record[3],null,record[5]],
   unit:{name,kind:'属国',native:'',seat:'',url:relation.url}
  }));
  const list=[];
  for(const unit of units){
   const span=unit.spans.find(([a,b])=>a<=at&&at<b);
   if(!span)continue;
   const owner=owners.get(span[2]);
   if(owner)list.push({unit,owner,frame:frames[span[3]]});
  }
  list.sort((a,b)=>b.frame[0]-a.frame[0]);
  if(current.length===list.length&&list.every(({unit,owner,frame},i)=>
    current[i].unit===unit&&current[i].owner===owner&&current[i].frame===frame))return;
  current=list;
  lookup.clear();namesInUse.clear();
  const sets=new Map();
  for(const item of current){
   const {unit,owner}=item;
   lookup.set(unit.path,item);
   namesInUse.add(unit.name);
   if(!unit.parent)continue;
   const key=owner[2]+unit.parent;
   if(!sets.has(key))sets.set(key,{name:unit.parent,entries:[],area:0});
   const group=sets.get(key);
   group.entries.push(item);group.area+=item.frame[0];
  }
  groups=[...sets.values()].sort((a,b)=>b.area-a.area);
  marker=year<297?'行省界':year<535?'管区与行省':
         current.some(r=>r.unit.kind==='军区')?'军区界':'行政区界';
  layers=[];
  for(const owner of owners.values()){
   const parts=current.filter(r=>r.owner===owner);
   if(!parts.length)continue;
   const main=new Path2D(),fine=new Path2D(),fills=[];
   for(const {unit:{path}} of parts){
    const n=tints[path];
    (fills[n]??=new Path2D()).addPath(shape(path));
   }
   for(const [i,edge] of edges.entries()){
    const [a,b,path]=edge,u=lookup.get(a),v=lookup.get(b);
    if(u?.owner!==owner||v?.owner!==owner)continue;
    if(!lines.has(i))lines.set(i,new Path2D(path));
    const sub=u.unit.parent&&u.unit.parent===v.unit.parent;
    (sub?fine:main).addPath(lines.get(i));
   }
   for(const [a,b,who,id] of fringes[1]){
    if(who!==owner[2]||at<a||at>=b)continue;
    if(!rims.has(id))rims.set(id,new Path2D(fringes[0][id]));
    fine.addPath(rims.get(id));
   }
   layers.push({owner,main,fine,fills});
  }
 }
 function paint(owner){
  if(!enabled())return;
  const layer=layers.find(r=>r.owner===owner);
  if(!layer)return;
  const {main,fine,fills}=layer;
  const east=owner[2]==='e'||owner[2]==='n';
  const wash=east?['#ffebc5','#3e174e','#dfbaf0','#681a46','#a6589d']:
                  ['#ffedbb','#731e1b','#ffae74','#852d13','#bc3424'];
  border.save();
  border.clip(shapeOf(owner),'evenodd');
  border.globalCompositeOperation='source-atop';
  fills.forEach((path,i)=>{
   border.globalAlpha=[.15,.165,.062,.071,0][i]||0;
   border.fillStyle=wash[i]||wash[0];border.fill(path,'evenodd');
  });
  border.globalCompositeOperation='source-over';
  border.lineJoin='round';border.lineCap='round';
  function stroke(path,width,alpha){
   border.strokeStyle=east?'#442148':'#752919';
   border.globalAlpha=.57;
   border.lineWidth=(width+.95)/view.s;border.stroke(path);
   border.strokeStyle='#fff0c9';
   border.globalAlpha=alpha;
   border.lineWidth=width/view.s;border.stroke(path);
  }
  const width=clamp(1.1+view.s*.56,1.13,1.72);
  stroke(fine,width*.88,.89);
  stroke(main,width,.97);
  border.restore();
 }
 function key(){
  if(!visible())return '';
  const color=palette[current[0].owner[2]][0];
  return '<button type="button" class="stat" id="districtKey" style="--district:'+color+
   '" aria-label="查看当前罗马行政区" aria-haspopup="dialog" title="查看当年区划并定位"><b></b><span>'+marker+'</span>'+icon('right')+'</button>';
 }
 function highlight(){
  const item=selection?.district,el=$('districtKey')?.querySelector('span');
  if(el){
   const prefix=item?.unit.parent&&!small()?item.unit.parent+' · ':'';
   const word=!item?marker:item.record?'属国 · '+item.unit.name:prefix+title(item.unit);
   if(el.textContent!==word){
    el.textContent=word;
    el.parentElement.classList.toggle('selected',!!item);
    el.parentElement.style.setProperty('--district',palette[(item||current[0]).owner[2]][0]);
    el.parentElement.setAttribute('aria-label',word+'，查看当前罗马行政区');
    labelLegend();
   }
  }
  if(!item)return;
  labels.save();earth(labels);
  const path=item.record?shapeOf(item.record):shape(item.unit.path);
  labels.clip(shapeOf(item.record||item.owner),'evenodd');
  labels.fillStyle='#fff0ad50';labels.fill(path,'evenodd');
  labels.lineWidth=3.7/view.s;labels.strokeStyle='#5c372eab';labels.stroke(path);
  labels.lineWidth=1.7/view.s;labels.strokeStyle='#ffe69a';labels.stroke(path);
  labels.restore();
 }
 function names(can,reserve,text){
  printed.clear();
  if(!visible()||!$('labels').checked)return;
  const s=view.s,chosen=selection?.district;
  labels.save();
  const towns=new Set(hitCities.map(p=>cityName(p.i)));
  function label(item,word,group=false){
   const {owner,frame:[area,bounds,positions]}=item;
   const selected=!group&&item===chosen;
   if(!group&&towns.has(word))word=title(item.unit);
   const size=selected?(small()?13:15):small()?11:group||s>.45?13:12;
   const [l,t,r,b]=bounds;
   if(!selected&&!group&&(area*s*s<1450||(r-l)*s<word.length*size*.96))return;
   // Avoid anchoring a mainland diocese to a small offshore dependency
   // when a town or an event already occupies its central position.
   if(group&&area*s*s<345)return;
   labels.font='600 '+size+'px "Songti SC","Noto Serif CJK SC",serif';
   const w=labels.measureText(word).width+8,h=size+7;
   for(const pos of positions){
    const [cx,cy]=point(...pos);
    for(const [x,y] of [[cx,cy],[cx,cy-h],[cx,cy+h],[cx-w*.44,cy],[cx+w*.44,cy]]){
     if(!can(x-w/2,y-h/2,w,h)||!contains(item,x,y))continue;
     if(!group&&!selected&&(!contains(item,x-w*.41,y)||!contains(item,x+w*.41,y)))continue;
     if(group&&item.unit.parent&&(!touches(shapeOf(owner),x-w*.24,y)||!touches(shapeOf(owner),x+w*.24,y)))continue;
     const ink=owner[2]==='e'||owner[2]==='n'?'#432345':'#632519';
     labels.globalAlpha=selected?1:.94;
     text(word,x,y,ink,selected?'#ffebaf':'#ffedcee0',selected?3:2.5);
     printed.add(group?word.replace(/管区$|总督区$|本土$/,''):item.unit.name);
     reserve(x-w/2-3,y-h/2-2,w+6,h+4);
     return true;
    }
   }
  }
  if(chosen&&!chosen.record)label(chosen,title(chosen.unit));
  if(s<.34)for(const {name,entries,area} of groups){
   if(area*s*s<1500||entries.includes(chosen))continue;
   entries.some(r=>label(r,name,true));
  }
  for(const item of current){
   const {unit}=item;
   if(item===chosen||s<.34&&unit.parent)continue;
   const keyUnit=unit.kind==='总督区'||unit.kind==='大区'||unit.kind==='管区';
   label(item,keyUnit?title(unit):(unit.short||unit.name),keyUnit);
  }
  labels.restore();
 }
 function hit(x,y){
  if(!visible())return;
  const owner=layers.find(l=>touches(shapeOf(l.owner),x,y))?.owner;
  if(!owner)return;
  return current.find(r=>r.owner===owner&&touches(shape(r.unit.path),x,y));
 }
 function select(item){
  pause();selection={district:item};
 }
 function focus(item){
  $('districtList').close();clearTip();select(item);
  const panel=!portrait()&&!$('story').classList.contains('compact')?$('story').offsetWidth+36:0;
  const [x,y]=item.frame[2][0],span=Math.sqrt(item.frame[0]);
  const [left,top,right,bottom]=item.frame[1]||[-span,-span,span,span];
  const scale=Math.min((W-panel)*.69/(right-left),(H-40)*.66/(bottom-top),2.1);
  manual({x:x-panel*.45/scale,y:y-10/scale,s:scale},true);
 }
 function index(){
  if(!visible())return;
  $('districtDate').textContent=mapDate();
  $('districtQuery').value='';
  const list=$('districtItems');
  const render=()=>{
   const query=$('districtQuery').value.trim().toLowerCase();
   const frag=document.createDocumentFragment(),sections=new Map();
   for(const item of [...current,...clients]){
    const {unit:u,owner}=item;
    const heading=item.record?(owner[2]==='e'?'东罗马属国':'罗马属国'):
     (active.length>1?palette[owner[2]][2]+' · ':'')+(u.parent||u.kind);
    if(![title(u),u.kind,heading,u.native,u.seat].some(s=>s.toLowerCase().includes(query)))continue;
    if(!sections.has(heading))sections.set(heading,[]);
    sections.get(heading).push(item);
   }
   for(const [section,items] of sections){
    const heading=document.createElement('h3');
    heading.textContent=section;frag.append(heading);
    for(const item of items){
     const u=item.unit,btn=document.createElement('button'),entry=document.createElement('div');
     const name=document.createElement('strong'),native=document.createElement('small');
     name.textContent=u.name;native.textContent=u.native+(u.seat?'　治所 · '+u.seat:'');
     btn.title='在地图上定位'+title(u);
     btn.append(name);if(native.textContent)btn.append(native);btn.onclick=()=>focus(item);
     const link=document.createElement('a');
     link.textContent='资料 ↗';link.href=u.url||sources[u.source];link.target='_blank';link.rel='noopener noreferrer';
     link.setAttribute('aria-label',u.name+'的资料');
     entry.append(btn,link);frag.append(entry);
    }
   }
   if(!sections.size)frag.append('本期未找到该区划');
   list.replaceChildren(frag);list.scrollTop=0;
  };
  $('districtQuery').oninput=render;render();
  openDialog('districtList');
 }
 $('legend').addEventListener('click',e=>{if(e.target.closest('#districtKey'))index()});
 function replaces(group){
  if(!visible()||group.radius)return false;
  return namesInUse.has(group.name.replace(/^罗马属|行省$/g,''));
 }
 function replacesRegion(name,x,y){
  return printed.has(name)||!!hit(x,y);
 }
 return {enabled,update,paint,names,key,hit,highlight,select,replaces,replacesRegion};
})();
