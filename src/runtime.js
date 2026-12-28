import * as T from 'three';
import {readCampus,unpack,clamp} from './geo.js';
import {loadPalette,Light} from './light.js';
import {initPlants,plantImages,Drift} from './foliage.js';
import textureURL from './texture-worker.js?worker&url';
import {exposureAt} from './irradiance.js';
import {Weather} from './weather.js';
import {WorldStream} from './stream.js';
import {DistrictQueue} from './district-client.js';
import districtURL from './district-worker.js?worker&url';
import {Terrace} from './terrace.js';
import {Lake} from './lake.js';
import {Wildlife} from './wildlife.js';
import {drive} from './ramp.js';
import {Woodland,woodlandAssets} from './woodland.js';
import {Landscape} from './landscape.js';
import {Roadside} from './roadside.js';
import {ParkBridge} from './park-bridge.js';
import {Wayfinding} from './wayfinding.js';
import {loadVisitors} from './visitor-library.js';
import {CampusLife} from './life.js';
import {RayWorld} from './ray-world.js';
import {Optics} from './optics.js';
import {Bicycle} from './bicycle.js';
import {Recumbent} from './recumbent.js';
import {Kayak} from './kayak.js';
import {isAfloat} from './sailing-rules.js';
import {updateSailing} from './sailing-scene.js';
import {SailingBoat} from './sailing-boat.js';
import {Player} from './player.js';
import {FrameGate} from './frame-gate.js';

const phone=matchMedia('(pointer:coarse)').matches;
const label=gl=>{
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  return debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
};
function softwareRasterizer(){
  // A tiny context can identify a software GPU before committing the game
  // canvas to full-screen multisampling for the entire visit.
  const probe=document.createElement('canvas');
  probe.width=probe.height=1;
  const gl=probe.getContext('webgl2');
  if(!gl)return false;
  const soft=/swiftshader|llvmpipe|software rasterizer/i.test(label(gl));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return soft
}
export class Runtime{
  constructor(canvas,state,settings,audio,toast){
    Object.assign(this,{canvas,state,settings,audio,toast});
    this.software=softwareRasterizer();
    const ctx=canvas.getContext('webgl2',{antialias:false,powerPreference:'high-performance',alpha:false});
    if(!ctx)throw new Error('This browser needs WebGL 2. Try enabling hardware acceleration or using a current version of Chrome, Firefox, Edge or Safari.');
    this.software=this.software||/swiftshader|llvmpipe|software rasterizer/i.test(label(ctx));
    this.frames=this.software?new FrameGate(ctx):null;
    this.renderer=new T.WebGLRenderer({canvas,context:ctx});
    this.renderer.info.autoReset=false;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.065,11200);
    this.scale=1;this.time=12;this.frame=0;this.average=0;this.handling=0;
    this.q=this.quality();
  }
  async prepare(){
    // Keep WebKit and low-memory phones below their texture budget even
    // when deviceMemory is unavailable. Larger hardware uses full atlases.
    const ram=navigator.deviceMemory||4;
    const compact=this.compact=phone&&(ram<=4||this.software)||(ram<=2&&this.q===0);
    const afternoon=!!this.settings.afternoon;
    const useWorker=new URLSearchParams(location.search).get('textures')!=='sync';
    const [world,palette,florets,bounce,visitors,plants]=await Promise.all([
      readCampus(),loadPalette(compact,afternoon,useWorker?textureURL:null),woodlandAssets(compact),
      unpack(afternoon?'afternoon':'light'),loadVisitors(compact),plantImages(compact,afternoon)
    ]);
    this.world=world;this.audio.world=world;world.texturedShore=true;
    if(this.settings.summerPiers)world.setPiers(true);
    const light=this.light=new Light(this.renderer,palette,this.q,world,bounce);
    light.visitors=visitors;
    light.software=this.software;
    if(this.software){
      palette.anisotropy=2;palette.userData.reliefMap.anisotropy=1;
      palette.userData.closeTex.anisotropy=2;florets.texture.anisotropy=1
    }
    await initPlants(light,true,plants);
    this.rays=new RayWorld(this);
    this.optics=new Optics(this.renderer,light.sun,this.software,compact,light);
    this.weather=new Weather(this.scene,world,light);
    this.terrace=new Terrace(this.scene,world,light);
    drive(this.scene,world,light);
    const threaded=typeof Worker!=='undefined'&&ram>=3&&new URLSearchParams(location.search).get('stream')!=='sync';
    this.stream=new WorldStream(this.scene,world,light,this.q,threaded?new DistrictQueue(world,districtURL):null);
    this.lake=new Lake(this.scene,world,light);
    this.world.moorings=this.lake.moored;
    this.world.sailFleet=this.lake.fleet;
    this.wildlife=new Wildlife(this.scene,world,light);
    this.life=new CampusLife(this.scene,world,light);
    this.leaves=new Drift(this.scene,world,light);
    this.player=new Player(world,this.state,this.audio,this.toast);
    this.landscape=new Landscape(this.scene,world,light);
    this.woodland=new Woodland(this.scene,world,light,florets);
    this.signs=new Wayfinding(this.scene,world,light);
    this.roads=new Roadside(this.scene,world,light);
    this.bridge=new ParkBridge(this.scene,world,light);
    this.bike=new Bicycle(light);
    this.recumbent=new Recumbent(light);
    this.kayak=new Kayak(light);
    this.optics.reflections.boat=this.kayak;
    this.ready=true;
    return this
  }
  createFriendBoat(visitor){
    return new SailingBoat(this.scene,this.light,{remote:true,visitor})
  }
  async setAfternoon(enabled){
    await this.light.setAfternoon(!!enabled);
    this.optics.temporal.reset();this.optics.rays.reset();
    this.force=true
  }
  setPiers(show){
    if(!!show===this.world.summerPiers)return;
    this.fishing?.stow();
    const {x,z}=this.state;
    this.rays.invalidate();
    this.lake.dispose?.();
    this.world.setPiers(show);
    this.lake=new Lake(this.scene,this.world,this.light);
    this.world.moorings=this.lake.moored;
    this.world.sailFleet=this.lake.fleet;
    this.optics.temporal.reset();this.optics.rays.reset();
    if(this.ready&&isAfloat(this.state.mode)){
      this.player.launchWater(true)
    }else if(this.ready&&this.world.floor(x,z)<.14){
      this.player.relocate({x:49.2,z:6.67,yaw:330,pitch:-12})
    }
    this.force=true
  }
  quality(){
    return this.settings.quality==='auto'?(phone||this.software?0:1):Number(this.settings.quality)
  }
  apply(){
    this.scale=1;this.average=0;this.frame=0;
    const q=this.quality();
    if(q!==this.q){
      this.stream.clear();this.stream.quality=q;this.rays.invalidate();
      this.light.setQuality(q);this.q=q;this.force=true
    }
  }
  relocate(p){
    this.fishing?.stow();
    this.apply();this.player.relocate(p);this.optics.temporal.reset();this.optics.rays.reset();
    this.bike.raising=this.state.mode==='bike'?1:0;
    this.recumbent.raising=this.state.mode==='recumbent'?1:0;
    this.kayak.raising=this.state.mode==='kayak'?1:0;
    this.handling=0
  }
  place(p){
    this.relocate(p);
    this.render(0,{force:true})
  }
  async arrive(p,progress){
    this.relocate(p);
    this.size(0,false,false,true);
    this.player.camera(this.camera,this.settings.reduce);
    await this.stream.prime(this.state.x,this.state.z,this.camera,progress);
    this.render(0,{force:true,primed:true});
    this.frames?.submit()
  }
  // Adjust pixel count under load while keeping the interface at native resolution.
  size(dt,photo,save,force){
    const w=innerWidth||1,h=innerHeight||1,auto=this.settings.quality==='auto';
    if(auto&&this.frame>4&&!force&&!save&&dt>0&&dt<.2){
      this.average=this.average*.91+dt*.09;
      if(this.frame%32===0&&!this.software){
        if(this.average>.031)this.scale=Math.max(.61,this.scale-.105);
        else if(this.average<.019)this.scale=Math.min(1,this.scale+.047);
      }
    }
    let pixels=[1.12e6,2.44e6,5e6][this.q],density=[1,1.52,2][this.q];
    if(auto&&this.software){
      pixels=this.handling>0&&!photo?440000:1.62e6;
      density=1;
    }else if(auto&&phone){pixels=1e6;density=1.8}
    // High detail also samples above the display resolution on standard
    // monitors. Respect the same pixel budget as on high-density screens.
    if(this.compact)pixels=Math.min(pixels,2.23e6);
    const targetDPR=Math.max(devicePixelRatio||1,this.q===2&&!this.software?1.334:1.);
    let k=Math.min(targetDPR,density,Math.sqrt(pixels/(w*h)))*(auto&&!photo?this.scale:1);
    if(save)k=Math.min(3,Math.max(k,Math.min(2560/Math.max(w,h),Math.sqrt((this.compact?2.23e6:4.2e6)/(w*h)))));
    const W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k));
    if(this.canvas.width!==W||this.canvas.height!==H){
      this.renderer.setSize(W,H,false);
      this.camera.aspect=w/h;
    }
  }
  render(dt,{force=false,photo=false,save=false,zoom=1,primed=false,moveLens=false,settle=false}={}){
    const {x,z}=this.state,{camera,scene,renderer,player,light,q}=this;
    force=force||this.force||save;this.force=false;
    this.time+=dt;this.frame++;
    this.handling=player.speed>.12||player.keys.size?.72:Math.max(0,this.handling-dt);
    this.size(dt,photo,save,force);
    // On touch hardware, retain fine twigs and sunlit rigging at the
    // Auto resolution budget. Performance remains the low-memory option.
    this.optics.lens=photo?this.focus:null;
    this.optics.capturing=save;
    this.optics.autoAA=q===0&&!this.software&&this.settings.quality==='auto';
    renderer.info.reset();
    player.camera(camera,this.settings.reduce||photo,zoom);
    const meter=this.optics.u.exposure,target=exposureAt(light,camera.position)*(light.afternoon?1.061:1.);
    const settling=target>meter.value?1.304:2.897;
    meter.value+=((force&&!save)?1:1-Math.exp(-dt*settling))*(target-meter.value);
    this.leaves.update(x,z,this.settings.reduce);
    light.u.time.value=this.time;
    const tables=this.terrace.update(x,z);
    const street=this.life.update(camera,this.time,dt,q);
    this.lake.update(this.time,camera);
    this.wildlife.update(camera,this.time,dt,q);
    const planted=this.landscape.update(x,z,q,force);
    this.woodland.update(x,z,q,force);
    const signs=this.signs.update(x,z,q);
    const curbs=this.roads.update(x,z,q);
    const bridge=this.bridge.update(x,z,q);
    const changed=this.stream.step(x,z,settle||(force&&!primed),camera);
    // Sailing uses the world camera. Never draw an outgoing cockpit
    // overlay across the dinghy, even on an immediate B-key switch.
    if(this.state.mode==='sail')this.kayak.raising=this.recumbent.raising=this.bike.raising=0;
    const showBoat=this.kayak.preparePose(camera,player,dt,photo,this.settings.reduce);
    if(showBoat)this.fishing?.paddle(this.kayak);
    this.weather.wake.update(this.kayak,this.time,this.settings.reduce);
    updateSailing(this,this.settings.reduce||photo);
    if(this.friends?.room)this.friends.frame(camera,dt,this.time,q,photo);
    this.rays.update();
    this.optics.rayBudget.update(camera,dt,this.rays.active,this.settings.quality==='auto',this.software);
    light.updateShadow(scene,camera.position,force||changed||tables||street||planted||signs||curbs||bridge);
    const reflections=save&&!this.software?Math.max(1,q):q;
    this.landscape.view.render(this.landscape.cells,camera,reflections>0&&camera.position.y<15&&camera.position.z<135);
    this.weather.reflect(renderer,scene,camera,this.time,reflections,force||moveLens||settle);
    const fishing=this.fishing?.prepare(photo);
    if(save&&q>0&&!this.software)this.optics.photograph(scene,camera,this.time);
    else this.optics.render(scene,camera,this.time,save&&!this.compact?2:q);
    this.bike.render(renderer,camera,player,dt,photo,this.settings.reduce);
    this.recumbent.render(renderer,camera,player,dt,photo,this.settings.reduce);
    if(showBoat)this.kayak.draw(renderer);
    if(fishing)this.fishing.draw(renderer)
  }
}
