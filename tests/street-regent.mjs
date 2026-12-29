// node tests/street-regent.mjs — the shops on the south side of Regent Street.
// Checks that the drawn fronts face the street, stay inside their lots and
// have reachable doors. No browser or network required.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {Campus} from '../src/geo.js';
import {Batch} from '../src/mesh.js';
import {building} from '../src/architecture.js';
import {streetSpecs} from '../src/street-specs.js';
import {regentShops} from '../src/street-regent.js';
import {LETTERS} from '../src/landmark-surfaces.js';

const load=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const heights=load('height');
const world=new Campus(JSON.parse(load('campus')),new Int16Array(heights.buffer,heights.byteOffset,heights.length/2));

// Number of street doors, and how far signs, lamps and fans may rise above the roof.
const expected={
  676067427:{doors:3,name:'',above:1.1},
  676067425:{doors:1,name:'Hong Kong Station',above:.6},
  676067421:{doors:1,name:'',above:.7},
  676067426:{doors:1,name:'Kosharie',above:1.3},
  676067422:{doors:1,name:'',above:.8},
  676067430:{doors:1,name:'',above:.3},
  369451920:{doors:3,name:'Sconnie Bar',above:5}
};
assert.deepEqual([...regentShops.keys()].map(String).sort(),Object.keys(expected).sort());

for(const [id,{doors,name,above}] of Object.entries(expected)){
  const b=world.buildings.find(b=>b[0]===+id);
  assert(b,'missing footprint '+id);
  assert.equal(streetSpecs.get(+id),regentShops.get(+id),id+' is not registered');
  const p=b[6][0],xs=p.filter((_,i)=>i%2===0),zs=p.filter((_,i)=>i%2);
  const counts=[];
  for(const lod of [0,1,2]){
    const m=new Batch();m.doors=[];
    building(m,b,world,lod);
    counts.push(m.idx.length/3);
    assert(m.pos.every(Number.isFinite),id+' has a broken vertex at level '+lod);
    let top=-Infinity;
    for(let i=0;i<m.pos.length;i+=3){
      const [x,y,z]=m.pos.slice(i,i+3);
      top=Math.max(top,y);
      // Awnings reach over the sidewalk, never over the curb.
      assert(x>Math.min(...xs)-1.6&&x<Math.max(...xs)+1.6&&z>Math.min(...zs)-1.6&&z<Math.max(...zs)+1.6,id+' leaves its lot at '+[x,z])
    }
    assert(top>=b[3]+b[4]-.05&&top<=b[3]+b[4]+above,id+' has the wrong height '+(top-b[3]));
    assert.equal(m.doors.length,doors,id+' doors at level '+lod);
    for(const d of m.doors){
      // All of these buildings are entered from Regent Street, to the north.
      assert(d.facing[1]<-.7,id+' has a door on the wrong wall');
      const X=d.x+d.facing[0]*2.2,Z=d.z+d.facing[1]*2.2;
      assert.notEqual(world.collide(X,Z,.32),'building',id+' has a blocked door');
      assert(Math.abs(world.floor(X,Z)-d.y)<.65,id+' has a door off the ground')
    }
    if(name)assert.equal(m.doors.filter(d=>d.name===name).length,1,name+' needs one door')
  }
  assert(counts[0]<3200&&counts[1]<counts[0]&&counts[2]<counts[1]&&counts[2]<260,id+' triangles '+counts);
  console.log(id,name||'—',counts.join(' / '))
}

// The awning name on the east end is the only sign that says Kosharie, so it
// has to survive on the wall that faces traffic from Randall Avenue.
const m=new Batch(),b=world.buildings.find(b=>b[0]===676067426);
building(m,b,world,0);
const letters=new Set;
for(let i=0;i<m.pos.length/3;i++)if(m.ns[3*i]>.98&&m.pos[3*i]>-860.4)letters.add(m.tile[i]);
assert(letters.size>1,'the Kosharie sign is missing from the east end');

// Tallard Apartments has a sign on each side of the corner. The east one hangs
// above the low wing.
const t=new Batch(),tallard=world.buildings.find(b=>b[0]===676067427);
building(t,tallard,world,0);
for(const side of [-1,1]){
  let n=0;
  for(let i=0;i<t.pos.length/3;i++)
    if(t.tile[i]===LETTERS&&side*t.ns[3*i]>.9&&t.pos[3*i+1]-tallard[3]>3.6)n++;
  assert(n>40,'the Tallard sign is missing from the '+(side<0?'west':'east')+' wall')
}
