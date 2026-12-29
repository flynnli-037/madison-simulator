import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {random} from './field-goal-art.js';
import {HALF_FIELD,YARD,BAR,UPRIGHT,CLEAR,POST,LONG,SHORT,mix} from './field-goal-sim.js';

// North end from UW Athletics' facility gallery, including the central
// tunnel, two-tier west stand, eastern suite bank, aisles and aisle portals.
// https://uwbadgers.com/facilities/camp-randall-stadium/4
// https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwbadgers.com/images/2020/8/13/COVID19_CRS_empty20_5070.jpg
// https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwbadgers.com/images/2022/2/2/210904_FB_Penn_State_1153_stadium.JPG
// https://dxbhsrqyrr690.cloudfront.net/sidearm.nextgen.sites/uwbadgers.com/images/2024/10/21/AERIAL.jpg
// This is the view toward the north goal only. The bowl profile, boards,
// crowd and lighting are estimates. Signs use original drill artwork.
const stone=0xd1c7b2,white=0xe7e6dc,trim=0xaba99f,blue=0x303943;
const red=0xa01528,black=0x1e242a,grey=0x838589;
const interp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const up=(a,h)=>[a[0],a[1]+h,a[2]];
const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];

// Background detail stays in a single indexed mesh, including all seats,
// stair rails, light standards, concrete treads, suites and video panels.
class Batch{
  constructor(){this.pos=[];this.normal=[];this.uv=[];this.paint=[];this.kind=[];this.index=[]}
  quad(a,b,c,d,tint,finish=0,u=1,w=1,dx=0,dy=0){
    const j=this.pos.length/3;
    this.pos.push(...a,...b,...c,...d);
    this.uv.push(dx,dy,dx+u,dy,dx+u,dy+w,dx,dy+w);
    const p=rgb(tint);
    const A=b[0]-a[0],B=b[1]-a[1],C=b[2]-a[2],D=d[0]-a[0],E=d[1]-a[1],F=d[2]-a[2];
    const x=B*F-E*C,y=C*D-F*A,z=A*E-D*B,l=Math.hypot(x,y,z)||1;
    for(let i=0;i<4;i++){
      this.paint.push(...p);this.kind.push(finish);
      this.normal.push(x/l,y/l,z/l)
    }
    this.index.push(j,j+1,j+2,j,j+2,j+3)
  }
  panel(a,b,h,tint,k=0){this.quad(a,b,up(b,h),up(a,h),tint,k)}
  box(x,y,z,w,h,d,tint,k=0){
    const a=[x-w/2,y-h/2,z+d/2],b=[x+w/2,a[1],a[2]];
    const c=[b[0],a[1],z-d/2],q=[a[0],a[1],c[2]];
    this.panel(a,b,h,tint,k);this.panel(b,c,h,tint,k);
    this.panel(c,q,h,tint,k);this.panel(q,a,h,tint,k);
    this.quad(up(a,h),up(b,h),up(c,h),up(q,h),tint,k);
    this.quad(q,c,b,a,tint,k)
  }
  finish(){
    const geo=new T.BufferGeometry();
    for(const [n,a,k] of [['position',this.pos,3],['normal',this.normal,3],
      ['uv',this.uv,2],['tintRGB',this.paint,3],['finish',this.kind,1]])
      geo.setAttribute(n,new T.Float32BufferAttribute(a,k));
    geo.setIndex(this.index);
    return geo
  }
}
function entry(m,front,back,col){
  const left=front(-1),right=front(1),topLeft=back(-1),topRight=back(1);
  const h=1.59;
  const t=interp(left,topLeft,.35),b=interp(right,topRight,.35);
  m.quad(left,right,topRight,topLeft,black);
  m.quad(t,b,up(b,h),up(t,h),black);
  for(const side of [-1,1]){
    const a=front(side),b=back(side);
    m.quad(a,b,up(b,h*.6),up(a,h*.15),col);
    m.panel(up(a,h*.15),up(b,h*.6),.103,trim)
  }
  m.panel(up(t,h),up(b,h),.193,col);
  m.panel(up(t,h+.21),up(b,h+.21),.368,stone);
  for(const side of [-1,1]){
    const p=front(side),q=back(side);
    m.panel(up(p,.84),up(q,1.57),.084,white);
    m.panel(up(p,.17),up(q,.83),.155,0x71695c);
    m.box(p[0],p[1]+.46,p[2],.083,.975,.08,white);
    m.box(q[0],q[1]+.82,q[2],.083,1.67,.08,white)
  }
}

// Each strip is a vertical row of spectators in front of its bench.
// Open space over shoulders breaks up the regular diagonal seat grid.
function row(m,a,b,r){
  const w=Math.hypot(a[0]-b[0],a[2]-b[2]);
  const dx=Math.floor(r()*48)/48,dy=Math.floor(r()*16)/16;
  const h=1.236+r()*.16;
  m.quad(a,b,up(b,h),up(a,h),r()<.53?0xf9ecdf:0xfff2e4,6,Math.max(1,Math.round(w/.516))/48,.0614,dx,dy)
}
function lower(m){
  // Split each side at the tangent of the north curve. In the empty
  // stadium photo the first aisle runs alongside the north tunnel.
  const r=random(81635);
  for(const side of [-1,1]){
    function seat(s,f){
      const a=Math.min(s,1)*Math.PI/2;
      const x=side*(8.8+Math.sin(a)*(25.7+45.3*f));
      return [x,1.675+20.4*f,15.1-Math.cos(a)*(35.2+43.3*f)+Math.max(0,s-1)*107]
    }
    function field(s,f){const p=seat(s,f);p[1]=0;return p}
    const front=seat(0,0),end=seat(0,1);
    const north=(x,f)=>[x*side,mix(front[1],end[1],f),mix(front[2],end[2],f)];
    m.panel(field(0,0),[side*2.11,0,front[2]],1.79,red,4);
    m.panel([side*2.11,0,front[2]],[side*2.11,0,-28],4.2,stone);
    m.quad(north(2.1,0),north(8.7,0),north(8.7,1),north(2.1,1),0xfff7f4,1,.43,3.745,r(),0);
    m.quad(north(0,.164),north(2.1,.164),north(2.1,1),north(0,1),0xfffaf1,1,.17,3.13,.3,.615);
    m.panel(north(0,1),north(8.8,1),.35,stone);
    for(let j=0;j<61;j++){
      const f=(j+.35)/61;
      row(m,north(2.38,f),north(8.75,f),r);
      if(f>.18)row(m,north(0,f),north(2.38,f),r)
    }
    const sections=14;
    for(let i=0;i<sections;i++){
      const p=i<=7?i/7:1+(i-7)/12;
      const q=i<7?(i+1)/7:1+(i-6)/12;
      const a=seat(p,0),b=seat(q,0);
      const at=(t,f)=>interp(seat(p,f),seat(q,f),t);
      m.panel(field(p,0),field(q,0),1.73,red,4);
      m.panel(up(a,-.057),up(b,-.057),.128,white);
      for(let j=0;j<=6;j++){
        const c=at(j/6,0);
        m.box(c[0],c[1]+.47,c[2],.058,.964,.057,grey)
      }
      m.panel(up(a,.93),up(b,.93),.072,white);
      m.panel(up(a,.51),up(b,.51),.045,grey);
      m.panel(seat(p,1),seat(q,1),.494,stone);
      const shade=i%3?0xffeded:0xfce2de;
      const w=Math.hypot(b[0]-a[0],b[2]-a[2]);
      const u=Math.max(.3,(w+(p<1?4.85:0))/22.64);
      const dx=r(),dy=r();
      // Seating texture follows the rake, with geometric breaks at landings.
      const rows=[0,.314,.65,1];
      for(let j=0;j<rows.length-1;j++){
        const y=rows[j],z=rows[j+1];
        m.quad(at(.075,y),at(.948,y),at(.948,z),at(.075,z),
          shade,1,u,3.78*(z-y),dx,dy+3.78*y);
        m.panel(at(.076,y),at(.95,y),.15,j?0x8a4240:0x454850);
      }
      for(let j=0;j<61;j++){
        const f=(j+.35)/61;
        if((f>.588&&f<.739)||(i%2&&f>.185&&f<.294)){
          row(m,at(.073,f),at(.353,f),r);row(m,at(.643,f),at(.948,f),r)
        }else row(m,at(.073,f),at(.948,f),r)
      }
      for(let j=0;j<32;j++){
        const y=j/32,z=(j+1)/32;
        m.quad(at(-.054,y),at(.078,y),at(.078,z),at(-.054,z),j%2?0xb8ad9b:0xe0d5bf);
        if(j%4===0){
          const s=at(.009,y);
          m.box(s[0],s[1]+.382,s[2],.069,.767,.081,white)
        }
      }
      m.panel(up(at(.009,0),.74),up(at(.009,1),.74),.075,white);
      m.panel(up(at(.009,0),.39),up(at(.009,1),.39),.048,grey);
      const portal=(side,f)=>{
        const p=at(.5+side*.128,f);p[1]+=.21;return p
      };
      entry(m,j=>portal(j,.635),j=>portal(j,.744),stone);
      if(i%2)entry(m,j=>portal(j,.21),j=>portal(j,.304),red);
    }
  }
  m.box(0,2.16,-27.65,4.25,4.54,.25,0x0a0b10);
  m.box(0,3.93,-23.33,4.6,.73,6.72,stone);
  m.box(0,3.653,-23.33,4.3,.27,6.61,0x322929);
  m.box(0,4.426,-20.12,4.65,.78,.61,red);
  for(const side of [-1,1]){
    m.box(side*2.246,2.24,-23.37,.381,4.52,6.92,stone);
    m.box(side*2.277,1.011,-19.84,.439,2.042,.33,red);
    m.box(side*2.046,1.659,-21.74,.114,3.24,2.576,0x56242b);
    m.box(side*2.229,4.649,-20.087,.158,1.097,.34,white)
  }
  for(const h of [4.72,5.2])m.box(0,h,-20.13,4.6,.088,.16,white);
  for(let j=-8;j<=8;j++)m.box(.276*j,4.789,-20.13,.048,.911,.12,grey)
}
function scoreboard(m){
  const z=-69.16;
  m.box(0,31.46,z-1.8,52.14,15.87,3.51,black);
  for(let i=-4;i<=4;i++){
    m.box(i*5.88,22.24,z-.93,.598,4.16,.73,0x6e6b66);
    m.box(i*5.88,23.43,z-.46,5.87,.365,1.54,trim)
  }
  m.panel([-25.6,23.96,z],[25.6,23.96,z],14.77,white,2);
  m.box(0,39.43,z-.7,52.54,.416,2.73,grey);
  m.box(0,40.18,z-1.3,12.18,1.2,1.55,blue);
  m.box(0,40.59,z-.22,3.3,.41,.34,red);
  for(const sign of [-1,1]){
    const x=sign*10.67;
    m.box(x,41.94,z-2.75,.216,6.09,.216,white);
    m.panel([x-2.285,43.47,z-2.75],[x,43.342,z-2.75],1.321,sign>0?0x334777:red);
    m.box(sign*29,22.72,z-1,5.8,1.43,2.8,stone)
  }
  // The rectangular facade behind the northeast end of the suites.
  m.box(49,28.17,z-8.14,27.09,20.53,17.73,stone);
  for(let i=0;i<5;i++)for(let j=0;j<11;j++)
    m.panel([36.262+2.37*j,20.541+3.59*i,z+.83],[38.096+2.37*j,20.541+3.59*i,z+.83],2.442,blue,3);
  m.box(49,38.677,z-8.14,28.06,.53,18.08,white)
}
function suites(m){
  // Eastern sideline suite facade, four long dark glass ribbons.
  for(let k=0;k<12;k++){
    const point=(i,y,d=0)=>[62.3+.58*i-.023*(i-5)**2+d,y,-52+10.68*i];
    const a=(y,d)=>point(k,y,d),b=(y,d)=>point(k+1,y,d);
    m.panel(a(17.2),b(17.2),21.89,stone);
    for(let i=0;i<4;i++){
      const y=21.85+i*4.06;
      m.panel(a(y,-.32),b(y,-.32),2.39,blue,3);
      m.panel(a(y+2.41,-.44),b(y+2.41,-.44),.182,white);
      m.panel(a(y-.21,-.51),b(y-.21,-.51),.26,trim);
      for(let j=0;j<7;j++){
        const p=point(k+j/7,y,-.38);
        m.box(p[0],y+1.21,p[2],.16,2.425,.08,trim)
      }
      if(k>=3&&i===2){
        m.panel(a(y+2.81,-.34),b(y+2.81,-.34),.871,red);
        for(let t=0;t<3;t++){
          const p=point(k+.13+t*.25,y+3.24,-.58);
          m.box(p[0],p[1],p[2],.11,.34,1.17,white)
        }
      }
    }
    m.panel(a(38.82,-.309),b(38.82,-.309),.514,white);
    m.panel(a(20.35,-1.425),b(20.35,-1.425),1.12,k%4?0x8c1420:0xe1ded4);
    const p=point(k+.44,39.27);
    m.box(p[0],p[1]+.93,p[2],.18,1.986,.18,grey);
    m.box(p[0],p[1]+1.9,p[2],1.4,.526,3.271,black);
    for(let i=0;i<4;i++)m.box(p[0]-.7,p[1]+1.9,p[2]+(i-1.5)*.78,.092,.36,.625,white,5)
  }
}
function upper(m){
  for(let k=0;k<14;k++){
    const point=(i,f)=>[-54.88-f*31.64,20.32+18.25*f,-37+7.32*i];
    const a=(x,y)=>point(k+x,y);
    const x=a(0,0)[0],z=a(.5,0)[2];
    m.box(x-8.3,18.85,z,16.76,.449,7.341,0x1d181c);
    m.box(x-7.3,18.387,z,14.7,.726,.352,0x3b3431);
    m.box(x-16.65,20.04,z,.35,4.034,7.354,black);
    if(k%2===0)m.box(x-8.66,16.621,z,.48,4.733,.68,grey);
    m.panel(up(a(0,0),-1.55),up(a(1,0),-1.55),.987,0x393432);
    m.quad(a(0,0),a(1,0),a(1,-.05),a(0,-.05),0x493d3e);
    m.quad(a(.033,0),a(.96,0),a(.96,1),a(.033,1),0xffebe3,1,.31,2.38,k*.291,0);
    m.quad(a(-.041,0),a(.033,0),a(.033,1),a(-.041,1),stone);
    m.panel(up(a(0,0),-.882),up(a(1,0),-.882),1.355,red);
    m.panel(up(a(0,0),.571),up(a(1,0),.571),.165,white);
    m.panel(up(a(0,1),-.274),up(a(1,1),-.274),1.752,stone);
    if(k>=4){
      const z=-37+7.32*(k+.5);
      m.box(-84.22,41.82,z,9.08,8.261,7.33,stone);
      for(let i=0;i<2;i++)
        m.box(-79.48,40.5+3.119*i,z,.52,2.414,7.19,blue,3);
      m.box(-84.22,46.41,z,11.61,1.068,7.323,white)
    }
  }
}
function sidelines(m){
  const r=random(20462);
  for(let s of [-1,1]){
    for(let i=0;i<30;i++){
      const z=16.8+1.911*i;
      if(i%6===3)continue;
      m.box(s*31.2,.488,z,1.41,.975,1.868,r()<.5?blue:0x773028);
      m.box(s*31.2,.998,z,1.426,.105,1.915,white);
      if(i%3===0){
        m.box(s*31.2,1.39,z,.55,.675,.55,0xdf601e);
        m.box(s*31.2,1.742,z,.591,.072,.591,white)
      }
    }
    for(const z of [0,10*YARD]){
      const x=s*(HALF_FIELD+.04);
      m.box(x,.229,z,.102,.458,.102,0xff5a11)
    }
    for(let i=1;i<=4;i++){
      const z=10*YARD*(i+1);
      m.box(s*(HALF_FIELD+1.72),.348,z,.58,.711,.349,0xf35d1c)
    }
  }
}

function tube(path,radius,n){
  return new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),n,radius,10)
}
const cylinder=(x,y,z,r,h)=>new T.CylinderGeometry(r,r,h,16).translate(x,y,z);
function joined(geos){
  const g=mergeGeometries(geos);
  for(const s of geos)s.dispose();
  return g
}
function goal(m){
  const bar=BAR-POST;
  const tubes=[
    tube([[0,0,-1.9],[0,1.86,-1.9],[0,2.54,-1.8],[0,2.92,-1.35],[0,bar,-.75],[0,bar,0]],.117,31),
    new T.CylinderGeometry(POST,POST,2*(CLEAR+POST),20).rotateZ(Math.PI/2).translate(0,bar,0)];
  const pad=[cylinder(0,1,-1.9,.208,2)];
  for(const side of [-1,1]){
    const x=side*(CLEAR+POST);
    tubes.push(cylinder(x,(UPRIGHT+bar)/2,0,POST,UPRIGHT-bar));
    pad.push(cylinder(x,UPRIGHT,0,.062,.08))
  }
  const group=new T.Group();
  const add=(a,mat,name)=>{
    const mesh=new T.Mesh(joined(a),mat);mesh.name=name;group.add(mesh)
  };
  add(tubes,m.yellow,'North goal');
  add(pad,m.red,'Protective padding and caps');
  return group
}
function football(m){
  const b=new T.Group(),shape=[];
  // A lengthwise surface of revolution with slightly pinched tips.
  for(let i=0;i<=48;i++){
    const a=i*Math.PI/48;
    shape.push(new T.Vector2(SHORT*Math.sin(a)**1.28,-LONG*Math.cos(a)))
  }
  const hide=new T.LatheGeometry(shape,72);
  const uv=hide.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+.125);
  const cover=new T.Mesh(hide,m.leather);cover.name='Pebbled leather';
  b.add(cover);
  const strings=[];
  function lace(x,y){
    const r=SHORT*Math.pow(Math.max(0,1-(y/LONG)**2),.64);
    return [x,y,Math.sqrt(Math.max(0,r*r-x*x))+.0015]
  }
  for(let i=0;i<2;i++){
    const x=(i-.5)*.0043;
    strings.push(tube([-5,-3,-1,1,3,5].map(j=>lace(x,j*.0106)),.00225,10))
  }
  for(let i=-3.5;i<4;i++){
    const y=i*.0122;
    const path=[-.019,-.014,-.006,0,.006,.014,.019].map((x,k)=>{
      const a=lace(x,y);a[2]+=.0045*Math.sin(Math.PI*k/6)-.0014;return a
    });
    strings.push(tube(path,.00197,8))
  }
  const seams=new T.Mesh(joined(strings),m.laces);seams.name='Lacing';
  b.add(seams);return b
}
export function stadium(scene,m){
  const builder=new Batch();
  lower(builder);upper(builder);scoreboard(builder);suites(builder);sidelines(builder);
  const stands=new T.Mesh(builder.finish(),m.bowl);
  stands.name='Camp Randall · north bowl';scene.add(stands);
  const turf=new T.Mesh(new T.PlaneGeometry(74,160).rotateX(-Math.PI/2),m.turf);
  turf.position.z=55;turf.name='Turf';scene.add(turf);
  const goalposts=goal(m);scene.add(goalposts);
  const ball=football(m);scene.add(ball);
  return {ball,goalposts,stands,turf}
}
