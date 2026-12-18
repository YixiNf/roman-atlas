// The political layer owns the shoreline. Administrative masks can only
// divide an existing Roman fill. No district creates an event or a pin.
const administration=(()=>{
 const {units,frames,paths,edges,sources,fringes,remainders}=geoData.districts;
 const inks={r:'#582019',w:'#582019',e:'#37183f',n:'#37183f',t:'#172b56',i:'#633a15'};
 const enabled=()=>$('territory').checked&&$('showDistricts').checked;
 const rims=new Map();
 const areas=new Map(),lines=new Map(),pieces=new Map();
 const shape=id=>{
  if(!areas.has(id))areas.set(id,new Path2D(paths[id]));
  return areas.get(id);
 };
 const piece=row=>{
  if(!pieces.has(row))pieces.set(row,new Path2D(row[0]));
  return pieces.get(row);
 };
 const touches=(path,x,y,rule='evenodd')=>border.isPointInPath(path,x*dpr,y*dpr,rule);
 // Administrative rings have opposite winding for holes. Use nonzero
 // at rounded coastal joins so two touching fills cannot cancel out.
 const inDistrict=(r,x,y)=>touches(r.outline,x,y,'nonzero');
 const contains=(r,x,y)=>inDistrict(r,x,y)&&touches(shapeOf(r.owner),x,y);
 const title=u=>u.name+(['本土分区','行省群'].includes(u.kind)?'':u.kind);
 const ruler=owner=>owner[2]==='n'&&courtYear()>=1261?'东罗马':palette[owner[2]][2];
 const visible=()=>enabled()&&active.length>0;
 const client=record=>clients.find(c=>c.record===record);
 let remaining=[],hovered;
 const namesInUse=new Set(),printed=new Set();
 let current=[],groups=[],layers=[],clients=[],marker='';
 // Cache the combined paths while the camera pans. Administrative rules
 // update on the same beat as the political layer, never on a separate timer.
 function update(at){
  hovered=undefined;
  if(!enabled()){
   current=[];layers=[];groups=[];clients=[];remaining=[];namesInUse.clear();return;
  }
  const owners=new Map(active.map(r=>[r[2],r]));
  clients=neighbours.clients().map(({record,name,relation})=>({
   owner:owners.get(relation.parent),record,color:relation.colors[0],frame:[record[3],null,record[5]],
   unit:{name,kind:'属国',native:'',seat:'',url:relation.url}
  }));
  const list=[];
  for(const unit of units){
   const span=unit.spans.find(([a,b])=>a<=at&&at<b);
   if(!span)continue;
   const owner=owners.get(span[2]);
   const frame=frames[span[3]];
   if(owner)list.push({unit,owner,frame,seat:frame[3]?unit.seat:'',outline:shape(unit.path)});
  }
  list.sort((a,b)=>b.frame[0]-a.frame[0]);
  marker=year<297?(list.some(r=>r.unit.kind==='行省')?'行省界':'行政区划'):year<535?'管区与行省':
         list.some(r=>r.unit.kind==='军区')?'军区界':'行政区界';
  if(current.length===list.length&&list.every(({unit,owner,frame},i)=>
    current[i].unit===unit&&current[i].owner===owner&&current[i].frame===frame))return;
  current=list;
  namesInUse.clear();
  const sets=new Map(),lookup=new Map();
  for(const item of current){
   const {unit,owner}=item;
   lookup.set(unit.path,item);
   namesInUse.add(unit.name);
   if(!unit.parent)continue;
   const key=owner[2]+unit.parent;
   if(!sets.has(key)){
    const short=unit.parent.replace(/(管区|总督区|本土|行省|大区)$/,'');
    sets.set(key,{name:unit.parent,short,owner,entries:[],area:0,outline:new Path2D()});
   }
   const group=sets.get(key);
   group.entries.push(item);group.area+=item.frame[0];
  }
  groups=[...sets.values()].sort((a,b)=>b.area-a.area);
  // Selection and labels share the same coastal extensions. Never
  // mutate the base Path2D: the adjacent district can change with time.
  remaining=[];
  for(const row of remainders){
   for(const [a,b,key,join] of row[3]){
    if(at<a||at>=b)continue;
    const item=lookup.get(join);
    if(item?.owner[2]===key){
     if(item.outline===shape(join))item.outline=new Path2D(item.outline);
     item.outline.addPath(piece(row));
    }else remaining.push([owners.get(key),row]);
   }
  }
  for(const group of groups)for(const item of group.entries)group.outline.addPath(item.outline);
  layers=[];
  for(const owner of owners.values()){
   const main=new Path2D(),fine=new Path2D(),outer=new Path2D();
   for(const [i,edge] of edges.entries()){
    const [a,b,path]=edge,u=lookup.get(a),v=lookup.get(b);
    if(u?.owner!==owner||v?.owner!==owner)continue;
    if(!lines.has(i))lines.set(i,new Path2D(path));
    const left=u.unit.parent,right=v.unit.parent;
    const rule=left!==right?outer:left?fine:main;
    rule.addPath(lines.get(i));
   }
   for(const [a,b,who,id] of fringes[1]){
    if(who!==owner[2]||at<a||at>=b)continue;
    if(!rims.has(id))rims.set(id,new Path2D(fringes[0][id]));
    fine.addPath(rims.get(id));
   }
   layers.push({owner,main,fine,outer});
  }
 }
 function paint(owner){
  if(!enabled())return;
  const layer=layers.find(r=>r.owner===owner);
  if(!layer)return;
  const {main,fine,outer}=layer;
  const s=view.s,detail=clamp((s-.15)/.5,0,1);
  border.save();
  border.clip(shapeOf(owner),'evenodd');
  border.lineJoin='round';border.lineCap='round';
  // One political wash. A narrow light edge beneath the ink keeps the
  // boundaries legible on the shaded relief without a second colour key.
  function rule(path,width,alpha){
   border.lineWidth=width/s;
   border.save();border.translate(0,.65/s);
   border.globalAlpha=.28;border.strokeStyle='#ffedbf';border.stroke(path);
   border.restore();
   border.globalAlpha=alpha;border.strokeStyle=inks[owner[2]];border.stroke(path);
  }
  rule(fine,.88+.48*detail,.68+.14*detail);
  rule(main,1.12+.46*detail,.82);
  rule(outer,1.75+1.05*detail,.96);
  if(detail>.12){
   border.globalAlpha=detail*.9;border.lineWidth=1/s;
   border.strokeStyle='#ffdb96';border.stroke(outer);
  }
  border.restore();
 }
 function key(){
  if(!visible())return '';
  const color=palette[active[0][2]][0];
  return '<button type="button" class="stat" id="districtKey" style="--district:'+color+
   '" aria-label="查看当前罗马行政区" aria-haspopup="dialog" title="查看当年区划并定位"><b></b><span>'+marker+'</span>'+icon('right')+'</button>';
 }
 function caption(item){
  if(!item)return marker;
  const {owner,unit}=item;
  if(item.regional)return ruler(owner)+' · '+unit.name;
  if(item.record)return '属国 · '+unit.name;
  return (unit.parent?unit.parent+' · ':'')+title(unit);
 }
 function hover(item){
  if(hovered===item)return false;
  hovered=item;
  return true;
 }
 function highlight(){
  const item=selection?.district||hovered,el=$('districtKey')?.querySelector('span');
  if(el){
   const word=caption(item);
   if(el.textContent!==word){
    el.textContent=word;
    el.parentElement.classList.toggle('selected',!!item);
    el.parentElement.style.setProperty('--district',item?.color||palette[(item?.owner||active[0])[2]][0]);
    el.parentElement.setAttribute('aria-label',word+'，查看当前罗马行政区');
    labelLegend();
   }
  }
  if(!item||item.regional&&!item.outline)return;
  labels.save();earth(labels);
  const realm=shapeOf(item.record||item.owner),path=item.record?realm:item.outline;
  const pinned=!!selection?.district;
  labels.clip(realm,'evenodd');
  labels.fillStyle=pinned?'#ffdc8069':'#ffe8a439';
  labels.fill(path,item.record?'evenodd':'nonzero');
  // Trace the inside of the actual intersection, including shorelines
  // and borders that cut through an older province.
  if(path!==realm)labels.clip(path,'nonzero');
  labels.lineJoin='round';
  for(const edge of path===realm?[path]:[path,realm]){
   labels.lineWidth=(pinned?6:4)/view.s;labels.strokeStyle='#522c1a99';labels.stroke(edge);
   labels.lineWidth=(pinned?3.8:2.4)/view.s;labels.strokeStyle=pinned?'#ffdd76':'#ffedb4';labels.stroke(edge);
  }
  labels.restore();
 }
 function names(can,reserve,text){
  printed.clear();
  if(!visible()||!$('labels').checked)return;
  const s=view.s,chosen=selection?.district,compact=small();
  const overview=s<(compact ? .26 : .32);
  const groupSize=compact?12:s<.2?13:14;
  labels.save();
  const towns=new Set(hitCities.map(p=>cityName(p.i)));
  function label(item,word,group){
   const {owner,frame:[area,bounds,positions,,axis]}=item;
   const selected=!group&&item===chosen;
   const district=group||item;
   if(!group&&towns.has(word))word=title(item.unit);
   let size=compact?12:clamp(Math.round(12+Math.sqrt(area)*s/48),13,17);
   if(group)size=groupSize;
   if(selected)size=compact?13:16;
   const width=(bounds[2]-bounds[0])*s;
   if(!group&&(area*s*s<1200||width<word.length*size*.82))return;
   // Avoid anchoring a mainland diocese to a small offshore dependency
   // when a town or an event already occupies its central position.
   if(group&&area*s*s<235)return;
   labels.font='700 '+size+'px "Songti SC","Noto Serif CJK SC",serif';
   // Space short titles out along the land. Leave the lettering in place
   // on hover and keep long names and diocese titles horizontal.
   const room=width/(word.length*size);
   const spread=!selected&&!group&&room>2&&word.length<7;
   const display=spread?[...word].join(room>3?'\u2009\u2009':'\u2009'):word;
   const w=labels.measureText(display).width+6,h=size+6;
   const slope=!group&&!selected&&word.length<7&&axis;
   for(const angle of slope?[slope,0]:[0]){
    const cos=Math.cos(angle*Math.PI/180),sin=Math.sin(angle*Math.PI/180);
    const bw=w*cos+h*Math.abs(sin),bh=w*Math.abs(sin)+h*cos;
    // Test the footprint of the first and last characters rather than
    // just the baseline. A parent name may cross only its own provinces.
    const dx=(w-6)*.45*cos,dy=(w-6)*.45*sin,tx=-size*.36*sin,ty=size*.36*cos;
    for(const pos of positions){
     const [cx,cy]=point(...pos);
     for(const [x,y] of [[cx,cy],[cx,cy-h],[cx,cy+h],[cx-w*.44,cy],[cx+w*.44,cy]]){
      if(!can(x-bw/2,y-bh/2,bw,bh)||!contains(item,x,y))continue;
      if(!contains(district,x-dx+tx,y-dy+ty)||!contains(district,x-dx-tx,y-dy-ty)||
         !contains(district,x+dx+tx,y+dy+ty)||!contains(district,x+dx-tx,y+dy-ty))continue;
      const lit=selected||!group&&item===hovered;
      text(display,x,y,inks[owner[2]],lit?'#ffefbc':'#ffe7c7db',lit?3:2.1,angle);
      printed.add(group?group.short:item.unit.name);
      reserve(x-bw/2-3,y-bh/2-2,bw+6,bh+4);
      return true;
     }
    }
   }
  }
  if(chosen&&!chosen.record&&!chosen.regional){
   const full=title(chosen.unit),short=chosen.unit.short||chosen.unit.name;
   if(!label(chosen,full)&&full!==short&&!towns.has(short))label(chosen,short);
  }
  if(overview)for(const group of groups){
   if(group.area*s*s<1500||group.entries.includes(chosen))continue;
   // Keep the geographical part where the full administrative title
   // would cross a boundary or crowd the overview.
   if(s>=.18&&group.entries.some(r=>label(r,group.name,group)))continue;
   group.entries.some(r=>label(r,group.short,group));
  }
  for(const item of current){
   const {unit}=item;
   if(item===chosen)continue;
   if(overview&&unit.parent&&(unit.parent!==chosen?.unit.parent||item.owner!==chosen?.owner))continue;
   const keyUnit=unit.kind==='总督区'||unit.kind==='大区'||unit.kind==='管区';
   label(item,keyUnit?title(unit):(unit.short||unit.name));
  }
  labels.restore();
 }
 function ownerAt(x,y){
  if(!visible())return;
  // The last fill is on top where two simplified contours meet.
  for(let i=active.length-1;i>=0;i--)if(touches(shapeOf(active[i]),x,y))return active[i];
 }
 function hit(x,y,primaryOnly=false){
  const owner=ownerAt(x,y);
  if(!owner)return;
  const main=current.find(r=>r.owner===owner&&inDistrict(r,x,y));
  if(main||primaryOnly)return main;
  // No precise administrative assignment. Only decode the local patch
  // on demand, without adding a permanent map label or border.
  const px=view.x+(x-W/2)/view.s,py=view.y+(y-H/2)/view.s;
  for(const [realm,row] of remaining){
   const [,name,[l,t,r,b]]=row;
   if(owner!==realm||px<l||px>r||py<t||py>b)continue;
   const outline=piece(row);
   if(touches(outline,x,y))return {owner,regional:true,outline,unit:{name:name||'区划未详'}};
  }
  // Canvas and the kilometre grid can disagree on a boundary pixel.
  return {owner,regional:true,unit:{name:'区划未详'}};
 }
 function city(x,y){
  if(!visible())return;
  const direct=hit(x,y);
  if(direct)return direct;
  const power=neighbours.atCity(x,y);
  if(power)return client(power);
  // A named port may lie just seaward of the simplified shoreline.
  // Only snap city pins, and only to a single unambiguous district.
  const radius=2.5*view.s,near=new Set();
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6;
   const area=hit(x+radius*Math.cos(angle),y+radius*Math.sin(angle),true);
   if(area)near.add(area);
  }
  if(near.size===1)return near.values().next().value;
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
  const selected=selection?.district,context=$('districtContext');
  context.hidden=!selected;
  if(selected){
   const heading=document.createElement('strong');
   heading.textContent=caption(selected);
   const note=selected.regional?'这片土地的行政分界未详，仅标示当时的控制范围。':selected.unit.note;
   context.replaceChildren(heading,note||(selected.seat?'治所 · '+selected.seat:selected.unit.native));
  }
  const list=$('districtItems');
  const render=()=>{
   const query=$('districtQuery').value.trim().toLowerCase();
   const frag=document.createDocumentFragment(),sections=new Map();
   for(const item of [...current,...clients]){
    const {unit:u,owner}=item;
    const heading=item.record?ruler(owner)+'属国':
     (active.length>1?ruler(owner)+' · ':'')+(u.parent||u.kind);
    if(![title(u),u.kind,heading,u.native,item.seat||''].some(s=>s.toLowerCase().includes(query)))continue;
    if(!sections.has(heading))sections.set(heading,[]);
    sections.get(heading).push(item);
   }
   for(const [section,items] of sections){
    const heading=document.createElement('h3');
    heading.textContent=section;frag.append(heading);
    for(const item of items){
     const u=item.unit,btn=document.createElement('button'),entry=document.createElement('div');
     const name=document.createElement('strong'),native=document.createElement('small');
     name.textContent=u.name;
     native.textContent=(u.parent?u.kind+' · ':'')+u.native+(item.seat?'　治所 · '+item.seat:'');
     btn.title='在地图上定位'+title(u);
     btn.append(name);if(native.textContent)btn.append(native);btn.onclick=()=>focus(item);
     if(u.note&&item!==selected){
      const note=document.createElement('small');note.textContent=u.note;btn.append(note);
     }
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
  return printed.has(name)||!!hit(x,y,true);
 }
 return {enabled,update,paint,names,key,hit,city,ownerAt,client,hover,highlight,select,replaces,replacesRegion};
})();
