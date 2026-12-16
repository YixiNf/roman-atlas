import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {distance,offshore} from '../territories.mjs';

// The same outlines may appear in several periods. Choose a stable tint
// for each one, so a change in Asia never recolours an unchanged Iberia.
function tints(paths,edges){
 const graph=paths.map(()=>new Set());
 for(const [a,b] of edges){graph[a].add(b);graph[b].add(a)}
 const colors=paths.map(()=>-1),used=paths.map(()=>new Set());
 for(let n=0;n<paths.length;n++){
  let best=-1;
  for(let i=0;i<paths.length;i++)if(colors[i]<0&&
   (best<0||used[i].size>used[best].size||used[i].size===used[best].size&&graph[i].size>graph[best].size))best=i;
  let value=0;
  while(used[best].has(value))value++;
  colors[best]=value;
  for(const id of graph[best])used[id].add(value);
 }
 return colors;
}

export function divisions(borders,stories,romanSites){
 const pack=JSON.parse(gunzipSync(readFileSync('data/administration.gz')));
 const hash=createHash('sha256');
 for(const file of ['administration/atlas.py','administration/ancient.py','administration/late.py',
                    'administration/themes.py','administration/regions.py','administration/seats.py',
                    'data/darmc-provinces.gz','data/timeline.gz','data/cities.json'])hash.update(readFileSync(file));
 if(pack.base!==hash.digest('hex'))throw Error('Rebuild administrative areas. See README.md');
 const {units,paths,edges,frames,sources,fringes,remainders,dates}=pack;
 // Episode IDs survive insertions. The compiled spans use the actual
 // order of the beats, so also compare their positions within the year.
 const beats=stories.flatMap(s=>s.entries.map((e,i)=>[s.track+':'+s.ids[i],e[12]]));
 if(beats.length!==Object.keys(dates).length||beats.some(([id,at])=>dates[id]!==at))
  throw Error('Episode calendar changed. Rebuild political and administrative maps. See README.md');
 function covers(dated,a,b,key){
  const rows=dated.filter(([from,to,owner])=>owner===key&&from<b&&to>a);
  return rows.length&&rows[0][0]<=a&&rows.at(-1)[1]>=b&&
   rows.every((row,i)=>!i||row[0]===rows[i-1][1]);
 }
 const byPath=paths.map(()=>[]);
 for(const unit of units){
  if(!paths[unit.path]||!sources[unit.source]?.startsWith('https://')||!unit.spans.length)
   throw Error('Missing administrative area: '+unit.name);
  let last=-Infinity;
  for(const [a,b,key,frame] of unit.spans){
   if(a<last||!(a<b)||!frames[frame]?.[2].length||!covers(borders,a,b,key))
    throw Error('No corresponding territory: '+[unit.name,a,b,key]);
   last=b;
  }
  byPath[unit.path].push(...unit.spans);
 }
 // A coastal extension can outlive a particular label frame, but must
 // never survive its administrative outline or be reused by a new owner.
 for(const spans of byPath)spans.sort((a,b)=>a[0]-b[0]);
 for(const [,,,spans] of remainders){
  for(const [a,b,key,join] of spans){
   if(!(a<b)||!covers(join===null?borders:byPath[join]??[],a,b,key))
    throw Error('Undated district fragment: '+[a,b,key,join]);
  }
 }
 // A generic territorial fallback must never hide a missing province,
 // dependency or temporary command at a documented handover.
 for(const {place,time,owner,x,y,coastal} of romanSites){
  const covered=units.some(u=>u.spans.some(([a,b,key])=>key===owner&&a<=time&&time<b)&&
    distance(paths[u.path],x,y)<=(coastal?offshore:0));
  if(!covered)throw Error('Missing district at handover: '+[place,time,owner]);
 }
 return {units,paths,edges,frames,sources,fringes,remainders,tints:tints(paths,edges)};
}
