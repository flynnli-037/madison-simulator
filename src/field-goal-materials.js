import * as T from 'three';
import {fans,fibre,paintField,leather,scoreboard} from './field-goal-art.js';

const common= `
uniform vec3 sun;
uniform float dusk;
uniform sampler2D noiseMap;
varying vec3 p;
varying vec2 st;
float sat(float u){return clamp(u,0.,1.);}
float grain(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
vec3 tint(vec3 rgb,float shade){
  vec3 light=mix(vec3(.955,.984,1.06),vec3(1.042,1.,.916),shade);
  return rgb*mix(light,mix(vec3(1.06,.99,.94),vec3(1.29,1.,.766),shade),dusk);
}
vec3 haze(vec3 rgb){
  float d=distance(cameraPosition,p);
  return mix(rgb,mix(vec3(.84,.864,.89),vec3(1.,.86,.69),dusk),min(.235,d*.00115));
}
`;
const plane= `
varying vec2 st;
varying vec3 p;
void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  p=w.xyz;st=uv;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const turf=common+`
uniform sampler2D markings;
uniform vec3 ball,axis;
// Narrow post and bar shadows are evaluated analytically so they remain
// connected to the tubes at the lowest detail setting.
float lineShade(vec2 q,vec2 a,vec2 b,float width,float aa){
  vec2 ab=b-a;
  float t=sat(dot(q-a,ab)/max(.001,dot(ab,ab)));
  return 1.-smoothstep(width-aa,width+aa,length(q-a-t*ab));
}
void main(){
  vec2 f=p.xz;
  float eye=distance(cameraPosition,p);
  vec2 d=vec2(dFdx(f.x),dFdy(f.y));
  float aa=max(.012,length(d)*.56);
  vec3 base=texture2D(noiseMap,(f+7.)*.017).rgb-.5;
  vec3 mid=texture2D(noiseMap,f*.0024).rgb-.5;
  vec3 fine=texture2D(noiseMap,f*vec2(.39,.161)).rgb-.5;
  float grass=dot(fine,vec3(.143,.173,.114));
  float blades=dot(base,vec3(.067,.031,.05))+.106*mid.b+.079*mid.g;
  float strip=.5+.5*sin(3.14159265*(f.y/4.572+.015*base.x+.009*mid.y));
  float stripes=.032*smoothstep(.36,.69,strip);
  vec3 color=vec3(.276,.424,.19)+vec3(stripes+.032*mid.r)+vec3(.009,.018,.005)*mid.r;
  float wear=1.-smoothstep(.02,.24,abs(fract(f.y/.9144+.5)-.5));
  color+=.011*wear;
  vec3 line=texture2D(markings,vec2(.5+f.x/64.,1.-(f.y+8.)/128.)).rgb;
  float warm=max(.0,line.r-line.g);
  color=mix(color,vec3(.674,.064,.117),warm);
  color=mix(color,vec3(.923,.914,.829),line.g);
  color+=(blades+grass)*(1.-.47*line.g);
  // The finest strands are sampled only at the tee. Along field-space Z
  // their apparent length quickly contracts to a fraction of a pixel.
  if(eye<5.5){
    vec2 pos=f*vec2(311.,117.);
    vec3 tuft=texture2D(noiseMap,(pos+base.xy)/512.).rgb;
    float fleck=(tuft.r-.5)*.144+(tuft.b-.5)*.113;
    float luma=1.-smoothstep(1.43,5.5,eye);
    color+=luma*fleck*vec3(.77,.98,.65);
  }
  float ambient=.89+.09*sun.y;
  float shade=1.-smoothstep(22.4,30.,abs(f.x));
  float stand=mix(1.,.65,smoothstep(9.,31.,f.x*sign(sun.x)+10.*dusk));
  ambient*=stand*(.77+.23*shade);
  color=tint(color,stand)*ambient;
  vec2 beam=-sun.xz/max(.19,sun.y);
  float posts=0.;
  for(int j=0;j<2;j++){
    vec2 post=vec2(j==0?-2.8734:2.8734,0.);
    posts=max(posts,lineShade(f,post+beam*3.0,post+beam*12.2,.068,aa+.076));
  }
  posts=max(posts,lineShade(f,vec2(-2.88,0.)+beam*3.,vec2(2.88,0.)+beam*3.,.06,aa+.045));
  posts=max(posts,lineShade(f,vec2(0.,-1.9),vec2(0.,-1.9)+1.9*beam,.19,aa+.018));
  posts=max(posts,lineShade(f,vec2(0.,-1.9)+beam*1.9,beam*3.,.111,aa+.052));
  color*=1.-posts*.325;
  float h=ball.y;
  vec2 q=f-ball.xz;
  float contact=length(q/vec2(.105,.092));
  // Project the spinning ellipsoid onto the turf along the actual sun
  // vector. The long low-sun shadow stays attached at the lower tip.
  vec2 a=axis.xz+axis.y*beam;
  float r=.085*.085,delta=.141*.141-r;
  vec2 diag=r*(1.+beam*beam)+delta*a*a;
  float off=r*beam.x*beam.y+delta*a.x*a.y;
  vec2 d0=q-h*beam;
  float d2=dot(diag.yx,d0*d0)-2.*off*d0.x*d0.y;
  float shadow=sqrt(max(0.,d2)/max(.000001,diag.x*diag.y-off*off));
  float blur=.16+.294*h;
  float fade=1.-smoothstep(.946-blur,1.04+blur,shadow);
  color*=1.-fade*(.57-.347*smoothstep(.27,7.,h));
  color*=1.-.695*(1.-smoothstep(.01,2.22,contact))*(1.-smoothstep(.12,.6,h));
  color*=1.-.313*(1.-smoothstep(.02,.41,distance(f,vec2(0.,-1.9))));
  color+=vec3(.009)*(grain(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(haze(color),1.);
}`;

const bowlVertex=`
attribute vec3 tintRGB;
attribute float finish;
varying vec3 p,n,col;
varying vec2 st;
varying float k;
void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  st=uv;col=tintRGB;k=finish;n=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const bowlFragment=common+`
uniform sampler2D crowd,frontRows;
uniform sampler2D board;
varying vec3 n,col;
varying float k;
void main(){
  vec3 N=normalize(n),ray=normalize(cameraPosition-p);
  float down=sat(N.y);
  float key=sat(dot(N,sun));
  float nearRoof=smoothstep(.3,4.,p.y);
  float stepShadow=.91+.09*nearRoof;
  float luminance=.675+.346*key+.063*down;

  vec3 c=col;
  if(k<.5){
    vec3 noise=texture2D(noiseMap,(p.xy+p.zy)*.017).rgb;
    c*=luminance*(.94+.123*noise.g);
  }else if(k<1.5){
    // Seating bowls are separate from their aisles, exits and railings.
    float grain=texture2D(noiseMap,st*.018).r;
    vec3 people=texture2D(crowd,vec2(st.x,st.y)).rgb;
    float ramp=.683+.433*sat(p.y*.094);
    float shadow=.71+.29*smoothstep(-66.,-56.,p.x+p.y*.125);
    if(p.x>33.)shadow*=.61+.39*smoothstep(13.,19.,p.y);
    c=people*col*(.87+.18*grain)*ramp*shadow;
    c=mix(c,c*vec3(.8,.801,.93),dusk*.56);
    key=.85*shadow;
  }else if(k<2.5){
    float r=length(fract(st*vec2(945.,256.))-.5);
    float fade=smoothstep(1.7,4.,fwidth(st.x)*940.);
    c=texture2D(board,st).rgb*(1.-.148*(1.-fade)*smoothstep(.37,.49,r));
    key=.5;
  }else if(k<3.5){
    vec3 ref=reflect(-ray,N);
    float cloud=texture2D(noiseMap,(p.xz+p.yy)*.0007).g;
    vec3 sky=mix(vec3(.13,.18,.22),vec3(.54,.72,.87),smoothstep(-.21,.34,ref.y));
    sky+=vec3(.08,.04,.04)*cloud;
    c=mix(c,sky,.26+.49*pow(1.-sat(dot(N,ray)),2.));
    c+=vec3(.074)*pow(sat(dot(ref,sun)),18.);
    c*=.768+.334*texture2D(noiseMap,p.xz*.0008).r;
  }else if(k<4.5){
    c*=.823+.272*key;
    float stripe=fract(st.x*32.);
    c*=1.-.31*(1.-smoothstep(0.,.07,stripe));
    c*=.65+.38*min(1.,st.y*3.);
  }else{
    if(k<5.5)c*=1.093;
    else{
      vec4 body=texture2D(frontRows,st);
      if(body.a<.65)discard;
      float shadow=.64+.36*smoothstep(1.35,5.45,p.y);
      if(p.x< -29.)shadow*=.83;
      if(p.x>29.)shadow*=.68;
      vec3 local=texture2D(noiseMap,(p.xy+p.zy*.24)*.0004).rgb;
      shadow*=.762+.411*local.y;
      key=.76*shadow;
      c=body.rgb*col*(.81+.19*sat(p.y/10.))*shadow*vec3(1.,.87,.89);
    }
  }
  c=tint(c,key)*stepShadow;
  c+=vec3(.019)*(grain(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(haze(c),1.);
}`;
const ballVertex=`
varying vec3 p,n;
varying vec2 st;
void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  n=mat3(modelMatrix)*normal;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const hide=common+`
uniform sampler2D hideMap;
varying vec3 n;
void main(){
  vec3 N=normalize(n),ray=normalize(cameraPosition-p);
  vec3 c=texture2D(hideMap,st).rgb;
  float bump=(texture2D(noiseMap,st*vec2(.6,.42)).g-.5);
  float facing=sat(dot(ray,N));
  float diffuse=sat(dot(N,sun)+bump*.21);
  float edge=pow(1.-facing,3.);
  float shine=pow(sat(dot(reflect(-sun,N),ray)),24.);
  float lobe=pow(sat(dot(reflect(-sun,N),ray)),6.);
  float fleck=sat(2.*c.r-.581);
  c*=.57+.196*N.y+.61*diffuse;
  c+=vec3(.177,.138,.115)*shine*(.19+.9*fleck+bump);
  c+=vec3(.092,.079,.063)*lobe*(.8+.54*bump);
  c+=vec3(.107,.086,.068)*edge;
  c*=.76+.24*smoothstep(.03,.18,p.y);
  gl_FragColor=vec4(tint(c,diffuse),1.);
}`;
function litMat(color,shine){
  return common+`
  varying vec3 n;
  void main(){
    vec3 N=normalize(n),view=normalize(cameraPosition-p);
    vec3 c=vec3(`+color+`);
    float key=sat(dot(N,sun));
    float spec=pow(sat(dot(reflect(-sun,N),view)),`+shine+`);
    c*=.778+.29*key+.077*N.y;
    c+=vec3(.19,.18,.132)*spec;
    gl_FragColor=vec4(haze(tint(c,key)),1.);
  }`
}

export function materials(game){
  const noiseMap=fibre(),markings=paintField(),crowd=fans(),frontRows=fans(true),hideMap=leather();
  const {board,update}=scoreboard();
  const uniforms={sun:{value:game.light?.sun||new T.Vector3(.6542,.6018,.4581)},
    dusk:{value:+!!game.light?.afternoon},noiseMap:{value:noiseMap},markings:{value:markings},
    ball:{value:new T.Vector3()},axis:{value:new T.Vector3()},
    crowd:{value:crowd},frontRows:{value:frontRows},board:{value:board},hideMap:{value:hideMap}};
  const shader=(vertexShader,fragmentShader,extra={})=>new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,...extra
  });
  const m={bowl:shader(bowlVertex,bowlFragment,{side:T.DoubleSide}),
    turf:shader(plane,turf),leather:shader(ballVertex,hide),
    laces:shader(ballVertex,litMat('.977,.911,.782','10.')),
    yellow:shader(ballVertex,litMat('1.,.891,.082','24.')),
    red:shader(ballVertex,litMat('.744,.088,.143','24.'))};
  return {...m,u:uniforms,update,dispose(){
    for(const v of Object.values(m))v.dispose();
    for(const t of [markings,noiseMap,crowd,frontRows,board,hideMap])t.dispose()
  }}
}
