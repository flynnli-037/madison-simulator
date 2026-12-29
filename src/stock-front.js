// Stock Pavilion's north entrance. The applied white "timbers" are concrete.
// NPS nomination 85001504 section 7 and photo 1. The recessed transom, quoin
// sizes and number of treads follow the 2025 Linden Drive street views.
import {capitals,ENAMEL,PAINTED_SASH,PAVING,STAIR,COLUMN,BRONZE,GLASS} from './landmark-surfaces.js';
import {leafDoor} from './landmark-kit.js';
import {stock,stairs} from './stock-steps.js';

export const trim=0xede9da,stone=0xcebfa8;
const paint=0xf4f2e6,shade=0xb7aa92,metal=0x3f3933;

// Applied beams in the plane of an elevation. A reversed slope changes
// neither the outward normal nor the width of the member.
export function beam(m,x,y,X,Y,z,w=.15,color=trim){
  const k=w*.5/Math.hypot(X-x,Y-y),dx=(y-Y)*k,dy=(X-x)*k;
  m.quad([x-dx,y-dy,z],[X-dx,Y-dy,z],[X+dx,Y+dy,z],[x+dx,y+dy,z],color,COLUMN)
}

export function sash(m,x,y,z,w,h,n,lod){
  if(lod!==2)m.panel(x,y,z,w+.18,h+.17,paint,COLUMN);
  m.panel(x,y,z+.018,w,h,0xd6d9d5,PAINTED_SASH,n*2,h>1.85?6:4);
  if(lod)return;
  for(let i=1;i<n;i++)m.panel(x-w*.5+i*w/n,y,z+.042,.078,h+.046,paint,COLUMN);
  if(h>1.85)m.panel(x,y+.215*h,z+.052,w,.078,paint,COLUMN)
}

// Segmental arch over a rectangular lintel. The vertical joints continue
// down into the transom or the banks of windows in the main hall.
export function segment(m,x,y,z,r,h,w,lod){
  const n=lod?6:18;
  const point=(i,d)=>[x+r*(i*2/n-1),y+h*(1-(i*2/n-1)**2)+d,z];
  for(let i=0;i<n;i++){
    const a=point(i,0),b=point(i+1,0);
    m.quad(a,b,point(i+1,w),point(i,w),stone,COLUMN);
    if(lod)continue;
    m.quad(a,[a[0],a[1],z-.175],[b[0],b[1],z-.175],b,shade,COLUMN);
    beam(m,a[0],a[1]+w,b[0],b[1]+w,z+.031,.076,trim)
  }
}

function transom(m,lod){
  m.panel(0,2.274,.059,5.4,3.954,lod===2?0x473529:stone,COLUMN);
  if(lod===2)return;
  leafDoor(m,0,stairs.top,.087,5.102,2.534,4,0x50311e);
  const arch=(x,y,z)=>[x,y+.85*(1-(x/2.65)**2),z];
  for(let i=0;i<8;i++){
    const x=-2.62+i*.655,X=x+.655;
    m.quad([x,2.94,.13],[X,2.94,.13],arch(X,3.414,.13),arch(x,3.414,.13),0x767b7b,GLASS);
    if(i&&!lod){
      const y=arch(x,3.414,0)[1];
      m.panel(x,(y+2.9)/2,.214,i%2?.087:.181,y-2.9,trim,COLUMN)
    }
  }
  // Quoined surround over the four doors. The two sides carry the spring
  // of the arch, which stops short of the deep central inscription tablet.
  for(const s of [-1,1]){
    const x=s*2.945;
    if(lod)m.panel(x,2.397,.27,.628,4.131,stone,COLUMN);
    else{
      m.box(x,2.434,.173,.63,4.216,.38,shade,COLUMN);
      for(let i=0;i<9;i++)m.box(x+s*(i%2)*.066,.566+i*.471,.263,.656+(i%2)*.129,.458,.241,stone,COLUMN);
      m.box(x,.584,.248,.874,.509,.495,shade,COLUMN);
      m.box(x,4.459,.242,.924,.18,.506,trim,COLUMN);
      m.box(1.307*s,1.642,.275,.187,2.662,.193,stone,COLUMN)
    }
  }
  segment(m,0,3.4,.401,2.65,.854,.318,lod);
  m.panel(0,2.91,.282,5.36,.162,stone,COLUMN);
  if(!lod){
    m.box(0,4.681,.211,6.963,.14,.436,trim,COLUMN);
    m.box(0,5.006,.31,3.98,.79,.397,stone,COLUMN);
    m.panel(0,5.012,.513,3.725,.589,0xbdae99,COLUMN);
    capitals(m,'STOCK PAVILION',0,5.007,.532,3.468,.263,0x44382b)
  }
}

function bay(m,lod){
  const x=1.907,X=2.417,z=.883,Z=.218,a=5.978,b=8.671;
  m.panel(0,(a+b)*.5,z,2*x,b-a,trim,COLUMN);
  sash(m,0,7.361,z+.026,3.549,2.265,4,lod);
  for(const s of [-1,1]){
    const l=s<0?-X:x,r=s<0?-x:X,L=s<0?Z:z,R=s<0?z:Z;
    m.quad([l,a,L],[r,a,R],[r,b,R],[l,b,L],paint,COLUMN);
    m.quad([l,6.239,L+.017],[r,6.239,R+.017],[r,8.493,R+.017],[l,8.493,L+.017],
      0xe2e1db,PAINTED_SASH,2,6);
    m.tri([l,a,L],[r,a,R],[x*s,a,Z],shade);
    if(!lod){
      m.box(x*s,7.298,z,.133,2.619,.144,trim,COLUMN);
      for(const u of [1.426,2.491,3.634])beam(m,u*s,4.952,u*s,8.935,.274);
      beam(m,s*2.179,5.981,s*2.846,5.344,.369,.126)
    }
  }
  m.quad([-x,a,Z],[x,a,Z],[x,a,z],[-x,a,z],shade);
  if(!lod){
    m.box(0,5.956,.534,4.237,.185,.933,trim,COLUMN);
    m.box(0,b,.512,4.504,.192,1.057,trim,COLUMN);
    for(const u of [-1.066,0,1.066])m.box(u,5.692,.36,.176,.537,.559,stone,COLUMN)
  }
}

function handrail(m,x){
  const {edge,top,rise,run,steps}=stairs;
  const last=edge-run*(steps-.5),low=top-(steps-1)*rise;
  const foot=edge-.5*run;
  for(const [a,y] of [[foot,low],[foot-3*run,low+3*rise],[last,top],[1.31,top]]){
    m.tube([x,y-.03,a],[x,y+.95,a],.024,.024,metal,6,ENAMEL);
    m.box(x,y+.039,a,.097,.078,.1,0x6a5944,BRONZE)
  }
  for(const h of [.475,.943]){
    m.tube([x,low+h,foot],[x,top+h,last],.028,.028,metal,6,ENAMEL);
    m.tube([x,top+h,last],[x,top+h,1.31],.028,.028,metal,6,ENAMEL)
  }
}

function approach(m,w,lod){
  const {centre,edge,top,steps,run,rise,rail}=stairs;
  const landing=edge-steps*run;
  m.box(0,top-.517,landing*.5,rail*2+.054,1.034,landing+.015,stone,STAIR,1.694,true);
  if(lod){
    m.quad([-rail,top-rise*steps,edge],[rail,top-rise*steps,edge],[rail,top,landing],[-rail,top,landing],stone);
    return
  }
  for(let i=0;i<steps;i++){
    const y=top-i*rise,z=landing+(i+.5)*run;
    m.box(0,y-.498,z,rail*2,.951,run+.014,shade,STAIR,1.694,true);
    m.box(0,y-.031,z+.022,rail*2,.062,run+.04,stone,STAIR,1.694)
  }
  for(const s of [-1,1]){
    const x=s*rail;
    m.box(x,top-.342,landing*.5,.356,1.012,landing+.04,shade,COLUMN,0,true);
    const l=x-.178,r=x+.178,y=top+.159,Y=y-.887;
    m.quad([l,Y,edge],[r,Y,edge],[r,y,landing],[l,y,landing],stone,COLUMN);
    m.panel(x,Y-.404,edge,.356,.808,shade,COLUMN);
    for(const u of [l,r]){
      const a=u===l?landing:edge,b=u===l?edge:landing;
      m.quad([u,-1.27,a],[u,-1.27,b],[u,b===edge?Y:y,b],[u,a===edge?Y:y,a],shade,COLUMN)
    }
    handrail(m,x-s*.23)
  }
  handrail(m,0);
  // The generic route is 2.3 m wide. Broaden it to match the stair between
  // the lower nosing and the public sidewalk, following the surveyed grade.
  const point=(u,v)=>[u,w.altitude(stock.x+centre-u,stock.z-v)-stock.y+.031,v];
  const width=rail+.184;
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=width*(i*.5-1),X=x+.5*width,z=edge+j*.974;
    m.quad(point(x,z+.974),point(X,z+.974),point(X,z),point(x,z),stone,PAVING)
  }
}

export function stockFront(m,w,lod){
  m.at(stock.x+stairs.centre,stock.y,stock.z,Math.PI);
  if(lod===2){
    m.panel(0,7.29,.393,4.01,2.274,0x666d67)
  }else bay(m,lod);
  transom(m,lod);
  if(lod!==2)approach(m,w,lod)
}
