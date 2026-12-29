// Progress Point. Site photos and plan:
// https://www.alumnipark.com/exhibits/progress-point/
// https://news.wisc.edu/content/uploads/2017/10/AlumniPark1.jpg
// https://news.wisc.edu/content/uploads/2026/04/Terrace-Drone-2025-09-17AD-041.jpg
// Sizes of the fascia, support, paving joints and rails are estimates.
import {heading,edge,level,length,point} from './progress-point.js';
import {random} from './geo.js';
import {shade} from './mesh.js';

const granite=0xa4a5a6,concrete=0xe0d6bf,silver=0xc4c6bd;
const sides=[-1,1];
const slab=(side,v,y)=>[edge(side,v),y,-v];

// A built-up concrete cantilever. The front edge projects over the walk,
// with the flared face of the support set back in the planting bed.
function support(m){
  const rings=[[.68,1.41,4.23],[2.42,1.55,5.74],[2.99,1.77,6.35],
    [3.46,2.06,7.04],[3.73,2.32,7.81],[3.94,2.71,8.94],[4.045,2.79,9.99]];
  const corner=([y,width,v],side,front)=>[side*width,y,front?-v:-1.3];
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    m.quad(corner(a,1,true),corner(a,-1,true),corner(b,-1,true),corner(b,1,true),0xb2a891,37,2,.54,0,j*.54);
    for(const s of sides)m.quad(corner(a,s,s<0),corner(a,s,s>0),corner(b,s,s>0),corner(b,s,s<0),concrete,37,3,.51,0,j*.51)
  }
  m.quad(slab(-1,0,4.01),slab(-1,length,4.01),slab(1,length,4.01),slab(1,0,4.01),0xbcb5a7,2,4,2);
  for(const s of sides){
    const a=s>0?0:length,b=length-a;
    m.quad(slab(s,a,4.01),slab(s,b,4.01),slab(s,b,level),slab(s,a,level),concrete,37,4,.16)
  }
  const l=edge(-1,length),r=edge(1,length);
  for(let i=0;i<4;i++){
    const u=l+i*(r-l)/4,v=u+(r-l)/4;
    m.quad([v,4.01,-length],[u,4.01,-length],[u,level,-length],[v,level,-length],concrete,37,.6,.16,i*.6);
    if(i)m.panel(u,4.21,-length-.003,.011,.366,0x776e60)
  }
  m.at(97,0,33.85,heading+Math.PI);
  // Stroke letters on the west end of the lake-facing edge.
  const letters={A:'002840 1333',L:'080040',U:'080110304148',M:'0008244840',
    N:'00084048',I:'2820',P:'00083847453404',R:'00083847453404 2440',K:'0008 480340'};
  for(const [i,key] of Array.from('ALUMNI PARK').entries()){
    for(const part of letters[key]?.split(' ')??[]){
      const p=(t,h)=>[1.382+i*.139+.023*part[t]+h[0],4.11+.024*part[t+1]+h[1],length+.006];
      for(let j=2;j<part.length;j+=2){
        const dx=part[j]-part[j-2],dy=part[j+1]-part[j-1],s=.014/Math.hypot(dx,dy);
        const a=[dy*s,-dx*s],b=[-dy*s,dx*s];
        m.quad(p(j-2,a),p(j,a),p(j,b),p(j-2,b),i<6?0xac1e24:0x323537)
      }
    }
  }
  m.at(97,0,33.85,heading)
}

// Stainless cables terminate at the square corner posts. The wood cap
// slopes down toward visitors, with a slender inlaid metal strip.
function rail(m,a,b,n,side){
  const du=b[0]-a[0],dv=b[1]-a[1],d=Math.hypot(du,dv);
  const {x,z}=point(...a);
  m.at(x,level,z,heading-Math.atan2(dv,du));
  for(let i=0;i<=n;i++){
    const end=i===0||i===n,r=end?.077:.049;
    if(n>4||!end)m.box(i*d/n,.517,0,r,1.034,.072,end?0xa9a494:0x696a65,0,0,true)
  }
  for(let i=1;i<=11;i++){
    const y=i*.086;
    m.tube([0,y,.008],[d,y,.008],.0084,.0084,0xabab9f,4)
  }
  m.box(d/2,1.01,0,d+.07,.038,.114,0x443f3b);
  for(let i=0;i<n;i++){
    const l=i?d*i/n+.001:-.038,r=i===n-1?d+.038:d*(i+1)/n-.001;
    const p=(t,v)=>[t,1.07+.26*v,v*side];
    const board=(u,v,tint,tile=0)=>m.quad(p(l,u),p(r,u),p(r,v),p(l,v),tint,tile,(r-l)/1.77,.21,0,0,[0,.96,-.28*side]);
    const wood=i%2?0xce9467:0xc08860;
    board(-.142,-.033,wood,12);board(-.033,.014,silver);board(.014,.089,wood,12);
    for(const v of [-.142,.089])m.quad(p(l,v),p(r,v),[r,1.018+.26*v,v*side],[l,1.018+.26*v,v*side],0x654331,12,.75,.056)
  }
}

function pavement(m){
  const r=random(144),n=18;
  m.quad(slab(-1,0,level-.006),slab(1,0,level-.006),slab(1,length,level-.006),slab(-1,length,level-.006),0x42403b);
  for(let i=0;i<n;i++){
    const a=i*length/n+.004,b=(i+1)*length/n-.004;
    const p=(j,v)=>[edge(-1,v)+(edge(1,v)-edge(-1,v))*j/8,level,-v];
    for(let j=0;j<8;j++){
      const l=j+.006,h=j+.994;
      m.quad(p(l,a),p(h,a),p(h,b),p(l,b),shade(j===0||j===7?0xb4b2aa:granite,.92+.1*r()),37,.41,.36,r(),r())
    }
  }
  // The circular Numen Lumen inlay and its radiating destination strips.
  const u=-.05,v=5.755;
  for(const [x,z] of [[-2.49,0],[-2.65,4.12],[-2.72,5.98],[-1.16,9.91],
    [2.22,9.91],[2.69,7.14],[2.61,5.28],[2.59,4.04],[2.09,0],[.93,0]]){
    const du=x-u,dv=z-v,t=.027/Math.hypot(du,dv),a=t*dv,b=-t*du;
    m.quad([u-a,4.405,-v+b],[u+a,4.405,-v-b],[x+a,4.405,-z-b],[x-a,4.405,-z+b],silver)
  }
  m.cyl(u,4.4,-v,.777,.018,0x393a3c,48);
  m.cyl(u,4.406,-v,.756,.015,0xbbbbba,48,.756,37);
  const ink=0xfbf7e8;
  const stroke=(a,b,r)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],t=r/Math.hypot(dx,dz);
    const q=([x,z],s)=>[u+x+s*dz*t,4.417,-v-z+s*dx*t];
    m.quad(q(a,-1),q(a,1),q(b,1),q(b,-1),ink)
  };
  for(let i=0;i<=30;i++){
    const t=(i-15)*.092;
    const ray=r=>[Math.sin(t)*r,Math.cos(t)*r-.08];
    stroke(ray(.305),ray(i%3?.459:.651),.006)
  }
  const glyphs={N:'00084048',U:'080110304148',M:'0008244840',E:'48080040 0434',L:'080040'};
  for(const [i,key] of Array.from('NUMENLUMEN').entries()){
    const t=(i-4.5)*.276,s=Math.sin(t),c=Math.cos(t);
    for(const part of glyphs[key].split(' ')){
      const at=j=>{
        const x=(part[j]-2)*.016,y=.49+part[j+1]*.013;
        return [x*c+y*s,y*c-x*s-.08]
      };
      for(let j=2;j<part.length;j+=2)stroke(at(j-2),at(j),.009)
    }
  }
  for(const [width,base,top] of [[.41,.19,.285],[.34,.05,.17],[.29,-.026,.107],[.29,-.026,-.139]]){
    const at=t=>[width*t,base+(top-base)*(1-t*t)-.08];
    for(let j=-8;j<8;j++)stroke(at(j/8),at((j+1)/8),.012)
  }
  m.cyl(u,4.415,-v+.102,.068,.008,ink,20)
}

export function overlook(m){
  m.at(97,0,33.85,heading);
  support(m);
  pavement(m);
  const end=length-.117;
  const post=(s,v)=>[edge(s,v)-s*.127,v];
  for(const s of sides)rail(m,post(s,.086),post(s,end),9,s);
  rail(m,post(-1,end),post(1,end),4,-1);
  m.at()
}
