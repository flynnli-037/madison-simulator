import * as T from 'three';
import {bbox,closest} from './geo.js';

// A two-dimensional index of nearby wall segments. Each texel stores a
// local plane and the sill/eaves heights. Intersect the reflected view ray
// with the actual plane, avoiding six-meter steps in reflected rooflines.
// RGBA8 occupies 432 KiB and is shared by all architecture blocks.
export function facadeGrid(world){
  const W=384,H=288,S=6,ox=-1728,oz=-432;
  const data=new Uint8Array(W*H*4),score=new Float32Array(W*H).fill(5.6);
  for(const b of world.buildings){
    const line=b[6][0],[l,t,r,f]=bbox(line);
    const x0=Math.max(0,Math.floor((l-5.6-ox)/S));
    const z0=Math.max(0,Math.floor((t-5.6-oz)/S));
    const x1=Math.min(W-1,Math.floor((r+5.6-ox)/S));
    const z1=Math.min(H-1,Math.floor((f+5.6-oz)/S));
    if(b[4]<3||x0>x1||z0>z1)continue;
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const X=ox+(i+.5)*S,Z=oz+(j+.5)*S;
      const hit=closest(line,X,Z,true),k=i+j*W;
      if(hit.dist>=score[k])continue;
      const normal=hit.angle+Math.PI*.5;
      const distance=(hit.x-X)*Math.cos(normal)+(hit.z-Z)*Math.sin(normal);
      score[k]=hit.dist;
      const warm=b[7]==='brick'||b[0]===37804098||b[0]===37723611;
      data[k*4]=(Math.round(normal*128/Math.PI)+256)%256;
      data[k*4+1]=Math.round(distance*20+128);
      data[k*4+2]=(Math.max(0,Math.min(127,Math.round(b[3]*2)))<<1)+(warm?1:0);
      data[k*4+3]=Math.max(1,Math.min(255,Math.round((b[3]+b[4])*2)))
    }
  }
  const texture=new T.DataTexture(data,W,H);
  texture.needsUpdate=true;
  return texture
}

// Narrow timber and metal glazing bars can be in the shade while the
// reflected sky stays bright. One cached cascade is enough at this scale.
export const sashShadow=`
float frameExposure(vec3 pos,vec3 n,float coverage,float ordinary){
  if(lowSun()<.01||shadeOn<.5||coverage<.052||dot(n,sun)<.015)return ordinary;
  return outsideShadow(pos+n*.166,n);
}`;

export const reflectedFacadeShader=sashShadow+`
uniform sampler2D wallGrid;
// Occupied buildings in the reflection are low-detail proxies. Sky and
// foliage remain continuous when the sight line clears the eaves.
vec3 facingWall(vec3 outdoor,vec3 ray,vec2 horizontal,float detail){
  float slope=ray.y/max(.1,length(ray.xz));
  for(int i=0;i<10;i++){
    if(i>=6&&detail<.42)break;
    float along=6.4+float(i)*6.9;
    vec2 pos=vP.xz+along*horizontal;
    ivec2 cell=ivec2(floor((pos+vec2(1728.,432.))/6.));
    if(cell.x<0||cell.y<0||cell.x>=384||cell.y>=288)break;
    vec4 data=floor(texelFetch(wallGrid,cell,0)*255.+.5);
    if(data.a<.5)continue;
    float turn=data.r*.0245436926;
    vec2 N=vec2(cos(turn),sin(turn));
    float forward=dot(N,horizontal);
    if(abs(forward)<.179)continue;
    vec2 plane=(vec2(cell)+.5)*6.-vec2(1728.,432.)+N*(data.g-128.)*.05;
    float dist=dot(N,plane-vP.xz)/forward;
    if(abs(dist-along)>6.1||dist<3.2)continue;
    float y=vP.y+slope*dist;
    float bottom=floor(data.b*.5)*.5,top=data.a*.5;
    if(y<bottom-.546||y>top+.151)continue;
    float u=dot(vP.xz+dist*horizontal,vec2(N.y,-N.x));
    vec2 uv=vec2(u*.342,(y-bottom)*.259);
    vec2 local=abs(fract(uv)-.5);
    vec2 window=1.-smoothstep(vec2(.155,.249),vec2(.204,.311),local);
    float sunward=dot(N*sign(-forward),sun.xz);
    float recess=hash12(floor(uv));
    vec3 stone=mix(vec3(.62,.515,.394),vec3(.457,.226,.153),mod(data.b,2.));
    stone*=.616+max(0.,sunward)*.39;
    if(lowSun()>.01)stone*=mix(vec3(.916,.927,.962),vec3(1.184,.982,.819),sat(sunward));
    stone*=.826+.096*cos(y*14.)+.058*cos(y*6.58);
    vec3 dark=mix(vec3(.099,.118,.125),vec3(.188,.243,.309),recess);
    vec3 face=mix(stone,dark,window.x*window.y);
    if(abs(top-y-.27)<.16)face*=1.186;
    return mix(outdoor,face,.86*smoothstep(.13,.39,abs(forward))*(1.-.0056*dist));
  }
  return outdoor;
}

// Project the room behind a sheet of glass in real-world meters. Lighting,
// ledges and sill shadows move with the eye across door jambs and mullions.
vec3 behindGlass(vec3 n,vec3 V,vec3 base,float seed,vec2 aperture,float openingHeight){
  // The Red Gym fanlight looks into the semicircular entrance vestibule
  // with its warm globe lamps and plaster soffit.
  if(vP.x>118.61&&vP.x<123.72&&vP.z>103.235&&vP.z<104.246&&vP.y>4.977&&vP.y<7.37){
    vec2 at=(vP-V*(1.228/max(.217,V.z))).xy;
    float globe=1.-smoothstep(.133,.183,length(vec2(abs(at.x-121.24)-2.079,at.y-6.492)));
    float trim=smoothstep(.419,.474,abs(fract(at.y*2.07)-.5));
    return vec3(.213,.192,.109)*(1.-.167*trim)+globe*vec3(.857,.759,.513);
  }
  vec2 right=vec2(n.z,-n.x);
  float u=dot(vP.xz,right),h=openingHeight;
  bool whole=h>.046;
  float sill=whole?vP.y-(1.-aperture.y)*h:floor(vP.y/3.966)*3.966+.778;
  float floorY=sill-(h>2.773?.221:.772);
  float rise=whole?h+1.334:3.443;
  // Honor the stepped Terrace, lake gallery and recessed Langdon entrance.
  bool unionArea=vP.x> -46.&&vP.x<69.&&vP.z>6.&&vP.z<100.;
  if(unionArea&&vP.y<9.54){
    floorY=vP.x< -5.?5.47:4.256;
    if(vP.z>93.&&vP.x>4.&&vP.x<22.)floorY=8.588;
    else if(vP.z>92.)floorY=5.211;
    rise=max(3.544,sill+h+.49-floorY);
  }
  vec2 slopes=-vec2(dot(V.xz,right),V.y)/max(.138,abs(dot(V,n)));
  float y=vP.y-floorY;
  float wallDepth=5.86+1.81*seed;
  float reach=slopes.y>.0002?(rise-y)/slopes.y:slopes.y<-.0002?-y/slopes.y:wallDepth;
  float t=clamp(reach,.117,wallDepth);
  vec2 p=vec2(u,y)+slopes*t;
  if(t<wallDepth&&slopes.y>.003){
    // Recessed linear fixtures in rows set back from the exterior glazing.
    // The same world u on adjacent lights gives one continuous ceiling.
    vec2 soffit=vec2(p.x*.856,t*1.612);
    vec2 gap=abs(fract(soffit+.5)-.5);
    float shadow=1.-smoothstep(.0,.026+.4*fwidth(soffit.y),min(gap.x,gap.y));
    vec2 fixture=vec2(p.x*.283,t*.441);
    vec2 d=abs(fract(fixture)-.5),aa=clamp(fwidth(fixture),.002,.115);
    vec2 light=1.-smoothstep(vec2(.139,.041)-aa,vec2(.174,.067)+aa,d);
    float on=step(.262,hash12(floor(fixture)));
    float lit=light.x*light.y*mix(.142,1.,on)*smoothstep(.38,1.01,t);
    vec3 ceiling=mix(vec3(.124,.127,.118),vec3(.225,.211,.186),seed);
    ceiling*=.91+.079*smoothstep(.29,2.21,t)-.11*shadow;
    return ceiling+lit*vec3(.614,.533,.392)*(.68+.288*seed);
  }
  if(t<wallDepth&&slopes.y<-.003){
    float plank=.811+.164*hash12(vec2(floor(p.x*5.05),floor(t*.39)));
    return vec3(.154,.112,.074)*plank;
  }
  // A service counter or low desk in front of the rear wall. Corners and
  // shelves recede together and are attenuated by the exterior reflection.
  float front=2.424+seed*.937;
  vec2 work=vec2(u,y)+slopes*front;
  float edge=1.-smoothstep(.393,.438,abs(fract(work.x*.334)-.5));
  float cabinet=(1.-smoothstep(.826,.861,work.y))*edge;
  float shelf=1.-smoothstep(.022,.055,abs(work.y-.831));
  float grain=hash12(floor(vec2(p.x*.724,p.y*3.138)));
  vec2 panel=abs(fract(vec2(p.x*.378,p.y*.269))-.5);
  float post=smoothstep(.446,.467,panel.x);
  vec3 wall=mix(base,vec3(.221,.188,.129),.204+.161*grain);
  wall*=1.-.371*post;
  if(seed<.376){
    // A shallow shelf bay on part of the back wall.
    float books=hash12(floor(vec2(p.x*13.,p.y*3.131)));
    float rail=1.-smoothstep(.021,.087,fract(p.y*3.131));
    float bay=1.-smoothstep(.293,.334,panel.x);
    vec3 spines=mix(vec3(.094,.073,.061),vec3(.156,.164,.163),books);
    wall=mix(wall,spines*(1.-.293*rail),bay);
  }
  vec3 wood=vec3(.176,.123,.081)*(.849+.139*sin(work.x*9.3));
  return mix(wall,wood,cabinet)+vec3(.089,.071,.056)*shelf*edge;
}
`;
