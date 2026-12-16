import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

// Distance to the filled area, in the same projected kilometres as the paths.
// Match the canvas even-odd rule, including islands and holes. A coastal site
// can be a few kilometres offshore after simplification of the coastline.
export const offshore=9;
export function distance(path,x,y){
 let inside=false,nearest=Infinity;
 for(const ring of path.split('Z')){
  if(!ring)continue;
  const points=ring.slice(1).split(' ').map(pair=>pair.split(',').map(Number));
  let [a,b]=points.at(-1);
  for(const [u,v] of points){
   const dx=u-a,dy=v-b;
   if((v>y)!==(b>y)&&x<a+dx*(y-b)/dy)inside=!inside;
   const fraction=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
   nearest=Math.min(nearest,Math.hypot(x-a-fraction*dx,y-b-fraction*dy));
   a=u;b=v;
  }
 }
 return inside?0:nearest;
}

export function territories(events,stories,powerId){
 // Keep published links stable. Order within a year follows the score, even
 // if a later insert has a higher public ID than the next event.
 const entries=new Map(events.map(entry=>[entry[10],entry]));
 const before=new Map();
 for(const story of stories){
  story.entries.forEach((entry,i)=>{
   entries.set(story.track+':'+story.ids[i],entry);
   if(entry[0]===story.entries[i-1]?.[0])before.set(entry,story.entries[i-1][12]);
  });
 }
 const at=value=>typeof value==='number'?value*100:entries.get(value)?.[12];
 const input=createHash('sha256').update(readFileSync('align.py'));
 const base=['borders','powers'].flatMap(name=>{
  const raw=gunzipSync(readFileSync('data/'+name+'.gz'));
  input.update(raw);
  return JSON.parse(raw);
 });
 const calendar=JSON.parse(gunzipSync(readFileSync('data/timeline.gz')));
 if(calendar.base!==input.digest('hex'))throw Error('Border rules or base maps changed. Run python3 align.py');
 const borders=[],powers=[],byName=new Map();
 for(const [start,stop,...row] of calendar.rows){
  const a=at(start),b=at(stop);
  const record=row.length===1?base[row[0]].slice(2):row;
  const [name]=record;
  if(!byName.has(name))byName.set(name,[]);
  const history=byName.get(name);
  if(!(a<b)||a<history.at(-1)?.[1])throw Error('Invalid border interval: '+[name,start,stop]);
  const item=[a,b,...record];
  history.push(item);
  (name.length===1?borders:powers).push(item);
 }
 borders.sort((a,b)=>a[0]-b[0]);

 // Only explicitly documented changes get a transfer caption. A battle,
 // siege or treaty by itself does not establish a change in ownership.
 const key=name=>name.length===1?name:powerId(name);
 const rowAt=(name,time)=>byName.get(name)?.find(([a,b])=>a<=time&&time<b);
 const yearly={},romanSites=[];
 const transfers=JSON.parse(readFileSync('data/transfers.json','utf8'));
 for(const [place,ids,from,to] of transfers){
  const years=new Set();
  for(const id of ids){
   const entry=entries.get(id);
   if(!entry||entry[8])throw Error('Missing or duplicate transfer: '+id);
   const [year,headline,,x,y]=entry;
   const previous=(year===1?-1:year-1)*100+99;
   const prior=before.get(entry)??previous;
   const current=entry[12]??year*100+99;
   for(const [owner,other,time] of [[from,to,prior],[to,from,current]]){
    const row=rowAt(owner,time),opponent=rowAt(other,time);
    const gap=row?distance(row[4],x,y):Infinity;
    if(gap>offshore||(opponent&&distance(opponent[4],x,y)===0))
     throw Error('Border disagrees with '+[year,headline,place,owner]);
    if(owner.length===1)romanSites.push({place,time,owner,x,y,coastal:gap>0});
   }
   entry[8]=[place,key(from),key(to)];
   // Include a change from a story in the annual legend only if it
   // describes the net result between the two year-end maps.
   if(!years.has(year)){
    const start=rowAt(from,previous),finish=rowAt(to,year*100+99);
    if(start&&finish&&distance(start[4],x,y)<=offshore&&distance(finish[4],x,y)<=offshore){
     const list=yearly[year]??=[];
     const pair=list.find(([,a,b])=>a===key(from)&&b===key(to));
     if(pair)pair[0]+='、'+place;
     else list.push(entry[8].slice());
     years.add(year);
    }
   }
   // A short-lived conquest can be reversed before the bubble would
   // naturally fade. A distant frontier changing must not end this one.
   if(typeof id==='number'&&entry[6]){
    let row=rowAt(to,current);
    while(row){
     const end=Math.floor(row[1]/100);
     if(end>1453)break;
     row=rowAt(to,end*100+99);
     if(!row||distance(row[4],x,y)>offshore){
      entry[8].push(end||1);
      break;
     }
    }
   }
  }
 }
 return {borders,powers,yearly,romanSites};
}
