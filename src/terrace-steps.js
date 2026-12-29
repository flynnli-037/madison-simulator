// Cast stone steps and the pair of round handrails visible behind Well Red.
// https://www.alumnipark.com/wp-content/uploads/well-red-hero-1631-1024.jpg
import {litter} from './terrace-botany-stone.js';
import {random} from './geo.js';
import {stair,tread,grip} from './alumni-steps.js';

const {x,z,angle,left,right,first,run,rise,count,start,end,bottom,top}=stair;
const stone=0xf2ebf9,edge=0xe6d7ba,silver=0xe2e4e3;

// The horizontal slabs have chamfered nosings and narrow joints.
// Wrap the ends into the sloping planting beds on both sides.
function slab(m,u,a,y,cap){
  const p=(r,v)=>[r,y,v],width=(right-left)/3;
  for(let j=0;j<3;j++){
    const l=left+j*width,r=l+width;
    m.quad(p(u,r),p(a,r),p(a,l),p(u,l),stone,5,a-u,width,u,r);
    if(j)m.quad([u,y+.001,l+.004],[a,y+.001,l+.004],[a,y+.001,l-.004],[u,y+.001,l-.004],0x9c958b)
  }
  if(cap){
    const b=u-.012;
    m.quad([b,y-rise,left],[b,y-rise,right],[b,y-.012,right],[b,y-.012,left],0xeae0eb,5,right-left,rise,b,0);
    m.quad([b,y-.012,left],[b,y-.012,right],p(u,right),p(u,left),edge);
    for(let j=1;j<3;j++){
      const v=left+j*width;
      m.quad([b-.001,y-rise,v-.004],[b-.001,y-rise,v+.004],[b-.001,y-.012,v+.004],[b-.001,y-.012,v-.004],0x958775)
    }
    u=b
  }
  for(const v of [left,right]){
    const b=v===left?a:u,d=u+a-b;
    m.quad([b,y-.5,v],[d,y-.5,v],p(d,v),p(b,v),0xc9c6d2,5,a-u,.5,u,y)
  }
}

function apron(m,u,a){
  const p=(r,v)=>[r,tread(r,v),v];
  for(const [l,r] of [[left,-.4],[-.4,right]])
    m.quad(p(a,r),p(a,l),p(u,l),p(u,r),stone,5,r-l,a-u,r,u);
  // Return the exposed edges into the survey at either end.
  for(const [l,r] of [[left,-.4],[-.4,right]]){
    const b=u===start?u:a,c=u===start?l:r,d=l+r-c;
    m.quad([b,1,c],[b,1,d],p(b,d),p(b,c),stone,5,r-l,.35,r,u)
  }
  for(const v of [left,right]){
    const b=v===left?a:u,d=u+a-b;
    m.quad([b,1,v],[d,1,v],p(d,v),p(b,v),0xc9c6d2,5,a-u,.53,u,0)
  }
}

function handrail(m,v){
  const offset=m.col.length,b=first+(count-1)*run;
  for(const [u,r] of [[bottom,b],[b,top]]){
    m.tube([u,grip(u),v],[r,grip(r),v],.024,.024,silver,10)
  }
  for(const u of [bottom,first+.14,first+3*run+.14,top]){
    const y=tread(u,v),h=grip(u);
    m.cyl(u,y+.008,v,.068,.018,0x888d8c,12,.063);
    m.cyl(u,y+.019,v,.06,.009,silver,12,.047);
    m.tube([u,y+.02,v],[u,h,v],.022,.022,silver,9);
  }
  for(const u of [bottom,b,top])m.oval(u,grip(u),v,.024,.024,.024,silver,9,4);
  // Brushed tube picks up a bright sky band and a darker bank below.
  for(let i=offset;i<m.col.length;i+=3){
    const k=.91+.22*m.ns[i+1]+.26*m.ns[i]**8;
    m.col[i]*=k;m.col[i+1]*=k;m.col[i+2]*=k
  }
}

export function alumniSteps(m){
  m.at(x,0,z,angle);
  apron(m,start,.25);
  slab(m,.25,first,stair.low,false);
  const r=random(565476595);
  for(let i=0;i<count;i++){
    const u=first+i*run,y=stair.low+(i+1)*rise;
    slab(m,u+.012,i+1===count?top:u+run,y,true);
    // The terrain leaves sit under this flight. Catch a few in the
    // corners, with most of the traffic lane swept clear.
    for(const v of stair.rails)if(r()<.82){
      litter(m,u+.297,y+.003,v+(r()-.5)*.251,.04+.021*r(),r);
      if(r()<.43)litter(m,u+.254,y+.003,v*.783,.033+.016*r(),r)
    }
  }
  apron(m,top,end);
  for(const v of stair.rails)handrail(m,v);
  m.at()
}
