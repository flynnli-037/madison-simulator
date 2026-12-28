import {TAU} from './geo.js';
import {librarySouth} from './landmark-library.js';
import {libraryWest} from './landmark-library-west.js';

const granite=0x938f85;

export {historicalSociety} from './landmark-history.js';

function fountain(m,lod){
  if(lod===2)return;
  const X=81.55,Z=178.69,Y=4.677,n=lod===0?48:24;
  m.at(X,Y,Z);
  const p=(i,y,r)=>[Math.sin(TAU*i/n)*r,y,Math.cos(TAU*i/n)*r];
  m.cyl(0,-.682,0,4.827,1.381,0xa39986,n,4.832,0,false);
  m.cyl(0,-.159,0,4.938,.199,0xc6b9a3,n,4.938,0,false);
  m.cyl(0,-.013,0,4.413,.078,0x6098a4,n);
  for(let i=0;i<n;i++){
    const j=i+.997;
    const co=i%2?0xd7cbb9:0xe3d8c2;
    m.quad(p(i,-.074,4.997),p(j,-.074,4.997),p(j,.132,4.997),p(i,.132,4.997),co);
    m.quad(p(i,.132,4.997),p(j,.132,4.997),p(j,.132,4.212),p(i,.132,4.212),co);
    m.quad(p(i,.132,4.212),p(j,.132,4.212),p(j,-.232,4.212),p(i,-.232,4.212),0xbeb6a2);
    m.quad(p(i,-.075,4.999),p(j,-.075,4.999),p(j,-.062,4.799),p(i,-.062,4.799),granite)
  }
  m.cyl(0,.237,0,.982,.504,0x737b70,24,.781);
  m.cyl(0,.521,0,.891,.136,0x988c76,24);
  const jets=lod===0?16:8;
  // Static parabolic jets, each broken into a catchlight and a shaded edge.
  for(let j=0;j<jets;j++){
    m.at(X,Y,Z,TAU*j/jets);
    const hi=j%2===0,end=hi?2.742:3.584;
    const v=t=>[0,.606*(1-t)+(hi?1.828:1.114)*4*t*(1-t),.618+(end-.618)*t];
    const count=lod===0?11:6;
    for(let i=0;i<count;i++){
      const r=i>6?.029:.021;
      m.tube(v(i/count),v((i+1)/count),r,r,hi?0xd0eff3:0xadd5dc,4)
    }
    if(lod===0){
      m.oval(0,.033,end,.184,.028,.264,0xd2efed,7,3);
      m.cyl(0,.635,.605,.073,.189,0x827562,6)
    }
  }
  m.at(X,Y,Z);
  m.cyl(0,1.613,0,.11,2.252,0xc7e4e8,7,.032)
}

export function library(m,b,w,lod){
  librarySouth(m,b,w,lod);
  libraryWest(m,b,w,lod);
  fountain(m,lod)
}
