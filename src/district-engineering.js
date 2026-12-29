// Engineering Hall, 1415 Engineering Drive. OSM 56997838, UW 0408.
// North (main) and west doors are nodes 14288583224 and 14288583225.
// https://map.wisc.edu/api/v1/map_objects/378.geojson
// https://news.wisc.edu/content/uploads/2020/06/Engineering_Hall20_5139.jpg
// https://engineering.wisc.edu/wp-content/uploads/2023/02/Engineering_Hall20_6564-jpg-webp.webp
// https://engineering.wisc.edu/wp-content/uploads/2024/04/Fall_campus_rainy_AD22_6335-jpg.webp
// The double-height arcade is behind the footprint's north edge. The
// red name canopy is at its west end, separate from the three red doors.
// Opening widths, recesses, columns and paving divisions are estimates.
import {capitals,GLASS,IRON_SASH,ENAMEL,CUT_STONE,LOUVRES,PAVING} from './landmark-surfaces.js';
import {facade,face,shelf,belt,recess} from './landmark-corridor-kit.js';
import {curtain,lobbyDoor} from './district-kit.js';

export const westPortal=[-918.361,606.86,20];
const shell=0xeeeae3,aluminum=0xd0cec7,steel=0x86837d,rose=0xe5242b,
      ivory=0xfffbf0,glass=[1.033,1.148,1.18],gold=0xc8833b;
const lintel=9.29;

// Narrow clerestories and pairs of almost square operable windows.
// The end bays instead have full-height glazing with a metal base.
function clerestory(m,w,y,lod){
  const n=11,edge=4.32,bay=(w-edge*2)/n;
  const t=y+4.32;
  if(lod===2){
    face(m,0,w,y,t,shell,ENAMEL);
    m.panel(w/2,t-1.41,.036,w-.72,1.33,glass,IRON_SASH,28,1);
    return
  }
  for(const l of [0,w-edge]){
    face(m,l,l+edge,y,y+1.72,shell,ENAMEL);
    m.panel(l+edge/2,y+2.86,-.21,edge,2.28,glass,IRON_SASH,3,1);
    recess(m,l,l+edge,y+1.72,y+4,.21,steel)
  }
  face(m,edge,w-edge,y,y+3.15,shell,ENAMEL);
  face(m,0,w,t-.41,t,shell,ENAMEL);
  for(let j=0;j<n;j++){
    const l=edge+j*bay,c=l+bay/2;
    face(m,l,l+bay,y+3.15,t-.41,steel,ENAMEL);
    m.panel(c,t-.806,.025,bay-.159,.607,glass,GLASS);
    const count=j%5===2?3:2,shift=j%2?-.72:.72;
    for(let i=0;i<count;i++){
      const x=c+(i-(count-1)/2)*1.387+shift;
      if(!lod)m.panel(x,y+2.286,.047,1.237,1.217,ivory,ENAMEL);
      m.panel(x,y+2.286,.065,1.066,1.019,glass,GLASS)
    }
    if(!lod)for(let i=0;i<4;i++)m.panel(l+i*bay/4,y+1.611,.021,.031,3.194,0xb8b6ae)
  }
  belt(m,0,w,t-.416,t-.261,.159,aluminum,ENAMEL);
  belt(m,0,w,y-.007,y+.107,.154,ivory,ENAMEL)
}

function roofEdge(m,w,lod){
  // The 2017 Dane County survey gives 22.3 m along the lower silver
  // crown at z=540 and 26.78 m on the recessed bronze plant room.
  // https://usgs-lidar-public.s3.amazonaws.com/WI_DaneCo_2017/ept.json
  const mid=w/2;
  m.box(mid+.45,25.054,-7.7,83.64,3.421,.98,gold,ENAMEL);
  m.panel(mid+.45,26.72,-7.19,83.68,.11,0xe8af60,ENAMEL);
  if(!lod)for(let i=-23;i<=23;i++)m.panel(mid+.45+1.771*i,25.026,-7.171,.037,3.368,0x995827);
  m.box(mid,20.885,-3.93,w,2.83,7.919,shell,ENAMEL);
  face(m,0,w,17.93,19.48,shell,ENAMEL);
  if(!lod)for(let i=1;i<43;i++)m.panel(i*w/43,19.347,.063,.031,2.18,0xb8b6ae);
  // The sloping sunshade has a dark louvered underside.
  m.quad([0,20.406,.067],[w,20.406,.067],[w,21.507,1.47],[0,21.507,1.47],0x675e4a,LOUVRES);
  m.quad([0,21.507,1.47],[w,21.507,1.47],[w,22.302,.02],[0,22.302,.02],shell,ENAMEL);
  m.tri([0,20.406,.067],[0,21.507,1.47],[0,22.302,.02],aluminum,ENAMEL);
  m.tri([w,20.406,.067],[w,22.302,.02],[w,21.507,1.47],aluminum,ENAMEL);
  face(m,0,w,21.447,21.58,ivory,ENAMEL,1.498);
  if(!lod)for(let i=0;i<=18;i++){
    const x=w*i/18;
    m.tube([x,20.403,.123],[x,21.47,1.452],.037,.037,aluminum,4,ENAMEL)
  }
}

// Keep the treads inside the recess so they meet the existing walk
// without putting a raised obstacle across the travel route.
function doors(m,x,y,lod){
  const d=-1.383,head=y+2.367;
  if(lod){
    m.panel(x,y+1.192,d,3.42,2.38,rose,ENAMEL);
    m.panel(x,y+1.258,d+.063,3.24,1.941,0xafbbb9,IRON_SASH,3,2);
    return
  }
  face(m,x-1.731,x+1.731,y,head,rose,ENAMEL,d);
  for(let j=-1;j<=1;j++){
    const u=x+j*1.139;
    m.panel(u,y+1.245,d+.024,1.005,2.023,0x332f2b);
    m.panel(u,y+1.245,d+.039,.946,1.968,glass,GLASS);
    m.panel(u,y+.979,d+.061,1.015,.073,rose,ENAMEL);
    m.panel(u,y+1.672,d+.057,.238,.135,0xe7dfd0,ENAMEL);
    m.box(u+.424,y+.956,d+.151,.033,.371,.046,aluminum,ENAMEL);
    for(const h of [.799,1.113])m.box(u+.424,y+h,d+.101,.04,.044,.119,steel,ENAMEL)
  }
  for(let j=0;j<=3;j++)m.panel(x+(j-1.5)*1.139,y+1.182,d+.05,.067,2.385,aluminum,ENAMEL);
  for(let i=0;i<3;i++){
    const t=y-.149*i;
    belt(m,x-2.516,x+2.516,t-.155,t,d+.787+.324*i,0xe0d3ba,CUT_STONE,d-.76)
  }
  for(const u of [x-2.227,x+2.227]){
    m.tube([u,y+.91,d+.679],[u,y+.541,d+1.493],.028,.028,aluminum,6,ENAMEL);
    for(const [h,z] of [[0,.679],[-.369,1.493]])m.cyl(u,y+h+.414,d+z,.032,1.031,steel,6,.032,ENAMEL)
  }
}

function arcade(m,w,level,foot,lod){
  const center=w/2+.805,back=-2.26;
  const lobby=level(center,0)+.447;
  face(m,0,w,foot,.583,steel,CUT_STONE,back);
  if(lod){
    shelf(m,0,w,lintel,back,0,steel,false);
    for(const u of [0,w])m.box(u,4.21,-1.13,.137,10.16,2.26,shell,ENAMEL)
  }else recess(m,0,w,foot,lintel,-back,aluminum,ENAMEL);
  curtain(m,0,w,.583,4.826,47,5,lod,back,glass);
  face(m,0,w,4.826,5.387,aluminum,ENAMEL,back);
  curtain(m,0,w,5.387,lintel,48,2,lod,back,glass);
  // The main doors step forward of the glazed vestibule.
  for(const u of [center-1.772,center+1.772])m.box(u,lobby+1.195,-1.814,.114,2.433,.939,shell,ENAMEL);
  m.box(center,lobby+2.429,-1.813,3.648,.153,.936,shell,ENAMEL);
  doors(m,center,lobby,lod);
  const from=2.37,n=11,step=(w-2*from)/n;
  for(let i=0;i<=n;i++){
    const x=from+step*i+(i===5||i===6?.805:0),base=level(x,0)-.182;
    if(lod===2)m.panel(x,lintel/2,-.076,.752,lintel,aluminum,ENAMEL);
    else{
      m.cyl(x,(base+lintel)/2,-.35,.387,lintel-base,aluminum,lod?6:12,.387,ENAMEL,false);
      if(!lod){
        m.cyl(x,base+.39,-.35,.42,.766,0xb9b5a9,8,.42,CUT_STONE,false);
        m.cyl(x,5.241,-.35,.393,.033,steel,10,.393,ENAMEL,false);
        m.cyl(x,lintel-.019,-1.375,.141,.036,0xffe7bf,6)
      }
    }
  }
  for(const u of [from+2.5*step,center,from+8.5*step])
    m.box(u,5.185,-.615,step,.481,.833,shell,ENAMEL);
  const x=from+9.5*step;
  // A second silver-framed vestibule sits below the red sign.
  const sill=level(x,0)+.087;
  lobbyDoor(m,x,sill,back+.168,4,lod);
  if(!lod){
    const gap=2.229;
    for(const u of [x-gap,x+gap])m.box(u,sill+1.509,back+.108,.272,3.102,.483,aluminum,ENAMEL);
    m.panel(x,sill+2.827,back+.129,4.38,.528,glass,IRON_SASH,4,1);
    belt(m,x-gap-.13,x+gap+.13,sill+3.081,sill+3.197,back+.345,aluminum,ENAMEL,back)
  }
  m.box(x,4.229,-.014,14.739,.876,2.185,rose,ENAMEL);
  if(lod<2)capitals(m,'ENGINEERING HALL',x,4.244,1.118,10.142,.551,ivory);
  if(!lod)for(let j=0;j<24;j++){
    const l=w*j/24,r=w*(j+1)/24;
    const p=(x,z)=>[x,level(x,0)+.046,z];
    m.quad(p(l,0),p(r,0),p(r,back),p(l,back),0xc5bbab,CUT_STONE,2,2)
  }
}

// The red-brown pavers and pale transverse bands continue to the west
// walk where the mapped stretch of Engineering Drive resumes. Drape the
// paving on the existing surveyed ground. Do not change collision data.
function forecourt(m,w){
  m.at();
  const point=(x,z)=>[x,w.floor(x,z)+(z===530?.065:.044),z];
  const row=(x,z,s,t,color,tile)=>{
    const a=point(x,t),b=point(s,t),c=point(s,z),d=point(x,z);
    const unit=tile===PAVING?.314:1.947,u=(s-x)/unit,v=(t-z)/unit;
    m.quad(a,b,c,d,color,tile,u,v,x/unit,-t/unit)
  };
  for(let x=-904;x< -802;x+=2){
    const brick=x>=-876&&x< -806;
    row(x,530,x+2,532,0xc3bbad,CUT_STONE);
    row(x,532,x+2,534,brick?0xa07864:0xc3bbad,brick?PAVING:CUT_STONE);
    row(x,534,x+2,536,0xc6beae,CUT_STONE);
    if(x>=-842&&x< -802)row(x,536,x+2,536.6,0xc6beae,CUT_STONE)
  }
  // Span the shallow dip between z=520 and 524 as a single slab.
  // The 4 m terrain mesh otherwise cuts through the path in drone mode.
  for(let x=-846;x< -836;x+=2)for(const z of [518,520,524,526,528])
    row(x,z,x+2,z===520?524:z+2,x===-842?0xb1a89a:0xc4bcab,CUT_STONE);
  // Link the west-facing door back to the existing walk beside the drive.
  for(let x=-940;x< -918;x+=2){
    row(x,605.45,x+2,606,0xc3bbad,CUT_STONE);
    row(x,606,x+2,608,0xc3bbad,CUT_STONE)
  }
}

export function engineeringFront(m,b,w,lod){
  const {len,level,foot}=facade(m,b,w,5);
  arcade(m,len,level,foot,lod);
  clerestory(m,len,lintel,lod);
  clerestory(m,len,lintel+4.32,lod);
  roofEdge(m,len,lod);
  if(!lod)forecourt(m,w);
  m.at()
}
