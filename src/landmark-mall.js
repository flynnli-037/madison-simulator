import {PI,TAU} from './geo.js';
import {libraryWest} from './landmark-library-west.js';
import {librarySouth} from './landmark-library.js';
import {IRON_SASH,ENAMEL} from './landmark-surfaces.js';
import {upperVolumes} from './library-roof.js';
import {CIVIC_STONE} from './building-masonry.js';

const travertine=0xe2d0b3,granite=0x938f85;

export {historicalSociety} from './landmark-history.js';

function fountain(m,lod){
  if(lod===2)return;
  const X=81.55,Z=178.69,Y=4.677,n=lod===0?40:24;
  m.at(X,Y,Z);
  const p=(i,y,r)=>[Math.sin(TAU*i/n)*r,y,Math.cos(TAU*i/n)*r];
  m.cyl(0,-.682,0,4.827,1.381,0xa39986,n,4.832,0,false);
  m.cyl(0,-.159,0,4.938,.199,0xc6b9a3,n,4.938,0,false);
  // Keep just the exposed waterline. The underside is below ground.
  for(let i=0;i<n;i++)m.tri([0,.026,0],p(i,.026,4.413),p(i+1,.026,4.413),0x6098a4);
  for(let i=0;i<n;i++){
    const j=i+.997;
    const co=i%2?0xd7cbb9:0xe3d8c2;
    m.quad(p(i,-.074,4.997),p(j,-.074,4.997),p(j,.132,4.997),p(i,.132,4.997),co);
    m.quad(p(i,.132,4.997),p(j,.132,4.997),p(j,.132,4.212),p(i,.132,4.212),co);
    m.quad(p(i,.132,4.212),p(j,.132,4.212),p(j,-.232,4.212),p(i,-.232,4.212),0xbeb6a2);
    m.quad(p(i,-.075,4.999),p(j,-.075,4.999),p(j,-.062,4.799),p(i,-.062,4.799),granite)
  }
  m.cyl(0,.237,0,.982,.504,0x737b70,16,.781);
  m.cyl(0,.521,0,.891,.136,0x988c76,16);
  const jets=lod===0?16:8;
  // Static parabolic jets, each broken into a catchlight and a shaded edge.
  for(let j=0;j<jets;j++){
    m.at(X,Y,Z,TAU*j/jets);
    const hi=j%2===0,end=hi?2.742:3.584;
    const v=t=>[0,.606*(1-t)+(hi?1.828:1.114)*4*t*(1-t),.618+(end-.618)*t];
    // A pair of narrow crossed ribbons keeps the parabolic glint and
    // its cool underside legible at subpixel width without little cylinders.
    const count=lod===0?9:6;
    for(let i=0;i<count;i++){
      const [,a,b]=v(i/count),[,c,d]=v((i+1)/count);
      const r=i>count*.62?.029:.021;
      m.quad([-r,a,b],[r,a,b],[r,c,d],[-r,c,d],hi?0xd0eff3:0xadd5dc);
      m.quad([0,a-r,b],[0,a+r,b],[0,c+r,d],[0,c-r,d],0xbad5df)
    }
    if(lod===0){
      const point=i=>[.185*Math.sin(i*TAU/7),.032,end+.264*Math.cos(i*TAU/7)];
      for(let i=0;i<7;i++)m.tri([0,.061,end],point(i),point(i+1),0xd2efed);
      m.cyl(0,.635,.605,.073,.189,0x827562,5,.073,ENAMEL,false)
    }
  }
  m.at(X,Y,Z);
  m.cyl(0,1.613,0,.11,2.252,0xc7e4e8,7,.032)
}

export function library(m,b,w,lod){
  librarySouth(m,b,w,lod);
  libraryWest(m,b,w,lod);
  // The original reading rooms are low. The progressively taller rear
  // stacks follow separate plateaus in the campus 3DEP roof returns.
  m.at();
  const block=(l,r,a,z,base,h,col=travertine)=>{
    const x=(l+r)/2,d=(a+z)/2;
    m.box(x,(h+base)*.5-.041,d,r-l,h-base+.082,z-a,col,CIVIC_STONE);
    m.box(x,h+.039,d,r-l+.227,.139,z-a+.226,0xbab8ad,ENAMEL)
  };
  for(const volume of upperVolumes)block(...volume);
  if(lod<2){
    m.at(137.41,0,182.418,PI/2);
    for(let j=-7;j<=7;j++)m.panel(j*2.778,24.76,.026,.792,1.51,0xc6c6c1,IRON_SASH,2,3);
    m.at(145.33,0,181.709,PI/2);
    for(let j=-2;j<=2;j++)m.panel(j*4.968,31.061,.035,2.116,2.328,0xe0ded4,IRON_SASH,3,3);
    m.at(158.16,0,199.216,PI/2);
    for(const y of [28.643,33.113]){
      m.panel(-1.421,y,.043,26.581,1.649,0x85898a,IRON_SASH,22,2)
    }
  }
  m.at();
  fountain(m,lod)
}
