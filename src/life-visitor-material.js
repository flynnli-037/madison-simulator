import * as T from 'three';
import {common,cutoutMaterial} from './light.js';
import {physicallyBased} from './surface.js';

// Original Microsoft Rocketbox adults, redistributed under the MIT
// license with the game. Positions, pivots and expression displacements
// are in metres in the common bind space of the exported meshes.
const vertex=`
attribute vec4 jointIds,weights,mimic;
attribute float region;
uniform mat4 skin[15];
uniform vec2 expression;
uniform vec4 focus,motion;
uniform vec3 eye,knuckle,cup,sun;
uniform vec2 gear;
varying vec2 contact;
uniform vec2 grasp;
uniform float hipY,seatedScale;
uniform vec2 cuff;
varying float cornea,exposed;
vec3 turn(vec3 p,vec3 axis,float a){
  float c=cos(a);
  return c*p+sin(a)*cross(axis,p)+(1.-c)*dot(axis,p)*axis;
}
varying vec2 st;
varying vec3 world,normalAt,rest;
varying float piece;
void main(){
  ivec4 j=ivec4(jointIds+.5);
  mat4 bones=skin[j.x]*weights.x;
  if(weights.y>0.)bones+=skin[j.y]*weights.y;
  if(weights.z>0.)bones+=skin[j.z]*weights.z;
  if(weights.w>0.)bones+=skin[j.w]*weights.w;
  vec3 p=position,nn=normal;
  cornea=0.;exposed=0.;contact=vec2(1.);
  if(j.x==13||j.x==14){
    exposed=1.;
    // Fold the fingers first at the knuckles, then at the proximal
    // joints. Work in one mirrored frame, keeping the thumb independent.
    vec3 mirror=vec3(-sign(p.x),1.,1.);
    vec3 q=p*mirror-knuckle;
    vec3 hinge=normalize(vec3(.068,.175,.982));
    vec3 along=normalize(vec3(-.511,-.827,.224));
    float reach=dot(q,along),curl=j.x==13?grasp.x:grasp.y;
    float a=smoothstep(-.004,.019,reach)*curl;
    float b=smoothstep(.031,.051,reach)*curl*.62;
    q=turn(q-along*.033,hinge,b)+along*.033;
    p=(knuckle+turn(q,hinge,a))*mirror;
    nn=turn(normal*mirror,hinge,a+b)*mirror;
  }
  if(region<.5){
    st=vec2(uv.x,(1.+2.*uv.y)/3.);
    // Cropped sleeves expose part of the arm. Use the actual bind-space
    // hem on each side so the red shirt and leather jackets stay matte.
    float hem=p.x<0.?cuff.x:cuff.y;
    float arm=smoothstep(.273,.342,abs(p.x))*(1.-smoothstep(hem-.012,hem+.012,p.y));
    float neck=smoothstep(eye.y-.246,eye.y-.19,p.y)*(1.-smoothstep(.092,.117,abs(p.x)));
    exposed=max(exposed,max(arm,neck));
    // The pack blocks a little skylight along both shoulder straps. Its
    // width follows the same bind-space fit as the actual webbing.
    if(gear.y>0.&&p.y>hipY+.19&&abs(p.x)<.19){
      float y=p.y-hipY;
      float strap=gear.y+.029*(1.-smoothstep(.26,.401,y));
      float fit=(1.-smoothstep(.013,.057,abs(abs(p.x)-strap)));
      contact.y-=.193*fit*smoothstep(.22,.302,y);
    }
    // A breath raises the upper chest without lifting the hem.
    float breath=smoothstep(.118,.422,p.y-hipY)*(1.-smoothstep(.177,.29,abs(p.x)))*motion.y;
    p.y+=.0031*breath;p.z+=.0051*breath*smoothstep(-.061,.082,p.z);
    p.x*=1.+.009*breath;
  }else{
    if(gear.x>0.&&p.y>eye.y-.098){
      // Project towards the underside of the helmet lip, in the moving
      // head frame. Low afternoon sun still reaches the eyes and chin.
      vec3 lightDir=normalize(transpose(mat3(modelMatrix)*mat3(bones))*sun);
      float rise=max(0.,eye.y+gear.x-p.y);
      vec2 lip=vec2(p.x,p.z-eye.z+.067)+lightDir.xz*rise/max(.057,lightDir.y);
      contact.x=.108+.892*smoothstep(.846,1.136,length(lip/vec2(.107,.143)));
      contact.y-=.181*(1.-smoothstep(.003,.082,rise));
    }
    vec2 tile=clamp(uv,.001,.999);
    st=vec2((region-1.+tile.x)*.5,tile.y/3.);
    // A slight resting squint and lid follow keep the eye opening related
    // to the direction of the glance between blinks.
    float restLid=clamp(.054-.236*focus.y+.014*motion.z,.019,.116);
    float blink=mix(restLid,1.,expression.x);
    vec3 center=vec3(sign(p.x)*eye.x,eye.yz),delta=p-center;
    if(region<1.5&&mimic.x+mimic.y<.013&&length(delta)<.02&&dot(nn,delta)>.94*length(delta)){
      cornea=1.;
      vec2 angle=focus.xy*vec2(.63,.85);
      angle.x-=sign(p.x)*(.005+.026*expression.y);
      vec3 axis=normalize(vec3(-angle.y,angle.x,.00001));
      p=center+turn(delta,axis,length(angle));p.z-=.0011*blink;
      nn=turn(nn,axis,length(angle));
    }
    p.y+=blink*dot(mimic.xy,vec2(-.0149,.0047));
    p.z+=blink*.0017*mimic.x;
    p.y+=mimic.w*(.0019*focus.z+.0015*motion.z*sign(p.x));
    p.y-=.0042*mimic.z*focus.z;
    p.z-=.0011*mimic.z*focus.z;
    float smile=(1.-smoothstep(.022,.037,abs(p.x)))*(1.-smoothstep(.003,.019,abs(p.y-eye.y+.069)));
    smile*=smoothstep(.01,.03,p.z-eye.z)*expression.y;
    p.x*=1.+.068*smile;
    p.y+=.005*smile*smoothstep(.005,.026,abs(p.x));
  }
  // Overlapping flyaway cards share the softly rounded lighting of the
  // underlying hair mass. Their individual planes should never show.
  if(region>1.5){
    vec3 crown=eye*vec3(0.,1.,1.)+vec3(0.,.022,-.068);
    nn=normalize((p-crown)*vec3(1.,.742,1.));
  }
  piece=region;rest=position;
  vec3 posed=(bones*vec4(p,1.)).xyz;
  if(cup.y>0.&&j.x==13){
    // Conform the finger pads to the taper of the cardboard sleeve.
    vec2 radial=posed.xz-cup.xz;
    float r=.039+.087*(posed.y-cup.y);
    posed.xz=cup.xz+radial*max(1.,r/max(.001,length(radial)));
  }
  if(seatedScale>0.&&position.y>hipY-.402&&position.y<hipY+.112){
    // Let fabric compress against the curved metal chair without letting
    // the trouser hem poke through the underside of the seat.
    float r=length(posed.xz)*seatedScale;
    posed.y+=max(0.,.461/seatedScale-posed.y)*(1.-smoothstep(.183,.266,r));
  }
  world=(modelMatrix*vec4(posed,1.)).xyz;
  normalAt=normalize(mat3(modelMatrix)*mat3(bones)*nn);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

const fragment=common+physicallyBased+`
uniform sampler2D wardrobe,detailMap;
uniform vec3 eye,coat;
varying vec2 contact;
uniform vec2 expression;
uniform vec4 focus;
uniform float alpha,coatY;
varying float cornea,exposed;
varying vec2 st;
varying vec3 world,normalAt,rest;
varying float piece;
void main(){
  vec4 surface=texture2D(wardrobe,st);
  vec3 info=texture2D(detailMap,st).rgb;
  vec3 n=normalize(normalAt);
  float dist=distance(world,cameraPosition);
  float fade=1.-smoothstep(3.,13.,dist);
  float head=step(.5,piece),cutout=step(1.5,piece);
  // The source maps encode +Y along increasing V, matching this basis.
  n=texturedNormal(world,n,st,info.rg,mix(.46,.777,fade)*(1.-.942*cutout));
  float coverage=mix(1.,maskEdge(surface.a,.491),cutout);
  if(coverage<.012)discard;
  if(alpha<.998&&hash12(gl_FragCoord.xy)>alpha)discard;
  vec3 base=surface.rgb;
  float cloth=(1.-head)*smoothstep(-.05,.038,rest.y-coatY);
  float face=head*(1.-cutout);
  float cheeks=face*(1.-cornea)*smoothstep(eye.z-.12,eye.z-.052,rest.z);
  float pigment=smoothstep(.028,.124,base.r-base.b)*smoothstep(-.004,.047,base.g-base.b);
  float skinTone=max(cheeks,exposed)*pigment*smoothstep(.149,.331,base.r);
  base*=mix(vec3(1.),coat,cloth*(1.-exposed));
  float sh=visibility(world,n)*contact.x;
  float sole=smoothstep(-.012,.057,rest.y);
  float shadow=(.749+.251*sole)*contact.y;
  float neck=(1.-smoothstep(.094,.169,abs(rest.x)))*(1.-smoothstep(.001,.047,abs(rest.y-eye.y+.177)));
  shadow*=1.-.151*neck;
  vec3 view=normalize(cameraPosition-world),h=normalize(view+sun);
  float front=max(0.,dot(n,sun));
  float rim=pow(1.-clamp(dot(view,n),0.,1.),3.);
  float gloss=mix(.061+.078*face,.183,skinTone);
  vec3 color=daylight(base,n,world,sh,max(.411,info.b),.943,gloss)*shadow;
  // Soft diffusion at the terminator and a pin-sized corneal reflection.
  float glint=face*cornea*(1.-expression.x);
  float nh=max(dot(n,h),0.);
  vec3 reflected=reflect(-view,n);
  color*=1.-.138*glint*smoothstep(-.001,.005,rest.y-eye.y);
  color+=vec3(.968,.949,.917)*glint*(.57*pow(nh,87.)*sh+.117*pow(max(n.y,0.),5.));
  // A small sky reflection survives where the lashes occlude the sun.
  float fleck=max(0.,dot(reflected,normalize(vec3(-.26,.69,-.54))));
  color+=vec3(.104,.131,.154)*glint*pow(fleck,37.);
  color+=base*vec3(.174,.143,.113)*face*(1.-sh)*(.46+.54*rim);
  color+=base*vec3(.115,.069,.043)*face*sh*(1.-front)*(.47+.53*rim);
  // Warm diffuse bounce under the tree canopy. Keep the reflected sky
  // neutral and directional, especially across knuckles and cheekbones.
  float shelter=1.-sh*smoothstep(-.173,.557,dot(n,sun));
  vec3 bounce=mix(vec3(.166,.137,.103),vec3(.099,.081,.067),head);
  float skylight=smoothstep(-.02,.892,reflected.y);
  color+=skinTone*shelter*(base*bounce*(.942-.111*n.y)+vec3(.004+.013*skylight));
  color+=vec3(.048,.035,.021)*cutout*rim*sh;
  gl_FragColor=vec4(fogged(color,world),coverage);
}`;

// Bind-space sleeve ends, in metres from the ground. One sleeve of the
// red henley is rolled up, while the other still reaches the wrist.
const cuffs={m06:[1.167,0],m20:[1.18,1.18],m09:[1.364,1.364],
  m11:[1.378,1.378],m16:[1.364,1.364]};

export function visitorMaterial(asset,rig,actor,coat,{cup,helmet,fit,bind}){
  const [x,y,z]=asset.joints.REye;
  const grip=side=>{
    if(actor.ride)return 1;
    if(cup&&side<0)return .968;
    if(actor.seated)return .084;
    return actor.walk?.grip===side ? .831 : .237
  };
  return cutoutMaterial({...actor.u,skin:{value:rig},
    wardrobe:{value:asset.map},detailMap:{value:asset.detail},
    gear:{value:new T.Vector2(helmet ? .95*.174+helmet.height+asset.joints.Head[1]-y : 0,
      fit?fit.path[6][0]/bind[1].elements[0]:0)},
    cup:{value:cup||new T.Vector3()},
    seatedScale:{value:actor.seated?actor.scale:0},
    hipY:{value:asset.joints.Pelvis[1]},eye:{value:new T.Vector3(Math.abs(x),y,z)},
    // The long cardigan extends below the hip. Finish the dye transition
    // inside its hem so the entire coat remains the same color.
    coatY:{value:asset.id==='f09'?.682:asset.joints.Pelvis[1]},
    coat:{value:new T.Vector3(...coat)},cuff:{value:new T.Vector2(...(cuffs[asset.id]||[0,0]))},
    knuckle:{value:new T.Vector3(...asset.joints['R Finger2'])},
    grasp:{value:new T.Vector2(grip(-1),grip(1))}
  },vertex,fragment)
}
