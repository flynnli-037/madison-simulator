// Offline regression using the three real render meshes and the same
// 2017 roof points as scripts/campus-buildings.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {building} from '../src/architecture.js';
import {Batch} from '../src/mesh.js';
import {TILE_ROOF} from '../src/building-masonry.js';
import {LETTERS,GLASS} from '../src/landmark-surfaces.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const unpack=name=>gunzipSync(read('public/world/'+name+'.gz'));
const h=unpack('height');
const world=new Campus(JSON.parse(unpack('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const survey=JSON.parse(read('scripts/campus-buildings.json'));
const [index,id,,,,,,,points]=survey.buildings.find(row=>row[1]===153060483);
const b=world.buildings[index],outline=structuredClone(b[6]),base=b[3];
assert.equal(id,b[0]);
assert.equal(points.length,309);

const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial();
const bounds=[9629,1563,659]; // previous near, medium and distant counts
for(let lod=0;lod<3;lod++){
  const batch=new Batch();
  building(batch,b,world,lod);
  assert.deepEqual(b[6],outline,'collision footprint changed');
  const mesh=batch.mesh(mat),triangles=batch.idx.length/3;
  const {position,normal,tile}=mesh.geometry.attributes;
  assert(triangles<=bounds[lod],'Grainger triangle cost at LOD '+lod+': '+triangles);
  assert(position.array.every(Number.isFinite));
  for(let i=0;i<tile.count;i++){
    if(tile.getX(i)===TILE_ROOF)assert(normal.getY(i)>.2,'downward facing hip')
  }
  function roof(x,z){
    ray.ray.origin.set(x,base+60,z);
    ray.ray.direction.set(0,-1,0);
    const hit=ray.intersectObject(mesh,false)[0];
    return hit&&hit.point.y-base
  }
  let error=0;
  for(let i=0;i<points.length;i+=3){
    const [x,z,y]=points.slice(i,i+3);
    error+=Math.abs(roof(x,z)-y)
  }
  const mae=error/(points.length/3);
  assert(mae<.8,'Roof mean absolute error at LOD '+lod+': '+mae);
  assert(roof(-180,450)<11&&roof(-153,450)<11,'low west and north roofs');
  assert(roof(-126,450)>19&&roof(-126,441)<17,'north roof falls to the eaves');
  assert(roof(-117,484)>28&&roof(-166,470)>28,'long ridges');
  assert(roof(-88,446)>28,'rotunda lantern');
  assert.equal(roof(-112,515),undefined,'pre-remodel courtyard remains open');
  if(lod===0){
    for(const side of [9,27,73,80]){
      const p=outline[0],i=side*2,x=(p[i]+p[i-2])/2,z=(p[i+1]+p[i-1])/2;
      const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz);
      const front=(d)=>[x+d*dz/len,z-d*dx/len];
      for(const d of [.55,1.5,2.5,3.5])assert(!world.collide(...front(d),.23),'approach '+side);
      const [X,Z]=front(1);
      // Aim through the glass in the right-hand leaf, clear of the mullion.
      ray.ray.origin.set(X-.48*dx/len,world.floor(X,Z)+1.42,Z-.48*dz/len);
      ray.ray.direction.set(-dz/len,0,dx/len);
      const hits=ray.intersectObject(mesh,false);
      assert(hits.some(hit=>hit.distance<3&&tile.getX(hit.face.a)===GLASS),'door glazing '+side)
    }
    assert(batch.tile.includes(LETTERS),'building lettering')
  }
  console.log('Grainger LOD',lod,triangles,'triangles, error',mae.toFixed(3),'m');
  mesh.geometry.dispose()
}
mat.dispose()
