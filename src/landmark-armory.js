import {ARMORY,TOWER_BOND,SPLIT_STONE,GAUGED_BRICK} from './building-masonry.js';
import {PI,TAU} from './geo.js';
import {shade,rgb} from './mesh.js';
import {steps,leafDoor} from './landmark-kit.js';
import {leader} from './landmark-openings.js';
import {shrubs,ivy} from './landmark-planting.js';
import {GLASS,IRON_SASH,ENAMEL,OAK,CUT_STONE,TERRACOTTA,BRONZE,PAVING,MILK_GLASS,CORBEL,STRAP,DATE,capitals} from './landmark-surfaces.js';

// Conover & Porter's Armory and Gymnasium. The building is asymmetric.
// Langdon Street meets the two-story headhouse and Alumni Park meets a
// separate west stair hall. Both are lower than the long drill hall.
const red=0xf3c9bc,sandstone=0xb5856b,brown=0x665044,drain=0x665643,basalt=0x966959;
const dark=0x383432,oak=0xd5a071,iron=0x292827,roof=0xa9a9af;
const X=126.92,Y=2.86,Z=105.46,A=.016;
const front=(m)=>m.at(X,Y,Z,A);
const joint=2.183;
const atEnd=(m,back)=>m.at(X,Y,Z,A+(back?PI:0));
const point=(x,z)=>[X+x*Math.cos(A)-z*Math.sin(A),Z+x*Math.sin(A)+z*Math.cos(A)];
const wall=(m,x,y,z,w,h,co=red)=>m.quad([x-w*.5,y-h*.5,z],[x+w*.5,y-h*.5,z],
  [x+w*.5,y+h*.5,z],[x-w*.5,y+h*.5,z],co,ARMORY,w/joint,h/joint,(x-w*.5)/joint,(y-h*.5)/joint);

function segment(m,x,y,z,r,co,mat,count=14){
  const k=m.tile.length,c=rgb(co);
  m.v([x,y,z],[0,0,1],c,.5,0,mat);
  for(let i=0;i<=count;i++){
    const a=PI*i/count,u=Math.cos(a),v=Math.sin(a);
    m.v([x+r*u,y+r*v,z],[0,0,1],c,.5+.5*u,.5*v,mat);
    if(i)m.idx.push(k,k+i,k+i+1)
  }
}

// Shallow, arched brick voussoirs over dark painted sashes. Wedge-shaped
// joints follow the spring, with deeper relief on the large portals.
function gauged(m,x,y,z,r,thick,depth,n,co=0xad5f46){
  const p=(a,u,d)=>[x+u*Math.cos(a),y+u*Math.sin(a),z+d];
  for(let i=0;i<n;i++){
    const a=i*PI/n,b=(i+1)*PI/n;
    const color=shade(co,.908+.115*((i*11)%7)/6);
    m.quad(p(a,r,depth),p(a,r+thick,depth),p(b,r+thick,depth),p(b,r,depth),color,TERRACOTTA);
    m.quad(p(a,r,.012),p(a,r,depth),p(b,r,depth),p(b,r,.012),shade(color,.604),TERRACOTTA)
  }
}

function opening(m,x,y,z,w,h,round=true,paired=false,lean=false){
  const r=w*.5,t=y+h,c=y+h*.5,d=z+.067;
  const near=!m.buildingLod&&!lean;
  if(near)m.panel(x,c,z+.017,w+.071,h+.041,0x231d16);
  m.panel(x,c,d,w-.021,h,0xe7dcd2,near?GLASS:IRON_SASH,paired?2:1,2);
  if(lean&&!m.buildingLod){
    for(const s of [-1,1]){
      const a=x+s*r,b=a+s*.046;
      m.quad([a,y,d],[a,y,z+.153],[a,t,z+.153],[a,t,d],0x763e2b,TERRACOTTA,1,1,0,0,[-s,0,0]);
      m.panel((a+b)*.5,c,z+.153,.047,h,0xa05b41,TERRACOTTA)
    }
    m.panel(x,y-.056,z+.156,w+.126,.12,basalt,CUT_STONE);
    m.panel(x,y-.143,z+.047,w+.091,.054,0x653623)
  }
  if(round){
    segment(m,x,t,d,r,0xebdcd1,GLASS,near?11:5);
    if(!near)return;
    gauged(m,x,t,z,r,.139,.169,11);
    m.box(x,t,z+.104,w+.188,.14,.166,brown,ENAMEL);
    m.panel(x,t+r*.462,z+.078,.051,r*.928,dark,ENAMEL)
  }
  if(!near)return;
  m.box(x,y-.073,z+.096,w+.219,.142,.305,basalt,CUT_STONE);
  m.panel(x,y-.171,z+.167,w+.185,.055,0x533625);
  for(const s of [-1,1]){
    const a=x+s*r;
    m.panel(a-s*.024,c,z+.071,.064,h,dark,ENAMEL);
    m.panel(a+s*.056,c,z+.144,.121,h+.046,0x9a5138,TERRACOTTA);
    m.quad([a,y,d],[a,y,z+.146],[a,t,z+.146],[a,t,d],0x723c2d,TERRACOTTA,1,1,0,0,[-s,0,0])
  }
  m.panel(x,c,z+.096,w,.079,dark,ENAMEL);
  if(paired)m.box(x,c,z+.091,.184,h,.126,brown,ENAMEL);
  if(!round)m.box(x,t+.064,z+.055,w+.141,.126,.215,0x7c4c35,TERRACOTTA)
}

function band(m,x,y,z,width,depth=.25,co=basalt){
  m.box(x,y,z,width,.161,depth,co,CUT_STONE);
  if(!m.buildingLod)m.panel(x,y-.099,z+.066,width,.063,0x653e31,TERRACOTTA)
}

function retaining(m,x,z,w,top=1.359){
  m.box(x,(top-1.397)*.5,z-.093,w,top+1.397,.41,0xcaa590,46,1.393);
  if(m.buildingLod)return;
  // Split-faced stone. Individual arrises run through to the recessed
  // mortar bed. Short stones interrupt the bond near every other corner.
  const h=.403,unit=w/Math.max(1,Math.round(w/1.236));
  for(let j=0;j<5;j++){
    const a=x-w*.5,b=x+w*.5,u=top-j*h;
    const count=Math.round(w/unit)+(j%2);
    let left=a;
    for(let k=0;k<count;k++){
      const r=Math.sin(27.718*x+j*71.62+k*18.284),rust=Math.sin(32.87*k+11.23*j);
      const right=k===count-1?b:a+(k+1-.5*(j%2)+.153*r)*unit;
      const L=left+.009,R=right-.009,H=u-.008,B=u-h+.008;
      left=right;
      if(R-L<.017)continue;
      const D=z+.177+.018*rust;
      const c=shade(0x997e71,.951+.09*r);
      m.quad([L,B,D],[R,B,D],[R,H,D],[L,H,D],c,SPLIT_STONE,1,1,k,2*j);
      m.quad([L,H,D],[R,H,D],[R,H+.007,z+.106],[L,H+.007,z+.106],0xc9a892,CUT_STONE);
      m.quad([L,B,z+.106],[L,B,D],[L,H,D],[L,H,z+.106],0x6b5043,CUT_STONE)
    }
  }
  band(m,x,top+.073,z+.058,w+.086,.332,0xad836f)
}

// Quarter-round plank doors inside the gauged west-of-center portal.
// Each hinge is mirrored across the lock stile. The three fanlights
// share one continuous arched frame and a single overhead lantern.
function gate(m,x,y,z,r,main){
  const h=2.174,spring=y+h,inner=r*.596,back=z-(main?1.534:1.194);
  const n=m.buildingLod?12:32;
  const ptr=(a,d,D)=>[x+Math.cos(a)*d,spring+Math.sin(a)*d,D];
  for(let i=0;i<n;i++){
    const a=i*PI/n,b=(i+1)*PI/n,L=ptr(a,r,z),R=ptr(b,r,z);
    const top=spring+r+.154;
    m.quad(L,[L[0],top,z],[R[0],top,z],R,red,ARMORY,Math.abs(R[0]-L[0])/joint,(top-L[1])/joint,L[0]/joint,L[1]/joint);
    // Turn the brick courses under the arch instead of projecting vertical
    // walls across it. The normal points back into the door recess.
    m.quad(ptr(a,r,back),L,R,ptr(b,r,back),0xc6a38d,TOWER_BOND,z-back,PI*r/n,0,i*PI*r/n)
  }
  for(const s of [-1,1]){
    const a=x+s*r;
    m.quad([a,y,back],[a,y,z],[a,spring,z],[a,spring,back],honeyBrick,ARMORY,(z-back)/joint,h/joint,0,0,[-s,0,0]);
    if(m.buildingLod)continue;
    m.box(a-s*.083,y+h*.5,back+.063,.162,h+.024,.182,brown,OAK);
    m.box(a+s*.105,y+h*.5,z,.231,h+.024,.299,sandstone,CUT_STONE);
    if(main)m.box(a+s*.636,y+1.899,z+.021,1.263,.545,.081,0xba9c8e,CUT_STONE)
  }
  m.box(x,y-.106,(z+back)*.5,2*r,.219,z-back+.156,0xb6a89a,PAVING,1.005);
  m.panel(x,y+h*.5,back,2*r,h,0x905f3a,OAK);
  segment(m,x,spring,back,r,0xfae6c6,GLASS,n);
  segment(m,x,spring,back+.032,inner,0x815538,OAK,n);
  if(m.buildingLod){
    m.panel(x,y+h*.5,back+.036,1.961*r,h,oak,OAK);
    return
  }
  const wood=main?oak:0x975e39;
  // Match the door surfaces to their arched heads board by board.
  for(let i=0;i<32;i++){
    const a=(i/16-1)*r,b=((i+1)/16-1)*r;
    const top=u=>Math.sqrt(Math.max(0,inner*inner-u*u));
    const p=(u,Y)=>[x+u,Y,back+.069];
    const co=shade(wood,.941+.162*((i*17)%13)/12);
    m.quad(p(a+.003,y),p(b-.003,y),p(b-.003,spring+top(b)),p(a+.003,spring+top(a)),co,OAK);
    if(main){
      // Rosehead nails fasten each vertical board to the cross rails.
      const u=(a+b)*.5;
      for(const dy of [.169,.791,.888,1.368,2.041])m.panel(x+u,y+dy,back+.079,.017,.019,iron,ENAMEL)
    }
  }
  for(const s of [-1,1]){
    const a=x+inner*s;
    m.box(a,y+h*.5,back+.131,.151,h,.106,dark,OAK);
    m.box(x+s*(inner+r)*.5,spring,back+.118,r-inner+.034,.147,.169,dark,OAK);
    m.tube(ptr(PI*.5+s*.469,inner,back+.137),ptr(PI*.5+s*.469,r,back+.137),.072,.072,brown,7,OAK);
    for(const [lo,hi] of [[0,inner],[inner,r]]){
      // Hinge curl faces inward on the main leaves, outward on the
      // smaller doors. Rosehead rivets catch the light in the recess.
      const a=x+s*(lo+.083),b=x+s*(hi-.062),width=Math.abs(b-a);
      const half=lo===0?.336:.242;
      for(const dy of (lo===0?[h*.223,h*.884]:[h*.321,h*.756])){
        const d=back+.126;
        const B=b,E=b+(a-b)*.951;
        m.quad([B,y+dy-half,d],[E,y+dy-half,d],[E,y+dy+half,d],[B,y+dy+half,d],
          0x434447,STRAP,1,1,0,0,[0,0,1]);
        for(let j=1;j<5;j++){
          m.panel((a+b)*.5+(j-2.5)*width*.204,y+dy,back+.127,.032,.032,0xb39466,BRONZE)
        }
      }
    }
    m.box(x+s*.122,y+1.034,back+.161,.055,.411,.152,0x9b7a42,BRONZE)
  }
  m.box(x,y+(h+inner)*.5,back+.118,.153,h+inner,.106,iron,ENAMEL);
  for(const R of [inner,r-.058])m.ring(x,spring,back+.136,R,.092,brown,18,5,'xy',0,PI);
  if(main){
    // Rivets follow the curved steel rim of the centre leaves.
    const R=inner-.061;
    for(let j=0;j<32;j++){
      const a=PI*j/32,b=PI*(j+1)/32,D=back+.112;
      m.quad(ptr(a,R-.147,D),ptr(a,R,D),ptr(b,R,D),ptr(b,R-.147,D),0x363735,ENAMEL);
      for(const rad of [R-.038,R-.132]){
        const [u,v]=ptr((a+b)*.5,rad,D);
        m.panel(u,v,D+.003,.016,.019,0x151714,ENAMEL)
      }
    }
    for(const s of [-1,1]){
      m.panel(x+s*(inner-.129),y+h*.5,back+.113,.156,h,0x3a3b38,ENAMEL);
      for(let j=0;j<15;j++)m.panel(x+s*(inner-.113),y+j*.136+.093,back+.115,.016,.021,0x18191a,ENAMEL)
    }
  }
  // Radial stretcher courses, with a narrow ring of projecting brick
  // ends. Grouping several units per sector leaves the arch silhouette
  // rounded while the joint spacing is independent of tessellation.
  const thickness=main?1.281:.511;
  const rows=main?6:3;
  for(let row=0;row<rows;row++){
    const R=r+row*thickness/rows,d=thickness/rows;
    const count=Math.round((R+d*.5)*PI/.0687);
    for(let j=0;j<n;j++){
      const a=j*PI/n,b=(j+1)*PI/n,span=count*.0687/n;
      m.quad(ptr(a,R,z+.031),ptr(a,R+d,z+.031),ptr(b,R+d,z+.031),ptr(b,R,z+.031),
        red,GAUGED_BRICK,.211,span,row*.211,j*span+(row%2)*.03435)
    }
  }
  if(main){
    const R=r+thickness,tip=R+.133,count=Math.round(PI*tip/.143);
    for(let j=0;j<count;j++){
      const a=PI*j/count,b=PI*(j+.455)/count;
      const A=ptr(a,R,z+.058),B=ptr(a,tip,z+.058),C=ptr(b,tip,z+.058),D=ptr(b,R,z+.058);
      m.quad(A,B,C,D,shade(0xb6644d,.965+.067*Math.sin(j*34.16)),TERRACOTTA);
      m.quad(ptr(a,R,z),ptr(a,tip,z),B,A,0x8c4533,TERRACOTTA);
      m.quad(A,D,ptr(b,R,z+.028),ptr(a,R,z+.028),0x8d4b33,TERRACOTTA)
    }
    // Two small heritage tablets set to the right of the main entrance.
    for(const [u,width,height,metal] of [[4.055,.438,.35,0x424342],[4.519,.29,.203,0x979894]]){
      const d=z+.046,v=y+1.909;
      m.box(x+u,v,d,width,height,.049,metal,ENAMEL);
      for(const s of [-1,1]){
        m.panel(x+u+s*(width*.5-.014),v,d+.027,.007,height-.024,0xb5aa8b,ENAMEL);
        m.panel(x+u,v+s*(height*.5-.014),d+.027,width-.021,.007,0xb5aa8b,ENAMEL)
      }
      for(let i=0;i<10;i++){
        const row=v+(.371-i*.081)*height;
        m.panel(x+u,row,d+.026,(.714+.073*Math.sin(i*8.23))*width,i%4===0?.0074:.0038,0xaaa495,ENAMEL)
      }
    }
  }
  m.cyl(x,spring+r-.264,z-.565,.017,.536,iron,6);
  m.cyl(x,spring+r-.548,z-.565,.278,.196,drain,10,.068,ENAMEL);
  m.cyl(x,spring+r-.658,z-.565,.224,.061,0xffe3aa,12,.224,MILK_GLASS)
}
const honeyBrick=0xc98b72;

function entryTablet(m,x,z){
  segment(m,x,3.432,z+.031,1.07,0xf5e5d2,GLASS);
  gauged(m,x,3.432,z,1.085,.145,.169,12);
  m.box(x,2.452,z+.119,2.121,1.741,.306,0x996653,TERRACOTTA);
  m.panel(x,2.451,z+.284,1.926,1.468,0xb87e64,CUT_STONE);
  band(m,x,3.425,z+.135,2.298,.482);
  if(m.buildingLod)return;
  m.panel(x,2.172,z+.304,1.661,.501,0xd5987d,DATE);
  for(const [word,Y,h] of [['ARMORY AND GYMNASIUM',2.966,.082],['OF THE UNIVERSITY',2.833,.075],['OF WISCONSIN',2.685,.074],
    ['ERECTED BY THE BOUNTY OF THE STATE',1.857,.048]]){
    capitals(m,word,x,Y,z+.318,1.772,h,0x694336)
  }
  for(let i=-1;i<=1;i++)m.panel(x+i*.519,3.79,z+.054,.05,.642,dark,ENAMEL)
}

function headhouse(m,w){
  front(m);
  const x=-5.712,z=-.189,r=2.314,base=-.015;
  const top=base+2.174+r+.154,h=12.61;
  m.box(0,5.702,-4.99,25.447,13.608,5.934,red,ARMORY,joint);
  if(m.buildingLod===2){
    wall(m,0,5.731,z,25.895,13.744);return
  }
  wall(m,0,(top+h)*.5,z,25.396,h-top);
  for(let s of [-1,1]){
    const a=x+s*r,b=s*12.699,u=(b+a)*.5,L=Math.abs(a-b);
    wall(m,u,(top-1.337)*.5,z,L,top+1.337);
    // Return the plinth just behind the jamb to keep the backing stones
    // clear of the recessed brick surface at oblique angles.
    retaining(m,u+s*.007,z,L-.014,1.441)
  }
  m.quad([-12.708,h,z],[12.708,h,z],[12.708,h,-7.823],[-12.708,h,-7.823],0xb6ada2,37,2.178,1.691);
  gate(m,x,base,z,r,true);
  entryTablet(m,2.844,z);
  for(let i=0;i<6;i++)opening(m,-8.757+1.735*i,8.134,z,.464,.966,true,false,true);
  opening(m,2.824,6.504,z,2.132,1.576,true,true);
  opening(m,7.112,5.057,z,2.138,1.564,true,true);
  for(let i of [-1,1]){
    opening(m,7.148+i*.662,8.86,z,.912,1.159,false);
    opening(m,7.162+i*.663,1.682,z,.816,1.928,false)
  }
  // The sill course steps up to clear the arched portal.
  band(m,-4.411,8.069,z+.087,10.136,.307);
  band(m,5.848,6.337,z+.094,10.672,.33);
  m.box(.619,7.242,z+.082,.158,1.827,.319,basalt,CUT_STONE);
  band(m,0,11.241,z+.07,20.134,.419);
  band(m,0,12.578,z+.092,21.59,.444);
  for(const s of [-1,1]){
    if(!m.buildingLod)leader(m,s*9.426,.118,z+.218,12.412,drain)
  }
  if(m.buildingLod)return;
  for(let j=-5;j<=5;j++){
    const u=j*1.747;
    m.box(u,11.939,z+.038,.078,1.188,.144,0x894936,TERRACOTTA);
    m.box(u,12.436,z+.104,.229,.133,.166,basalt,CUT_STONE)
  }
  for(const s of [-1,1]){
    const a=s*9.426;
    m.box(a,12.527,z+.187,.501,.606,.536,drain,ENAMEL);
    for(let j=0;j<4;j++)m.box(a,12.197+j*.125,z+.264,.345+.082*j,.063,.514,basalt,TERRACOTTA)
  }
  ivy(m,-9.254,-.294,z+.098,5.861,1.287,6567,0xccb87a);
  ivy(m,9.966,-.161,z+.089,5.28,1.373,7716,0xe0834e);
  shrubs(m,w,-9.681,1.619,2.868,6,.746,7869);
  shrubs(m,w,4.732,2.821,12.838,15,.628,5831);
  shrubs(m,w,9.257,1.48,5.247,8,.928,2371)
}

// Stepped gable ends rise above the clerestory. Each has a suspended
// central bartizan on corbelled courses and a smaller turret at each end.
function endWall(m,back){
  atEnd(m,back);
  const z=back?58.316:-6.63,near=!m.buildingLod,far=m.buildingLod===2;
  const y=back?15.57:12.408;
  wall(m,0,(22.609+y)*.5,z,19.143,22.609-y);
  const step=.823,levels=7;
  for(let i=0;i<levels;i++){
    const w=14.98-i*1.992,a=22.609+(i+.5)*step;
    wall(m,0,a,z,w,step);
    for(const s of [-1,1])m.box(s*(w*.5-.476),a+step*.5,z-.131,1.221,.103,.543,basalt,CUT_STONE);
    if(far)continue;
    for(const s of [-1,1])m.box(s*(w*.5-.049),a,z-.25,.097,step,.463,red,ARMORY,joint)
  }
  band(m,0,19.777,z+.041,19.729,.277,basalt);
  if(far)return;
  m.panel(0,19.239,z+.028,18.654,.915,0x994928,CORBEL,46);
  for(let i=-2;i<=2;i++){
    opening(m,i*2.316,back?14.886:14.701,z,.519,back?1.036:1.986,true,false,true)
  }
  for(const s of [-1,1]){
    for(let i=0;i<(back?3:2);i++){
      const x=s*(2.845+1.166*i);
      opening(m,x,20.046,z,.589,back?3.29:1.884,back,false,true);
      if(near)band(m,x,19.954,z+.069,.89)
    }
  }
  if(!back)for(let i=-4;i<=4;i++)opening(m,1.217*i,12.611,z,.752,.927,false,false,true);
  if(!back||far)return;
  // North wall has four regular drill hall bays between the buttresses.
  for(let i=0;i<4;i++){
    const x=(i-1.5)*4.269;
    opening(m,x,7.871,z,2.19,3.235,true,true);
    opening(m,x,.926,z,2.54,3.562,false,true)
  }
  retaining(m,0,z,25.357,1.25);
  for(let i=-1;i<=1;i++){
    const x=i*8.832;
    m.box(x,6.622,z+.21,1.066,13.773,.588,red,ARMORY,joint);
    band(m,x,13.557,z+.19,1.119,.861)
  }
  for(let y of [5.152,13.446])band(m,0,y,z+.134,25.766,.493)
}

function drillRoof(m){
  const a=-58.211,b=-6.791;
  m.box(0,7.224,-32.499,29.87,16.564,51.456,red,ARMORY,joint);
  m.box(0,18.306,-32.54,18.651,5.603,51.159,red,ARMORY,joint);
  for(const s of [-1,1]){
    // Low shed roof, then a glazed clerestory below the central gable.
    const p=(x,y,z)=>[x*s,y,z];
    m.quad(p(15.107,15.521,b),p(15.107,15.521,a),p(9.131,18.232,a),p(9.131,18.232,b),
      roof,13,15.2,2.519,0,0,[s*.413,.908,0]);
    m.quad(p(9.455,21.311,b),p(9.455,21.311,a),p(0,27.881,a),p(0,27.881,b),roof,13,16.235,4.623,0,0,[s*.571,.82,0]);
    for(const z of [a,b]){
      m.tri(p(15.107,15.521,z),p(9.131,15.521,z),p(9.131,18.232,z),red,ARMORY,2.722,1.256)
    }
    if(m.buildingLod===2)continue;
    for(let j=-1;j<=1;j++){
      const z=-32.113+j*19.43;
      m.quad(p(1.574,26.881,z-2.71),p(1.574,26.881,z+2.71),p(0,27.994,z+2.71),p(0,27.994,z-2.71),
        0xdae1e8,IRON_SASH,6,2,0,0,[s*.572,.819,0])
    }
  }
}

function longElevation(m,w,west){
  const s=west?1:-1;
  m.at(X,Y,Z,A+s*PI/2);
  const z=14.951,c=-32.53*s;
  if(m.buildingLod===2){
    m.panel(c,10.026,z,46.27,6.649,0xe8c4b3,19,8);
    return
  }
  retaining(m,c,z,46.711);
  for(const y of [13.462,15.359])band(m,c,y,z+.068,44.59,.378,basalt);
  // Arcaded clerestory. Pairs of narrow windows were reopened in the
  // restoration, with three separate glazed roof lights above.
  wall(m,c,19.692,9.343,49.985,3.386,0xa98879);
  for(let j=0;j<12;j++){
    const x=c+(j-5.5)*4.023;
    for(const sign of [-1,1]){
      opening(m,x+sign*.835,18.656,9.358,1.334,1.289,true,false,true);
      m.panel(x+sign*.835,19.31,9.437,.055,1.311,dark,ENAMEL)
    }
  }
  for(let i=0;i<7;i++){
    const u=(-52.412+i*6.541)*s;
    if(!west||i<2||i>3){
      opening(m,u,7.69,z,2.639,3.213,true,true);
      if(!m.buildingLod){
        const spring=10.903;
        for(const sign of [-1,1]){
          m.panel(u+sign*.657,spring+.527,z+.087,.044,1.132,iron,ENAMEL);
          m.panel(u+sign*.665,9.26,z+.102,.061,3.079,dark,ENAMEL)
        }
      }
      if(west&&i===4){
        leafDoor(m,u,.037,z+.056,2.127,2.789,2,0x805039);
        m.box(u,2.998,z+.119,2.446,.223,.386,basalt,CUT_STONE);
        m.box(u,-.171,z+.314,2.587,.341,1.134,0xb9a38c,PAVING)
      }else for(const j of [-1,1])opening(m,u+j*.794,1.534,z,.951,2.802,false)
    }
    for(let j=-2;j<=2;j++)opening(m,u+j*.866,13.803,z,.493,1.082,false,false,true);
    const a=u-3.279*s;
    if(west&&i>1&&i<5)continue;
    if(m.buildingLod)m.panel(a,7.926,z+.147,.152,14.83,drain);
    else {
      leader(m,a,.031,z+.207,15.321,drain);
      m.box(a,15.13,z+.111,.568,.658,.511,drain,ENAMEL);
      if(!west){
        m.box(a,2.482,z+.17,.747,4.242,.56,red,ARMORY,joint);
        m.box(a,4.665,z+.137,.812,.212,.652,basalt,CUT_STONE)
      }
    }
  }
  if(west&&!m.buildingLod){
    ivy(m,-20.715,-.181,z+.048,10.461,2.084,522,0xd1a986);
    ivy(m,-22.974,-.153,z+.141,6.103,1.921,1148,0xc99559);
    ivy(m,-10.307,-.194,z+.089,8.252,2.371,523,0xe69775);
    shrubs(m,w,-13.772,z+1.026,7.054,7,.963,5468)
  }
}

function stairHall(m,w){
  const [x,z]=point(-18.514,-34.568);
  m.at(x,Y,z,A);
  m.box(0,4.557,-.872,7.333,9.811,12.016,red,ARMORY,joint);
  m.box(0,9.486,0,7.515,.205,13.942,basalt,CUT_STONE);
  m.box(0,9.317,0,7.426,.179,13.875,0x9f553d,TERRACOTTA);
  if(m.buildingLod===2){
    m.box(0,4.541,5.904,7.367,9.712,1.937,red,ARMORY,joint);return
  }
  const D=6.886,r=1.862,b=.045;
  gate(m,.372,b,D,r,false);
  const crown=b+2.174+r+.154;
  wall(m,0,(9.293+crown)*.5,D,7.333,9.293-crown);
  for(const s of [-1,1]){
    const a=.372+s*r,d=s*3.678;
    wall(m,(a+d)*.5,crown*.5,D,Math.abs(a-d),crown);
    retaining(m,(a+d)*.5,D,Math.abs(a-d),1.311)
  }
  ivy(m,-2.052,-.114,D+.104,8.151,1.876,1048);
  ivy(m,2.794,-.087,D+.093,7.961,1.381,1053);
  m.at(x,Y,z,A+PI*.5);
  const face=3.681;
  retaining(m,0,face,13.748,1.187);
  // Four pairs of oak and glass doors on the Alumni Park side.
  m.box(0,1.561,face+.127,7.235,3.283,.347,brown,CUT_STONE);
  leafDoor(m,0,.416,face+.305,6.876,2.616,8,0x684835);
  m.box(0,3.306,face+.23,7.419,.317,.719,basalt,CUT_STONE);
  for(const s of [-1,1]){
    opening(m,s*2.228,5.513,face,1.38,1.882);
    m.box(s*4.398,.481,face+.115,1.439,.905,.341,0xa7856b,46,1.252)
  }
  if(!m.buildingLod){
    m.panel(0,8.772,face+.07,13.229,.881,0x995036,CORBEL,39);
    for(const s of [-1,1]){
      leader(m,s*4.369,.626,face+.211,8.539,drain);
      ivy(m,s*4.091,.749,face+.177,6.985,1.491,254+s);
      shrubs(m,w,s*4.623,face+.94,1.67,4,.872,912+s)
    }
  }
  m.box(0,.197,face+.786,7.27,.431,1.552,0xc1ae97,PAVING,1.112);
  // Reverse local Z to let the staircase descend toward the doors.
  m.at(x,Y,z,A-PI*.5);
  steps(m,0,1.77,-8.62,7.25,9,3.423,1.398,true,0xc5b8a7)
}

// Masonry wraps continuously around a tower. A corbel table carries the
// projecting parapet, topped by a shallow coping broken at each notch.
function tower(m,u,v,r,top,base,kind){
  const [x,z]=point(u,v),lod=m.buildingLod,near=!lod,small=r<1.591;
  const n=small?[15,9,7][lod]:[32,16,11][lod];
  const R=r+(small?.167:.287);
  const rise=small?.767:kind==='stair'?.992:1.242;
  const start=top-rise*2.244;
  const wrap=(a,b,h,k,color,mat=TOWER_BOND,repeat=0,rows=0)=>{
    // An integer number of stretcher lengths closes each circular course.
    const count=repeat||Math.round(TAU*h/.211)*.211;
    const p=(j,y,d)=>[d*Math.sin(TAU*j/n),y,d*Math.cos(TAU*j/n)];
    for(let i=0;i<n;i++){
      const t=TAU*(i+.5)/n;
      m.quad(p(i,a,h),p(i+1,a,h),p(i+1,b,k),p(i,b,k),color,mat,
        count/n,rows||(b-a),i*count/n,rows?0:a+Y,[Math.sin(t),0,Math.cos(t)])
    }
  };
  m.at(x,Y,z);
  if(kind==='finial'){
    if(near&&v> -15){
      // Twenty-three concentric brick courses project from the south
      // gable. The dark horizontal undersides remain visible from Langdon.
      m.at(x,Y,z,A);
      const N=23,K=12,rise=2.146/N,small=.204;
      const P=(j,R,y)=>[R*Math.sin(PI*(j/K-.5)),y,R*Math.cos(PI*(j/K-.5))];
      for(let i=0;i<N;i++){
        const a=small+(r-small)*i/N,R=small+(r-small)*(i+1)/N;
        const y=base-(N-i)*rise,co=shade(0xbe7658,.972+.051*Math.sin(i*4.3));
        for(let j=0;j<K;j++){
          const l=P(j,R,y),q=P(j+1,R,y);
          // From across the street one step subtends less than a pixel.
          // Share a beveled edge normal to prevent strobing while walking.
          const radial=P(j+.5,.96,-.28),below=P(j+.5,.8,-.6);
          m.quad(l,q,P(j+1,R,y+rise),P(j,R,y+rise),co,TERRACOTTA,1,1,0,0,radial);
          m.quad(P(j,a,y),P(j+1,a,y),q,l,0xb96c54,TERRACOTTA,1,1,0,0,below)
        }
      }
    }else if(near)for(let i=0;i<12;i++){
      m.cyl(0,base-(11.5-i)*.172,0,r*(i+1)/12,.181,0x98462f,12,r*(i+1)/12,TERRACOTTA,false)
    }
    else m.cyl(0,base-1.011,0,.031,2.088,0x98462f,8,r,TERRACOTTA,false);
  }
  wrap(base,start,r,r,red);
  wrap(start,start+rise,r,R,0xad5b40,lod?TERRACOTTA:CORBEL,Math.max(12,Math.round(r*16.487)),1);
  wrap(start+rise,top,R,R,red);
  const lip=kind==='finial'||kind==='pinnacle';
  m.cyl(0,top-.34,0,R,.189,0x82432c,n);
  if(lod===2)return;
  if(base<0){
    wrap(-1.224,1.451,r+.083,r+.083,0xa38272,SPLIT_STONE,Math.round(TAU*r/1.167),6.636);
    m.cyl(0,1.538,0,r+.121,.169,basalt,n,r+.134,CUT_STONE,false)
  }
  if(kind==='south'||kind==='north'){
    const y=kind==='north'?17.303:6.262;
    m.cyl(0,y,0,r+.088,.189,basalt,n,r+.088,CUT_STONE,false);
  }
  const f=lip?10:kind==='stair'?14:22;
  for(let j=0;j<f;j++){
    const a=A+TAU*j/f;
    m.at(x,Y,z,a);
    if(lip&&near){
      const L=TAU*R/f;
      m.box(0,top+.086,R-.145,L*.787,.231,.341,0x94442d,TERRACOTTA);
      if(near)m.box(0,top+.231,R-.135,L*.798,.076,.397,basalt,CUT_STONE)
    }else if(near){
      m.panel(0,top-.317,R+.014,.121,.632,dark);
      m.box(0,top-.156,R+.018,.103,.387,.087,0x9e9586,ENAMEL)
    }
  }
  if(!lip){
    m.at(x,Y,z);
    m.cyl(0,top,0,R+.046,.113,basalt,n,R+.078,CUT_STONE,false)
  }
  if(kind==='south'){
    const s=Math.sign(u);
    // Windows sit along the exposed arc of each tower. The return
    // toward the portal has a separate pair at first-story level.
    for(const angle of [.081,.973,1.663]){
      m.at(x,Y,z,A-s*angle);
      opening(m,0,7.303,r,.937,2.109,false);
      opening(m,0,12.44,r,.924,1.796,true);
      if(angle<1)for(let i of [-1,1])opening(m,i*.565,1.649,r,.683,1.891,false)
    }
    if(near){
      m.at(x,Y,z,A-s*.716);
      ivy(m,0,-.15,r+.091,6.072,1.888,1246+s,0xdfa26f)
    }
  }else if(kind==='north'){
    const s=Math.sign(u);
    for(let j=0;j<9;j++){
      m.at(x,Y,z,A+PI+s*(j-1)*.334);
      opening(m,0,17.634,r,.512,1.456,false,false,true);
      if(j===1||j===6){
        opening(m,0,7.114,r,1.237,6.749);
        opening(m,0,1.572,r,.912,2.027,false)
      }
    }
  }else if(kind==='stair'){
    m.at(x,Y,z,A+PI*.5);
    opening(m,0,5.234,r,.781,2.635)
  }
}

export function redGym(m,b,w,lod){
  front(m);
  drillRoof(m);
  for(const back of [false,true])endWall(m,back);
  for(const west of [false,true])longElevation(m,w,west);
  headhouse(m,w);
  stairHall(m,w);
  for(const s of [-1,1]){
    tower(m,s*12.561,-4.528,4.319,19.772,-1.246,'south');
    tower(m,s*13.577,-56.914,3.318,25.964,-1.246,'north');
    tower(m,-21.106,-34.579+s*6.245,1.987,12.756,-1.224,'stair');
    const v=s<0?-6.599:-58.186;
    for(const end of [-1,1])tower(m,end*9.313,v,1.067,25.928,s<0?12.053:3.114,'pinnacle');
    tower(m,0,s<0?v:v+.497*s,1.129,30.166,21.961,'finial')
  }
  m.at()
}
