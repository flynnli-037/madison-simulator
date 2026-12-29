// Test the rendered Goodspeed landing as well as the surface underfoot.
// Campus.floor takes the higher of the ground and the wood. A collision
// check alone still passes if the ground is poking through the boards.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {terrainGeo} from '../src/ground.js';
import {Lake} from '../src/lake.js';
import {Player} from '../src/player.js';

const data=id=>gunzipSync(readFileSync(new URL('../public/world/'+id+'.gz',import.meta.url)));
const h=data('height'),w=new Campus(JSON.parse(data('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const scene=new T.Scene(),light={solid:new T.ShaderMaterial(),plants:new T.ShaderMaterial(),u:{}};
const state={mode:'walk'},player=new Player(w,state,{step(){}},()=>{});
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
function top(mesh,x,z){
  ray.ray.origin.set(x,3,z);
  return ray.intersectObject(mesh,false)[0]?.point.y
}
const tiles=[2,4,8,16].map(step=>new T.Mesh(terrainGeo(w,128,0,step,16/step),light.solid));
let minClearance=Infinity,maxStep=0;
for(const summer of [false,true]){
  w.setPiers(summer);
  const lake=new Lake(scene,w,light);
  const planks=lake.group.getObjectByName('Goodspeed Family Pier');
  // The permanent landing meets Alumni Park along a slightly angled edge.
  for(let x=144.02;x<148.3;x+=.1){
    const end=2.9+.2*(x-140.8)/7.5;
    for(const z of [.5,1.96,2,2.25,2.5,2.75,end-.002]){
      const board=top(planks,x,z);
      assert(Math.abs(board-.864)<.0001);
      assert.equal(w.floor(x,z),.86,'Raised walking surface at '+x+', '+z);
      assert(!w.onLawn(x,z),'Grass seeded through the deck at '+x+', '+z);
      for(const tile of tiles){
        const clearance=board-top(tile,x,z);
        assert(clearance>.005,'Ground cuts through the boards at '+x+', '+z);
        minClearance=Math.min(minClearance,clearance)
      }
    }
    for(const z of [end+.002,end+.1,3.5,4,4.85]){
      assert.equal(w.deck(x,z),0);
      assert(Math.abs(top(tiles[0],x,z)-w.floor(x,z))<.0001,'Path misses the feet')
    }
  }
  // Walk onto and off the deck at the centre and on either side.
  for(const x of [144.18,145.08,146,147.98]){
    player.relocate({x,z:5,yaw:0,pitch:-15});
    for(const key of ['KeyW','KeyS']){
      player.keys.add(key);
      for(let i=0;i<(key==='KeyW'?100:145);i++){
        const last=state.foot;
        player.tick(1/60);
        const {z,foot}=state;
        maxStep=Math.max(maxStep,Math.abs(foot-last));
        const surface=top(w.deck(x,z)?planks:tiles[0],x,z);
        assert(Math.abs(surface-foot)<.005,'Walk height disagrees at '+x+', '+z)
      }
      player.keys.clear();
      assert(key==='KeyW'?state.z<2:state.z>4)
    }
  }
  lake.dispose()
}
assert(maxStep<.026);
console.log({minClearance,maxStep})
