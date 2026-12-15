// A compact reader for the same dated records used by the map. Reading or
// replaying a route here never advances the score or the atlas playhead.
const roster=(()=>{
 const dialog=$('forces'),list=$('forceList'),filter=$('forceStory'),search=$('forceSearch');
 const article=$('forceArticle'),canvas=$('forceMap'),ctx=canvas.getContext('2d');
 const storyNumber=i=>String(i+1).padStart(2,'0');
 const element=(tag,value)=>{
  const el=document.createElement(tag);
  if(value!==undefined)el.textContent=value;
  return el;
 };
 const stamp=({row})=>row.date+' · '+row.place;
 // Numbered legions include Antony's XXXV. Index the exact number, so a
 // search for V never also returns IV, VI or XXXV.
 const ones=['','I','II','III','IV','V','VI','VII','VIII','IX'];
 const han=['','一','二','三','四','五','六','七','八','九'];
 const numerals=Array.from({length:40},(_,n)=>'X'.repeat(Math.floor(n/10))+ones[n%10]);
 const chinese=numerals.map((_,n)=>['','十','二十','三十'][Math.floor(n/10)]+han[n%10]);
 const normalize=word=>word.normalize('NFKC').toUpperCase().replace(/[\s·,，]/g,'');
 const records=geoData.stories.flatMap((story,i)=>{
  filter.add(new Option(storyNumber(i)+' · '+story.name,String(i)));
  return story.forces.map(row=>{
   const label=storyNumber(i)+' · '+story.name;
   const words=[label,row.unit,...row.labels,row.name,row.note,row.strength,stamp({row}),yearName(row.year),story.entries[row.index][1],
    ...row.path.map(p=>p[2]),...(row.order??[]).flat()].join(' ');
   const numbers=new Set(words.match(/\b[IVX]+\b/g)??[]);
   for(const [,first,last] of words.matchAll(/\b([IVX]+)–([IVX]+)\b/g)){
    const a=numerals.indexOf(first),b=numerals.indexOf(last);
    if(a>0)for(let n=a+1;n<b;n++)numbers.add(numerals[n]);
   }
   for(const [,n] of words.matchAll(/第([一二三四五六七八九十]+)军团/g)){
    const roman=numerals[chinese.indexOf(n)];
    if(roman)numbers.add(roman);
   }
   return {...marches.trail(row),story,i,label,words:normalize(words),numbers};
  });
 });
 let replayFlag,selected,results=[],site=-1,replay=0,noticeTimer;
 function matches(query,item){
  const digits=query.match(/^第?(\d{1,2}|[IVX]+|[一二三四五六七八九十]{1,3})(?:军团)?$/);
  if(!digits)return item.words.includes(query);
  const token=digits[1],n=Number(token)||chinese.indexOf(token);
  const roman=numerals[n]??token;
  if(/^[IVX]+$/.test(roman))return item.numbers.has(roman);
  return item.words.includes(query);
 }
 function showList(on){
  dialog.classList.toggle('choosing',on);
  $('chooseForce').setAttribute('aria-expanded',String(on));
  $('chooseForce').lastChild.textContent=on?'返回详情':'查找部队';
  if(on)list.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
 }
 function rebuild(preferred){
  const query=normalize(search.value);
  results=records.filter(item=>(filter.value===''||item.i===+filter.value)&&matches(query,item));
  $('resultCount').textContent=results.length?results.length+' 条部队记录':'没有找到记录，请更换关键词';
  list.replaceChildren();
  const fragment=document.createDocumentFragment();
  for(const item of results){
   const {row}=item,btn=element('button'),text=element('span');
   btn.style.setProperty('--unit',marches.colors[row.side]);
   btn.title=item.label+' · '+row.name;
   text.append(element('small',stamp(item)),element('b',row.labels.join('\n')));
   btn.append(standards.icon(row),text);
   btn.onclick=()=>{select(item);showList(false);if(!$('chooseForce').offsetWidth)return;article.focus()};
   item.button=btn;
   fragment.append(btn);
  }
  list.append(fragment);
  if(results.length)select(results.includes(preferred)?preferred:results[0]);
  else{
   stopReplay();
   article.hidden=true;
   $('forceDetail').classList.add('empty');
   $('forcePage').textContent='0 / 0';
   for(const btn of dialog.querySelectorAll('.forceActions button'))btn.disabled=true;
  }
 }
 function select(item){
  stopReplay();
  selected=item;site=-1;
  const {story,row,label}=item;
  $('forceNotice').textContent='';
  $('forceDetail').classList.remove('empty');
  article.hidden=false;
  for(const result of results)result.button.setAttribute('aria-current',String(result===item));
  item.button.scrollIntoView({block:'nearest'});
  const i=results.indexOf(item);
  for(const btn of dialog.querySelectorAll('.forceActions button'))btn.disabled=false;
  $('prevForce').disabled=!i;$('nextForce').disabled=i===results.length-1;
  $('forcePage').textContent=(i+1)+' / '+results.length;
  article.style.setProperty('--unit',marches.colors[row.side]);
  $('forceStamp').textContent=label+'　'+stamp(item);
  $('unitFlag').replaceChildren(standards.icon(row));
  $('unitName').textContent=row.name;
  $('unitNames').textContent=row.labels.length===1&&row.name.includes(row.labels[0])?'':row.labels.join('\n');
  $('unitReplay').replaceChildren();
  replayFlag=standards.mount(row,$('unitReplay'));
  replayFlag.button.classList.add('marching');
  $('unitStrength').textContent=row.strength;
  $('unitNote').textContent=row.note;
  $('unitOrder').replaceChildren(...(row.order??[]).map(([label,value,detail])=>{
   const part=element('div');
   part.append(element('small',label),element('strong',value),element('span',detail));
   return part;
  }));
  const named=row.path.filter(pt=>pt[2]),moves=named.length>1;
  const city=marches.inCity(row);
  const refs=city?[...row.refs,geoData.cityInset.source]:row.refs;
  $('unitSources').replaceChildren(element('h4','史料与参考'),...refs.map(([name,url])=>{
   const link=element('a',name);
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';
   link.insertAdjacentHTML('beforeend',icon('external'));return link;
  }));
  item.city=city;
  $('forceCaption').textContent=(city?'君士坦丁堡近景示意 · ':'')+(moves?'连线示意行程，演示速度与实际用时无关':'仅标所在区域');
  canvas.setAttribute('aria-label',row.unit+' · '+named.map(p=>p[2]).join('，经由 '));
  $('traceForce').hidden=!moves||reduceMotion;
  $('waypoints').replaceChildren(...named.map(([, ,name,size],k)=>{
   const btn=element('button'),group=element('span',name);
   btn.append(group);
   if(size)group.append(element('small',size));
   btn.setAttribute('aria-pressed','false');
   btn.onclick=()=>{stopReplay();highlight(site===k?-1:k);redraw()};
   return btn;
  }));
  article.scrollTop=0;
  redraw();
 }
 function highlight(i){
  if(i===site)return;
  site=i;
  [...$('waypoints').children].forEach((el,k)=>el.setAttribute('aria-pressed',String(k===site)));
 }
 function stopReplay(){
  cancelAnimationFrame(replay);replay=0;
  $('unitReplay').classList.remove('running');
  $('traceForce').innerHTML=icon('play')+'演示行迹';
 }
 $('traceForce').onclick=()=>{
  if(replay){stopReplay();highlight(-1);redraw();return}
  $('unitReplay').classList.add('running');
  const then=performance.now(),total=Math.max(3600,Math.min(9000,$('waypoints').childElementCount*1450));
  $('traceForce').innerHTML=icon('pause')+'结束演示';
  function frame(now){
   const t=clamp((now-then)/total,0,1);
   redraw(t);
   if(t<1)replay=requestAnimationFrame(frame);
   else stopReplay();
  }
  replay=requestAnimationFrame(frame);
 };
 function redraw(fraction){
  if(!dialog.open||!selected||article.hidden)return;
  const {row,city}=selected,{path}=row,color=marches.colors[row.side];
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const [l,r,t,b]=marches.bounds(path);
  const max=city?Math.min(w/9,h/5):Math.min(w/95,h/62);
  const scale=Math.min(max,(w-74)/Math.max(.1,r-l),(h-66)/Math.max(.1,b-t));
  const cx=(l+r)/2,cy=(t+b)/2;
  const project=([x,y])=>[(x-cx)*scale+w/2,(y-cy)*scale+h/2+9];
  if(city)marches.cityShore(ctx,project,w,h);
  else{
   ctx.imageSmoothingQuality='medium';
   ctx.drawImage(relief,...project([-5800,-3400]),11600*scale,6800*scale);
  }
  const points=path.map(project);
  const sites=points.filter((_,i)=>path[i][2]);
  const labels=city?geoData.cityInset.labels:cities.filter(c=>row.year>=c[4]).map(c=>[c[1],c[2],c[0]]);
  const occupied=sites.map(([x,y])=>[x-14,y-14,x+14,y+14]);
  replayFlag.button.hidden=fraction===undefined;
  let pointer;
  if(fraction!==undefined){
   pointer=marches.sample(selected,fraction);
   replayFlag.pos=project(pointer.world);
   occupied.push(...standards.replay([replayFlag],w,h));
  }
  const free=(x,y,a,b)=>x>=5&&y>=4&&x+a<=w-5&&y+b<=h-4&&
   !occupied.some(([l,t,r,bottom])=>x<r&&x+a>l&&y<bottom&&y+b>t);
  ctx.lineJoin='round';ctx.font='600 12px "Songti SC",serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [x,y,name] of labels){
   const [a,b]=project([x,y]),width=ctx.measureText(name).width+6;
   if(!free(a-width/2,b-9,width,18))continue;
   occupied.push([a-width/2-3,b-10,a+width/2+3,b+10]);
   ctx.lineWidth=3;ctx.strokeStyle='#fff5dddb';ctx.strokeText(name,a,b);
   ctx.fillStyle='#614934';ctx.fillText(name,a,b);
  }
  marches.route(ctx,points,color);
  if(pointer){
   const k=pointer.i;
   highlight(path.slice(0,k+1).filter(p=>p[2]).length-1);
   ctx.beginPath();
   for(let i=0;i<=k;i++)ctx.lineTo(...points[i]);
   ctx.lineTo(...replayFlag.pos);ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke();
  }
  for(const [i,[x,y]] of sites.entries()){
   marches.dot(ctx,x,y,3.6,i===0?'#fff1d6':color,i===0?color:'#fff1d6');
  }
  if(site!==-1&&!pointer)marches.dot(ctx,...sites[site],7,'#ffde8f',color);
 }
 function open(story,row){
  const preferred=records.find(item=>row?item.row===row:item.story===story&&item.row.start<=(scene?.elapsed??0)&&item.row.end>(scene?.elapsed??0))
   ??records.find(item=>item.story===story&&item.row.start>=(scene?.elapsed??0))
   ??records.findLast(item=>item.story===story);
  filter.value=story?String(geoData.stories.indexOf(story)):'';
  search.value='';
  showList(false);
  openDialog('forces');
  rebuild(preferred);
  if(!story){showList(true);if($('chooseForce').offsetWidth===0)search.focus()}
 }
 function visit(play){
  dialog.close();
  $('showForces').checked=true;
  $('keepTrails').disabled=false;
  situations.showForce(selected.story,selected.row);
  if(play)start();
 }
 $('openForces').onclick=()=>open(scene.story);
 $('forceIndex').onclick=()=>{$('storyMenu').close();open()};
 $('chooseForce').onclick=()=>{showList(!dialog.classList.contains('choosing'));redraw()};
 filter.onchange=search.oninput=()=>rebuild(selected);
 $('prevForce').onclick=()=>select(results[results.indexOf(selected)-1]);
 $('nextForce').onclick=()=>select(results[results.indexOf(selected)+1]);
 $('locateForce').onclick=()=>visit(false);
 $('playForce').onclick=()=>visit(true);
 $('shareForce').onclick=()=>{
  const {story,row,i}=selected;
  const url=new URL(location.href);
  url.hash='';url.search='';
  url.searchParams.set('episode',i+1);
  url.searchParams.set('event',story.ids[row.index]);
  url.searchParams.set('force',story.forces.filter(f=>f.index===row.index).indexOf(row)+1);
  if(reading)url.searchParams.set('read',1);
  return copyAtlasLink(url.href,()=>{
   $('forceNotice').textContent='已复制部队记录链接';
   clearTimeout(noticeTimer);
   noticeTimer=setTimeout(()=>{$('forceNotice').textContent=''},1800);
  });
 };
 dialog.addEventListener('close',stopReplay);
 new ResizeObserver(()=>redraw()).observe(canvas);
 return {open,redraw};
})();
