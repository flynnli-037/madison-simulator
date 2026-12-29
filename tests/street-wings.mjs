// Check the rendered roofs, independently of the outline and height tables.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {Batch} from '../src/mesh.js';
import {building} from '../src/architecture.js';
import {academicDoors} from '../src/directory-doors.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const survey=JSON.parse(read('scripts/campus-buildings.json'));
const load=n=>gunzipSync(read('public/world/'+n+'.gz'));
const h=load('height'),world=new Campus(JSON.parse(load('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const ray=new T.Raycaster(),mat=new T.MeshBasicMaterial();
for(const [id,count] of [[153640727,22],[101606150,10]]){
  const [index,,,,,,,,points]=survey.buildings.find(row=>row[1]===id);
  const b=world.buildings[index],outline=structuredClone(b[6]);
  assert.equal(b[0],id);
  assert.equal(points.length,3*count);
  for(let lod=0;lod<3;lod++){
    const m=new Batch();m.doors=[];
    building(m,b,world,lod);
    const mesh=m.mesh(mat);
    const height=(x,z)=>{
      ray.ray.origin.set(x,b[3]+60,z);
      ray.ray.direction.set(0,-1,0);
      const hit=ray.intersectObject(mesh,false)[0];
      assert(hit,'Open roof at '+x+', '+z);
      return hit.point.y-b[3]
    };
    assert.deepEqual(b[6],outline);
    let error=0;
    for(let i=0;i<points.length;i+=3){
      const [x,z,y]=points.slice(i,i+3);
      error+=Math.abs(height(x,z)-y)
    }
    assert(error/count<.65,b[1]+' roof error '+error/count);
    if(id===153640727){
      assert(height(-315,518)>35&&height(-315,518)<37,'clock wing');
      assert(height(-320,500)<13&&height(-300,505)>45,'deck and plant');
    }else{
      assert(height(158,313)<5&&height(185,311)<5,'low wings');
      assert(height(171,312)>30,'mechanical room');
      if(!lod){
        const [x,z]=academicDoors[id];
        assert(m.doors.some(d=>Math.hypot(d.x-x,d.z-z)<.06&&d.facing[0]>.99),
          'Extension doors must face the Lake Street approach')
      }
    }
    console.log(b[1],lod,m.idx.length/3,'triangles, roof error',+(error/count).toFixed(3),'m');
    mesh.geometry.dispose()
  }
}
mat.dispose()
