// A movement has its own score clock and dated stops. The world map keeps
// using its existing year coordinate, including its jump over year zero.
const situations=(()=>{
 const stories=geoData.stories,menu=$('storyMenu'),intro=$('overture');
 const range=$('episodeScrub'),panel=$('episodeTime'),acts=$('acts');
 const preview=$('episodePreview');
 let drag=null;
 const clock=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0');
 const numeral=i=>['I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i];
 const years=story=>rangeName(story.entries[0][0],story.entries.at(-1)[0]);
 const duration=story=>reading?story.pace.total:story.duration;
 const elapsedAt=at=>reading?scene.story.pace.forward(at):at;
 const remaining=()=>duration(scene.story)-elapsedAt(scene.elapsed);
 function showClock(){
  const stamp=clock(elapsedAt(scene.elapsed))+' / '+clock(duration(scene.story));
  if($('episodeClock').textContent!==stamp)$('episodeClock').textContent=stamp;
 }
 function datePoint(entry){
  const when=entry[10],match=when.match(/^(\d+)月(?:(\d+)日)?/);
  const month=match?Number(match[1]):({春:4,夏:7,秋:10,冬:12}[when]??1);
  return toTime(entry[0])+(month-1+(Number(match?.[2]??1)-1)/31)/12;
 }
 function camera(){
  const entry=scene.story.entries[scene.index],span=entry[11];
  const offset=portrait()||$('story').classList.contains('compact')?0:$('story').offsetWidth+30;
  const s=Math.min((W-offset-24)/span,(H-32)/(.66*span));
  if(marches.active())return marches.camera(entry,offset,s);
  return constrain({x:entry[3]-offset*.46/s,y:entry[4]+Math.min(H*.045,22)/s,s});
 }
 function layout(active){
  document.body.classList.toggle('inEpisode',active);
  drag=null;preview.hidden=true;
  $('time').hidden=active;panel.hidden=!active;
  for(const [id,label] of [['back',active?'上个局势事件':'后退一年'],['forward',active?'下个局势事件':'前进一年']]){
   $(id).title=label;$(id).setAttribute('aria-label',label);
  }
  $('callouts').replaceChildren();
  callouts=active?makeCallouts(scene.story.entries,scene.story):makeCallouts(events);
 }
 function position(story,elapsed){
  const i=story.times.findLastIndex(at=>at<=elapsed);
  const entry=story.entries[i],next=story.entries[i+1];
  const from=story.points[i];
  // Do not enter the next event's year in January while still reading the
  // previous caption. Traverse the intervening years, then land on its date.
  const until=next&&next[0]!==entry[0]?toTime(next[0]):story.points[i+1]??from;
  const mix=(elapsed-story.times[i])/((story.times[i+1]??story.duration)-story.times[i]);
  // Leave time to follow a dated march before crossing a gap of several
  // years. The score, chapter boundaries and any dates inside a year stay put.
  const newYear=Math.floor(from)+1;
  const longGap=until>newYear&&(newYear-from)/(until-from)<.8&&story.forces.some(row=>row.index===i);
  let point=from+(until-from)*mix;
  if(longGap)point=mix<.8?from+(newYear-from)*mix/.8:newYear+(until-newYear)*(mix-.8)/.2;
  const month=Math.min(12,Math.floor((point-Math.floor(point))*12+.00001)+1);
  // Interpolation is only as precise as the recorded dates. The event
  // card keeps its own date while the current map and clock move together.
  const dated=entry[10].endsWith('月')&&next?.[10].includes('月')&&until>from&&until-from<=1;
  const when=dated?month+'月':toYear(point)===entry[0]?entry[10]:'';
  return {i,point,when};
 }
 function render(mode){
  const {story,elapsed}=scene;
  const {i,point,when}=position(story,elapsed);
  const changed=i!==scene.index||mode!=='play';
  const entry=story.entries[i];
  const dateChanged=when!==scene.when;
  scene.index=i;
  scene.when=when;
  seek(point,mode,changed?i:undefined);
  if(dateChanged&&!changed)showLegendDate();
  const label=mapDate();
  if(changed||$('episodeDate').textContent!==label){
   $('episodeDate').textContent=label;
   range.setAttribute('aria-valuetext',label+'，'+(year===entry[0]?'':'此前 '+yearName(entry[0])+' ')+entry[6]+'，'+entry[1]);
  }
  showClock();
  range.value=elapsed;
  panel.style.setProperty('--played',(elapsed/story.duration*100)+'%');
  if(changed){
   const act=story.acts.findLastIndex(([k])=>k<=i);
   [...acts.children].forEach((btn,k)=>btn.setAttribute('aria-current',String(k===act)));
   [...$('episodeMarks').children].forEach((dot,k)=>dot.classList.toggle('passed',k<=i));
  }
 }
 function scrub(seconds,mode){
  scene.audioPosition=scene.elapsed=seconds;
  pause();intro.hidden=true;preview.hidden=true;
  setFollow(true);render(mode);soundtrack.showVerse();
  // Seeking can replace a verse with one of exactly the same height.
  // In that case ResizeObserver won't run after the map laid out without it.
  if(!$('lyrics').hidden)labelsInView();
 }
 function jump(index,resume=false){
  const k=clamp(index,0,scene.story.times.length-1);
  scrub(scene.story.times[k],'jump');
  if(resume)start();
 }
 function enter(story,standalone=false,entryIndex=null){
  const i=stories.indexOf(story);
  scene={story,standalone,elapsed:0,index:0,audioPosition:0};
  layout(true);setFollow(true);
  $('skipEpisode').firstElementChild.textContent=standalone?'返回通史':'跳过局势';
  $('skipEpisode').setAttribute('aria-label',$('skipEpisode').firstElementChild.textContent);
  $('episodeName').textContent=String(i+1).padStart(2,'0')+' · '+story.name;
  $('episodeName').title=story.title+' · '+story.artist;
  range.max=story.duration;
  $('episodeMarks').replaceChildren(...story.times.map(at=>{
   const mark=document.createElement('i');mark.style.left=at/story.duration*100+'%';return mark;
  }));
  acts.replaceChildren(...story.acts.map(([index,name],k)=>{
   const btn=document.createElement('button');btn.textContent=name;
   const end=story.acts[k+1]?story.times[story.acts[k+1][0]]:story.duration;
   btn.style.setProperty('--span',end-story.times[index]);
   btn.title=yearName(story.entries[index][0])+' · '+story.entries[index][1];
   btn.onclick=()=>jump(index,playing);
   return btn;
  }));
  intro.hidden=true;
  if(entryIndex!==null){
   // A search result or shared link is a reading position, not autoplay.
   scrub(story.times[entryIndex],'jump');
   soundtrack.updateTitle(year);
   return;
  }
  if(!reduceMotion){
   intro.querySelector('b').textContent=numeral(i);
   intro.querySelector('h2').textContent=story.name;
   intro.querySelector('.titleLatin').textContent=story.latin;
   intro.querySelector('.titleYears').textContent=years(story);
   intro.style.setProperty('--length',Math.min(2.65,3.5/Number($('speed').value))+'s');
   void intro.offsetWidth;
   intro.hidden=false;
  }
  render('jump');
  soundtrack.updateTitle(year);
  if(playing)soundtrack.transport(true);
  else start();
 }
 const automaticOn=()=>$('autoEpisodes').checked&&chosenView==='rome'&&$('follow').checked;
 function following(){
  if(scene.standalone||!automaticOn())return;
  const next=stories[stories.indexOf(scene.story)+1];
  if(next?.begin===scene.story.end)return next;
 }
 function finish(){
  if(scene.standalone){pause();leave();return}
  const next=following();
  if(next&&playing){enter(next);return}
  leave(next?.begin??scene.story.end);
 }
 function leave(point=t){
  scene=null;intro.hidden=true;layout(false);
  showTimeline();seek(point,'jump',chosenEvent(toYear(point)));
  soundtrack.updateTitle(year);
  if(t>=maxTime)pause();
  else playState(playing);
 }
 function check(next){
  // The language-change demo starts before episode VIII and needs to
  // reach the Greek voice in 627 without entering that episode.
  if(watchingTransition||!automaticOn())return false;
  const story=stories.find(s=>s.begin>=t);
  if(!story)return false;
  if(story.begin<=next){enter(story);return true}
  if(soundtrack.clockAt(story.begin)-soundtrack.clockAt(t)<5*timelineRate())soundtrack.warm(story);
  return false;
 }
 function advance(dt){
  const rate=Number($('speed').value);
  const advanceBy=soundtrack.sceneStep(dt)*rate;
  scene.elapsed=reading?scene.story.pace.inverse(elapsedAt(scene.elapsed)+advanceBy):scene.elapsed+advanceBy;
  // Caesar's last scene and Octavian's first share 44 BCE. Let the last
  // note play under the next opening instead of relaunching the main score.
  const left=remaining();
  if(left<5*rate){
   const next=following();
   if(next){
    soundtrack.warm(next);
    if(left<=Math.min(1.1*rate,1.1)){enter(next);return}
   }
  }
  if(scene.elapsed<scene.story.duration){render('play');return}
  if(!scene.standalone){finish();return}
  scene.elapsed=scene.story.duration;
  render('play');pause();lyrics.clear();
 }
 stories.forEach((story,i)=>{
  story.pace=readingClock(story.entries,story.times,story.duration);
  story.begin=Math.max(toTime(story.entries[0][0]),stories[i-1]?.end??0);
  let previous=story.begin;
  story.points=story.entries.map(entry=>previous=Math.max(previous,datePoint(entry)));
  story.end=Math.min(toTime(1453),story.points.at(-1));
  const button=document.createElement('button');
  button.innerHTML='<b>'+numeral(i)+'</b><span><strong>'+story.name+'</strong><small>'+years(story)+'　·　'+clock(story.duration)+'</small><em>'+story.title+' · '+(story.verses.length?'双语歌词':'器乐')+'</em></span>'+icon('play');
  button.onclick=()=>{menu.close();enter(story,true)};
  $('episodeList').append(button);
  const p=document.createElement('p'),link=document.createElement('a');
  link.href=story.source;link.textContent=story.title+' · '+story.artist;
  p.append('《'+story.name+'》　',link);
  if(story.translationSource||story.lyricSource){
   const reference=document.createElement('a');
   reference.href=story.translationSource??story.lyricSource;
   reference.textContent=story.translationSource?'中文参考':'原文参考';
   p.append(' · ',reference);
  }
  $('trackSources').append(p);
 });
 $('openStories').onclick=$('episodeName').onclick=()=>{
  $('storiesHeading').textContent=reading?'局势 · 慢读':'局势';
  openDialog('storyMenu');
  const buttons=$('episodeList').children;
  const current=stories.indexOf(scene?.story);
  for(const [i,story] of stories.entries()){
   buttons[i].setAttribute('aria-current',String(i===current));
   buttons[i].querySelector('small').textContent=years(story)+'　·　'+clock(duration(story));
  }
  if(current>=0)buttons[current].scrollIntoView({block:'center'});
 };
 menu.addEventListener('close',()=>{if(!playing)soundtrack.transport(false)});
 $('skipEpisode').onclick=finish;
 // Use the width of the drawn rail. A native slider's thumb inset can
 // otherwise put a tap on the previous event, especially on narrow screens.
 function pointAtEvent(e){
  const {story}=scene,box=range.getBoundingClientRect();
  const x=clamp(e.clientX-box.left,0,box.width);
  let seconds=x/box.width*story.duration;
  if(box.width-x<=3)seconds=story.duration;
  else if(!drag||Math.abs(e.clientX-drag.start)<4){
   let distance=e.pointerType==='mouse'?7:10;
   for(const at of story.times){
    const d=Math.abs(at/story.duration*box.width-x);
    if(d<distance){seconds=at;distance=d}
   }
  }
  if(drag&&seconds!==scene.elapsed)scrub(seconds,'drag');
  const {i,point,when}=position(story,seconds);
  const [year,title,,,,,place]=story.entries[i],current=toYear(point);
  preview.firstElementChild.textContent=mapDate(current,when)+' · '+place+'　'+clock(elapsedAt(seconds));
  preview.lastElementChild.textContent=(current===year?'':'此前 '+yearName(year)+' · ')+title;
  preview.hidden=false;
  const margin=preview.offsetWidth/2;
  preview.style.left=clamp(x,margin,box.width-margin)+'px';
 }
 range.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();range.focus({preventScroll:true});range.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,start:e.clientX};
  if(playing)pause();
  pointAtEvent(e);
 };
 range.onpointermove=e=>{
  if(drag?e.pointerId===drag.id:e.pointerType==='mouse')pointAtEvent(e);
 };
 range.onpointerleave=()=>{if(!drag)preview.hidden=true};
 range.onlostpointercapture=range.onpointercancel=range.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  if(e.type==='pointerup')pointAtEvent(e);
  drag=null;preview.hidden=true;
 };
 range.oninput=()=>scrub(Number(range.value),'drag');
 intro.onanimationend=e=>{if(e.target===intro)intro.hidden=true};
 function showForce(story,row){
  if(scene?.story===story)jump(row.index);
  else enter(story,true,row.index);
 }
 return {camera,advance,check,leave,jump,following,remaining,showClock,showForce,openEvent:(story,index)=>enter(story,true,index)};
})();
