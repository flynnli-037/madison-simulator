// Final offline step for visitor-rig.py. This is the only place we use
// meshoptimizer. The browser sees aligned Uint16 indices, with no decoder.
// Verify an existing library via node scripts/visitor-distance.mjs --check.
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {MeshoptSimplifier} from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import {decodeVisitors} from '../src/visitor-library.js';

function simplify(geometry){
  const {position,normal,region,uv,weights,jointIds}=geometry.attributes;
  // Pair each skin weight with its actual bone. Packed influences are
  // sorted by magnitude, so their slot order changes across a joint.
  const stride=20,attributes=new Float32Array(position.count*stride);
  for(let i=0,j=0;i<position.count;i++,j+=stride){
    const scale=region.getX(i)===1?.5:1;
    attributes[j]=uv.getX(i)*scale;
    attributes[j+1]=uv.getY(i)*scale;
    for(let k=0;k<4;k++)attributes[j+2+jointIds.getComponent(i,k)]+=weights.getComponent(i,k);
    for(let k=0;k<3;k++)attributes[j+17+k]=normal.getComponent(i,k)
  }
  const costs=[.081,.081,...Array(15).fill(.023),.006,.006,.006];
  function reduce(source,faces,error){
    if(source.length<=faces*3)return new Uint16Array(source);
    const [result]=MeshoptSimplifier.simplifyWithAttributes(
      new Uint16Array(source),position.array,3,attributes,stride,costs,null,
      faces*3,error,['Prune','RegularizeLight']
    );
    return result
  }

  // Keep the head and torso together so neck seams remain watertight.
  // Tighten error on the disconnected hair cards to keep their silhouette.
  // A separate budget protects elbows, knees, shoes and the coat.
  const opaque=[],cards=[],index=geometry.index.array;
  for(let i=0;i<index.length;i+=3){
    const group=region.getX(index[i])===2?cards:opaque;
    group.push(index[i],index[i+1],index[i+2])
  }
  const hair=reduce(cards,218,.006);
  const body=reduce(opaque,Math.max(1184,1436-hair.length/3),.029);
  return new Uint16Array([...body,...hair])
}

const target=new URL('../public/world/visitors.gz',import.meta.url);
const pipeline=process.argv.includes('--stdin');
const archive=pipeline?null:readFileSync(target);
const raw=pipeline?readFileSync(0):gunzipSync(archive);
const offset=4+raw.readUInt32LE(0),list=JSON.parse(raw.toString('utf8',4,offset));
const models=decodeVisitors(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));
const aligned=n=>(n+3)&~3;
// Strip just the previous distance indices if this is a re-run. Preserve
// every byte of the original high-detail vertex and triangle streams.
const end=list.reduce((size,m)=>size-aligned(2*(m.farIndices||0)),raw.length);
const parts=[raw.subarray(offset,end)];
let near=0,far=0;
await MeshoptSimplifier.ready;
for(const entry of list){
  const levels=simplify(models.get(entry.id).geometry);
  const bytes=Buffer.alloc(aligned(2*levels.length));
  for(let i=0;i<levels.length;i++)bytes.writeUInt16LE(levels[i],i*2);
  parts.push(bytes);
  entry.farIndices=levels.length;
  near+=entry.indices/3;far+=levels.length/3
}
const json=Buffer.from(JSON.stringify(list));
const header=Buffer.alloc(4+aligned(json.length),32);
header.writeUInt32LE(header.length-4);json.copy(header,4);
const out=Buffer.concat([header,...parts]);
if(pipeline){
  // Let the FBX exporter retain its existing deterministic gzip settings.
  process.stdout.write(out);
  console.error('Visitor meshes',{models:models.size,near,far})
}else{
  if(!raw.equals(out))throw Error('Rebuild visitors.gz with scripts/visitor-rig.py');
  console.log('Visitor library verified',{models:models.size,near,far,bytes:out.length,gzip:archive.length})
}
