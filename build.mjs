import {regnalData} from './regnal-data.mjs';
import {cityInset,compileForces} from './situations/forces.mjs';
import {createHash} from 'node:crypto';
import {copyFileSync, readFileSync, writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {geoConicConformal} from 'd3-geo';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=name=>readFileSync(name,'utf8');
const project=geoConicConformal().parallels([31,49]).center([0,40]).rotate([-18,0]).scale(6371).translate([0,0]);
const xy=(x,y)=>project([x,y]).map(n=>+n.toFixed(2));
const start=[-753,-650,-753,-331,-300,47,-43,-753,-753,-400,-300,-200,-218,-16,-315,-753,-730,-470,-400,-225,-600,-753,-100,-753,-600,-753,-350,-400,-400,1249];
const cities=JSON.parse(read('data/cities.json')).map(([name,x,y,url,from,...details],i)=>[name,...xy(x,y),url,from??start[i],...details]);
const regions=[
 ['大西洋',-17,40,-66,0],['地中海',17.3,35,-4,0],['黑海',34,43.28,-8,0],['里海',50.6,41,-80,0],['红海',36.6,23.7,48,0],['北海',3,55,-2,0],
 ['第勒尼安海',12,39.7,24,1],['爱琴海',25.2,38.7,-45,1],['亚得里亚海',15.85,43,32,1],['爱奥尼亚海',18.8,37.3,-14,1],
 ['高卢',1.6,47.15,-12,2],['伊比利亚',-4.1,40.87,-14,2],['意大利',13.7,42.87,33,2],['日耳曼尼亚',12.8,51.3,-5,2],['不列颠',-2.35,53.37,-15,2],
 ['达契亚',24.1,46.4,-5,2],['小亚细亚',33.35,39.4,-8,2],['叙利亚',38.65,34.52,-14,2],['埃及',29.5,27.9,-5,2],
 ['阿拉伯半岛',44.8,26,-15,3],['撒哈拉沙漠',4.8,26.1,0,3],['北非',5,34.5,-8,2],['美索不达米亚',42.85,34.85,36,2],
 ['斯堪的纳维亚',14.2,60,0,3],['爱尔兰',-8.15,53.2,0,3],['伊朗高原',54,32,0,3],['亚美尼亚',44.1,40,-12,2],['高加索山脉',44.8,42.85,17,3],
 ['阿尔卑斯山脉',9.5,46.6,-7,4],['西西里',14,37.62,2,4],['克里特',24.9,35.25,-3,4],['撒丁',9,40.3,0,4],['科西嘉',9,42.2,0,4],['巴尔干半岛',21.65,43.01,-5,4],
 ['色雷斯',25.25,41.76,-3,4],['马其顿',22.14,41,0,4],['拉丁姆',12.97,41.65,-5,5],['伊特鲁里亚',11.77,42.89,-16,5],['坎帕尼亚',14.83,41,13,5],['亚平宁山脉',13.55,42.31,44,5]
].map(([name,x,y,a,type])=>[name,...xy(x,y),a,type]);
const graticule=[];
for(let x=-80;x<=115;x+=10){
 let points=[];
 for(let y=2;y<=78;y++) points.push(xy(x,y));
 graticule.push(points);
}
for(let y=10;y<=70;y+=10){
 let points=[];
 for(let x=-80;x<=115;x++) points.push(xy(x,y));
 graticule.push(points);
}
const borders=JSON.parse(gunzipSync(readFileSync('data/borders.gz')));
const powers=JSON.parse(gunzipSync(readFileSync('data/powers.gz')));
const activityLand=gunzipSync(readFileSync('data/activity-land.gz')).toString();
const {sources,groups,tracks}=JSON.parse(read('data/peoples.json'));
const validYear=y=>Number.isInteger(y)&&y!==0&&y>=-753&&y<=1453;
function activityPoint([lon,lat]){
 if(!(Math.abs(lon)<=180&&Math.abs(lat)<90))throw new Error('Invalid activity point: '+[lon,lat]);
 return xy(lon,lat);
}
const peoples=groups.map(([a,b,name,color,at,radius,key,note,zoom=0])=>{
 if(!sources[key]?.startsWith('https://')||![a,b].every(validYear)||a>b||!note||!(radius>=0))throw new Error('Invalid group: '+name);
 return {a,b,name,color,at:activityPoint(at),radius,url:sources[key],note,zoom};
});
const routes=tracks.map(([a,arrival,b,color,...points])=>{
 if(![a,arrival,b].every(validYear)||a>arrival||arrival>b||points.length<2)throw new Error('Invalid route: '+a);
 return {a,arrival,b,color,points:points.map(activityPoint)};
});
// The two source maps of Palmyra already include Egypt. Keep the eastern
// command within Rome until 270, then reuse the later outline until 272.
for(const east of powers.filter(row=>row[2]==='Palmyrene Empire'&&row[0]>=261&&row[1]<=269)){
 const west=borders.find(r=>r[0]===east[0]&&r[1]===east[1]&&r[2]==='r');
 if(east[1]===269){
  const reunited=borders.find(r=>r[0]===270&&r[2]==='r');
  reunited[0]=272;
  borders.splice(borders.indexOf(reunited),0,[270,271,...west.slice(2)]);
  east[0]=270;east[1]=271;
 }else{
  powers.splice(powers.indexOf(east),1);
 }
 west[3]+=east[3];
 west[4]+=east[4];
}
// Some partitions disappear from the neighbouring powers before the next
// Roman map catches up. Carry the recovered territory in the Roman colour.
const gaul=powers.find(r=>r[2]==='Gallic Empire'&&r[1]===273);
borders.push([274,282,'r',gaul[3],gaul[4]]);
// Keep only the mainland around the capital, excluding the Aegean islands.
const latin=powers.find(r=>r[2]==='Latin Empire'&&r[1]===1260);
const [,cx,cy]=cities[1];
const capital=latin[4].split('Z').find(ring=>ring.slice(1).split(' ').some(pair=>{
 const [x,y]=pair.split(',').map(Number);
 return Math.hypot(x-cx,y-cy)<15;
}));
if(!capital)throw Error('Missing Constantinople outline');
borders.push([1261,1278,'n',0,capital+'Z']);
const powerNames=JSON.parse(read('data/powers.json'));
const powerKeys=Object.keys(powerNames);
function powerId(name){
 const id=powerKeys.indexOf(name);
 if(id<0)throw new Error('Missing power name: '+name);
 return id;
}
// Preserve published ?year=…&event=… links. New entries supply an explicit
// ID and do not consume a position in the original chronological sequence.
let originalId=0;
const events=JSON.parse(read('chronicle.json')).map(([time,title,body,x,y,url,place,summary,frame,power,id])=>
 [time,title,body,...xy(x,y),url,place,summary,frame,power?powerId(power):null,id??++originalId]);
if(new Set(events.map(e=>e[10])).size!==events.length||events.some(e=>!Number.isInteger(e[10])||e[10]<1))
 throw Error('Invalid chronicle IDs');
const stories=JSON.parse(read('situations/stories.json')).map(({name,track,latin,acts,times,sources,events,ids=events.map((_,i)=>i+1)})=>{
 const {duration,title,artist='Farya Faraji',source,lyricSource,translationSource,lang,cues,quietIntro=0,quietTail=0}=JSON.parse(read('music/'+track+'.json'));
 const audio=readFileSync(track+'.mp3');
 if(!audio.length||!Number.isFinite(duration)||duration<=0||times.length!==events.length||times[0]!==0||
    ids.length!==events.length||new Set(ids).size!==ids.length||ids.some(id=>!Number.isInteger(id)||id<1)||
    ![quietIntro,quietTail].every(n=>Number.isFinite(n)&&n>=0&&n<duration)||
    !source.startsWith('https://')||[lyricSource,translationSource].some(url=>url&&!url.startsWith('https://'))||
    acts[0][0]!==0||acts.some(([k],i)=>!events[k]||(i&&k<=acts[i-1][0])))throw Error('Invalid episode: '+name);
 const entries=events.map(([y,when,lon,lat,span,place,heading,copy,ref=0,mapYear=y,rulerYear=y],i)=>{
  if(!validYear(y)||!sources[ref]?.startsWith('https://')||!Number.isFinite(times[i])||times[i]>=duration||
     !validYear(mapYear)||!validYear(rulerYear)||!Number.isFinite(span)||span<=0||!place||!heading||!copy||
     !/^([春夏秋冬]|([1-9]|1[0-2])月(([1-9]|[12]\d|3[01])日(凌晨|黎明|清晨|上午|午后|傍晚|夜)?)?)?$/.test(when)||
     (i&&(times[i]<=times[i-1]||y<events[i-1][0])))throw Error('Invalid scene: '+heading);
  return [y,heading,copy,...activityPoint([lon,lat]),sources[ref],place,heading,null,null,when,span,mapYear,rulerYear];
 });
 const verses=cues.map(([start,stop,original,zh,language=lang],i)=>{
  if(!(start>=0&&start<stop&&stop<=duration+.05)||!original||!zh||(i&&start<cues[i-1][1]-.01))throw Error('Invalid lyric: '+track+' '+start);
  return {start,stop,original,zh,lang:language};
 });
 // A revised edit must load alongside its new lyric cues, even with a cached MP3.
 const recording=track+'.mp3?v='+createHash('sha256').update(audio).digest('hex').slice(0,12);
 const forces=compileForces(track,events,ids,times,duration,activityPoint);
 return {name,track,recording,latin,acts,times,entries,ids,forces,title,artist,source,lyricSource,translationSource,duration,verses,quietIntro,quietTail};
});
const subjects=JSON.parse(read('data/subjects.json')).map(([a,b,child,parent,...details])=>
 [a,b,powerId(child),parent==='r'||parent==='e'?parent:powerId(parent),...details]);
// Share repeated rings across years, and repeated coastline fragments across rings.
// The space after a coordinate ending in 0 is a stable, path-relative split point.
const parts=new Map(),rings=new Map();
function intern(dictionary,key){
 if(!dictionary.has(key))dictionary.set(key,dictionary.size);
 return dictionary.get(key);
}
const records=[...borders,...powers.map(([a,b,name,...rest])=>[a,b,powerId(name),...rest])];
const eras=records.map(([a,b,c,d,path,...extra])=>[a,b,c,d,path.split(/(?<=Z)/).map(ring=>intern(rings,ring)),...extra]);
const outlines=[...rings.keys()].map(ring=>ring.split(/(?<=0 )/).map(part=>intern(parts,part)));
const packed=JSON.stringify([[...parts.keys()],outlines,eras]);
const terrain=readFileSync('data/overview.webp').toString('base64');
const {css,rulers}=regnalData();
const data='const geoData='+JSON.stringify({cities,events,stories,regions,graticule,rulers,terrain,subjects,peoples,routes,activityLand,cityInset:cityInset(activityPoint),powerNames:Object.values(powerNames)}).replaceAll('<','\\u003c')+`;
(([parts,rings,eras])=>{
 const outlines=rings.map(r=>r.map(i=>parts[i]).join(''));
 const records=eras.map(([a,b,c,d,path,...extra])=>[a,b,c,d,path.map(i=>outlines[i]).join(''),...extra]);
 geoData.borders=records.slice(0,${borders.length});
 geoData.powers=records.slice(${borders.length});
})(${packed});`;
copyFileSync('data/terrain.webp','terrain.webp');
for(const sheet of Object.keys(JSON.parse(read('data/portraits/figures.json')))){
 copyFileSync('data/portraits/'+sheet+'.webp',sheet+'.webp');
}
const symbols=read('data/standards/standards.svg').match(/<defs>[\s\S]*?<\/defs>/)[0];
const html=read('template.html')
 .replace('<!--STANDARDS-->',()=>symbols)
 .replace('/*STYLE*/',()=>read('style.css')+read('rulers.css')+css+read('music/music.css')+'\n'+read('music/lyrics.css')+'\n'+read('events.css')+'\n'+read('powers.css')+'\n'+read('situations/style.css')+'\n'+read('situations/forces.css')+'\n'+read('situations/trails.css'))
 .replace('<!--MUSIC-->',()=>read('music/music.html'))
 .replace('/*DATA*/',()=>data)
 .replace('/*CODE*/',()=>[read('art.js'),read('map.js'),read('powers.js'),read('peoples.js'),read('rulers.js'),'const atlasScore=null;',read('music/lyrics.js'),read('music/music.js'),read('events.js'),read('situations/player.js'),read('situations/standards.js'),read('situations/forces.js'),read('situations/route-labels.js'),read('situations/trails.js'),read('situations/roster.js'),read('app.js')].join('\n'));
writeFileSync('index.html',html);
console.log('Built',html.length,'chars,',borders.length,'Roman and',powers.length,'surrounding time slices,',events.length,'events,',stories.length,'episodes');
