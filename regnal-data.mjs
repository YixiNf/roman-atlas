import {readFileSync} from 'node:fs';

const json=file=>JSON.parse(readFileSync('data/'+file+'.json','utf8'));
const pct=fraction=>(fraction*100).toFixed(4)+'%';

// Each stamp displays its own measured portion of the original transparent sheet.
export function regnalData(){
 const figures=json('portraits/figures'),bounds=json('portraits/bounds');
 let css='';
 const marks=new Map();
 for(const [sheet,names] of Object.entries(figures)){
  const {size:[width,height],cells}=bounds[sheet];
  const asset=readFileSync('data/portraits/'+sheet+'.webp').toString('base64');
  css+='\n.bust.'+sheet+'{background-image:url(data:image/webp;base64,'+asset+')}';
  names.forEach((name,i)=>{
   const [x,y,w,h]=cells[i];
   if(marks.has(name)||x<0||y<0||w<=0||h<=0||x+w>width||y+h>height)throw Error('剪影区域无效 '+name);
   const scale=Math.min(.8/Math.max(w,h),1.01/Math.hypot(w,h));
   const tag=sheet+'-'+i;
   css+='\n.bust.'+tag+'{width:'+pct(w*scale)+';height:'+pct(h*scale)+';background-size:'+pct(width/w)+' '+pct(height/h)+';background-position:'+pct(x/(width-w))+' '+pct(y/(height-h))+'}';
   marks.set(name,sheet+' '+tag);
  });
 }
 const rulers=['early','middle','late'].flatMap(group=>{
  const {sources,reigns}=json('reigns-'+group);
  return reigns.map(([begin,end,name,,index,note='',side=''])=>{
   const source=sources[index],mark=marks.get(name);
   if(!mark||!source||!source[1].startsWith('https://'))throw Error('缺少人物图像或史料 '+name);
   return {begin,end,name,side,note,source,mark};
  });
 });
 for(const [begin,end,key,name,note] of [
  [-753,-510,'王政','王政时期','按传统纪年，这时罗马由国王统治。早期王表带有传说色彩，图中以王冠表示这一时期。'],
  [-509,-28,'共和','共和时期','共和国没有皇帝。执政官、元老院和公民大会参与治理，以元老院建筑表示这一时期。']
 ])rulers.unshift({begin,end,name,side:'',note,mark:marks.get(key)});
 for(let year=-753;year<=1453;year++){
  if(year===0)continue;
  const active=rulers.filter(r=>r.begin<=year&&r.end>=year);
  const pair=active.length===2&&active.map(r=>r.side).sort().join('')==='EW';
  if(!pair&&(active.length!==1||year>=395&&year<476)||active.some(r=>!r.mark)){
   throw Error('在位者记录缺失或冲突 '+year);
  }
 }
 return {css,rulers};
}
