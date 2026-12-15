// Cue times refer to the edited recording, independent of the map's playback speed.
const lyrics=(()=>{
 const verse=[
  ['Per aspera ad astra.', '历尽艰辛，直抵群星'],
  ['Per ardua ad astra.', '越过险阻，直抵群星'],
  ['Exsurge, Mars, Mars Ultor!', '奋起吧，玛尔斯，复仇之神！'],
  ['Roma et imperator!', '罗马与皇帝！']
 ];
 const chorus=[
  ['Viribus unitis,', '万众一心'],
  ['semper fidelis.', '永守忠诚'],
  ['Sumus filii lupae Capitolinae.', '我们是卡庇托利欧母狼之子']
 ];
 const prayer=[
  ['Κοιτάζω τον ουρανό.', '我仰望苍穹'],
  ['Μακριά, μακριά λάμπουν', '在遥远、遥远的天际'],
  ['τ’ αστέρια τ’ ουρανού.', '满天星辰闪耀'],
  ['Νύχτα, βασιλεύεις.', '黑夜啊，你君临大地'],
  ['Ξημέρωσε, σε καλώ.', '天已破晓，我呼唤你'],
  ['Κύριε, δείξε έλεος.', '主啊，求你垂怜'],
  ['Δώσε μας φως, βασιλιά.', '君王啊，赐我们光明'],
  ['Δώσε μου τη μοίρα μου.', '把我的命运赐予我']
 ];
 const refrain=[
  ['Είμαι ο Ιουστινιανός,', '朕名查士丁尼'],
  ['βασιλιάς των Ρωμαίων.', '罗马人的皇帝'],
  ['Είμαστε οι γιοι του Καπιτωλίου λύκου.', '我们是卡庇托利欧母狼之子']
 ];
 const cues=[];
 function add(lang,lines,times){
  lines.forEach(([original,zh],i)=>cues.push({start:times[i],stop:times[i+1],lang,original,zh}));
 }
 add('la',verse, [0.64,3.84,7.0,10.17,13.44]);
 add('la',verse, [13.44,16.67,19.84,23.01,26.24]);
 add('la',chorus,[26.24,29.34,32.57,39.05]);
 add('la',chorus,[39.05,42.18,45.41,51.80]);
 add('la',chorus,[77.10,80.22,83.45,89.90]);
 add('la',chorus,[89.90,93.05,96.25,102.68]);
 add('el',prayer,[102.73,105.93,109.13,112.33,115.53,118.73,121.93,125.13,128.33]);
 add('el',refrain,[128.33,131.53,134.73,141.13]);
 add('el',refrain,[160.33,163.53,166.73,173.13]);

 const panel=$('lyrics'),sample=$('lyricPreview'),toggle=$('lyricToggle');
 const sliders=[$('musicTransparency'),$('layerTransparency')];
 function setTransparency(percent){
  for(const control of sliders){
   control.value=percent;
   control.nextElementSibling.value=percent+'%';
  }
  document.documentElement.style.setProperty('--captionShade',(100-percent)/100);
 }
 sliders.forEach(control=>control.oninput=()=>setTransparency(control.value));
 setTransparency(sliders[0].value);
 let current,display;
 function clear(){
  if(!display)return;
  display.hidden=true;
  current=display=null;
 }
 // Each scheduled source carries its position in the built-in master. Repeats,
 // seeks, and third-party tracks can all have different positions at one year.
 function recordingPosition(parts,now){
  const part=parts.find(p=>now>=p.begin&&now<p.stop);
  if(!part)return null;
  let time=part.offset+(now-part.begin);
  if(part.loopEnd&&time>=part.loopEnd){
   time=part.loopStart+(time-part.loopStart)%(part.loopEnd-part.loopStart);
  }
  return time;
 }
 function sync(parts,now,trial){
  const time=toggle.checked?recordingPosition(parts,now):null;
  if(time===null){clear();return}
  show(cues,time,trial);
 }
 function show(lines,time,trial=false){
  const cue=toggle.checked&&lines.find(c=>time>=c.start&&time<c.stop);
  if(!cue){clear();return}
  const target=trial?sample:panel;
  if(current===cue&&display===target)return;
  if(display!==target)clear();
  current=cue;display=target;
  const source=target.firstElementChild;
  source.lang=cue.lang;
  source.textContent=cue.original;
  target.lastElementChild.textContent=cue.zh;
  target.hidden=false;
 }
 toggle.onchange=()=>{if(!toggle.checked)clear()};
 // In portrait the legend is below the map. In landscape it sits on the map
 // and can wrap as the number of polities changes.
 function place(){
  const field=$('field').getBoundingClientRect(),legend=$('legend').getBoundingClientRect();
  const tools=$('maptools').getBoundingClientRect();
  const inline=legend.top<field.bottom-1&&!$('legend').hidden;
  let bottom=inline?field.bottom-legend.top+6:6;
  if(inline&&field.width>=1140&&legend.right<field.width/2-130)bottom=10;
  if(scene&&field.height<300&&legend.right<panel.getBoundingClientRect().left-4)bottom=6;
  if(inline&&tools.width>80)bottom=Math.max(bottom,field.bottom-tools.top+6);
  if(panel.style.bottom===bottom+'px')return;
  panel.style.bottom=bottom+'px';
  if(isReady&&!panel.hidden)labelsInView();
 }
 const observer=new ResizeObserver(place);
 for(const id of ['field','maptools','legend','lyrics'])observer.observe($(id));
 return {sync,show,clear,recordingPosition};
})();
