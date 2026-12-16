import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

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

export function divisions(borders){
 const pack=JSON.parse(gunzipSync(readFileSync('data/administration.gz')));
 const hash=createHash('sha256');
 for(const file of ['administration/atlas.py','administration/ancient.py','administration/late.py',
                    'administration/themes.py','data/darmc-provinces.gz','data/timeline.gz'])hash.update(readFileSync(file));
 if(pack.base!==hash.digest('hex'))throw Error('Rebuild administrative areas. See README.md');
 const {units,paths,edges,frames,sources,fringes}=pack;
 for(const unit of units){
  if(!paths[unit.path]||!sources[unit.source]?.startsWith('https://')||!unit.spans.length)
   throw Error('Missing administrative area: '+unit.name);
  let last=-Infinity;
  for(const [a,b,key,frame] of unit.spans){
   const coverage=borders.filter(([from,to,owner])=>owner===key&&from<b&&to>a);
   if(a<last||!(a<b)||!frames[frame]?.[2].length||coverage[0]?.[0]>a||coverage.at(-1)?.[1]<b||
      !coverage.length||coverage.some((row,i)=>i&&row[0]!==coverage[i-1][1]))
    throw Error('No corresponding territory: '+[unit.name,a,b,key]);
   last=b;
  }
 }
 return {units,paths,edges,frames,sources,fringes,tints:tints(paths,edges)};
}
