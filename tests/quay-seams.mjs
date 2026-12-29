// Reconstruct the joints from the final Float32 triangles. Comparing two
// floor queries alone cannot detect a view through the mesh into the lake.
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {Campus} from '../src/geo.js';
import {terrainGeo} from '../src/ground.js';
import {shorePaving} from '../src/quay.js';
import {waterline,deckLevel} from '../src/waterfront.js';

const data=name=>gunzipSync(readFileSync(new URL('../public/world/'+name+'.gz',import.meta.url)));
const h=data('height'),w=new Campus(JSON.parse(data('campus')),new Int16Array(h.buffer,h.byteOffset,h.length/2));
const scene=new T.Group(),solid=new T.MeshBasicMaterial({side:T.DoubleSide});
shorePaving(scene,w,{solid,u:{}});
const quay=scene.getObjectByName('Granite seating steps and level promenades').geometry;
const {position:p,normal:n}=quay.attributes;
const point=(v,i)=>[v.getX(i),v.getY(i),v.getZ(i)];
const covers=([a,b],z)=>z>a[2]&&z<b[2];
const at=([a,b],z)=>a[1]+(b[1]-a[1])*(z-a[2])/(b[2]-a[2]);
const tolerance=.0001;
let joints=0,probes=0,outer=0,footSamples=0,peak=0;
assert(quay.index.count/3<=10700);
for(const step of [2,4,8,16]){
  const surfaces=[[-128,-128],[-128,0],[0,0],[128,0]].map(([x,z])=>terrainGeo(w,x,z,step,16/step));
  const aprons=new Map([[-24,[]],[64,[]],[144,[]]]);
  let frontage=0;
  for(const {attributes:{position:v},index} of surfaces){
    assert(v.array.every(Number.isFinite));
    for(let i=0;i<index.count;i+=3){
      const triangle=[0,1,2].map(j=>point(v,index.getX(i+j)));
      const [[x,,z],[u,,v0],[a,,b]]=triangle;
      const area=(u-x)*(b-z)-(v0-z)*(a-x);
      assert(area<=0,'Folded terrain');
      if(!area)continue; // Vertical skirts
      for(let j=0;j<3;j++){
        const A=triangle[j],B=triangle[(j+1)%3],C=triangle[(j+2)%3];
        const X=A[0];
        if(aprons.has(X)&&B[0]===X&&(C[0]-X)*Math.sign(X)>0)
          aprons.get(X).push(A[2]<B[2]?[A,B]:[B,A]);
        if(A[2]===B[2]&&Math.abs(A[2]-10.22)<tolerance&&C[2]>A[2]&&
           Math.min(X,B[0])>=64&&Math.max(X,B[0])<=144){
          assert(Math.abs(A[1]-deckLevel)<tolerance&&Math.abs(B[1]-deckLevel)<tolerance);
          frontage+=Math.abs(X-B[0])
        }
      }
    }
  }
  assert.equal(frontage,80);
  // Walk just outside the stone edges in the near-detail tiles. Check
  // the triangles beneath the capsule independently of the floor function.
  if(step===2){
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    const tiles=surfaces.map(g=>new T.Mesh(g,solid));
    for(const [x,start,end] of [[-26.4,-9.8,7],[-24.42,-9.8,7],[64.43,10.23,40],[66.45,10.23,40]]){
      for(let z=start;z<end;z+=.173){
        if(w.collide(x,z,.219))continue;
        ray.ray.origin.set(x,10,z);
        const [hit]=ray.intersectObject(tiles[z<0?0:x<0?1:2],false);
        assert(hit);
        peak=Math.max(peak,Math.abs(hit.point.y-w.floor(x,z)));
        footSamples++
      }
    }
    assert(footSamples>400&&peak<.055)
  }
  for(const [X,start,end] of [[-24,waterline(-24),8],[-12,-4.65,6],[-12,16,40],
    [19.5,5,10],[33.5,7,12],[64,10.22,40],[144,waterline(144),10.22]]){
    const left=[],right=[],walls=[],ground=aprons.get(X);
    if(ground)(X<0?left:right).push(...ground);
    for(let i=0;i<p.count;i+=4){
      if(p.getX(i)!==X&&p.getX(i+1)!==X)continue;
      const [a,b,c,d]=[0,1,2,3].map(j=>point(p,i+j));
      if(a[0]===X&&b[0]===X&&c[0]===X&&d[0]===X&&b[2]>a[2])walls.push([a,b,d,c]);
      if(n.getY(i)<=0)continue;
      if(a[0]===X&&b[0]>X&&d[2]>a[2])right.push([a,d]);
      if(b[0]===X&&a[0]<X&&c[2]>b[2])left.push([b,c])
    }
    // The three profiles can change direction at different locations.
    // Probe both ends and the middle of every resulting interval.
    const edges=[start,end,...[...left,...right,...walls].flatMap(([a,b])=>[a[2],b[2]])]
      .filter(z=>z>=start&&z<=end).sort((a,b)=>a-b);
    for(let i=1;i<edges.length;i++){
      const lo=edges[i-1],hi=edges[i];
      if(hi-lo<.00001)continue;
      for(const t of [.01,.5,.99]){
        const z=lo+(hi-lo)*t,msg='grid '+step+' at '+[X,z];
        const a=left.find(f=>covers(f,z)),b=right.find(f=>covers(f,z));
        assert(a&&b,'Missing side, '+msg);
        const y=at(a,z),Y=at(b,z),top=Math.max(y,Y),low=Math.min(y,Y);
        const hits=walls.filter(f=>covers(f,z));
        assert(hits.length<=1,'Coplanar faces, '+msg);
        if(top-low>tolerance){
          assert(hits.length,'Open joint, '+msg);
          const [a,b,c,d]=hits[0];
          assert(Math.abs(at([c,d],z)-top)<tolerance,'Exposed cap, '+msg);
          assert(at([a,b],z)<low+tolerance,'Open undercut, '+msg);
          joints++
        }
        if(X===64||X===-24&&z>-9.8||X===144&&z>4&&z<8){
          const outside=X<0?y:Y;
          assert(Math.abs(outside-w.floor(X+Math.sign(X)*.00001,z))<tolerance,'Foot height, '+msg);
          outer++
        }
        probes++
      }
    }
  }
  for(const g of surfaces)g.dispose()
}
assert(joints>900&&outer>800);
console.log({probes,joints,outer,footSamples,peak,triangles:quay.index.count/3})
