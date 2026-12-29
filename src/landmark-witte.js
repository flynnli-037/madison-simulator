// UW Housing's November 2025 courtyard and 2019 Lake Street views.
// https://www.housing.wisc.edu/undergraduate/residence-halls/witte/
// https://map.wisc.edu/api/v1/map_objects/491.geojson
// The published floor plans show two- and three-light bedrooms on
// floors 2–10, double-height lounges and the new glazed eleventh floor.
// Heights, window modules and reveals are estimates on the packed outline.
import {course} from './street-kit.js';
import {BUFF_BRICK,CUT_STONE,ENAMEL,FAR_STRIP,GRANITE,LOUVRES} from './landmark-surfaces.js';
import {belt,blade,canopy,crest,doors,facade,face,glazing,recess,shelf,sign,threshold} from './landmark-corridor-kit.js';

const soffit=3.62,top=28.25,roof=31.47,storey=(top-soffit)/9;
const stone=0xd6cebf,brick=0xc5a784,cream=0xe8dfcf,cap=0xf3ede1,
  shadow=0x514a40,frame=0x30373b,blue=[.85,1.17,1.46];
// Face indices on the outer ring. The two long Johnson Street elevations
// have nine bedrooms each. The west wall includes the renovated connector.
const wings=new Map([[2,4],[9,5],[15,5],[30,9],[34,9],[40,9]]);

function bedrooms(m,l,r,count){
  const lod=m.buildingLod,dx=r-l,step=dx/count;
  if(lod===2){
    m.panel((l+r)/2,(soffit+top)/2,0,dx,top-soffit,stone,FAR_STRIP,count,9);
  }else{
    // Continuous precast rails with dark spandrels between uneven pairs
    // of casements. Only the nearest two rows need a recessed sill.
    const depth=lod?0:.151;
    for(let j=0;j<9;j++){
      const y=soffit+j*storey,a=y+.79,b=y+2.02,d=j<2?depth:0;
      face(m,l,r,y,a,stone,GRANITE);
      face(m,l,r,b,y+storey,stone,GRANITE);
      if(lod){
        glazing(m,l,r,a,b,0,count*3,1,0xcad6da);
        continue
      }
      if(d){
        recess(m,l,r,a,b,d,stone);
        shelf(m,l,r,a,0,.082,cream);
        face(m,l,r,a-.084,a,0xa89c89,ENAMEL,.082)
      }
      face(m,l,r,a,b,0x746655,GRANITE,-d-.021);
      for(let k=0;k<count;k++){
        const x=l+k*step,wide=k%2===0;
        const tint=(k+j*3)%5===1?0xdedbd2:(j+k)%4===1?0x9db5bf:0xc9dbe4;
        glazing(m,x+.087,x+step*(wide?.926:.794),a,b,-d,wide?3:2,1,tint);
        if(!wide)m.panel(x+step-.084,a+.451,.062-d,.122,1.428,shadow,ENAMEL)
      }
    }
    if(!lod)for(let i=1;i<count;i++){
      const x=l+i*step;
      face(m,x-.022,x+.022,soffit,top,0x897b66,0,.024);
      if(i%2===0)blade(m,x,.101,soffit,top,.128,0xc1b39e)
    }
  }
  glazing(m,l,r,top,roof,0,count*3,2,[.96,1.083,1.18]);
  if(!lod){
    belt(m,l,r,top-.095,top+.155,.197,frame,ENAMEL);
    for(let i=1;i<count;i++)blade(m,l+i*step,.09,top,roof,.103,frame,ENAMEL)
  }
}

function streetLevel(m,{len:a,foot,level},entry){
  const lod=m.buildingLod,c=a/2,g=level(c)-.045;
  const sill=entry?g:g+.466,back=lod?0:entry?-.538:-.395;
  const count=Math.max(2,Math.round(a/3.53));
  face(m,0,a,foot,sill,brick,BUFF_BRICK);
  recess(m,0,a,sill,soffit,-back,brick,BUFF_BRICK);
  glazing(m,0,a,sill,soffit,back,count*2,2,[1.16,1.185,1.192]);
  if(entry){
    doors(m,c,g,back,a>6?2:1,0x615644);
    canopy(m,-.18,a+.18,g+3.159,back,1.654,cap,cream,.274);
    threshold(m,level,.045,a-.045,back,1.784,g)
  }else if(!lod){
    const n=Math.ceil(count/2);
    for(let k=0;k<n;k++){
      const x=(k+.5)*a/n;
      blade(m,x,Math.min(a/n*.472,2.641),foot,soffit,-.132,brick,BUFF_BRICK,back);
      for(const s of [-1,1])blade(m,x+s*.312,.262,foot,soffit,.075,cream,CUT_STONE,back)
    }
    belt(m,0,a,soffit-.252,soffit,.165,0xb8ac98,LOUVRES)
  }
}

function shaft(m,l,r,narrow){
  const w=r-l,c=(l+r)/2;
  face(m,l,r,soffit,top,brick,BUFF_BRICK);
  face(m,l,r,top,roof,cream,CUT_STONE);
  if(m.buildingLod===2)return;
  if(narrow){
    for(let j=0;j<9;j++)for(const s of [-1,1]){
      const x=c+s*w*.144,y=soffit+j*storey;
      glazing(m,x-.417,x+.417,y+.712,y+2.063,.048,1,1,0xd3dbde)
    }
    for(const s of [-1,1]){
      const x=c+s*w*.249;
      glazing(m,x-.33,x+.33,soffit,top,.053,1,22,0x788d9a);
      face(m,x-1.135,x+1.135,top+.592,roof-.409,0x927e65,LOUVRES,.061)
    }
  }else if(w>6){
    face(m,c-.711,c+.711,top+.693,roof-.647,0x8d8271,LOUVRES,.05)
  }
  if(!m.buildingLod){
    for(let j=1;j<=3;j++)face(m,l,r,top+j*.793,top+j*.793+.03,0x918573,0,.028);
    belt(m,l,r,top-.083,top+.073,.102,cream)
  }
}

// At the southeast corner the glass turns onto the east face. The
// taller end wall, return panel and crest interrupt the reflected sky.
function lounge(m,wall,south){
  const {len:a,level,foot}=wall,lod=m.buildingLod;
  const l=south?2.126:0,r=south?a:1.57;
  const h=roof+.619,g=level(a/2)-.033;
  face(m,0,a,foot,g,brick,BUFF_BRICK);
  glazing(m,0,r,g,soffit,0,Math.round(r/1.456),2,[1.09,1.185,1.226]);
  if(south){
    face(m,0,l,soffit,h,cream,CUT_STONE);
    blade(m,.255,.49,g,soffit,.141,cream,CUT_STONE);
    blade(m,.255,.49,soffit,h,.913,cream,CUT_STONE,-.251);
    m.box(.256,h+.679,-1.771,.494,1.362,5.356,cream,CUT_STONE);
    if(!lod){
      m.box(a/2+.794,3.225,-1.686,a+1.889,.376,7.281,cap,ENAMEL);
      m.box(a/2+.794,3.006,-1.686,a+1.929,.084,7.319,0x9d907f,ENAMEL)
    }
  }else{
    face(m,r,a,g,soffit,brick,BUFF_BRICK);
    face(m,r,4.853,soffit,h,cream,CUT_STONE);
    glazing(m,4.853,5.654,soffit,h,0,1,20,blue);
    bedrooms(m,5.654,8.134,1);
    shaft(m,8.134,a,false);
    face(m,5.654,a,roof,h,cream,CUT_STONE);
    if(!lod){
      crest(m,3.181,h-2.577,.072,.931);
      sign(m,'WITTE',3.428,g+1.825,.07,2.256,0x282524,cream,.247);
      face(m,2.302,4.556,g+1.492,g+1.567,0xa21121,ENAMEL,.185)
    }
  }
  const cols=south?6:1,dx=(r-l)/cols;
  // Each aperture is two storeys high. Keep actual panes at the building
  // line so the two elevations meet without a gap at their shared corner.
  if(lod)glazing(m,l,r,soffit,h,0,cols,20,blue);
  else{
    const dy=(h-soffit)/5;
    for(let k=0;k<cols;k++){
      for(let j=0;j<5;j++){
        const x=l+k*dx,y=soffit+j*dy;
        glazing(m,x,x+dx,y,y+dy,0,1,4,blue);
        face(m,x,x+dx,y+dy-.184,y+dy,frame,ENAMEL,.042)
      }
      blade(m,l+k*dx+.048,.095,soffit,h,.107,frame,ENAMEL)
    }
    blade(m,r-.048,.095,soffit,h,.107,frame,ENAMEL);
    face(m,l,r,h-1.327,h,frame,LOUVRES,.061)
  }
}

// High-level stairs have small louvres and no ribbon windows. The
// intermediate cores have vertical slot windows between brick cheeks.
export function witte(m,b,w,lod){
  const ring=b[6][0];
  m.flat(b[6],b[3]+roof,0x86827c,10,4.4);
  for(let i=0;i<ring.length/2;i++){
    const wall=facade(m,b,w,i),{len:a,level,foot}=wall;
    const count=wings.get(i);
    if(i===43||i===44){
      lounge(m,wall,i===44);
      continue
    }
    const entry=i===1||i===27;
    if(count||entry||i===6||i===17||i===19||i===41)streetLevel(m,wall,entry);
    else face(m,0,a,foot,soffit,brick,BUFF_BRICK);
    if(count)bedrooms(m,0,a,count);
    else if(i===19){
      shaft(m,0,a-29.4,false);
      bedrooms(m,a-29.4,a,9)
    }else if(i===6){
      shaft(m,0,a*.39,false);
      bedrooms(m,a*.39,a*.39+2.61,1);
      shaft(m,a*.39+2.61,a,false)
    }else if(i===32){
      bedrooms(m,0,a*.194,1);
      shaft(m,a*.194,a*.806,true);
      bedrooms(m,a*.806,a,1)
    }else{
      shaft(m,0,a,i===17);
      if(!lod&&i===27)crest(m,a/2,roof-1.697,.134,.844)
    }
    if(!lod&&!entry&&a>2.4)belt(m,0,a,level(a/2)+.073,level(a/2)+.207,.066,0x867d6b,GRANITE)
  }
  // A joined parapet over the bedroom wings. The last two edges are the
  // glazed lounge. Their canopy projects at the higher level instead.
  if(lod!==2){
    const edge=ring.slice(0,84);
    edge.push(ring[88],ring[83]);
    course(m,edge,b[3]+roof-.193,b[3]+roof+.035,.629,cap,ENAMEL)
  }
  // The lounge projects above the bedrooms. Its white canopy turns
  // around the glass corner. A smaller plant enclosure sits behind it.
  m.at(263.289,b[3]+roof,603.301,.008);
  m.box(0,.299,-.166,12.463,.616,10.139,cream,CUT_STONE,2.79,true);
  m.box(0,.769,0,14.793,.377,12.658,cap,ENAMEL);
  m.at(261.378,b[3]+roof,591.917,.011);
  m.box(0,1.051,0,11.487,2.165,14.083,0xc9bba7,CUT_STONE,2.7,true);
  m.box(0,2.16,0,11.762,.164,14.283,0x8d887d,ENAMEL)
}
