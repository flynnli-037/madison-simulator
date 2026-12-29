// A maple kit with its own finish, folding frame and sewn canvas bags.
// All dimensions in metres. +z faces the pitchers.
import * as T from 'three';
import {BOARD,clamp} from './bags-sim.js';

const {width,length,front,sin,cos,hole,radius,size}=BOARD;
const vertex=/*glsl*/`
varying vec3 point,n,sight;
varying vec2 st;
#ifdef WALK_UP
attribute float courtPart;
varying float part;
varying vec3 shadowPoint;
uniform mat4 courtVP;
uniform vec3 sun;
varying vec3 beamDirection;
#endif
void main(){
  mat4 model=modelMatrix;
  #ifdef WALK_UP
    model*=instanceMatrix;
  #endif
  vec4 world=model*vec4(position,1.);
  sight=cameraPosition-world.xyz;
  #ifdef WALK_UP
    // The display meshes have the part poses baked into their vertices.
    // Express view and sun in the local frame of each opposing board.
    point=position;
    n=normal;
    sight*=mat3(model);
    beamDirection=sun*mat3(model);
    part=courtPart;
    shadowPoint=(courtVP*vec4(world.xyz+vec3(0.,.023,0.),1.)).xyz;
  #else
    point=world.xyz;
    n=(normalMatrix*normal)*mat3(viewMatrix);
  #endif
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const surface=/*glsl*/`
varying vec3 point,n,sight;
varying vec2 st;
#ifdef WALK_UP
varying vec3 beamDirection;
#define sun beamDirection
#else
uniform vec3 sun;
#endif
uniform float warm;
uniform vec4 load[8];
uniform int count;
#ifdef COURT_SHADE
uniform highp sampler2DShadow campusDepth;
#endif
#ifdef WALK_UP
varying float part;
varying vec3 shadowPoint;
#else
uniform mat4 courtVP;
#endif
// Color the lawn and boards consistently at both times of day. Read the
// actual campus depth atlas for both the kit and its projected shadows.
float daylight(){
  #ifdef COURT_SHADE
    #ifdef WALK_UP
      vec3 q=shadowPoint*.5+.5;
    #else
      vec3 q=(courtVP*vec4(point+vec3(0.,.023,0.),1.)).xyz*.5+.5;
    #endif
    q.z-=.00031;
    // The local shadow atlas ends at 36 m. Do not smear its edge
    // across a board seen from the steps or a distant drone.
    float fade=smoothstep(.446,.494,max(abs(q.x-.5),abs(q.y-.5)));
    return mix(texture(campusDepth,q),1.,fade);
  #else
    return 1.;
  #endif
}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1237,.1271));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
    mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float pencil(float r,float d){
  float w=max(.0001,.68*fwidth(d));
  return 1.-smoothstep(r-w,r+w,d);
}
// Integrate both edges of a thin stroke. A single transition on abs(d)
// would draw a half-bright line even far below a pixel.
float stroke(float r,float d){
  float w=max(.0001,.62*fwidth(d));
  return smoothstep(-r-w,-r+w,d)-smoothstep(r-w,r+w,d);
}
float box(vec2 v,vec2 b,float r){
  vec2 d=abs(v)-b+r;
  return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;
}
float bags(float beam){
  float shadow=0.;
  for(int i=0;i<8;i++){
    if(i>=count)break;
    vec4 b=load[i];
    float h=b.y-point.y;
    if(h<-.023)continue;
    vec2 d=b.xz-point.xz;
    float s=sin(b.w),c=cos(b.w);
    mat2 rot=mat2(c,s,-s,c);
    float near=box(rot*d,vec2(.065),.027);
    float occ=(1.-smoothstep(-.016,.025,near))*exp(-16.*max(0.,h-.023));
    vec2 across=rot*(d-sun.xz*max(.0,h)/sun.y);
    float f=box(across,vec2(.073),.02);
    float w=.011+.052*h;
    float projShade=(1.-smoothstep(-w,w,f))*(1.-.47*sat(h));
    shadow=max(shadow,(.79-.13*beam)*occ+.46*projShade*beam);
  }
  return shadow;
}
vec3 lit(vec3 albedo,vec3 N,float gloss,float beam){
  vec3 V=normalize(sight);
  vec3 H=normalize(sun+V);
  float light=max(dot(N,sun),0.);
  float sky=.41+.19*N.y+.165*(1.-beam)*(.73+.27*N.y);
  vec3 tint=mix(vec3(1.,.968,.91),vec3(1.,.826,.61),warm);
  vec3 hemi=mix(vec3(1.,.971,.944),vec3(.962,.996,1.069),N.y*.5+.5);
  vec3 base=albedo*(sky*hemi+(.74+.22*warm)*tint*sqrt(light)*beam);
  float f=pow(1.-max(0.,dot(N,V)),3.);
  float sheen=gloss*(.086*f+.32*pow(max(0.,dot(H,N)),32.)*beam);
  return base+sheen*mix(vec3(.74,.844,1.),tint,.37);
}`;

const wood=surface+/*glsl*/`
#ifndef WALK_UP
uniform bool face;
#endif
void main(){
  #ifdef WALK_UP
    bool face=part>.5;
  #endif
  vec3 N=normalize(n);
  vec2 st0=vec2(point.x,(point.y-.0762)*.1875-point.z*.982265);
  vec2 p=st0;
  if(!face){
    if(abs(N.z)>.6)p=vec2(point.y,point.x);
    else if(abs(N.x)>.6)p=point.yz;
  }
  // Directional grain bending around long flecks of latewood.
  vec2 span=fwidth(p);
  float pore=(noise(p*vec2(628.,74.))-.5)*sat(1.28-span.x*309.);
  float fleck=(hash(floor(p*807.))-.5)*sat(1.26-length(span)*116.);
  float curl=noise(p*vec2(17.,2.7));
  float ring=p.x*42.+.259*curl+.165*noise(p*vec2(37.,3.));
  ring+=.23*sin(8.*p.y+4.7*p.x);
  float density=sat(1.28-1.76*fwidth(ring));
  float ray=sin(6.283*ring)*density;
  float grain=.129*(curl-.45)+.111*pore+.035*ray;
  grain-=.069*smoothstep(.77,1.,ray);
  grain=mix(-.003,grain,sat(1.4-18.*span.x-3.4*span.y));
  vec3 maple=vec3(.865,.694,.464)+grain*vec3(.63,.95,1.11);
  float faceLight=dot(N,vec3(0.,.982265,.1875));
  float dist=length(st0-vec2(0.,.9906));
  float lacquer=0.;
  vec3 paint=maple;
  if(face&&faceLight>.23){
    // The UW Family Weekend board has pale yard lines on green, a red
    // end zone and two colors of bags. Give this one its own sunburst.
    vec3 red=vec3(.763,.083,.137);
    vec3 linen=vec3(.967,.946,.837);
    vec3 field=vec3(.075,.608,.445);
    float edge=min(.3048-abs(p.x),min(p.y,1.2192-p.y));
    float yard=(p.y-.0196)*10.;
    float transition=.56*fwidth(yard);
    float lines=mix(.076,1.-smoothstep(.038-transition,.038+transition,
      abs(fract(yard+.5)-.5)),sat(1.26-1.7*transition));
    float axis=abs(p.x);
    float hashmarks=max(stroke(.009,axis-.093),stroke(.011,axis-.268));
    float ticks=.5+.5*cos(yard*31.41593);
    float dash=mix(.205,smoothstep(.69,.93,ticks),sat(1.2-5.3*fwidth(yard)));
    field*=1.+.043*sin(3.14159*yard)*sat(1.18-fwidth(yard));
    field=mix(field,red,1.-pencil(1.1196,p.y));
    float stripe=stroke(.0056,edge-.0185);
    float chalk=max(stripe,pencil(.018,edge));
    chalk=max(chalk,pencil(1.12,p.y)*max(lines,hashmarks*dash));
    paint=mix(field,linen,.935*chalk);
    vec2 badge=p-vec2(0.,.5196);
    float r=length(badge);
    float a=14.*atan(badge.x,badge.y);
    float rays=mix(.53,pencil(.32,cos(a)),sat(1.23-.325*fwidth(a)));
    vec3 burst=mix(linen,red,mix(rays,1.,pencil(.025,r)));
    paint=mix(paint,linen,pencil(.081,r));
    paint=mix(paint,burst,pencil(.067,r));
    paint=mix(paint,linen,stroke(.0053,dist-.087));
    paint=mix(paint,maple,.69*pencil(.0031,edge));
    lacquer=.944;
    paint+=grain*.26;
    paint*=1.-.27*pencil(.0773,dist);
    vec2 screw=abs(p-vec2(0.,.6096))-vec2(.291,.558);
    paint=mix(paint,mix(vec3(.19),vec3(.862,.75,.574),pencil(.0032,length(screw))),pencil(.005,length(screw)));
  }else{
    float ply=dot(point,vec3(15.,1276.,203.));
    float endgrain=.075*sin(ply)*sat(1.3-.24*fwidth(ply));
    paint=mix(maple*.76+endgrain,maple,.35);
    // The sawn interior of the hole sees very little direct sun.
    if(face&&dist<.081)paint*=.37;
    if(!face){
      paint*=.614+.37*smoothstep(.004,.062,point.y);
      if(N.z>.72){
        // Dark seam at the joint under the top and countersunk fixings.
        paint*=.79+.21*smoothstep(.0,.008,.061-point.y);
        vec2 pin=vec2(abs(point.x)-.253,point.y-.03);
        paint=mix(paint,vec3(.18,.15,.11),pencil(.005,length(pin)));
        paint+=.49*vec3(1.,.89,.71)*pencil(.0035,length(pin-vec2(.0,.0008)));
      }
    }
  }
  paint+=.059*fleck;
  float beam=daylight();
  vec3 finish=lit(paint,N,.68+.19*lacquer,beam);
  finish*=1.-bags(beam)*vec3(.61,.564,.535);
  gl_FragColor=vec4(finish,1.);
}`;

const shade=surface+/*glsl*/`
void main(){
  float t=(.0762-.190887*point.z)/max(.023,sun.y+.190887*sun.z);
  vec2 d=point.xz+sun.xz*t;
  float penumbra=.013+.039*max(0.,t);
  float fall=box(d+vec2(0.,.599),vec2(.305,.599),.006);
  float aperture=length((d+vec2(0.,.973))*vec2(1.,1.018));
  float projShade=(1.-smoothstep(-penumbra,penumbra,fall))*smoothstep(.076-penumbra,.076+penumbra,aperture);
  float base=box(point.xz+vec2(0.,.599),vec2(.298,.598),.02);
  float contact=1.-smoothstep(-.09,.104,base);
  float joint=box(point.xz+vec2(.0,.025),vec2(.288,.014),.003);
  float leg=length(vec2(abs(point.x)-.27,point.z+1.14));
  float dirt=1.-smoothstep(.02,.092,leg);
  float beam=daylight();
  float cover=.46*projShade*beam;
  #ifndef WALK_UP
    // Only the active game has bags moving above the grass.
    cover=max(cover,.548*bags(beam));
  #endif
  float a=cover+.55*contact+.22*dirt+.33*(1.-smoothstep(.0,.027,joint));
  if(a<.007)discard;
  gl_FragColor=vec4(.046,.041,.037,min(.931,a));
}`;

const cloth=surface+/*glsl*/`
#ifndef WALK_UP
uniform float team;
#endif
uniform float fade;
void main(){
  #ifdef WALK_UP
    float team=part;
  #endif
  vec3 N=normalize(n);
  // The two teams also carry distinct sewn marks and edge piping, so
  // the loose bags remain identifiable without relying on red vs blue.
  vec2 p=st;
  float r=pow(pow(abs(p.x),6.)+pow(abs(p.y),6.),.1666667);
  vec3 yarn=mix(vec3(.889,.074,.123),vec3(.042,.336,.483),team);
  vec3 thread=vec3(1.,.931,.757);
  vec2 u=p*vec2(.87,-.87);
  float stripe=team<.5?stroke(.091,u.y+.70*abs(u.x)-.192)*pencil(.385,abs(u.x)):
    stroke(.074,length(u)-.302);
  yarn=mix(yarn,thread,stripe*.93);
  float border=stroke(.024,r-.829);
  float tuft=stroke(.027,r-.942);
  vec2 span=fwidth(p);
  float seam=cos(62.*atan(p.x,p.y));
  yarn*=1.-.22*border+.12*tuft;
  yarn=mix(yarn,thread,border*.77*pencil(.04,seam));
  float fine=sat(1.18-length(span)*15.);
  float weave=sin(p.x*127.)*sin(p.y*101.)*fine;
  float stitch=(noise(p*22.)-.5)*sat(1.28-13.*length(span));
  yarn*=1.+.189*stitch+.101*weave+.155*(hash(floor(p*79.))-.5)*fine;
  yarn*=1.-.176*smoothstep(.56,.988,r);
  vec3 result=lit(yarn,N,.47,daylight());
  result+=.05*(1.-max(0.,dot(N,normalize(sight))));
  result*=.709+.291*smoothstep(.024,.062,point.y);
  gl_FragColor=vec4(result,fade);
}`;

// Join the circular opening directly to the four rails. An indexed strip
// around each edge includes the rounded rim, thickness, and underside,
// avoiding a runtime polygon triangulation or a flat painted black hole.
function deck(steps){
  const pos=[],norm=[],indices=[];
  const w=width/2,b=.00155,depth=.0196;
  const corners=[[-w,0],[w,0],[w,length],[-w,length],[-w,0]];
  const vertex=(x,p,h,nx,np,nh)=>{
    pos.push(x,front+p*sin+h*cos,-p*cos+h*sin);
    norm.push(nx,np*sin+nh*cos,-np*cos+nh*sin)
  };
  for(let j=0;j<4;j++){
    const [x,p]=corners[j],[dx,dp]=corners[j+1];
    const a=Math.atan2(p-hole,x),arc=Math.atan2(dp-hole,dx)-a+(j===3?2*Math.PI:0);
    const count=Math.ceil(steps*arc/(2*Math.PI));
    const nx=Math.sign(dp-p),np=Math.sign(x-dx);
    for(let i=0;i<=count;i++){
      const angle=a+arc*i/count,c=Math.cos(angle),s=Math.sin(angle);
      const X=x+(dx-x)*i/count,P=p+(dp-p)*i/count;
      const x1=X*(1+b/w),p1=P*(1+2*b/length)-b;
      const k=pos.length/3;
      // Walk the cross section from the hole wall, over the face and
      // around the back. Neighboring strips end at the same corner.
      vertex(c*radius,hole+s*radius,-b,-c,-s,0);
      vertex(c*(radius+b),hole+s*(radius+b),0,0,0,1);
      vertex(X,P,0,0,0,1);
      vertex(x1,p1,-b,nx,np,0);
      vertex(x1,p1,b-depth,nx,np,0);
      vertex(X,P,-depth,0,0,-1);
      vertex(c*(radius+b),hole+s*(radius+b),-depth,0,0,-1);
      vertex(c*radius,hole+s*radius,b-depth,-c,-s,0);
      if(i)for(let r=0;r<8;r++){
        const u=k+r,v=k+(r+1)%8;
        indices.push(u-8,v-8,v,u-8,v,u)
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setIndex(indices);
  return g
}
function frame(){
  const pos=[],norm=[],indices=[];
  const cube=new T.BoxGeometry();
  const box=(x,y,z,w,h,d,angle)=>{
    const a=cube.attributes,c=Math.cos(angle),s=Math.sin(angle),base=pos.length/3;
    for(let i=0;i<a.position.count;i++){
      const v=a.position.getY(i)*h,t=a.position.getZ(i)*d;
      const n=a.normal.getY(i),k=a.normal.getZ(i);
      pos.push(x+a.position.getX(i)*w,y+c*v-s*t,z+s*v+c*t);
      norm.push(a.normal.getX(i),c*n-s*k,s*n+c*k)
    }
    for(const i of cube.index.array)indices.push(base+i)
  };
  const rail=(x,p,w,d,h=.058)=>{
    const offset=.019+h/2;
    box(x,front+p*sin-offset*cos,-p*cos-offset*sin,w,h,d,Math.asin(sin))
  };
  rail(0,.017,width-.028,.021);rail(0,length-.017,width-.028,.021,.082);
  for(const s of [-1,1]){
    rail(.286*s,.6096,.022,length-.056);
    box(.267*s,.135,-1.123,.024,.272,.062,.196);
    box(s*.267,.013,-1.147,.027,.02,.064,.031)
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  g.setIndex(indices);
  return g
}

// The two soft halves meet at a pinched, sewn seam. Curvature and
// uneven fill catch light at the corners as the bag turns in flight.
function pillow(segments=48,rows=22){
  const positions=[],uv=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<segments;i++){
    const a=i*Math.PI*2/segments,b=j*Math.PI/rows;
    const u=Math.cos(a),v=Math.sin(a);
    const r=Math.sin(b)/Math.pow(u**6+v**6,1/6);
    const x=r*u,z=r*v;
    const tips=x*x*z*z;
    const wrinkle=.0019*Math.sin(9*a+3.8*r)+.0009*Math.sin(15*a);
    const tuck=Math.exp(-13*(Math.abs(x)-Math.abs(z))**2)*Math.exp(-46*(r-.733)**2);
    const seam=j===rows/2;
    const height=Math.cos(b)*.0235*(1-.13*x+.091*z)+
      (wrinkle*Math.min(1,r)*r+.0028*tips)+.00146*x-.004*tuck;
    const w=size*.5*(seam?1:.975);
    // The lower cloth flattens slightly under the weight of the fill.
    positions.push(x*w,Math.max(-.0215,height),z*w);
    uv.push(x,z);
    const k=j*segments+i,q=j*segments+(i+1)%segments;
    // Only one triangle per radial interval at each soft pole.
    if(j<rows-1)indices.push(k,q+segments,k+segments);
    if(j>0&&j<rows)indices.push(k,q,q+segments)
  }
  const shape=new T.BufferGeometry();shape.setIndex(indices);
  shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shape.computeVertexNormals();
  return shape
}

export class Kit{
  constructor(scene,sun,shadow,displayCount=0){
    const slots=Array.from({length:8},()=>new T.Vector4());
    const shared=this.u={sun:{value:sun},warm:{value:sun.y<.4?1:0},load:{value:slots},count:{value:0}};
    if(shadow)Object.assign(shared,shadow);
    const mesh=(geometry,fragmentShader,params={},transparent=false)=>{
      const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader,
        defines:shadow?{COURT_SHADE:1}:{},
        uniforms:{...shared,...params},transparent,depthWrite:!transparent});
      const m=new T.Mesh(geometry,mat);scene.add(m);return m
    };
    const plane=this.plane=mesh(new T.PlaneGeometry(3.85,3.86),shade,{},true);
    plane.rotation.x=-Math.PI/2;plane.position.set(0,.001,-.69);plane.renderOrder=-6;
    this.deck=mesh(deck(displayCount?44:76),wood,{face:{value:true}});
    this.frame=mesh(frame(),wood,{face:{value:false}});
    const shape=displayCount?pillow(28,12):pillow();
    this.items=slots.slice(0,displayCount||8).map(()=>mesh(shape,cloth,{team:{value:0},fade:{value:1}}))
  }
  update(bags){
    const {load,count}=this.u;
    count.value=0;
    this.items.forEach((mesh,i)=>{
      const b=bags[i];
      mesh.visible=!!b&&b.phase!=='hole'&&(b.phase!=='miss'||i===bags.length-1);
      if(!mesh.visible)return;
      const air=b.phase==='air',drop=b.phase==='drop',fall=b.phase==='off';
      const hit=b.phase==='slide'||b.phase==='skid';
      const squeeze=hit?.21*Math.sin(clamp(b.age/.152,0,1)*Math.PI):0;
      const sink=drop?clamp(b.age/.095,0,1):0;
      const held=hit?clamp(b.age/.049,0,1):Number(b.phase==='board'||b.phase==='miss');
      const height=Math.max(0,b.y-.00155*held);
      const length=1+squeeze*.18-sink*.397;
      mesh.position.set(b.x,height,-b.p*cos);
      const high=air?b.age/b.t:1;
      const pitch=air?.157*Math.sin(b.time*5.7)+.196*high:
        b.phase==='skid'||b.phase==='miss'?0:fall?.16-b.age*3.2:Math.asin(sin);
      const roll=air?.174*Math.sin(b.angle):sink*.58;
      mesh.rotation.set(pitch,b.angle,roll,'XZY');
      mesh.scale.set(length,1-.11*held-squeeze*.71+.69*sink,length);
      mesh.material.uniforms.team.value=b.side;
      if(!drop)load.value[count.value++].set(b.x,height,-b.p*cos,b.angle)
    })
  }
}
