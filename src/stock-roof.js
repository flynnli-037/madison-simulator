// The ridge spans both end gables. The 2024 Dane County orthophoto shows
// pale low-slope membrane infill between the steep green tiled sections.
// Local metres measured in the 2017 LAS, east and south of the north door.
import {TILE_ROOF} from './building-masonry.js';
import {ENAMEL,LOUVRES,PAINTED_SASH} from './landmark-surfaces.js';
import {hipRoof} from './landmark-kit.js';
import {stock} from './stock-steps.js';

const tile=0x93a388,cap=0x8e9d78,membrane=0xd9d9ce,edge=0xe4dfcd;
export const gables=[-8.93,9.22],ridge=22.53;
const near=4.36,far=41.08,west=-34.08,east=33.06;

function roofStrip(m,l,r,z,y,Z,Y,color=tile,mat=TILE_ROOF){
  m.quad([l,Y,Z],[r,Y,Z],[r,y,z],[l,y,z],color,mat,(r-l)/1.5,1)
}

// A pair of planes running north-south, with deep cream bargeboards.
function crossRoof(m,u,span,y,h,z,Z,north,lod){
  const v=north?z:Z;
  for(const s of [-1,1]){
    const x=u+s*span;
    const l=s<0?x:u,r=s<0?u:x,L=s<0?y:h,R=s<0?h:y;
    m.quad([l,L,Z],[r,R,Z],[r,R,z],[l,L,z],tile,TILE_ROOF);
    if(lod===2)continue;
    const strip=d=>[l,L-d,v],end=d=>[r,R-d,v];
    if(north)m.quad(end(.31),strip(.31),strip(0),end(0),edge);
    else m.quad(strip(.31),end(.31),end(0),strip(0),edge);
    if(lod===0){
      const depth=north?.84:-.76;
      const a0=north?0:depth,b0=depth-a0;
      m.quad([l,L-.31,v+a0],[r,R-.31,v+a0],[r,R-.31,v+b0],[l,L-.31,v+b0],0x9f9884);
      // Vertical face on the lower edge of each rake.
      const a=s<0?z:Z,b=s<0?Z:z;
      m.quad([x,y-.21,a],[x,y-.21,b],[x,y,b],[x,y,a],edge)
    }
  }
  if(!lod)m.box(u,h+.018,(z+Z)/2,.156,.117,Z-z+.052,cap,ENAMEL)
}

// Hip the outer edges inward to meet the long east-west roof. The northern
// slopes disappear behind the taller pair of projecting Linden Drive gables.
function shoulders(m,north,lod){
  const a=north?near:far,b=north?10.8:35.77,c=north?17.6:27.45;
  const y=north?7.47:7.55,h=north?12.9:12.76,H=13.38;
  const left=west+5.95,right=east-5.95;
  const A=[west,y,a],B=[east,y,a],C=[right,h,b],D=[left,h,b];
  if(north){
    m.quad(D,C,B,A,tile,TILE_ROOF);
    roofStrip(m,left,right,b,h,c,H,membrane,0)
  }else{
    m.quad(A,B,C,D,tile,TILE_ROOF);
    roofStrip(m,left,right,c,H,b,h,membrane,0)
  }
  for(const s of [-1,1]){
    const x=s<0?west:east,X=s<0?left:right;
    const outer=[x,y,a],inner=[x,y,north?11.59:33.54],p=[X,h,b],q=[X,H,c];
    if(north===(s<0))m.quad(outer,inner,q,p,tile,TILE_ROOF);
    else m.quad(inner,outer,p,q,tile,TILE_ROOF);
    if(lod!==0)continue;
    m.tube(outer,p,.086,.086,cap,5,ENAMEL);
    const l=s<0?x:21.63,r=s<0?-21.63:x;
    m.box((l+r)*.5,y-.071,a,r-l,.214,.214,edge)
  }
}

function ridgeDetails(m,lod){
  for(const u of [-27,-9.36,8.9,26.15]){
    // The pagoda-like vent caps occupy roughly 2.4 m squares.
    if(lod===2)m.box(u,18.29,ridge,1.92,2.07,1.92,0x596459,0,0,true);
    else{
      m.box(u,18.27,ridge,1.83,2.04,1.83,0x687162,LOUVRES,1,true);
      m.box(u,19.26,ridge,2.42,.117,2.42,0x464c3c,ENAMEL);
      if(!lod)for(const i of [-.872,.872])for(const j of [-.872,.872])
        m.box(u+i,18.68,ridge+j,.142,1.22,.142,0xabaca0,ENAMEL)
    }
    hipRoof(m,u,19.31,ridge,2.43,2.43,.46,0xc2cabc,ENAMEL,1)
  }
  if(lod===2)return;
  for(const s of [-1,1]){
    const a=ridge+s*3.19-.55,b=a+1.1;
    const h=z=>18.66-Math.abs(z-ridge);
    roofStrip(m,-18.65,17.56,a,h(a),b,h(b),0xc3c9bf,PAINTED_SASH);
    if(lod)continue;
    for(const z of [a,b])m.box(-.545,h(z),z,36.27,.117,.117,edge,ENAMEL);
    for(let i=1;i<22;i++){
      const x=-18.65+i*1.646;
      m.tube([x,h(a),a],[x,h(b),b],.031,.031,edge,4)
    }
  }
  if(lod)return;
  for(const u of [-22,-15,-8,7.2,14.2,21.2]){
    m.box(u,13.17,33.74,.436,.84,.52,0x939591,ENAMEL);
    m.box(u,13.61,33.74,.589,.14,.627,0x74796f,ENAMEL)
  }
}

export function stockRoof(m,lod){
  m.at(stock.x,stock.y,stock.z);
  roofStrip(m,west,east,11.47,7.48,ridge,18.54);
  roofStrip(m,west,east,ridge,18.54,33.59,7.48);
  shoulders(m,true,lod);
  shoulders(m,false,lod);
  roofStrip(m,-8.42,8.69,-.54,8.99,8.39,14.33);
  roofStrip(m,-8.42,8.69,8.39,14.33,19.29,14.97,membrane,0);
  for(const u of gables)crossRoof(m,u,5.53,8.96,15.58,-1.92,19.71,true,lod);

  // The south elevation has a narrow centre tower, two cross gables
  // and small loft dormers facing the loading bays on the end walls.
  roofStrip(m,-2.38,2.57,35.68,12.78,40.57,12.63,membrane,0);
  m.quad([-3.15,11.31,42.21],[3.34,11.31,42.21],[2.57,12.63,40.57],[-2.38,12.63,40.57],tile,TILE_ROOF);
  for(const s of [-1,1]){
    const x=s<0?-2.38:2.57,X=x+s*.77,a=s<0?X:x,b=s<0?x:X;
    const hip=u=>u===X?[u,11.31,42.21]:[u,12.63,40.57];
    const back=u=>[u,u===X?11.472:12.78,35.68];
    m.quad(hip(a),hip(b),back(b),back(a),tile,TILE_ROOF);
    const u=s<0?-28.47:27.55;
    crossRoof(m,u,4.48,7.49,13.22,35.47,41.37,false,lod);
    const l=s<0?west-.38:u,r=s<0?u:east+.38;
    roofStrip(m,l,r,33.5,9.56,37.28,12.41);
    roofStrip(m,l,r,37.28,12.41,41.04,9.56)
  }
  ridgeDetails(m,lod)
}
