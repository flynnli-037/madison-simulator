// List where traffic has to stop for a stop sign, and which way it is heading, in src/stops.js.
//
// Source: OpenStreetMap contributors, https://www.openstreetmap.org/copyright,
// Open Database License 1.0. State of the map: 2026-12-28, 18:39:58 UTC.
//
//   curl -fsSL https://overpass-api.de/api/interpreter -o stops.json --data-urlencode \
//     'data=[out:json][timeout:180][date:"2026-12-28T18:39:58Z"];
//     (way["highway"](43.0650,-89.4445,43.0936,-89.3870);
//     node["highway"="stop"](43.0650,-89.4445,43.0936,-89.3870););out body geom;'
//   node scripts/stops.mjs stops.json > src/stops.js
//
// If the server turns curl away, run the query on https://overpass-turbo.eu and save
// "raw data" from its Export menu. Check the shipped file with
// `node scripts/stops.mjs stops.json | cmp - src/stops.js`. Run it again whenever the
// streets or stops in public/world or src/henry.json change. For the map of today, leave
// out the date here and correct it in the lines printed below.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Campus,closest,dist} from '../src/geo.js';

const data=n=>gunzipSync(readFileSync(new URL('../public/world/'+n+'.gz',import.meta.url)));
const height=data('height');
const world=new Campus(JSON.parse(data('campus')),
  new Int16Array(height.buffer,height.byteOffset,height.byteLength/2));
const open=(x,z)=>world.collide(x,z,0)!=='boundary';

// The projection of scripts/grid.py. The game rounds its points to 10 cm.
const point=({lat,lon})=>[(lon+89.4)*81440,(43.077-lat)*111100];
const map=JSON.parse(readFileSync(process.argv[2])).elements.sort((a,b)=>a.id-b.id),near=.12;
const signs=map.filter(o=>o.type==='node'&&o.tags?.highway==='stop');
const on=new Map();
for(const way of map)if(way.type==='way'&&way.tags?.highway&&way.tags.area!=='yes'){
  way.line=way.geometry.map(point);
  way.nodes.forEach((id,i)=>{if(!on.has(id))on.set(id,[]);on.get(id).push({way,i})});
}
const street=({tags:t})=>/^(primary|secondary|tertiary|residential|unclassified)(_link)?$/.test(t.highway);
const drive=way=>street(way)||way.tags.highway==='service'||way.tags.psv==='yes';
// The roads that leave a point of the map, each as a way, a place in it and a step along it.
const legs=(id,test)=>(on.get(id)||[]).filter(o=>test(o.way)).flatMap(({way,i})=>
  [-1,1].filter(step=>way.line[i+step]).map(step=>({way,i,step})));
// The points passed on the way out along a leg, on through places where a street only changes its tags.
function* follow({way,i,step},limit){
  for(let run=0;;){
    if(!way.line[i+step]){
      const {tags}=way,like=street(way)?street:o=>o.tags.highway===tags.highway;
      const next=legs(way.nodes[i],like).filter(o=>o.way!==way);
      if(next.length!==1)return;
      ({way,i,step}=next[0]);
    }
    const a=way.line[i],b=way.line[i+step];
    run+=dist(...a,...b);i+=step;
    yield {id:way.nodes[i],way,step,a,b,run};
    if(run>limit)return;
  }
}
const signAt=new Map(signs.map(node=>[node.id,node]));
const allWay=id=>{const t=signAt.get(id)?.tags;return t?.stop==='all'||t?.direction==='both'};
// At Linden and Easterday the map marks the junction but not who stops there. Photos show a sign
// for Linden Drive only: https://api.panoramax.xyz/api/pictures/3f9ac8d6-0084-4165-86bb-e8e6e73a2829/sd.jpg
const oneStreet=new Map([[53486878,'Linden Drive']]);
// Another street meets this way here. Driveways do not count.
const meeting=(id,way)=>legs(id,street).length>(street(way)?2:0)||allWay(id);

// The road of a sign and the way its traffic runs: 1 along the points of the road, -1 against them.
function flow({id,tags}){
  const host=on.get(id)||[],{way,i}=host.find(o=>drive(o.way))||host[0]||{};
  let step={forward:1,backward:-1}[tags.direction];
  if(way&&!step){
    // Without a direction, the sign is for traffic on its way to the nearest street.
    const [ahead,behind]=[1,-1].map(step=>{
      for(const {id,run} of follow({way,i,step},200))if(meeting(id,way))return run;
      return Infinity;
    });
    if(ahead!==behind)step=ahead<behind?1:-1;
  }
  return {way,i,step};
}

const rows=[],problems=[];
// A stop at x, z for traffic on its way from a to b.
function add(x,z,a,b){
  const length=dist(...a,...b),u=(b[0]-a[0])/length,v=(b[1]-a[1])/length;
  // Leave it out if the curb for its sign lies beyond the edge of the game.
  if(!open(x-(u+v)*3,z+(u-v)*3))return;
  rows.push([+x.toFixed(1),+z.toFixed(1),(Math.round(Math.atan2(u,-v)*180/Math.PI)+360)%360]);
}
function single(node,x,z){
  const {way,i,step}=flow(node);
  if(!way)return 'is not on a road';
  if(!step)return 'has no direction, and no street is nearer on one side';
  const {line}=way;
  if(line[i-step])add(x,z,line[i-step],line[i]);else add(x,z,line[i],line[i+step]);
}
// At an all-way stop everyone who drives in has to stop: before the crosswalk, or 5 m from the middle.
function every(node){
  const only=oneStreet.get(node.id);
  if(!only&&!allWay(node.id))return 'lies on a junction, and the map does not say who stops';
  for(const leg of legs(node.id,drive)){
    if(only&&leg.way.tags.name!==only||{yes:1,'-1':-1}[leg.way.tags.oneway]===leg.step)continue;
    const path=[...follow(leg,30)];
    // Some of these streets have a stop of their own on the map.
    if(path.some(({id,run,way,step})=>{
      if(run>30||!signAt.has(id)||legs(id,drive).length>2)return false;
      const own=flow(signAt.get(id));
      return own.way===way&&own.step===-step;
    }))continue;
    let stop=5;
    for(const {b,run} of path){
      const walk=world.street.get(...b).find(([kind,,,,p])=>kind===5&&
        p.some((x,i)=>i%2===0&&dist(x,p[i+1],...b)<near));
      if(walk&&run>4.5&&run<20.7){stop=run+walk[1]*.5+1.31;break}
    }
    const {a,b,run}=path.find(o=>o.run>stop),t=(run-stop)/dist(...a,...b);
    add(b[0]+(a[0]-b[0])*t,b[1]+(a[1]-b[1])*t,b,a);
  }
}
for(const [kind,x,z] of world.props){
  if(kind!=='stop')continue;
  const found=signs.filter(node=>dist(...point(node),x,z)<near);
  const problem=found.length!==1?`matches ${found.length} stops on the map`:
    legs(found[0].id,drive).length>2?every(found[0]):single(found[0],x,z);
  if(problem&&open(x,z))problems.push(`The stop at ${x}, ${z} ${problem}`);
}
if(problems.length)throw Error('No table written.\n'+problems.join('\n'));
rows.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
console.error(rows.length+' approaches');

let text='';
for(let i=0;i<rows.length;i+=6)text+='  '+rows.slice(i,i+6).join(', ')+',\n';
console.log(`// OpenStreetMap contributors, ODbL 1.0, map of 2026-12-28. Generated by scripts/stops.mjs.
// Every place where traffic has to stop for a stop sign: x, z and the way it is
// heading, in degrees clockwise from north. An all-way stop has one for each street.
import {RAD,closest} from './geo.js';
const rows=[
${text}];
/** The road near a point that runs the way (u, v) does, with its middle and heading there. */
export function roadAlong(w,x,z,u,v,near=2){
  let best=null;
  for(const road of w.street.get(x,z)){
    if(road[0]>4&&road[0]<8)continue; // Crosswalks, steps and rails
    const q=closest(road[4],x,z),c=Math.cos(q.angle),s=Math.sin(q.angle),t=c*u+s*v;
    if(q.dist<near&&Math.abs(t)>.8){near=q.dist;best={x:q.x,z:q.z,u:t<0?-c:c,v:t<0?-s:s,road}}
  }
  return best;
}
/** Every approach that has to stop: its place, the way its traffic is heading (u, v) and its street. */
export function stopApproaches(w){
  const list=[];
  for(let i=0;i<rows.length;i+=3){
    const [x,z,a]=rows.slice(i,i+3),u=Math.sin(a*RAD),v=-Math.cos(a*RAD);
    const at=roadAlong(w,x-u,z-v,u,v,.3);
    if(at)list.push({x,z,u,v,street:at.road[3]});
  }
  return list;
}`);
