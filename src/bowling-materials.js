import * as T from 'three';
import {middle} from './bowling-room.js';
import {maple,speckle,projections} from './bowling-art.js';

const roomVS=`
attribute float finish;
attribute vec3 tint;
varying vec3 p,n,col;
varying vec2 st;
varying float kind;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  col=tint;kind=finish;st=uv;
  p=w.xyz;n=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const roomFS=`
uniform sampler2D signs;
uniform float score;
uniform float mirrored;
varying vec3 p,n,col;
varying vec2 st;
varying float kind;
void main(){
  if(mirrored>.5&&p.y<-.002)discard;
  vec3 N=normalize(n),V=normalize(cameraPosition-p);
  float lamp=cos((p.z-1.2)*1.38);
  float cove=pow(max(0.,lamp),5.);
  float floorAO=smoothstep(-.08,.24,p.y);
  float roofAO=smoothstep(.0,.46,2.93-p.y);
  vec3 color=col;
  if(kind<-.5){
    float place=pow(10.,floor(-kind-.5));
    float digit=mod(floor(score/place),10.);
    vec2 uv=vec2(digit*150.+4.+142.*st.x,4.+184.*st.y)/vec2(1536.,960.);
    float ink=texture2D(signs,uv).r;
    if(ink<.13)discard;
    float glow=place>max(score,1.)?.19:1.;
    color=mix(vec3(.32,.39,.50),vec3(.96,.98,1.),glow*smoothstep(.13,.94,ink));
  }else if(kind>4.5){
    vec3 r=reflect(-V,N);
    float band=pow(.5+.5*cos(r.x*3.1+r.z*2.7),2.);
    float gloss=.09*band+.031*(1.-abs(dot(N,V)));
    color*=.74+.16*N.z+.051*lamp+.08*N.x;
    color+=gloss*vec3(1.,.91,.81);
    color*=.7+.3*floorAO;
    color*=.66+.34*roofAO;
  }else if(kind>3.5){
    vec3 r=reflect(-V,N);
    float edge=1.-smoothstep(.13,.86,N.y);
    float line=exp(-22.*abs(N.x-.71))+.65*exp(-26.*abs(N.x+.46));
    float streak=cos(14.*p.z+sin(136.*p.x));
    color*=.43+.36*edge+.18*lamp+.044*streak;
    color+=vec3(.19,.158,.126)*line*(1.+.7*cove);
    color+=vec3(.07,.046,.029)*max(0.,r.z);
  }else if(kind>2.5){
    color=texture2D(signs,st).rgb;
    float lens=clamp(1.-V.z,0.,1.);
    color=color*.90+vec3(.086,.087,.098)+.018*lens;
  }else if(kind<1.5){
    float amb=.84+.12*N.y+.04*N.z+.062*N.x;
    amb+=.136*cove+.045*lamp;
    amb*=.70+.30*floorAO;
    amb*=.82+.18*roofAO;
    amb*=.5+.50*smoothstep(-1.18,-.27,p.z);
    float wall=smoothstep(6.4,8.24,abs(p.x-${middle}));
    color*=mix(vec3(amb),vec3(amb*.85),wall);
    if(kind>.5){
      vec3 r=reflect(-V,N);
      float flash=pow(max(0.,r.y*.79+r.z*.55+r.x*.27),16.);
      float vertical=.5+.5*cos(r.z*5.71+r.x*3.);
      color+=vec3(.23,.206,.18)*flash+.113*pow(vertical,7.);
      color+=.055*pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);
      float seam=1.-smoothstep(.0,.024,abs(fract((p.z+.37)*.475)-.5));
      color*=1.-.34*seam*smoothstep(.4,.88,N.y);
    }
    // Indirect amber pools below the pinsetter strips. Gentle falloff
    // by the corner where the machine sits against the kickback.
    float box=smoothstep(-.72,.1,p.z)*(1.-smoothstep(.62,1.17,p.z));
    float bloom=box*exp(-19.*abs(p.y-.759));
    color+=vec3(.24,.182,.093)*bloom;
    color+=vec3(.09,.057,.036)*box*max(N.y,0.);
    if(p.y<.06&&N.y>.5){
      vec2 aisle=vec2(abs(abs(p.x-${middle})-4.10),mod(p.z-3.36+3.25,6.52)-3.25);
      color*=.58+.42*smoothstep(.16,.59,length(aisle));
    }
    color+=.017*fract(sin(dot(floor(p*293.),vec3(13.13,23.87,17.23)))*2195.);
  }
  gl_FragColor=vec4(color,1.);
}`;
const groundVS=`
varying vec3 p;
varying vec2 st;
varying vec4 reflection;
uniform mat4 mirrorProjection;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  p=w.xyz;st=uv.xy;
  reflection=mirrorProjection*w;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const groundFS=`
uniform sampler2D boards;
uniform sampler2D reflectionMap;
varying vec3 p;
varying vec2 st;
varying vec4 reflection;

float inlays(float b,float d){
  float a=floor((b+2.5)/5.)*5.;
  float diff=abs(a-b)*.02735;
  float dx=fwidth(b)*.012;
  float dz=fwidth(d)*.48;
  float rank=abs(a-20.)*.2;
  // Seven dark wood arrows forming a chevron, then a line of dots
  // close to the release. Front edges fade with the pixel footprint.
  float u=(d-4.94+rank*.302)*6.25;
  float edge=.014*(1.-u);
  float arrow=1.-smoothstep(edge-dx,edge+dx,diff);
  arrow*=smoothstep(-dz,dz,u*.16)*(1.-smoothstep(.16-dz,.16+dz,u*.16));
  float dots=1.-smoothstep(.011-dx,.011+dx,length(vec2(diff,d-1.95)));
  return rank<3.1?max(arrow,dots):0.;
}
void main(){
  vec3 V=normalize(cameraPosition-p);
  float x=st.x,edge=abs(x-.5)*2.,d=18.288-p.z;
  float lane=step(-.01,st.y);
  vec2 coord=vec2(x,p.z*.202+st.y*.379);
  vec3 wood=texture2D(boards,coord).rgb;
  float grain=wood.g-.68;
  float darkness=.94-.036*cos(p.z*1.44+2.)+.075*max(0.,cos((p.z-2.15)*1.38));
  darkness*=1.-.15*smoothstep(4.,8.,abs(p.x-${middle}));
  darkness*=1.-.135*smoothstep(.82,1.,edge)*lane;
  darkness*=.61+.39*smoothstep(-.95,.48,p.z);
  float marks=inlays(x*39.+.5,d)*lane;
  vec3 base=wood*vec3(.99,.989,.955)*darkness;
  base=mix(base,vec3(.19,.12,.082),marks*.91);
  float foul=1.-smoothstep(.013,.013+fwidth(d),abs(d));
  base=mix(base,vec3(.094,.066,.06),foul);
  vec2 uv=reflection.xy/reflection.w*.5+.5;
  float q=sin(p.x*278.+sin(p.z*17.))+grain*9.;
  float blur=.002+.004*(1.-V.y);
  uv+=vec2(q*.00064,grain*.021);
  vec2 dt=vec2(.00037,blur);
  vec3 light=texture2D(reflectionMap,uv,.32).rgb*.52;
  light+=texture2D(reflectionMap,uv+dt,1.3).rgb*.24;
  light+=texture2D(reflectionMap,uv-dt,1.3).rgb*.24;
  float gloss=.138+.29*pow(1.-clamp(V.y,0.,1.),3.);
  gloss*=mix(.21,1.,lane);
  vec3 color=mix(base,light,gloss);
  color+=max(vec3(0.),light-.63)*(.30+.23*grain)*mix(.12,1.,lane);
  if(lane<.5){
    float pair=abs(p.x-${middle});
    vec2 hood=vec2(min(abs(pair-2.18),abs(pair-6.02)),abs(p.z-21.08));
    float occlusion=length(max(vec2(0.),hood-vec2(.151,1.03)));
    color*=.56+.44*smoothstep(.014,.44,occlusion);
  }
  color+=.045*vec3(1.,.88,.69)*pow(max(0.,cos((p.z-1.95)*1.173)),5.);
  gl_FragColor=vec4(color,1.);
}`;

const lacquerVS=`
varying vec3 p,n,local,baseColor;
void main(){
  mat4 m=modelMatrix;
  baseColor=vec3(.77,.048,.135);
  #ifdef USE_INSTANCING
    m=m*instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    baseColor=instanceColor;
  #endif
  vec4 w=m*vec4(position,1.);
  p=w.xyz;n=mat3(m)*normal;
  local=position;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const lacquerFS=`
uniform float mirrored;
uniform sampler2D flecks;
varying vec3 p,n,local,baseColor;

float slot(vec3 q,vec3 bore,float width){
  float d=distance(q,normalize(bore))-width;
  return 1.-smoothstep(-.009,.016,d);
}
void main(){
  if(mirrored>.5&&p.y<-.001)discard;
  vec3 N=normalize(n),V=normalize(cameraPosition-p),H=reflect(-V,N);
  float side=dot(N,V);
  float lit=max(0.,dot(N,normalize(vec3(-.43,.76,.6))));
  float bounce=.7+.3*smoothstep(-.55,.81,N.y);
  vec3 light=vec3(1.,.965,.926);
  float soft=pow(max(0.,dot(H,normalize(vec3(-.43,.76,.52)))),7.);
  float sparkle=pow(max(0.,dot(H,normalize(vec3(.24,.66,-.72)))),21.);
  // Long warm overhead strips, pinsetter tubes and dark spaces between.
  float strip=(H.z+H.x*.019+H.y*.015);
  float glint=1.-smoothstep(.018,.061,abs(strip-.51));
  glint+=(1.-smoothstep(.012,.04,abs(strip+.23)))*.62;
  glint+=(1.-smoothstep(.008,.027,abs(strip+.81)))*.31;
  glint*=smoothstep(.14,.48,H.y)*(1.-smoothstep(.58,.92,abs(H.x)));
  glint+=.8*pow(max(0.,dot(H,normalize(vec3(-.72,.24,.64)))),104.);
  vec3 color;
  #ifdef TEN_PIN
    float y=local.y+.145;
    float shade=clamp(.48+.295*bounce+.22*lit-.092*abs(N.x),0.,1.);
    shade*=.76+.24*smoothstep(-1.25,-.53,p.z);
    vec3 glaze=vec3(.988,.981,.957);
    float joint=min(abs(y-.229),abs(y-.264));
    float border=max(.0005,.46*fwidth(y));
    float stripe=1.-smoothstep(.010-border,.010+border,joint);
    glaze=mix(glaze,vec3(.75,.046,.111),stripe);
    // Small ink stamp below the rings. Flecks at the widest contact
    // surface break up the white finish without a distracting pattern.
    vec2 a=vec2(local.x,y-.181);
    float ink=abs(length(a)-.012);
    if(local.z>.012&&abs(a.x)<.017&&abs(a.y)<.016){
      float logo=1.-smoothstep(.001,.0018,ink);
      logo=max(logo,1.-smoothstep(.004,.006,length(a)));
      glaze=mix(glaze,vec3(.086,.186,.321),logo*.86);
    }
    vec3 marks=texture2D(flecks,vec2(y*1.86,(local.x+local.z)*1.7)).rgb;
    glaze*=1.-.17*smoothstep(.805,.99,marks.b)*(1.-smoothstep(.094,.23,y));
    color=glaze*light*shade;
    color+=.088*soft+.134*sparkle+.47*glint;
    color+=vec3(.038,.034,.045)*pow(1.-clamp(side,0.,1.),2.1);
    color*=.58+.42*smoothstep(.003,.006,y);
    color*=.69+.31*smoothstep(.0,.056,p.y);
    color+=vec3(.06,.03,.011)*max(0.,-H.y);
  #else
    vec3 q=normalize(local);
    vec2 uv=vec2(q.x+q.z*.38,q.y-q.z*.49)*.57+.5;
    vec2 bend=texture2D(flecks,uv*.78).rg;
    vec3 mica=texture2D(flecks,uv*.66+1.14*bend).rgb;
    float vein=sin(14.*mica.y+36.*bend.x+3.22*q.x);
    float pearl=smoothstep(.24,.73,.68*mica.r+.32*bend.y+.065*vein);
    vec3 dark=baseColor*.203+vec3(.024,.015,.054);
    vec3 resin=mix(dark,baseColor,pearl);
    resin+=.24*vec3(1.,.82,.89)*pow(max(.0,mica.y),4.)*(1.+.65*vein);
    resin+=.12*step(.94,mica.z);
    color=resin*(.37+.36*bounce+.58*lit);
    float rim=pow(1.-clamp(side,0.,1.),2.42);
    color+=light*(.195*soft+.15*sparkle+.11*rim+glint*.81);
    color+=vec3(.078,.045,.039)*smoothstep(.44,.99,H.y);
    color+=vec3(.126,.094,.075)*smoothstep(.9,.98,dot(H,normalize(vec3(.3,.38,.92))));
    color+=vec3(.069,.046,.021)*max(0.,-.7*H.y);
    float hole=slot(q,vec3(-.237,.584,1.),.095);
    hole+=slot(q,vec3(.067,.696,1.),.10);
    hole+=slot(q,vec3(.119,-.032,1.),.122);
    float lip=slot(q,vec3(-.237,.584,1.),.115)+slot(q,vec3(.067,.696,1.),.12)+slot(q,vec3(.119,-.032,1.),.142);
    color=mix(color,dark+.068,clamp(lip,0.,1.));
    color=mix(color,vec3(.023,.014,.031)+baseColor*.077*rim,clamp(hole,0.,1.));
    color*=.53+.47*smoothstep(-.01,.07,p.y);
  #endif
  gl_FragColor=vec4(color,1.);
}`;

const shadowVS=`
varying vec2 st;
varying float alpha;
void main(){
  st=uv*2.-1.;
  alpha=instanceColor.r;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
}`;
const shadowFS=`
varying vec2 st;
varying float alpha;
void main(){
  float d=dot(st,st);
  float mask=exp(-6.*d)*.75+.25*(1.-smoothstep(.04,1.,d));
  gl_FragColor=vec4(.084,.041,.033,alpha*mask);
}`;

// Values are authored in display space. Both reflection and main pass
// use the same encoding even if the campus uses a different tone mapper.
export function materials(target){
  const signs=projections(),boards=maple(),flecks=speckle();
  const mirrored={value:0},mirrorProjection=new T.Matrix4();
  function make(vertexShader,fragmentShader,data={},settings={}){
    return new T.ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{...Object.fromEntries(Object.entries(data).map(([k,value])=>[k,{value}])),mirrored},...settings})
  }
  const room=make(roomVS,roomFS,{signs,score:0});
  const ground=make(groundVS,groundFS,{boards,mirrorProjection,reflectionMap:target.texture});
  const pin=make(lacquerVS,lacquerFS,{flecks},{defines:{TEN_PIN:1}});
  const ball=make(lacquerVS,lacquerFS,{flecks});
  const shade=make(shadowVS,shadowFS,{}, {transparent:true,depthWrite:false});
  return {room,ground,pin,ball,shade,mirrorProjection,mirrored,dispose(){
    for(const obj of [signs,boards,flecks,room,ground,pin,ball,shade])obj.dispose()
  }}
}
