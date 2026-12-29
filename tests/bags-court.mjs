// node tests/bags-court.mjs
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {Terrace} from '../src/terrace.js';
import {Street} from '../src/street.js';
import {onTread,waterline,stepRun} from '../src/waterfront.js';
import {atBags,BAGS_SPOT,COURT,BOARD} from '../src/bags-sim.js';
import {Kit} from '../src/bags-art.js';

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=load('height'),world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2));
const scene=new T.Scene(),light={solid:new T.ShaderMaterial(),u:{},sun:new T.Vector3(.654,.602,.458)};
new Terrace(scene,world,light);new Street(scene,world,light);
const chairs=world.terraceSeats.flatMap(t=>t.seats);
const a=COURT.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
let n=0;
function clear(x,z,r,lawn=true){
  // The paved lakeside path just touches a corner of the walk-up.
  if(lawn)assert(world.onLawn(x,z));
  assert(atBags({x,z,foot:world.floor(x,z)}));
  assert(!onTread(x,z));
  assert(!world.collide(x,z,r));
  assert(!chairs.some(([u,v])=>Math.hypot(x-u,z-v)<r+.32));
  n++
}
for(const summer of [true,false]){
  world.setPiers(summer);
  clear(BAGS_SPOT.x,BAGS_SPOT.z,.43);
  for(let w=-.925;w<=.925;w+=.05)for(let p=-BOARD.length*BOARD.cos-.27;p<BOARD.gap+BOARD.length*BOARD.cos+.25;p+=.1)
    clear(COURT.x+w*c-p*s,COURT.z+w*s+p*c,.16,Math.abs(w)<.73)
}
// A walker on the lakefront path can spot the prompt at normal speed.
// Stay out of the steps where another visitor might stop to go fishing.
const paths=world.roads.filter(r=>r[3]==='Howard Temin Lakeshore Path');
let pathSamples=0;
for(const [,,,,path] of paths)for(let i=2;i<path.length;i+=2)for(let k=0;k<22;k++){
  const x=path[i-2]+k*(path[i]-path[i-2])/22,z=path[i-1]+k*(path[i+1]-path[i-1])/22;
  if(x<COURT.x-3||x>BAGS_SPOT.x+3)continue;
  for(const d of [-.4,0,.4])assert(atBags({x,z:z+d,foot:world.floor(x,z+d)}));
  for(let j=0;j<3;j++){
    const edge=waterline(x)+(j+.5)*stepRun;
    assert(!atBags({x,z:edge,foot:world.floor(x,edge)}))
  }
  pathSamples++
}
assert(pathSamples>56);
// The sculpture and surrounding activities keep their own approach.
for(const [x,z] of [[117.57,14.77],[111.5,16],[109.26,15.08],[41.15,30.75]]){
  assert(!atBags({x,z,foot:world.floor(x,z)}))
}
assert(!atBags({...BAGS_SPOT,foot:COURT.y+1.3}));
assert(!atBags({...BAGS_SPOT,foot:0}));
// Ray check the actual 3D cutout, the top and the timber frame.
const props=new T.Scene();new Kit(props,light.sun).update([]);
props.updateMatrixWorld();
const wood=props.children[1];
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
const topAt=(x,p)=>{
  ray.ray.origin.set(x,2,-p*BOARD.cos);
  return ray.intersectObject(wood)[0]?.point.y
};
assert.equal(topAt(0,BOARD.hole),undefined);
assert.equal(topAt(BOARD.radius-.004,BOARD.hole),undefined);
assert(topAt(BOARD.radius+.005,BOARD.hole)>.255);
assert(Math.abs(topAt(.105,.005)-BOARD.front)<.0011);
assert(Math.abs(topAt(.105,BOARD.length-.005)-BOARD.back)<.0011);
for(const mesh of props.children)for(const x of mesh.geometry.attributes.position.array)assert(Number.isFinite(x));
console.log('Both lakeshore layouts, clear probes and raised aperture passed',{probes:n,pathSamples})
