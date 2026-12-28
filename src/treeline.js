import * as T from 'three';
import {common,cutoutMaterial,getImage} from './light.js';
import {radiance} from './irradiance.js';
import {random,TAU,clamp} from './geo.js';
import profiles from './tree-far.json' with {type:'json'};

// Match the living tree's fork height, lean and breadth. The dimensions
// also let us align a pair of views at an actual branch junction, which
// keeps the lower trunk continuous while the observer moves.
function growth(s,species){
  const r=random(s),paint=random(s+5149);
  if(species===3){
    const x=.073*(r()-.5);
    return {angle:0,x,z:-.2*x,h:1,breadth:1,split:.46,dye:[1,1,1]}
  }
  const angle=r()*TAU,lean=(r()-.51)*.131;
  const h=.946+.123*r(),breadth=.947+.18*r();
  r(); // Bark taper before the main fork, as in hardwood().
  const split=.18+.142*r();
  const dye=species===0?[1.054,.855+paint()*.325,.77+paint()*.314]:
    species===1?[1.165,.957+paint()*.361,.869+paint()*.263]:
    [.987+paint()*.19,1.055+paint()*.19,.946];
  return {angle,x:lean*Math.sin(angle),z:lean*Math.cos(angle),h,breadth,split,dye}
}
const examples=profiles.map(p=>growth(p.id*941+325,p.species));
function match(a,species){
  let best=Infinity,index=0;
  for(let j=0;j<profiles.length;j++){
    if(profiles[j].species!==species)continue;
    const b=examples[j];
    // Include the azimuth of the first scaffold. Otherwise too many
    // near-vertical trees would share the single most upright profile.
    const score=3.24*Math.abs(a.h-b.h)+3.5*Math.abs(a.split-b.split)+
      .65*Math.abs(a.breadth-b.breadth)+.87*(Math.abs(a.x-b.x)+Math.abs(a.z-b.z))+
      .26*Math.abs(Math.sin(.5*(a.angle-b.angle)));
    if(score<best){best=score;index=j}
  }
  return index
}

export function treetop(batch,t,ground,traits){
  const [x,z,h]=t,{s,wide,species}=traits;
  const actual=growth(s,species),index=match(actual,species);
  const shape=profiles[index],model=examples[index];
  const width=wide*shape.w*clamp(Math.pow(actual.breadth/model.breadth,.66),.939,1.083);
  // The live terminal sprays saturate at a fixed size in metres. Scale
  // only the structural height, without enlarging the tips of tall trees.
  const buds=species===3?1.11:.83;
  const top=ground+shape.h*h*(actual.h/model.h)+buds*clamp(1-h/15,-.56,.27);
  const base=ground-.64;
  const tint=random(s+510),sun=.907+.137*tint();
  const color=actual.dye.map((c,k)=>sun*(.963+.074*tint())*
    clamp(.376+.624*c/model.dye[k],.838,1.186));
  // normal.z and tile carry the lateral shift at the start of the crown
  // in texture units. All four vertices agree on the centre and the width.
  const factor=.295*h/width;
  const n=[width,index,actual.x*factor],dz=actual.z*factor;
  const i=batch.tile.length;
  batch.v([x,base,z],n,color,0,0,dz);batch.v([x,base,z],n,color,1,0,dz);
  batch.v([x,top,z],n,color,1,1,dz);batch.v([x,top,z],n,color,0,1,dz);
  batch.idx.push(i,i+1,i+2,i,i+2,i+3);
  return width
}

// A rounded, wind-swept canopy. Reproject the nearest two azimuths at
// the fork and along the outer branches. At long range this avoids both
// duplicated stems and the rigid rotation of a flat card about its axis.
const vert=radiance+`
attribute vec3 tint;
attribute float tile;
uniform vec3 modelInfo[16];
uniform float time;
varying vec3 vP,vColor;
varying vec2 vUv;
varying vec4 bearing;
varying vec4 parallax;
void main(){
  vec2 delta=cameraPosition.xz-position.xz;
  vec2 front=delta/max(.0001,length(delta));
  vec2 right=vec2(front.y,-front.x);
  vec3 p=position;
  float width=normal.x;
  p.xz+=right*width*(uv.x*2.-1.);
  float phase=position.x*.378+position.z*.529+time*.787;
  p.xz+=vec2(.029,.017)*sin(phase)*uv.y;
  // Two measured probes at the rooted position approximate the local
  // sky fill. Interpolation keeps the understorey cool in a shaded grove
  // without a texture lookup per pixel or a change in the sunlit tops.
  vec3 probe=indirectLight(position,vec3(0.,1.,0.));
  vec3 fill=clamp(sqrt(max(probe,vec3(.01))),.62,1.094);
  vP=p;vColor=tint*mix(vec3(1.),fill,.57-.21*uv.y);vUv=uv;
  float angle=atan(front.x,front.y);
  float side=angle*1.27323954+8.;
  float base=floor(side);
  float t=side-base;
  vec3 shape=modelInfo[int(normal.y+.5)];
  float actual=dot(vec2(normal.z,tile),right);
  float a=base*.78539816;
  vec2 along=vec2(cos(a),-sin(a));
  vec2 next=vec2(along.x+along.y,along.y-along.x)*.70710678;
  vec2 lean=vec2(dot(shape.xy,along),dot(shape.xy,next))-actual;
  parallax=vec4(lean,shape.z,sin(position.x*.837+position.z*1.734));
  float index=floor(normal.y*.5);
  bearing=vec4(mod(normal.y,2.)*8.+mod(base,8.),7.-index,t,normal.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const frag=common+`
uniform sampler2D crowns;
varying vec3 vP,vColor;
varying vec2 vUv;
varying vec4 bearing;
varying vec4 parallax;
vec4 sampleTree(vec2 cell,vec2 uv,float bias){
  // Keep the sample centre inside its own cell on both atlases.
  vec2 st=(cell+clamp(uv,vec2(.009,.005),vec2(.991,.995)))*vec2(.0625,.125);
  return texture2D(crowns,st,bias);
}
void main(){
  float t=bearing.z;
  vec2 cell=floor(bearing.xy+.5);
  vec2 next=cell+vec2(mod(cell.x,8.)>6.5?-7.:1.,0.);
  float junction=smoothstep(.01,parallax.z,vUv.y);
  float canopy=smoothstep(parallax.z-.01,parallax.z+.33,vUv.y);
  float bound=1.-abs(vUv.x*2.-1.);
  float depth=canopy*bound*(.047+.015*parallax.w);
  vec2 bend=clamp(parallax.xy,-.057,.057)*junction*(1.-.437*canopy)*smoothstep(.022,.341,bound);
  vec2 dx=bend+depth*vec2(t,t-1.);
  float d=distance(cameraPosition,vP);
  float distanceFade=smoothstep(98.,431.,d);
  // At the first transition preserve the frequencies of the small
  // illuminated shoots. Use the full mip footprint on the horizon.
  float bias=mix(-.688,-.213,distanceFade);
  vec4 a=sampleTree(cell,vUv+vec2(dx.x,0.),bias);
  vec4 b=sampleTree(next,vUv+vec2(dx.y,0.),bias);
  // Interpolate overlapping leaves while allowing the sky gaps and
  // twigs to move through the turn in different parts of the crown.
  float region=sin(dot(vUv,vec2(31.,14.))+parallax.w*4.)*sin(vUv.y*27.-parallax.w);
  float blend=smoothstep(.178,.822,t+.128*region*canopy);
  vec4 tree=mix(a,b,blend);
  float rim=min(bound,2.-2.*vUv.y);
  tree*=smoothstep(0.,.033,rim);
  float cutoff=mix(.531,.309,distanceFade);
  // Different azimuths rarely agree at the edge of a branch. Balance
  // their union against the covered area of either complete view.
  cutoff+=(.016+.034*distanceFade)*(1.-abs(blend*2.-1.))*abs(a.a-b.a);
  cutoff*=mix(.519,1.,canopy);
  vec3 color=tree.rgb/max(tree.a,.089);
  float y=dot(color,vec3(.242,.67,.088));
  // Fine, shaded wood carries the outer shoots. Give those dark,
  // nearly neutral texels more weight at subpixel widths.
  float chroma=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
  float wood=(1.-smoothstep(.091,.211,chroma))*(1.-smoothstep(.192,.363,y));
  cutoff*=1.-.682*wood*canopy*(1.-.8*distanceFade);
  float alpha=maskEdge(tree.a,cutoff);
  if(alpha<.018)discard;
  float saturation=mix(.817,.956,smoothstep(.189,.702,y));
  color=mix(vec3(y),color,saturation);
  color*=mix(vec3(.936,.945,.959),vColor,.65+.35*canopy);
  float sky=.875+.169*smoothstep(.14,.814,vUv.y);
  float tips=canopy*smoothstep(.32,.711,y);
  sky+=.078*tips*(1.-.731*distanceFade);
  if(d<188.){
    float local=visibility(vP,vec3(0.,1.,0.));
    sky*=1.-.236*(1.-local)*(1.-smoothstep(143.,188.,d));
  }
  gl_FragColor=vec4(fogged(color*sky,vP),alpha);
}`;

export async function loadCrowns(light){
  const img=await getImage(light.afternoon?'treeline-late':'treeline',light.compact);
  const t=new T.Texture(img);
  t.premultiplyAlpha=true;t.needsUpdate=true;
  const data=new Float32Array(profiles.length*3);
  for(let i=0;i<profiles.length;i++){
    const p=profiles[i],shape=examples[i];
    const k=.295*15/p.radius;
    data.set([shape.x*k,shape.z*k,(.64+15*shape.h*shape.split)/(.64+15*p.h)],3*i)
  }
  return cutoutMaterial({...light.u,crowns:{value:t},modelInfo:{value:data}},vert,frag)
}
