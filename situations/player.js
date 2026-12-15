// A movement has its own score clock and dated stops. The world map keeps
// using its existing year coordinate, including its jump over year zero.
const situations=(()=>{
 const stories=geoData.stories,menu=$('storyMenu'),intro=$('overture');
 const range=$('episodeScrub'),panel=$('episodeTime'),acts=$('acts');
 const clock=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0');
 const numeral=i=>['I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i];
 const years=story=>rangeName(story.entries[0][0],story.entries.at(-1)[0]);
 function datePoint(entry){
  const when=entry[10],match=when.match(/^(\d+)月(?:(\d+)日)?/);
  const month=match?Number(match[1]):({春:4,夏:7,秋:10,冬:12}[when]??1);
  return toTime(entry[0])+(month-1+(Number(match?.[2]??1)-1)/31)/12;
 }
 function camera(){
  const entry=scene.story.entries[scene.index],span=entry[11];
  const offset=portrait()||$('story').classList.contains('compact')?0:$('story').offsetWidth+30;
  const s=Math.min((W-offset-24)/span,(H-32)/(.66*span));
  return constrain({x:entry[3]-offset*.46/s,y:entry[4]+Math.min(H*.045,22)/s,s});
 }
 function layout(active){
  document.body.classList.toggle('inEpisode',active);
  $('time').hidden=active;panel.hidden=!active;
  for(const [id,label] of [['back',active?'上个局势事件':'后退一年'],['forward',active?'下个局势事件':'前进一年']]){
   $(id).title=label;$(id).setAttribute('aria-label',label);
  }
  $('callouts').replaceChildren();
  callouts=active?makeCallouts(scene.story.entries,scene.story):makeCallouts(events);
 }
 function render(mode){
  const {story,elapsed}=scene;
  const i=story.times.findLastIndex(at=>at<=elapsed);
  const changed=i!==scene.index||mode!=='play';
  const from=story.points[i],until=story.points[i+1]??from;
  const mix=(elapsed-story.times[i])/((story.times[i+1]??story.duration)-story.times[i]);
  scene.index=i;
  const point=from+(until-from)*mix;
  seek(point,mode,changed?i:undefined);
  const entry=story.entries[i],next=story.entries[i+1];
  // Only interpolate a calendar month where both ends are dated within
  // the year. Undated entries keep the precision of their sources.
  const dated=entry[10]&&next?.[10]&&until>from&&until-from<=1&&!entry[10].includes('日');
  const month=Math.floor((point-Math.floor(point))*12+.00001)+1;
  const date=dated&&mix>.16?yearName(year)+' '+month+' 月':yearName(year)+(year===entry[0]&&entry[10]?' '+entry[10]:'');
  const label='时间　'+date;
  if(changed||$('episodeDate').textContent!==label){
   $('episodeDate').textContent=label;
   range.setAttribute('aria-valuetext',label+'，'+entry[6]+'，'+entry[1]);
  }
  const stamp=scene.audioError?'配乐未载入':clock(elapsed)+' / '+clock(story.duration);
  if($('episodeClock').textContent!==stamp)$('episodeClock').textContent=stamp;
  range.value=elapsed;
  panel.style.setProperty('--played',(elapsed/story.duration*100)+'%');
  if(changed){
   const act=story.acts.findLastIndex(([k])=>k<=i);
   [...acts.children].forEach((btn,k)=>btn.setAttribute('aria-current',String(k===act)));
   [...$('episodeMarks').children].forEach((dot,k)=>dot.classList.toggle('passed',k<=i));
  }
 }
 function scrub(seconds,mode){
  pause();intro.hidden=true;
  scene.audioPosition=scene.elapsed=seconds;
  setFollow(true);render(mode);soundtrack.showVerse();
  $('skipEpisode').firstElementChild.textContent='跳过局势';
 }
 function jump(index,resume=false){
  const k=clamp(index,0,scene.story.times.length-1);
  scrub(scene.story.times[k],'jump');
  if(resume)start();
 }
 function enter(story,standalone=false){
  const i=stories.indexOf(story);
  scene={story,standalone,elapsed:0,index:0,audioPosition:0};
  layout(true);setFollow(true);
  $('skipEpisode').firstElementChild.textContent='跳过局势';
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
  if(!automaticOn())return false;
  const story=stories.find(s=>s.begin>=t);
  if(!story)return false;
  if(story.begin<=next){enter(story);return true}
  if(soundtrack.seconds(story.begin)-soundtrack.seconds(t)<5*timelineRate())soundtrack.warm(story);
  return false;
 }
 function advance(dt){
  const rate=Number($('speed').value);
  scene.elapsed+=soundtrack.sceneStep(dt)*rate;
  // Caesar's last scene and Octavian's first share 44 BCE. Let the last
  // note play under the next opening instead of relaunching the main score.
  const left=scene.story.duration-scene.elapsed;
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
  $('skipEpisode').firstElementChild.textContent='返回通史';
  $('play').title='重播局势';$('play').setAttribute('aria-label','重播局势');
 }
 stories.forEach((story,i)=>{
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
  openDialog('storyMenu');
  const buttons=$('episodeList').children;
  const current=stories.indexOf(scene?.story);
  for(let i=0;i<buttons.length;i++)buttons[i].setAttribute('aria-current',String(i===current));
  if(current>=0)buttons[current].scrollIntoView({block:'center'});
 };
 menu.addEventListener('close',()=>{if(!playing)soundtrack.transport(false)});
 $('skipEpisode').onclick=finish;
 range.oninput=()=>scrub(Number(range.value),'drag');
 intro.onanimationend=e=>{if(e.target===intro)intro.hidden=true};
 return {camera,advance,check,leave,jump,following};
})();
