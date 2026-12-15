// Keep the original score's time scale for the recording and event cues.
const soundtrack=(()=>{
 const bands=[[-753,54],[-395,21],[-337,9],[-215,10],[476,14],[1190,8],[1453,0]];
 const stops=bands.map(([y,rate])=>({point:toTime(y),rate,seconds:0}));
 for(let i=1;i<stops.length;i++){
  const prev=stops[i-1];
  stops[i].seconds=prev.seconds+(stops[i].point-prev.point)/prev.rate;
 }
 function seconds(point){
  const s=stops.findLast(b=>b.point<=point);
  return s.rate?s.seconds+(point-s.point)/s.rate:s.seconds;
 }
 function pointAt(sec){
  const s=stops.findLast(b=>b.seconds<=sec);
  return s.point+(sec-s.seconds)*s.rate;
 }
 const pivot=seconds(toTime(627)),end=seconds(toTime(1453));
 const pace=readingClock(events,events.map(([y])=>seconds(toTime(y))),end,.5);
 const clockAt=point=>reading?pace.forward(seconds(point)):seconds(point);
 const positionAt=time=>pointAt(reading?pace.inverse(time):time);
 const tune=$('tune'),levels=$('mixVol'),preview=$('audition'),apply=$('applyMusic');
 const trackNames=[$('track0').textContent,$('track1').textContent];
 const credit=$('songCredit').textContent,resumeText=apply.textContent;
 const help=$('musicHelp').textContent;
 const clips=[null,null],custom=[false,false];
 let context,volume,session,anim,score,enabled=false,loading=0,scoreFailed=false;
 const blend=2.2,quick=.09,startDelay=.04;
 let outgoing=null,pausedScore=null;
 function error(message=''){
  $('musicError').textContent=message;
  $('musicError').hidden=!message;
 }
 function ready(){
  if(!context){
   context=new AudioContext({sampleRate:44100});
   volume=context.createGain();volume.gain.value=Number(levels.value)/100;
   volume.connect(context.destination);
  }
  if(context.state!=='running')context.resume().catch(()=>error('请在浏览器中允许播放声音后再试。'));
 }
 // The web edition loads the two voices as one file only on user interaction.
 // Keep the single-file offline edition independent of fetch and local CORS.
 async function readRecording(file='sons-of-mars.mp3',controller=new AbortController()){
  if(atlasScore&&file==='sons-of-mars.mp3'){
   const raw=atob(atlasScore),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return bytes.buffer;
  }
  const timer=setTimeout(()=>controller.abort(),30000);
  try{
   const response=await fetch('./'+file,{signal:controller.signal});
   if(!response.ok)throw new Error('音频请求失败 '+response.status);
   return await response.arrayBuffer();
  }finally{
   clearTimeout(timer);
  }
 }
 function updateRetry(){
  $('retryAudio').hidden=!enabled||!(scene?scene.audioError:scoreFailed);
 }
 async function loadScore(){
  if(score||loading)return;
  scoreFailed=false;updateRetry();
  loading++;refreshButtons();error();
  try{
   score=await context.decodeAudioData(await readRecording());
   clips.fill(score);
  }catch(e){
   // A failed main score must not mute the separately hosted episodes.
   scoreFailed=true;
   if(!scene)endSession(false,blend);
   error(atlasScore?'浏览器无法解码内置音频，请用新版浏览器打开。':'配乐未能载入，地图仍可播放。请重新打开配乐面板重试。');
   console.error(e);
  }finally{
   loading--;refreshButtons();updateRetry();
  }
  if(score&&playing&&enabled&&!scene)transport(true);
 }
 // Approximate equal-power crossfades with short, cancellable ramps. An
 // interrupted fade starts at the gain actually heard, even on rapid skips.
 function fade(track,up,duration,delay=0){
  const gain=track.bus.gain,now=context.currentTime;
  const level=up?0:gain.value;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(level,now);
  if(delay)gain.setValueAtTime(level,now+delay);
  for(let i=1;i<=16;i++){
   const angle=Math.PI*i/32;
   const value=up?Math.sin(angle):level*Math.cos(angle);
   gain.linearRampToValueAtTime(value,now+delay+duration*i/16);
  }
 }
 function release(track,duration=quick,delay=0){
  if(!track)return;
  fade(track,false,duration,delay);
  const stop=context.currentTime+delay+duration+.01;
  for(const voice of track.voices)voice.stop(stop);
 }
 function retire(track,duration,delay=0){
  release(outgoing);outgoing=null;
  if(!track)return;
  release(track,duration,delay);
  if(duration>quick&&track.voices.length){
   outgoing=track;
   track.voices[0].onended=()=>{if(outgoing===track)outgoing=null};
  }
 }
 // When switching again mid-fade, carry the loudest voice forward. It
 // may be the outgoing song, or the main score already playing underneath.
 function keepLead(){
  if(!outgoing&&!session?.next)return;
  const tracks=[session,outgoing,session?.next].filter(Boolean);
  outgoing=null;
  if(session)session.next=null;
  session=tracks.reduce((a,b)=>a.bus.gain.value>=b.bus.gain.value?a:b);
  for(const track of tracks)if(track!==session)release(track,.32);
 }
 function changeSpeed(){
  if(!playing||!enabled)return;
  if(!scene){transport(true);return}
  if(session?.movement!==scene)return;
  session.voices[0].loop=needsLoop(session.voices[0],scene.audioPosition);
  if(!session.finishing)return;
  // Keep the existing return audible as we retime it at the new speed.
  const next=session.next;
  session.next=null;session.finishing=false;
  const gain=session.bus.gain,now=context.currentTime,level=gain.value;
  gain.cancelScheduledValues(now);gain.setValueAtTime(level,now);
  gain.linearRampToValueAtTime(1,now+.5);
  if(next){
   const left=situations.remaining()/Number($('speed').value);
   prepareReturn(left,session.voices[0].buffer.duration-scene.audioPosition);
   retire(next,session.next?Math.min(left,blend):.5);
  }
 }
 function endSession(holdCaption=false,duration=quick,delay=0){
  if(!holdCaption)lyrics.clear();
  release(session?.next);
  retire(session,duration,delay);
  session=null;
 }
 function switchTo(next){
  const change=session&&session.movement!==next.movement;
  if(change)keepLead();
  const opening=next.movement&&next.offset<1;
  const quiet=next.movement?Math.max(0,next.movement.story.quietIntro-next.offset):0;
  // Carry the previous song through the silent opening of the Caesar track.
  const delay=change?Math.max(0,quiet-.65):0;
  let duration=change?(quiet>1?1.3:blend):opening?1.2:quick;
  if(change&&session.movement&&!session.voices[0].loop){
   const tail=session.voices[0].buffer.duration-(session.offset+context.currentTime-session.start);
   duration=Math.min(duration,Math.max(.25,tail));
  }
  endSession(false,duration,delay);
  session=next;
  fade(next,true,duration,delay);
 }
 // One audio clock controls both the map and the two vocal entries.
 // Map speed changes shorten the excerpts, never the playback speed of the recordings.
 function perform(from,rate,trial,carry=null){
  const bus=context.createGain();bus.connect(volume);
  const voices=[],start=context.currentTime+startDelay;
  const paced=reading&&!trial;
  const toPivot=((paced?pace.forward(pivot):pivot)-from)/rate;
  const total=trial?12:((paced?pace.total:end)-from)/rate;
  const at=start+toPivot,finish=start+total;
  if(custom.some(Boolean)||carry!==null&&(toPivot>0)!==(carry<pivot))carry=null;
  const track={bus,voices,start,from,rate,trial,parts:[],paced,continued:carry!==null};
  function voice(i,begin,stop,offset,fadeIn,fadeOut,loopStart,loopEnd){
   if(stop<=begin)return;
   const src=context.createBufferSource(),gain=context.createGain();
   src.buffer=clips[i];
   const duration=stop-begin;
   const peakTime=begin+Math.min(fadeIn,duration*.5);
   gain.gain.setValueAtTime(0,begin);
   gain.gain.linearRampToValueAtTime(1,peakTime);
   gain.gain.setValueAtTime(1,Math.max(peakTime,stop-fadeOut));
   gain.gain.linearRampToValueAtTime(0,stop);
   src.connect(gain);gain.connect(bus);
   if(loopStart!==undefined){
    src.loop=true;
    src.loopStart=loopStart;
    src.loopEnd=loopEnd;
    const n=src.loopEnd-src.loopStart;
    offset=src.loopStart+(i===1&&offset<0?offset:((offset%n)+n)%n);
   }
   src.start(begin,offset);
   src.stop(stop);
   if(src.buffer===score)track.parts.push({begin,stop,offset,loopStart,loopEnd});
   voices.push(src);
  }
  if(!paced&&carry===null&&!custom[0]&&!custom[1]){
   // Repeat only the current era's section when the map outlasts the recording.
   function passage(begin,stop,offset,fadeOut){
    const first=Math.max(start,begin),last=Math.min(stop,finish);
    if(first>=last)return;
    voice(0,first,last,offset+(first-begin),trial?.15:.09,fadeOut);
   }
   const east=end-pivot;
   for(let n=1;n<1/rate;n++){
    passage(at-(n+1)*pivot,at-n*pivot-.4,0,.55);
    passage(at+n*east,at+(n+1)*east,pivot,.09);
   }
   passage(at-pivot,at+east,0,trial?.48:rate>1?1.1:.09);
   return track;
  }
  const latinEnd=custom[0]?Number($('cue0').value):pivot-.4;
  if(toPivot>0){
   const offset=carry??(paced&&!custom[0]&&!watchingTransition?from/rate:latinEnd-toPivot);
   voice(0,start,at,offset,carry!==null?.025:trial?.15:.25,1.4,0,latinEnd);
  }
  const greekEntry=custom[1]?Number($('cue1').value):pivot;
  const overlap=Math.min(1.4,custom[1]?greekEntry:.4,Math.max(0,toPivot));
  const greekStart=Math.max(start,at-overlap);
  const keepGreek=carry!==null&&toPivot<=0;
  voice(1,greekStart,finish,keepGreek?carry-greekEntry:greekStart-at,keepGreek?.025:Math.max(overlap,.35),trial?.48:Math.min(4,2.6/rate),greekEntry,clips[1].duration);
  return track;
 }
 function stopPreview(){
  if(!session?.trial)return;
  cancelAnimationFrame(anim);endSession();
  $('mixCursor').hidden=true;
  $('mixStatus').textContent='尼尼微之战';
  preview.innerHTML=icon('play')+'<span>试听 12 秒</span>';
 }
 function showProgress(){
  const passed=Math.max(0,context.currentTime-session.start);
  if(passed>=12){stopPreview();return}
  lyrics.sync(session.parts,context.currentTime,true);
  $('mixCursor').style.left=(passed*100/12)+'%';
  $('mixStatus').textContent=passed<5.6?'拉丁语':passed<6?'交接':'希腊语';
  anim=requestAnimationFrame(showProgress);
 }
 function valid(){
  for(let i=0;i<2;i++){
   const input=$('cue'+i);
   if(custom[i]&&(!input.value||!input.checkValidity())){
    error('请将'+(i?'起唱点':'收尾点')+'设在 '+input.min+' 至 '+input.max+' 秒之间。');
    input.focus();return false;
   }
  }
  error();return true;
 }
 function updateEnabled(active){
  enabled=active;
  if(!active){
   lyrics.clear();
   discardMovements();
  }
  $('tuneButton').classList.toggle('enabled',active);
  $('disableMusic').hidden=!active;
  updateTitle(year);
 }
 function updateTitle(y){
  const key=y>=627?1:0;
  updateRetry();
  $('tuneButton').classList.toggle('greek',key===1);
  $('tuneButton').title=enabled?'配乐 · '+(scene?.story.title??$('track'+key).textContent):'地图配乐已关闭';
  $('songCredit').textContent=scene?scene.story.title+' · '+scene.story.artist:credit;
  apply.textContent=scene?'继续播放局势':resumeText;
 }
 // Keep the active song independent of the next one. In particular a pause
 // during the Caesar → Octavian handoff must not evict Caesar's recording.
 let movement=null,upcoming=null;
 function discardMovements(){
  movement?.controller.abort();
  upcoming?.controller.abort();
  movement=upcoming=null;
 }
 function requestMovement(story){
  const item={story,controller:new AbortController()};
  readRecording(story.recording,item.controller)
   .then(bytes=>context.decodeAudioData(bytes))
   .then(buffer=>{
    item.buffer=buffer;
    if(item===movement&&enabled&&playing&&scene?.story===story)playMovement();
   },e=>{
    if(item!==movement&&item!==upcoming)return;
    item.failed=true;
    if(item===movement&&scene?.story===story){
     scene.audioError=true;
     updateRetry();
     if(playing)endSession(false,blend);
    }
    console.error('局势配乐载入失败',story.name,e);
   });
  return item;
 }
 function warm(story){
  if(!enabled||!context||movement?.story===story||upcoming?.story===story)return;
  upcoming?.controller.abort();
  upcoming=requestMovement(story);
 }
 function playMovement(){
  if(movement?.story!==scene.story||movement.failed){
   const readyNext=upcoming?.story===scene.story&&!upcoming.failed;
   if(readyNext){
    movement?.controller.abort();
    movement=upcoming;
    upcoming=null;
   }else{
    discardMovements();
    movement=requestMovement(scene.story);
   }
  }
  scene.audioError=false;
  updateRetry();
  if(!movement.buffer)return;
  const src=context.createBufferSource(),bus=context.createGain();
  src.buffer=movement.buffer;
  const start=context.currentTime,offset=scene.audioPosition%src.buffer.duration;
  src.loop=needsLoop(src,offset);
  src.connect(bus);bus.connect(volume);
  src.start(start,offset);
  switchTo({bus,voices:[src],movement:scene,start,offset,previous:start});
 }
 // At normal speed let the last note finish, so the crossfade back to
 // the main score never catches the first beat of a second pass.
 function needsLoop(src,offset){
  return situations.remaining()/Number($('speed').value)>src.buffer.duration-offset+.05;
 }
 function showVerse(){
  if(enabled&&!scene.audioError)lyrics.show(scene.story.verses,scene.audioPosition);
 }
 // Bring the main score in before the last note dies. Back-time its entry
 // so the audio clock reaches the exit year exactly as the map gets there.
 function prepareReturn(left,untilEnd){
  const natural=Math.abs(untilEnd-left)<.1;
  const lead=natural?scene.story.quietTail+1.6:blend;
  if(left>lead||left<=0||session.finishing)return;
  const duration=Math.min(left,blend);
  if(situations.following())return;
  if(!scene.standalone&&scene.story.end<maxTime&&score&&left>.05){
   const point=scene.story.end;
   const rate=timelineRate();
   session.next=perform(clockAt(point)-(left-startDelay)*rate,rate,false);
   fade(session.next,true,duration);
   session.handoff=context.currentTime+duration/2;
  }else if(natural)return;
  fade(session,false,duration);
  session.finishing=true;
 }
 function sceneStep(dt){
  if(session?.movement!==scene){
   scene.audioPosition+=dt;
   return dt;
  }
  const now=context.currentTime,elapsed=now-session.previous;
  session.previous=now;
  const length=session.voices[0].buffer.duration;
  scene.audioPosition=(session.offset+now-session.start)%length;
  const left=situations.remaining()/Number($('speed').value)-elapsed;
  prepareReturn(left,length-scene.audioPosition);
  if(session.next&&now>=session.handoff)lyrics.sync(session.next.parts,now,false);
  else showVerse();
  return elapsed;
 }
 function transport(on,choosing=false){
  if(!scene&&movement)discardMovements();
  if(!on&&!scene&&session?.parts&&!session.trial){
   pausedScore={point:t,offset:lyrics.recordingPosition(session.parts,context.currentTime),
    paced:session.paced,rate:session.rate,continued:session.continued};
  }
  if(scene||!enabled)pausedScore=null;
  if(choosing&&session){
   // Pause the calendar, leaving a little music under the episode picker.
   keepLead();
   const gain=session.bus.gain,now=context.currentTime,level=gain.value;
   gain.cancelScheduledValues(now);gain.setValueAtTime(level,now);
   gain.linearRampToValueAtTime(Math.min(level,.48),now+.6);
   gain.linearRampToValueAtTime(0,now+8);
   for(const voice of session.voices)voice.stop(now+8.01);
   return;
  }
  if(!on||!enabled){endSession(!on&&(!!scene||year!==1453));return}
  ready();
  if(!scene&&session?.next){
   const next=session.next;
   const position=next.from+(context.currentTime-next.start)*next.rate;
   if(Math.abs(position-clockAt(t))<.1*next.rate){
    release(session);
    session=next;
    return;
   }
  }
  // While decoding a new song, keep the last one audible. The map and
  // captions must never follow that old song's clock.
  if(scene){playMovement();return}
  if(!score){loadScore();return}
  // A pace toggle retimes the next language change. Keep the current
  // syllable through that change, including a pause followed by resume.
  let carry=null;
  if(session?.parts&&!session.trial)carry=lyrics.recordingPosition(session.parts,context.currentTime+startDelay);
  else if(pausedScore?.point===t&&(pausedScore.paced!==reading||pausedScore.rate!==timelineRate()||pausedScore.continued))carry=pausedScore.offset;
  pausedScore=null;
  switchTo(perform(clockAt(t),timelineRate(),false,carry));
 }
 function time(dt){
  // Slow downloads must not block the year slider. On arrival transport()
  // seeks to the current year, including after a drag or speed change.
  if(atlasScore&&enabled&&!score&&loading)return t;
  if(!session||session.trial||session.movement)return positionAt(clockAt(t)+dt*timelineRate());
  const now=context.currentTime;
  lyrics.sync(session.parts,now,false);
  const elapsed=Math.max(0,now-session.start);
  return positionAt(session.from+elapsed*session.rate);
 }
 function refreshButtons(){
  $('watchTransition').disabled=$('musicStart').disabled=apply.disabled=preview.disabled=loading>0||!score;
  for(let i=0;i<2;i++)$('reset'+i).disabled=$('choose'+i).disabled=loading>0||!score;
  $('musicHelp').textContent=loading?'正在读取音频…':scene?'局势使用独立配乐。换曲和 627 年接唱设置只影响通史。':custom.some(Boolean)?'替换的曲目不显示歌词，刷新后恢复内置原唱。':help;
 }
 async function load(i,file){
  loading++;refreshButtons();error();stopPreview();
  const label=$('track'+i);
  const old=label.textContent;
  label.textContent='正在读取音频…';
  try{
   let audio;
   if(file){
    audio=await context.decodeAudioData(await file.arrayBuffer());
    if(audio.duration<1)throw Error('音频不足一秒');
   }else{
    audio=score;
   }
   clips[i]=audio;custom[i]=!!file;
   label.title=label.textContent=file?file.name:trackNames[i];
   updateTitle(year);
   $('cueRow'+i).hidden=$('reset'+i).hidden=!file;
   if(file){
    const cue=$('cue'+i);
    cue.min=i?0:.1;cue.max=Math.floor((audio.duration-(i?.1:0))*100)/100;
    cue.value=i?0:Math.min(Number(cue.max),Math.ceil((pivot-.15)*100)/100);
    $('len'+i).textContent='全长 '+audio.duration.toFixed(1)+' 秒';
   }
  }catch(e){
   label.textContent=old;error('无法读取音频，请选择可播放的 MP3 或 WAV 文件。');
  }finally{
   loading--;refreshButtons();
  }
 }
 for(let i=0;i<2;i++){
  const picker=$('file'+i),cue=$('cue'+i);
  $('choose'+i).onclick=()=>{stopPreview();picker.click()};
  picker.onchange=()=>{if(picker.files.length)load(i,picker.files[0]);picker.value=''};
  $('reset'+i).onclick=()=>load(i,null);
  cue.oninput=()=>{stopPreview();error()};
 }
 $('tuneButton').onclick=()=>{
  openDialog('tune');
  lyrics.clear();
  if(!window.AudioContext){
   error('此浏览器不能播放配乐，请换用新版浏览器。');
   for(const b of tune.querySelectorAll('button:not([data-close])'))b.disabled=true;
   return;
  }
  ready();refreshButtons();loadScore();
 };
 tune.addEventListener('close',()=>{stopPreview();if(enabled&&!valid())updateEnabled(false)});
 preview.onclick=()=>{
  if(session?.trial){stopPreview();return}
  if(!valid())return;
  ready();switchTo(perform(pivot-6,1,true));
  preview.innerHTML=icon('pause')+'<span>停止试听</span>';
  $('mixCursor').hidden=false;
  showProgress();
 };
 levels.oninput=()=>{
  $('mixLevel').value=levels.value+'%';
  volume?.gain.setTargetAtTime(Number(levels.value)/100,context.currentTime,.025);
 };
 apply.onclick=$('watchTransition').onclick=$('musicStart').onclick=e=>{
  if(!valid())return;
  stopPreview();ready();updateEnabled(true);tune.close();
  if(e.currentTarget.id==='watchTransition'){
   if(scene)situations.leave();
   $('speed').value='1';setFollow(true);seek(positionAt(clockAt(toTime(627))-6*timelineRate()),'drag');
   watchingTransition=true;
  }
  const fromBeginning=e.currentTarget.id==='musicStart';
  if(fromBeginning)$('speed').value='1';
  start(fromBeginning);
 };
 $('disableMusic').onclick=()=>{stopPreview();updateEnabled(false);tune.close()};
 $('retryAudio').onclick=()=>playing?transport(true):start();
 $('speed').addEventListener('change',changeSpeed);
 updateEnabled(!!window.AudioContext);
 return {time,seconds,clockAt,changeSpeed,transport,stopPreview,updateTitle,warm,sceneStep,showVerse};
})();
