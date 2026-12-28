import * as T from 'three';
import {roofVolumes} from './library-roof.js';
import {followSun} from './light-grid.js';
import {Batch} from './mesh.js';

// Far cascade. Use the footprints, measured heights and canopy silhouettes
// outside the detailed shadow frustum, cached until the next 40 m cell.
// This pass is independent of which high-detail city chunks have streamed in.
export class DistantShadow{
  constructor(world,uniforms){
    this.world=world;this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-195,195,195,-195,1,701);
    this.hard=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});
    this.leaves=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,alphaTest:.316});
    this.u=uniforms;
    uniforms.outsideVP={value:new T.Matrix4()};
    uniforms.outsideMap={value:null};
    uniforms.farPixel={value:1}
  }
  setQuality(q){
    const size=[1024,1536,2048][q];
    const depth=new T.DepthTexture(size,size,T.UnsignedIntType);
    depth.magFilter=depth.minFilter=T.LinearFilter;depth.compareFunction=T.LessEqualCompare;
    this.target?.dispose();
    this.target=new T.WebGLRenderTarget(size,size,{depthTexture:depth,format:T.RedFormat});
    this.u.outsideMap.value=depth;this.u.farPixel.value=1/size;
    this.cell=null;
  }
  rebuild(x,z,sun,treetops){
    const w=this.world;
    for(const m of this.scene.children)m.geometry.dispose();
    this.scene.clear();
    if(!w)return;
    const blocks=new Batch(),wood=new Batch();
    const radius=297;
    for(const b of w.buildingsGrid.near(x,z,radius)){
      if(Math.hypot(b.x-x,b.z-z)>radius+b.r)continue;
      roofVolumes(b,(rings,floor,end)=>{
        blocks.flat(rings,end,0xffffff);
        for(const p of rings){
          for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
            const a=p[i],c=p[i+1],d=p[j],e=p[j+1];
            blocks.quad([a,floor,c],[d,floor,e],[d,end,e],[a,end,c])
          }
        }
      })
    }
    const az=Math.atan2(-sun.x,sun.z);
    for(const [u,v,h,pine] of w.treesGrid.near(x,z,radius)){
      if(Math.hypot(u-x,v-z)>radius||h<2)continue;
      const y=w.altitude(u,v)-.31;
      const width=h*(pine?.297:.421);
      const dx=Math.cos(az)*width,dz=Math.sin(az)*width;
      const tile=pine?3:Math.abs(Math.round(u*39+v*81))%3;
      wood.quad([u-dx,y,v-dz],[u+dx,y,v+dz],[u+dx,y+h,v+dz],[u-dx,y+h,v-dz],
        0xffffff,0,.491,.491,.005+(tile%2)*.5,.005+(tile<2?.5:0))
    }
    this.leaves.map=treetops;
    if(blocks.idx.length)this.scene.add(blocks.mesh(this.hard,false));
    if(wood.idx.length&&treetops)this.scene.add(wood.mesh(this.leaves,false))
  }
  update(r,pos,sun,treetops){
    const x=Math.round(pos.x/40)*40,z=Math.round(pos.z/40)*40,key=x+'_'+z;
    if(this.cell===key)return;
    this.rebuild(x,z,sun,treetops);
    this.cell=key;
    const camera=this.camera;
    const y=Math.round(pos.y);
    followSun(camera,this.target,sun,x,y,z,350);
    this.u.outsideVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    r.setRenderTarget(this.target);
    r.render(this.scene,camera)
  }
}

