// node tests/street-regent-corner.mjs — the buildings on Regent Street next to
// Randall Avenue. Checks doors, signs, heights and detail levels. No browser
// or network required.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Campus} from '../src/geo.js';
import {Batch} from '../src/mesh.js';
import {building} from '../src/architecture.js';
import {streetSpecs} from '../src/street-specs.js';
import {regentCorner} from '../src/street-regent-corner.js';
import {LETTERS} from '../src/landmark-surfaces.js';

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const heights=load('height');
const world=new Campus(JSON.parse(load('campus')),new Int16Array(heights.buffer,heights.byteOffset,heights.length/2));

// Doors and the way they face, how far the roof rises above the mapped height,
// triangle limits for the near and far models, and the direction of each sign.
const expected={
  392534758:{doors:1,name:'Chopsticks',above:2.1,faces:[.73,-.69],near:900,far:260,signs:{CHOPSTICKS:[.73,-.69]}},
  212096876:{doors:1,name:'Regent Mart',above:1.6,faces:[.74,-.67],near:600,far:120,signs:{REGENTMART:[.74,-.67]}},
  241508513:{doors:7,name:'Greenbush Bakery',above:7.1,faces:[0,1],near:5600,far:560,signs:{GREENBUSHBAKERY:[0,1],THEREGENTAPARTMENTSR:[1,0]}}
};
assert.deepEqual([...regentCorner.keys()].map(String).sort(),Object.keys(expected).sort());

const along=(a,x,z)=>a[0]*x+a[1]*z;
for(const [id,{doors,name,above,faces,near,far,signs}] of Object.entries(expected)){
  const b=world.buildings.find(b=>b[0]===+id);
  assert(b,'missing footprint '+id);
  assert.equal(streetSpecs.get(+id),regentCorner.get(+id),id+' is not registered');
  const p=b[6][0],xs=p.filter((_,i)=>i%2===0),zs=p.filter((_,i)=>i%2);
  const counts=[];
  for(const lod of [0,1,2]){
    const m=new Batch();m.doors=[];
    building(m,b,world,lod);
    counts.push(m.idx.length/3);
    assert(m.pos.every(Number.isFinite),id+' has a broken vertex at level '+lod);
    for(let i=0;i<m.ns.length;i+=3)assert(Math.abs(Math.hypot(...m.ns.slice(i,i+3))-1)<.01,id+' has a broken normal at level '+lod);
    let top=-Infinity;
    for(let i=0;i<m.pos.length;i+=3){
      const [x,y,z]=m.pos.slice(i,i+3);
      top=Math.max(top,y);
      // Eaves and canopies reach over the sidewalk, never over the curb.
      assert(x>Math.min(...xs)-1.6&&x<Math.max(...xs)+1.6&&z>Math.min(...zs)-1.6&&z<Math.max(...zs)+1.6,id+' leaves its lot at '+[x,z])
    }
    assert(top>b[3]+b[4]&&top<=b[3]+b[4]+above,id+' has the wrong height '+(top-b[3]));
    assert.equal(m.doors.length,doors,id+' doors at level '+lod);
    for(const d of m.doors){
      assert(along(faces,...d.facing)>.95,id+' has a door on the wrong wall');
      const X=d.x+d.facing[0]*2.2,Z=d.z+d.facing[1]*2.2;
      assert.notEqual(world.collide(X,Z,.32),'building',id+' has a blocked door');
      assert(Math.abs(world.floor(X,Z)-d.y)<.65,id+' has a door off the ground')
    }
    assert.equal(m.doors.filter(d=>d.name===name).length,1,name+' needs one door');
    if(lod)continue;
    // Every letter is a quad of its own, in front of the board that carries it.
    for(const [text,way] of Object.entries(signs)){
      let n=0;
      for(let i=0;i<m.tile.length;i++)
        if(m.tile[i]===LETTERS&&along(way,m.ns[3*i],m.ns[3*i+2])>.95)n++;
      assert.equal(n/4,text.length,text+' is incomplete')
    }
  }
  assert(counts[0]<near&&counts[1]<counts[0]&&counts[2]<counts[1]&&counts[2]<far,id+' triangles '+counts);
  console.log(id,name,counts.join(' / '))
}

// The map joins the low restaurants to the tower. The tower wall stands behind
// them, so nothing may fill the space above their roof.
const b=world.buildings.find(b=>b[0]===241508513),m=new Batch();
building(m,b,world,0);
let wall=0;
for(let i=0;i<m.pos.length;i+=3){
  const [x,y,z]=m.pos.slice(i,i+3);
  if(x<-829||x>-806||y<b[3]+6||y>b[3]+22)continue;
  assert(z<1004.4,'the tower fills the space above the restaurants');
  if(z>1002.8)wall++
}
assert(wall>400,'the wall above the restaurants has no windows');
