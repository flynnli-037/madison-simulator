// Vite + Chromium. Measure the lake material before camera sharpening or
// temporal accumulation. The two rectangles contain open water only.
import {strict as assert} from 'node:assert';
import {launch} from './screen.mjs';
import {PLACES} from '../src/places.js';

const url=new URL(process.env.URL||'http://127.0.0.1:5174/');
url.search='?start=lakeshore&mode=walk&quality=performance&rt=off&light=morning';
process.env.URL=url.href;
const {browser,page,errors}=await launch(1024,576);
try{
  await page.waitForFunction(()=>window.tour?.game.ready,null,{timeout:120000});
  const result=await page.evaluate(places=>{
    const {game:g}=tour,{weather,light,renderer:r,camera}=g,u=weather.waterUniforms;
    const scene=new g.scene.constructor(),empty=new g.scene.constructor();
    const mesh=new weather.water.constructor(weather.water.geometry,weather.water.material);
    mesh.frustumCulled=false;scene.add(mesh);
    const W=1024,H=576;
    g.size(0,false,false,true);
    // Bind real, cleared shadow textures for the shadow samplers. No
    // geometry or changing shadow casts are involved in this comparison.
    r.setRenderTarget(light.target);r.clear();r.setRenderTarget(null);
    u.shadeOn.value=0;u.outsideMap.value=light.target.depthTexture;
    function place(p,q){
      g.relocate(p);g.player.camera(camera,true);
      weather.reflect(r,empty,camera,12,q,true);
      mesh.position.copy(weather.water.position);
      u.time.value=12
    }
    function read(x,y,w,h){
      const target=weather.rt.clone(),bytes=new Uint8Array(4*w*h);
      target.setSize(w,h);
      const cam=camera.clone();
      cam.setViewOffset(W,H,x,y,w,h);
      r.setRenderTarget(target);
      r.render(scene,cam);
      r.readRenderTargetPixels(target,0,0,w,h,bytes);
      r.setRenderTarget(null);target.dispose();
      return bytes
    }

    const sites=[];
    for(const [id,x,y,w,h] of [['lakeshore',854,285,152,65],['steps',840,238,170,92]]){
      place(places[id],0);
      const first=read(x,y,w,h),half=read(x,y+.5,w,h);
      const luma=(a,k)=>a[k]*.213+a[k+1]*.715+a[k+2]*.072;
      let sum=0,sum2=0,count=0,error=0,pops=0;
      // The shifted pixel lies midway between two original rows.
      // readRenderTargetPixels puts the bottom row first.
      for(let i=w;i<w*h;i++){
        const l=luma(first,4*i);
        const d=luma(half,4*i)-.5*(l+luma(first,4*(i-w)));
        sum+=l;sum2+=l*l;count++;error+=d*d;
        if(Math.abs(d)>10)pops++
      }
      sites.push({id,contrast:Math.sqrt(sum2/count-(sum/count)**2),
        residual:Math.sqrt(error/count),pops:pops/count})
    }
    // From the pier looking north, gently tilt the water toward and
    // away from the viewer. The mirror camera's up vector points down.
    // A ray rising farther above the lake must hit the red bottom half.
    place({...places.mendota,yaw:0,pitch:-6},1);
    const slope=u.slopes.value;
    const texture=(data,h)=>{
      const t=new slope.constructor(Uint8Array.from(data),1,h,slope.format);
      t.unpackAlignment=1;t.needsUpdate=true;return t
    };
    u.reflection.value=texture([255,0,0,255],2);
    const tilt=z=>{
      u.slopes.value=texture([128,128+z],1);
      const color=read(W/2-.5,H/2-.5,1,1);
      u.slopes.value.dispose();
      return Array.from(color.slice(0,3))
    };
    const toward=tilt(14),away=tilt(-14);
    u.reflection.value.dispose();
    u.reflection.value=weather.rt.texture;u.slopes.value=slope;
    return {sites,mirror:u.hasMirror.value,toward,away,gl:r.getContext().getError()}
  },Object.fromEntries(PLACES.map(p=>[p.id,p])));
  console.log(result);
  assert.deepEqual(errors,[]);assert.equal(result.gl,0);
  assert(result.mirror>.5);
  assert(result.toward[0]>result.away[0]+24&&result.toward[1]<result.away[1]-24,
    'A ripple sampled the wrong half of the mirror');
  for(const {id,contrast,residual,pops} of result.sites){
    assert(contrast>4,id+' lost its wave detail');
    assert(residual<8&&pops<.17,id+' has unstable alternating rows')
  }
}finally{await browser.close()}
