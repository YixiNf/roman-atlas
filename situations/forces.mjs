import {readFileSync} from 'node:fs';

// The atlas relief cannot resolve the Golden Horn. A schematic shoreline for
// city-scale insets, with its reference shown alongside the military sources.
export function cityInset(project){
 const coast=[
  [[28.5,41.4],[29.2,41.4],[29.04,41.068],[29.022,41.053],[29.009,41.044],
   [29.001,41.035],[28.989,41.028],[28.98,41.024],[28.974,41.024],[28.966,41.029],
   [28.956,41.04],[28.949,41.044],[28.943,41.052],[28.935,41.057],[28.939,41.049],
   [28.945,41.042],[28.941,41.036],[28.948,41.031],[28.96,41.024],[28.973,41.017],
   [28.981,41.014],[28.987,41.016],[28.988,41.009],[28.979,41.002],[28.967,41],
   [28.956,41.003],[28.946,41.002],[28.934,40.993],[28.919,40.99],[28.89,40.976],[28.5,40.95]],
  [[29.5,41.4],[29.5,40.6],[29,40.6],[29.02,40.986],[29.01,40.996],[29.016,41.008],
   [29.007,41.02],[29.012,41.029],[29.024,41.036],[29.045,41.051],[29.053,41.064],[29.25,41.4]]
 ].map(ring=>ring.map(project));
 const labels=[[28.953,41.013,'君士坦丁堡'],[28.98,41.037,'佩拉'],[29.035,41.017,'斯库塔里'],
  [28.956,40.984,'马尔马拉海'],[28.961,41.028,'金角湾']].map(([x,y,name])=>[...project([x,y]),name]);
 return {coast,labels,source:['君士坦丁堡地形参考 · APAN 馆藏地图','https://archive.apan.gr/en/data/accompanying-item/14833']};
}

// Keep the narrative, score and military sources independently editable. Check
// year and location as well as the public ID, independent of playback order.
export function compileForces(track,events,ids,times,duration,project){
 const {sources,records}=JSON.parse(readFileSync(new URL('./forces/'+track+'.json',import.meta.url),'utf8'));
 const text=v=>typeof v==='string'&&v.trim().length>0;
 const units=[];
 if(!records.length)throw Error('Missing forces for '+track);
 for(const {at,side,emblem,unit,labels=[unit],name,strength,note,path,refs,order,period,motion} of records){
  const [id,year,place]=at,index=ids.indexOf(id),event=events[index];
  const fail=reason=>{throw Error('Invalid '+track+' force '+index+' '+(unit??'')+' ('+reason+')')};
  if(!event||year!==event[0]||place!==event[5])fail('event');
  const end=times[index+1]??duration,start=times[index];
  if(start<units.at(-1)?.start)fail('ordering');
  if(units.some(row=>row.index===index&&row.name===name))fail('duplicate record');
  if(!['rome','east','ally','rival'].includes(side)||![unit,name,strength,note].every(text))fail('description');
  if(!Array.isArray(labels)||!labels.length||!labels.every(text)||new Set(labels).size!==labels.length)fail('labels');
  if(emblem!==undefined&&!['eagle','star','tanit','cross','lion','crescent'].includes(emblem))fail('emblem');
  if(period!==undefined&&!text(period))fail('period');
  // Stagger a pursuit or a withdrawal within the same scene. These offsets
  // are animation cues, separate from the date attached to each source.
  if(motion!==undefined&&(!Array.isArray(motion)||motion.length!==2||!motion.every(Number.isFinite)||
     motion[0]<0||motion[0]>=motion[1]||motion[1]>1||path.length<2))fail('motion');
  if(!path[0]?.[2]||!path.at(-1)[2])fail('missing location');
  const points=path.map(([lon,lat,...info])=>{
   if(![lon,lat].every(Number.isFinite)||Math.abs(lon)>180||Math.abs(lat)>90||info.length>2||!info.every(text))fail('waypoint');
   const point=project([lon,lat]);
   if(!point.every(Number.isFinite))fail('projected waypoint');
   return [...point,...info];
  });
  if(points.some(([x,y],i)=>i&&x===points[i-1][0]&&y===points[i-1][1]))fail('duplicate location');
  if(order&&(!order.length||order.some(row=>row.length!==3||!row.every(text))))fail('breakdown');
  if(!refs.length)fail('no reference');
  const links=refs.map(([key,section])=>{
   const [title,url]=sources[key]??[];
   if(!text(title)||!text(url)||new URL(url).protocol!=='https:'||(section!==undefined&&!text(section)))fail('reference '+key);
   return [title+(section?' · '+section:''),url];
  });
  const date=period??((year<0?'前':'')+Math.abs(year)+'年'+event[1]);
  units.push({index,year,date,place,start,end,motion,side,emblem,unit,labels,name,strength,note,path:points,refs:links,order});
 }
 return units;
}
