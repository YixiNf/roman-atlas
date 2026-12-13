// The scale is the original timeline's years per real second at 1×.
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
 const tune=$('tune'),levels=$('mixVol'),preview=$('audition'),apply=$('applyMusic');
 const trackNames=[$('track0').textContent,$('track1').textContent];
 const help=$('musicHelp').textContent;
 const clips=[null,null],custom=[false,false];
 let context,volume,session,anim,score,enabled=false,loading=0;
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
 async function readRecording(){
  if(atlasScore){
   const raw=atob(atlasScore),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return bytes.buffer;
  }
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),30000);
  try{
   const response=await fetch('./sons-of-mars.mp3',{signal:controller.signal});
   if(!response.ok)throw new Error('音频请求失败 '+response.status);
   return await response.arrayBuffer();
  }finally{
   clearTimeout(timer);
  }
 }
 async function loadScore(){
  if(score||loading)return;
  loading++;refreshButtons();error();
  try{
   score=await context.decodeAudioData(await readRecording());
   clips.fill(score);
  }catch(e){
   updateEnabled(false);
   error(atlasScore?'浏览器无法解码内置音频，请用新版浏览器打开。':'配乐未能载入，地图仍可播放。请重新打开配乐面板重试。');
   console.error(e);
  }finally{
   loading--;refreshButtons();
  }
  if(playing&&enabled)transport(true);
 }
 function endSession(holdCaption=false){
  if(!holdCaption)lyrics.clear();
  if(!session)return;
  const {bus,voices}=session;
  const now=context.currentTime;
  bus.gain.setValueAtTime(1,now);
  bus.gain.linearRampToValueAtTime(0,now+.09);
  for(const voice of voices)voice.stop(now+.1);
  session=null;
 }
 // One audio clock controls both the map and the two vocal entries.
 // Map speed changes shorten the excerpts, never the playback speed of the recordings.
 function perform(from,rate,trial){
  endSession();
  const bus=context.createGain();bus.connect(volume);
  const voices=[],start=context.currentTime+.04;
  const toPivot=(pivot-from)/rate,total=trial?12:(end-from)/rate;
  const at=start+toPivot,finish=start+total;
  session={bus,voices,start,from,rate,trial,parts:[]};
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
    offset=src.loopStart+((offset%n)+n)%n;
   }
   src.start(begin,offset);
   src.stop(stop);
   if(src.buffer===score)session.parts.push({begin,stop,offset,loopStart,loopEnd});
   voices.push(src);
  }
  if(!custom[0]&&!custom[1]){
   // At normal and fast speeds the whole transition is a single recording.
   // Slower speeds repeat only the side belonging to that historical era.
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
   return;
  }
  const gap=.15,latinEnd=custom[0]?Number($('cue0').value):pivot-.4;
  if(toPivot>gap){
   voice(0,start,at-gap,latinEnd-toPivot+gap,trial?.15:.25,.45,0,latinEnd);
  }
  const greekStart=Math.max(start,at);
  const greekEntry=custom[1]?Number($('cue1').value):pivot;
  voice(1,greekStart,finish,Math.max(0,-toPivot),.24,trial?.48:Math.min(4,2.6/rate),greekEntry,clips[1].duration);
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
  if(!active)lyrics.clear();
  $('tuneButton').classList.toggle('enabled',active);
  $('disableMusic').hidden=!active;
  updateTitle(year);
 }
 function updateTitle(y){
  const key=y>=627?1:0;
  $('tuneButton').classList.toggle('greek',key===1);
  $('tuneButton').title=enabled?'配乐 · '+$('track'+key).textContent:'地图配乐已关闭';
 }
 function transport(on){
  endSession(!on&&year!==1453);
  if(!on||!enabled)return;
  ready();
  if(!score){loadScore();return}
  perform(seconds(t),Number($('speed').value),false);
 }
 function time(){
  // Slow downloads must not block the year slider. On arrival transport()
  // seeks to the current year, including after a drag or speed change.
  if(atlasScore&&enabled&&!score&&loading)return t;
  if(!session||session.trial)return null;
  const now=context.currentTime;
  lyrics.sync(session.parts,now,false);
  const elapsed=Math.max(0,now-session.start);
  return pointAt(session.from+elapsed*session.rate);
 }
 function refreshButtons(){
  $('watchTransition').disabled=$('musicStart').disabled=apply.disabled=preview.disabled=loading>0||!score;
  for(let i=0;i<2;i++)$('reset'+i).disabled=$('choose'+i).disabled=loading>0||!score;
  $('musicHelp').textContent=loading?'正在读取音频…':custom.some(Boolean)?'替换的曲目不显示歌词，刷新后恢复内置原唱。':help;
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
  ready();loadScore();
 };
 tune.addEventListener('close',()=>{stopPreview();if(enabled&&!valid())updateEnabled(false)});
 preview.onclick=()=>{
  if(session?.trial){stopPreview();return}
  if(!valid())return;
  ready();perform(pivot-6,1,true);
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
   $('speed').value='1';setFollow(true);seek(pointAt(pivot-6),'drag');
  }
  const fromBeginning=e.currentTarget.id==='musicStart';
  if(fromBeginning)$('speed').value='1';
  start(fromBeginning);
 };
 $('disableMusic').onclick=()=>{stopPreview();updateEnabled(false);tune.close()};
 $('speed').addEventListener('change',()=>{if(playing&&enabled)transport(true)});
 updateEnabled(!!window.AudioContext);
 return {time,seconds,transport,stopPreview,updateTitle};
})();
