// Compare actual worker batches with the 2017 roof samples, the approach
// stairs and the closed doorway on Linden Drive.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {Player} from '../src/player.js';
import {Batch} from '../src/mesh.js';
import {building} from '../src/architecture.js';
import {TILE_ROOF} from '../src/building-masonry.js';
import {BUFF_BRICK,LETTERS,PAINTED_SASH,STAIR} from '../src/landmark-surfaces.js';
import {arrivalBlocks,blockRanges} from '../src/arrival-blocks.js';
import {academicDoors} from '../src/directory-doors.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const load=name=>gunzipSync(read('public/world/'+name+'.gz'));
const h=load('height'),world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2));
const pavilion=world.buildings.find(b=>b[0]===37516017);
const points=JSON.parse(read('scripts/campus-buildings.json')).buildings.find(b=>b[1]===pavilion[0]).at(-1);
const [x0,z0]=academicDoors[pavilion[0]],base=pavilion[3];
const at=(x,z)=>[x0+x,z0+z];
const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial(),cost=[];
const north=Math.floor(pavilion.z/128)*128;
assert.equal(points.length,81);
for(let lod=0;lod<3;lod++){
  const range=lod?blockRanges[lod-1]:0;
  const block=arrivalBlocks(world,{x:pavilion.x,z:north-range}).find(item=>item.items.includes(pavilion));
  if(lod===2)assert.equal(block,undefined);
  else assert.equal(block.lod,lod);
  const m=new Batch();
  building(m,pavilion,world,lod);
  cost.push(m.idx.length/3);
  assert(cost[lod]<=[7500,1700,470][lod]);
  assert.deepEqual(m.point(0,0,0),[0,0,0]);
  for(const tag of [7,BUFF_BRICK,TILE_ROOF,PAINTED_SASH])assert(m.tile.includes(tag));
  if(!lod)for(const tag of [LETTERS,STAIR])assert(m.tile.includes(tag));
  const mesh=m.mesh(mat);
  function height(x,z){
    ray.set(new T.Vector3(x,57,z),new T.Vector3(0,-1,0));
    const y=ray.intersectObject(mesh,false)[0]?.point.y;
    assert(Number.isFinite(y));
    return y-base
  }
  let error=0;
  for(let i=0;i<points.length;i+=3)error+=Math.abs(height(points[i],points[i+1])-points[i+2]);
  assert(error*3/points.length<.39,'mean height mismatch on 27 roof probes');
  for(const x of [-27,-9.36,8.9,26.15])assert(Math.abs(height(...at(x,22.53))-19.77)<.12,'vent cap');
  for(const x of [-8.93,9.22])assert(Math.abs(height(...at(x,1.2))-15.58)<.16,'front gable');
  assert(Math.abs(height(...at(0,1.2))-10.04)<.21,'recessed centre');
  if(!lod)for(let i=0;i<7;i++)for(const u of [-1.407,1.407]){
    const [x,z]=at(u,-5.4+i*.38);
    assert(Math.abs(height(x,z)-(-.505+i*.14))<.006,'tread');
    assert(Math.abs(world.floor(x,z)-base-height(x,z))<.006,'walking height')
  }
  mesh.geometry.dispose()
}

for(let u=-8;u<8;u+=.074)assert(!world.collide(...at(u,-8.68),.33),'sidewalk');
for(const u of [-2.64,.5,3.64])for(let v=-5.41;v< -1.33;v+=.09)
  assert.equal(world.collide(...at(u,v),.055),'wall','rail');
const state={mode:'walk'},player=new Player(world,state,{step(){},ring(){}},()=>{});
for(const mode of ['walk','bike','recumbent'])for(const u of [0,-1.51,1.881]){
  state.mode=mode;
  const [x,z]=at(u,-8.68);
  player.relocate({x,z,yaw:180,pitch:0});
  player.keys.add('KeyW');
  for(let i=0;i<460;i++){
    const foot=state.foot;
    player.tick(1/90);
    assert(Math.abs(state.foot-foot)<.087,'smooth ascent '+mode)
  }
  assert(state.z-z0<-.21&&state.z-z0>-.46,'closed entrance '+mode);
  assert(Math.abs(state.foot-base-.335)<.009,'landing');
  player.stop();
  state.yaw=0;
  player.keys.add('KeyW');
  for(let i=0;i<380&&state.z>z0-8.61;i++)player.tick(1/90);
  assert(state.z<z0-8.47,'descent '+mode);
  player.stop()
}
console.log('Stock Pavilion: 27 lidar samples per level, four vents, north stairs, rails and cycle routes. Triangles',cost);
