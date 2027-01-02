// node tests/hilldale-mall.mjs — the shops of Hilldale, Target, the ramps and the hotel.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {Campus} from '../src/geo.js';
import {Batch} from '../src/mesh.js';
import {building} from '../src/architecture.js';
import {hilldaleModels} from '../src/hilldale-mall.js';
import {LETTERS} from '../src/landmark-surfaces.js';

const read=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=read('height'),patch=JSON.parse(read('hilldale'));
const world=new Campus(JSON.parse(read('campus')),new Int16Array(h.buffer,h.byteOffset,h.byteLength/2),null,patch);
const ids=new Set(patch.buildings.map(b=>b[0]));
for(const id of hilldaleModels.keys())assert(ids.has(id),'no surveyed footprint for '+id);

const totals=[0,0,0],signs=new Set(),doors=new Map();
let covers=0,letters=0;
for(const b of world.buildings){
  if(!hilldaleModels.has(b[0]))continue;
  const counts=[];
  let wide;
  for(let lod=0;lod<3;lod++){
    const m=new Batch();
    m.doors=[];m.uaveMetrics=[];
    building(m,b,world,lod);
    const n=m.tile.length,label=`${b[0]} at ${b[4]} m, LOD ${lod}`;
    assert(n>0,'empty mesh for '+label);
    assert(m.idx.length%3===0&&m.idx.every(i=>Number.isInteger(i)&&i>=0&&i<n),'bad index in '+label);
    for(const list of [m.pos,m.ns,m.col,m.uv,m.tile])assert(list.every(Number.isFinite),'bad number in '+label);
    counts.push(m.idx.length/3);totals[lod]+=m.idx.length/3;
    // All three levels have the same outline, so no wall moves at a change.
    const box=[Infinity,-Infinity,Infinity,-Infinity];
    for(let i=0;i<n;i++){
      const x=m.pos[i*3],z=m.pos[i*3+2];
      box[0]=Math.min(box[0],x);box[1]=Math.max(box[1],x);box[2]=Math.min(box[2],z);box[3]=Math.max(box[3],z)
    }
    wide??=box;
    assert(box.every((v,i)=>Math.abs(v-wide[i])<2),'outline changes in '+label);
    if(lod)continue;
    letters+=m.tile.filter(t=>t===LETTERS).length;
    for(const r of m.uaveMetrics){
      if(r.kind==='sign'){signs.add(r.text);assert(r.signTop-r.signBot>.4,'thin sign '+r.text);continue}
      covers++;
      assert(r.bottom-r.gMax>=2.65-1e-6,`low ${r.kind} at ${r.shop}`);
      assert(r.signBot-r.top>=.05-1e-6,`${r.kind} covers the sign of ${r.shop}`)
    }
    for(const d of m.doors){
      if(!d.name)continue;
      doors.set(d.name,(doors.get(d.name)||0)+1);
      const x=d.x+d.facing[0]*1.6,z=d.z+d.facing[1]*1.6;
      assert.notEqual(world.collide(x,z,.28),'building','door against a wall: '+d.name);
      assert(Math.abs(world.floor(x,z)-d.y)<.75,`door of ${d.name} is ${(d.y-world.floor(x,z)).toFixed(2)} m off the ground`)
    }
  }
  assert(counts[0]>=counts[1]&&counts[1]>=counts[2],'more triangles far away: '+[b[0],...counts]);
  assert(counts[0]<9000&&counts[2]<900,'too many triangles: '+[b[0],...counts])
}
// Every named tenant has a door. All but the one known by its logo have a name.
const tenants=new Set(patch.shops.map(s=>s[1]).filter(Boolean));
assert(signs.size>=tenants.size,'signs '+signs.size+' for '+tenants.size+' tenants');
for(const name of ["MACY'S",'SEPHORA','SWEETGREEN','GORJANA','[SOLIDCORE]','SHAKE SHACK',"METCALFE'S MARKET"])
  assert(signs.has(name)||doors.has("Macy's")&&name==="MACY'S",'no sign for '+name);
assert(doors.size>=tenants.size,'doors '+doors.size+' for '+tenants.size+' tenants');
assert(covers>60&&letters>3000);
assert(totals[0]<45000&&totals[1]<18000&&totals[2]<9000,'triangles '+totals);
console.log('Hilldale shops',{tenants:tenants.size,signs:signs.size,doors:doors.size,triangles:totals});
