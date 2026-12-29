// Stock Pavilion (1908), 1675 Linden Drive, OSM 37516017.
// NPS nomination 85001504, section 7 and photos 1, 3 and 5. The individual
// windows and concrete ribs are proportions from the October 2025 facade.
// https://npgallery.nps.gov/NRHP/GetAsset/NRHP/85001504_text
// https://api.panoramax.xyz/#focus=pic&pic=39ac7765-a0ad-49f2-b251-60f91fd9b6a9
import {BUFF_BRICK,COLUMN,ENAMEL,PAINTED_SASH} from './landmark-surfaces.js';
import {stock} from './stock-steps.js';
import {gables,ridge,stockRoof} from './stock-roof.js';
import {beam,sash,segment,stockFront,stone,trim} from './stock-front.js';

const red=0xc8b4af,buff=0xc1a674,sill=0xd8ccb4,glass=0x666c6b,wood=0x48362a;

// Front-facing cornice with a projecting soffit.
function belt(m,x,y,z,w,d,lod){
  m.panel(x,y,z,w,.29,trim,COLUMN);
  if(lod)return;
  const a=x-w/2,b=x+w/2;
  m.quad([a,y-.145,z-d],[b,y-.145,z-d],[b,y-.145,z],[a,y-.145,z],sill,COLUMN);
  m.quad([a,y+.145,z],[b,y+.145,z],[b,y+.145,z-d],[a,y+.145,z-d],stone,COLUMN)
}

function windowGroup(m,x,y,w,z,lod){
  sash(m,x,y,z,w,1.641,w<1.1?1:3,lod);
  if(lod)return;
  m.box(x,y+.999,z,w+.38,.282,.229,sill);
  m.box(x,y-.942,z,w+.28,.134,.253,stone,COLUMN)
}

function siding(m,left,right,z,count,lod){
  const width=right-left;
  for(let i=0;i<=count;i++){
    const x=left+i*width/count;
    m.panel(x,6.092,z,.148,3.087,trim,COLUMN)
  }
  if(!lod)m.panel((left+right)*.5,5.241,z+.015,width,.141,trim,COLUMN)
}

function fret(m,x,y,z,u,h,n,lod){
  // Narrow vertical panels under both slopes of the gable. The white rakes
  // continue beyond the cladding and are visible even in distant views.
  for(const s of [-1,1]){
    const a=x+s*u;
    beam(m,x,h,a,y,z+.082,.295);
    if(lod===2)continue;
    for(let j=1;j<n;j++){
      const H=(h-y)*(1-j/n);
      m.panel(x+u*s*j/n,y+H/2,z,.143,H,trim,COLUMN)
    }
  }
  if(lod===2)return;
  m.panel(x,(y+h)*.5,z,.153,h-y,trim,COLUMN);
  m.panel(x,y,z+.029,u*2,.187,trim,COLUMN)
}

// The two recessed brick walls have slightly different widths in OSM.
// Use the measured gable centres and carry the corbelled fronts over them.
function northGable(m,u,lod){
  const z=u<0?-.9:-.8;
  m.at(stock.x+u,stock.y,stock.z+z,Math.PI);
  for(const s of [-1,1]){
    windowGroup(m,s*2,2.171,1.759,.096,lod);
    if(lod===2)continue;
    const k=s*(u<0?4.741:4.313);
    m.panel(k,2.207,.065,.339,4.233,stone,COLUMN);
    if(lod)continue;
    m.box(k,.241,.126,.639,.449,.297,stone,COLUMN);
    for(let j=0;j<8;j++)m.panel(k-s*(j%2)*.079,.681+j*.452,.138,.478+(j%2)*.127,.427,stone,COLUMN);
    m.box(k,4.022,.136,.726,.239,.481,sill,COLUMN);
    beam(m,4.753*s,8.762,4.011*s,7.94,.637,.196)
  }
  // White concrete joists and arched braces under the two projecting bays.
  m.panel(0,6.973,.492,9.98,5.177,buff,BUFF_BRICK);
  m.tri([-5,9.548,.492],[5,9.548,.492],[0,15.491,.492],buff,BUFF_BRICK);
  for(const s of [-1,1]){
    const x=s*4.99,A=s<0?0:.492,B=.492-A;
    m.quad([x,4.38,A],[x,4.38,B],[x,9.557,B],[x,9.557,A],buff,BUFF_BRICK)
  }
  belt(m,0,4.502,.659,10.051,.706,lod);
  for(const s of [-1,1])sash(m,s*1.972,7.213,.671,3.022,2.287,4,lod);
  fret(m,0,9.508,.571,4.91,15.383,5,lod);
  if(lod===2)return;
  for(let i=-5;i<=5;i++){
    const x=i*.98;
    m.panel(x,7.039,.546,.16,4.851,trim,COLUMN);
    if(!lod)m.box(x,4.249,.331,.201,.218,.797,stone,COLUMN)
  }
  for(const y of [5.961,8.483,11.33])m.panel(0,y,.622,y<9?9.908:6.996,.172,trim,COLUMN);
  for(const s of [-1,1])beam(m,0,8.511,4.207*s,10.379,.647,.166);
  sash(m,0,10.188,.703,2.887,.688,2,lod);
  if(lod)return;
  for(const s of [-1,1]){
    const x=4.826*s;
    m.box(x,6.769,.625,.191,4.279,.247,trim,COLUMN);
    m.tube([x,8.249,.571],[x,9.327,.991],.112,.168,stone,5,COLUMN);
    m.box(x,9.125,.867,.3,.217,.68,trim,COLUMN)
  }
}

function gableReturn(m,u,lod){
  if(lod===2)return;
  const side=u>0?1:-1,x=side>0?13.86:-13.984;
  m.at(stock.x+x,stock.y,stock.z+1.944,-side*Math.PI/2);
  for(let i=-2;i<=2;i++)m.panel(i*1.108,6.942,.084,.147,4.799,trim,COLUMN);
  for(const y of [5.961,8.483])m.panel(0,y,.13,5.679,.171,trim,COLUMN);
  sash(m,.156*side,7.212,.164,2.753,2.284,3,lod);
  if(!lod)for(const i of [-2,-1,0,1,2])m.box(i*1.108,4.258,.138,.173,.207,.455,stone,COLUMN)
}

// The October street survey shows two paved drives joining the existing
// sidewalk at different offsets from the building. Follow its curved edges.
function drive(m,w,x,z,s){
  const depth=z+(s>0?9.48:8.26),n=12;
  const point=(u,v)=>{
    const [X,,Z]=m.point(u,0,v);
    return [u,w.altitude(X,Z)-stock.y+.038,v]
  };
  for(let i=0;i<3;i++){
    const l=x+(i-1.5)*1.205,r=l+1.205;
    for(let j=0;j<n;j++){
      const a=depth*j/n,b=depth*(j+1)/n;
      m.quad(point(l,b),point(r,b),point(r,a),point(l,a),0xe2e0d8,3,.36,.35,i*.36,-j*.35)
    }
  }
}

function flank(m,a,b,z,s,lod,world){
  const w=b-a;
  m.at(stock.x+(a+b)*.5,stock.y,stock.z+z,Math.PI);
  const dz=.131;
  for(let i=0;i<4;i++){
    const x=s*w*((i+.5)/4-.5);
    if(i===0){
      if(!lod)drive(m,world,x,z,s);
      m.panel(x,1.702,dz,3.258,4.274,wood);
      if(lod===2)continue;
      segment(m,x,3.606,dz+.192,1.693,.409,.228,lod);
      m.panel(x,3.542,dz+.024,3.124,.489,wood,ENAMEL);
      for(const side of [-1,1])m.panel(x+1.804*side,1.78,dz+.161,.249,4.036,stone,COLUMN);
      if(!lod)for(const u of [-1.036,0,1.036]){
        m.panel(x+u,1.479,dz+.037,.987,3.667,0x62392d,ENAMEL)
      }
    }else windowGroup(m,x,2.019,1.791,dz,lod)
  }
  for(let i=0;i<3;i++){
    const x=w*((i+.5)/3-.5);
    sash(m,x,6.185,.241,2.34,1.541,3,lod)
  }
  if(lod===2)return;
  siding(m,.113-w/2,w/2-.113,.175,18,lod);
  belt(m,0,7.457,.247,w,.339,lod);
  if(!lod)for(let i=-1;i<=1;i++)m.box(w*i/3,7.119,.134,.175,.981,.403,stone,COLUMN)
}

// Both ends have a tripartite arched arena light, a garage entrance at
// grade and a short, south-facing return with doors into the loft.
function endWall(m,side,lod,w){
  const x=side<0?-33.609:32.534;
  m.at(stock.x+x,stock.y,stock.z+ridge,-side*Math.PI/2);
  m.tri([-11.069,7.436,.092],[11.069,7.436,.092],[0,18.491,.092],buff,BUFF_BRICK);
  const ground=w.altitude(stock.x+x,stock.z+ridge)-stock.y;
  m.panel(0,ground+1.768,.149,3.739,3.529,wood,ENAMEL);
  for(const i of [-1,0,1]){
    const r=3.053*i;
    sash(m,r,6.191,.227,2.446,1.764,3,lod);
    sash(m,r,10.901+(i===0?.55:0),.274,2.473,i===0?5.191:4.081,3,lod)
  }
  for(const d of [-1,1])windowGroup(m,-d*14.52*side,2.224,1.758,.158,lod);
  fret(m,0,7.512,.139,10.981,18.399,11,lod);
  const loft=-14.737*side;
  m.panel(loft,8.512,.086,7.449,2.221,buff,BUFF_BRICK);
  m.tri([loft-3.684,9.576,.087],[loft+3.684,9.576,.087],[loft,12.375,.087],buff,BUFF_BRICK);
  if(lod===2)return;
  siding(m,-17.267,17.261,.132,31,lod);
  segment(m,0,ground+3.443,.263,1.947,.53,.247,lod);
  m.panel(0,ground+2.46,.183,3.541,.751,glass,PAINTED_SASH,6,2);
  // Fanlight arch and its horizontal panels are set in front of the ribs.
  for(let i=-6;i<6;i++){
    const a=i*.75,b=a+.75,h=t=>14.576-1.985*(t/4.5)**2;
    m.quad([a,12.382,.315],[b,12.382,.315],[b,h(b),.315],[a,h(a),.315],0xadbfbe,PAINTED_SASH,2,3)
  }
  segment(m,0,12.597,.526,4.5,1.994,.334,lod);
  for(const y of [8.176,8.893,12.657,16.409]){
    const width=y>16?3.834:y>12?11.536:19.099;
    m.panel(0,y,.198,width,.21,trim,COLUMN)
  }
  for(const i of [-3,-1,1,3])m.panel(i*1.491,10.899,.415,.176,5.622,trim,COLUMN);
  if(!lod)for(const i of [-2,-1,0,1,2])m.panel(i*.728,ground+1.713,.197,.082,3.39,stone,COLUMN);
  const u=loft;
  m.panel(u,8.691,.374,5.675,2.647,buff,BUFF_BRICK);
  m.tri([u-3.268,9.762,.384],[u+3.268,9.762,.384],[u,12.298,.384],buff,BUFF_BRICK);
  fret(m,u,9.772,.429,3.276,12.25,3,lod);
  sash(m,u,10.13,.477,2.261,1.291,3,lod);
  if(!lod)for(let i=-2;i<=2;i++)m.box(u+i*1.045,4.31,.273,.217,.212,.78,trim,COLUMN)
}

function southWall(m,lod){
  m.at(stock.x,stock.y,stock.z+40.687);
  for(const side of [-1,1]){
    const x=side<0?-28.47:27.55;
    const u0=side<0?-33.583:32.507;
    m.panel((x+u0)*.5,8.55,.089,Math.abs(u0-x),2.194,buff,BUFF_BRICK);
    m.tri([x-4.49,7.457,.132],[x+4.49,7.457,.132],[x,13.071,.132],buff,BUFF_BRICK);
    fret(m,x,7.558,.175,4.352,13.017,4,lod);
    sash(m,x,10.384,.237,.817,1.322,1,lod);
    for(let i=0;i<6;i++){
      const u=side*(5.249+i*3.947);
      sash(m,u,6.168,.21,2.364,1.625,3,lod);
      if(i===1||i===2)continue;
      windowGroup(m,u,2.469,1.692,.143,lod)
    }
    if(lod===2)continue;
    const a=side<0?-32.58:3.197;
    siding(m,a,a+29.38,.169,26,lod);
    const u=11.141*side;
    m.panel(u,1.774,.143,6.627,4.411,wood,ENAMEL);
    m.panel(u,3.286,.161,6.455,.983,glass,PAINTED_SASH,12,3);
    if(!lod){
      m.box(u,4.157,.565,6.936,.174,1.421,stone,COLUMN);
      for(const k of [-1,0,1])m.panel(u+k*1.648,1.731,.215,.112,4.492,trim,COLUMN)
    }
  }
  m.panel(.06,9.431,1.353,5.604,3.902,buff,BUFF_BRICK);
  for(const side of [-1,1]){
    const x=.06+side*2.803,A=side<0?-3.71:1.353,B=side<0?1.353:-3.71;
    m.quad([x,7.532,A],[x,7.532,B],[x,11.532,B],[x,11.532,A],buff,BUFF_BRICK)
  }
  m.panel(.06,1.562,1.39,1.347,2.842,wood,ENAMEL);
  if(lod===2)return;
  for(const u of [-2.58,-1.38,0,1.38,2.58]){
    m.panel(u,7.829,1.382,.176,6.726,trim,COLUMN);
    if(Math.abs(u)<1.39)sash(m,u,9.48,1.422,.789,1.317,1,lod)
  }
}

export function stockPavilion(m,b,w,lod){
  const p=b[6][0];
  // Use actual wall segments below the eaves. Projecting beams and window
  // sills stay clear of the minor survey skew on the side and rear walls.
  m.flat(b[6],stock.y+7.466,0x98866e);
  for(let i=0;i<p.length;i+=2){
    const j=(i+2)%p.length;
    const a=[p[i],p[i+1]],c=[p[j],p[j+1]];
    const d=Math.hypot(a[0]-c[0],a[1]-c[1]);
    m.at(c[0],stock.y,c[1],Math.atan2(a[1]-c[1],a[0]-c[0]));
    const h=i===22?9.267:i>=16&&i<=28?9.417:7.579;
    m.panel(d/2,1.098,0,d,6.442,red,7);
    m.panel(d/2,(h+4.319)*.5,0,d,h-4.319,buff,BUFF_BRICK);
    if(lod!==2){
      belt(m,d/2,4.391,.106,d,.12,lod);
      m.panel(d/2,.336,.038,d,.133,sill,COLUMN);
      if(h>8)belt(m,d/2,9.123,.139,d,.177,lod)
    }
  }
  for(const x of gables){
    northGable(m,x,lod);
    gableReturn(m,x,lod)
  }
  flank(m,-33.54,-14.04,4.637,1,lod,w);
  flank(m,13.86,32.56,5.1,-1,lod,w);
  for(const side of [-1,1])endWall(m,side,lod,w);
  southWall(m,lod);
  stockFront(m,w,lod);
  stockRoof(m,lod)
}
