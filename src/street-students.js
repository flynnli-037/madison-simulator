/** Student apartment buildings near campus, each after open street photographs
 * listed in tests/street-references.md. Outlines are the surveyed ones. Where
 * one outline holds blocks of clearly different heights, `masses` splits it.
 * The heights of the lower blocks come from counting floors. */
import {shade} from './mesh.js';
import {ENAMEL,CUT_STONE,PAINTED_SASH,IRON_SASH,STREET_BRICK,PANELS,PICKETS,LOUVRES,SIDING} from './landmark-surfaces.js';
import {offset,course,lettering,part} from './street-kit.js';

const B=STREET_BRICK,P=PANELS,S=CUT_STONE,W=PAINTED_SASH,I=IRON_SASH;
const bay=(p,w,h=1.55,y=.86,o)=>({p,w,h,y,...o});
const blank=p=>({p});
/** Glass that runs through every floor, pane against pane. */
const curtain=(p,w,o)=>bay(p,w,3.6,.1,{c:2,r:2,tight:true,depth:.04,blind:false,...o});
/** A balcony cut into the wall, with a railing on the wall line. */
const loggia=(p,w,juliet,o)=>bay(p,w,2.5,.12,{c:2,depth:1.2,glass:0x535b60,blind:false,juliet,...o});
const wallOf=(plan,i)=>plan.walls.find(e=>e.index===i&&!e.ring);
/** Corner i of the surveyed outline. */
const corner=b=>i=>[b[6][0][2*i],b[6][0][2*i+1]];
const span=(from,to)=>Array.from({length:to-from+1},(_,i)=>from+i);
/** A straight bar in the plane of a wall, with its four edges. */
function bar(m,[ax,ay],[bx,by],w,z0,z1,tint){
  const len=Math.hypot(bx-ax,by-ay),nx=-(by-ay)/len*w/2,ny=(bx-ax)/len*w/2;
  const p=[[ax-nx,ay-ny],[bx-nx,by-ny],[bx+nx,by+ny],[ax+nx,ay+ny]];
  m.quad(...p.map(([x,y])=>[x,y,z1]),tint,ENAMEL);
  if(m.buildingLod<2)p.forEach(([x,y],i)=>{
    const [X,Y]=p[(i+1)%4];
    m.quad([x,y,z0],[X,Y,z0],[X,Y,z1],[x,y,z1],shade(tint,.7),ENAMEL)
  })
}

/* ---- X01 ----------------------------------------------------------------
 * Tan masonry with a glass corner on Brooks Street, and a five-floor block
 * over the lobby on University Avenue that carries the blue X. */
const sand=0xc8a878,sky=0x86b0dc,chrome=0xd6dadb;
const x01Glass=(o)=>curtain(2.9,2.9,{strip:[P,0x9fb4c4],sash:W,glass:sky,...o});
const x01Strip=curtain(4.2,2.5,{strip:[P,0x9fb4c4],sash:W,glass:sky});
const x01Window=p=>bay(p,1.35,2.15,.62,{c:2,r:2,sash:W,glass:sky,blind:false});
const x01Balcony=p=>loggia(p,2.5,chrome);
const x01Wall=(...bays)=>[{h:5.2,n:1,wall:[B,sand],bays:[bay(5.2,1.5,2.4,.9,{c:2,glass:0x59656c})]},{n:7,wall:[B,sand],margin:.4,bays}];
const x01={
  masses:b=>{
    const c=corner(b),x=c(36)[0]+2.4,main=span(4,36).map(c);
    return [
      [[...main,[x,c(36)[1]],[x,c(4)[1]]].flat(),b[4],x01Main],
      [[...span(0,4).map(c),[x,c(4)[1]],[x,c(36)[1]],c(36),c(37)].flat(),20.7,x01Lobby]]
  }
};
const x01Main={
  split:e=>e.index===2?[part(e,0,e.len-8.4,1),part(e,e.len-8.4,e.len,4)]:null,
  pick:e=>e.part??(e.index<2||e.index>32||e.index===30?4:e.index>2&&e.index<10?e.index===6?5:4:e.index===10?2:e.index===24?3:0),
  zones:[
    x01Wall(x01Window(3),x01Window(3),x01Balcony(4)),
    x01Wall(x01Window(3),x01Balcony(4.3),x01Strip,x01Window(3.6)),
    x01Wall(x01Window(3.2),x01Balcony(4.4),x01Window(3.2)),
    x01Wall(x01Window(3.2),x01Window(3.2),x01Strip,x01Balcony(4.3),x01Window(3.2)),
    [{h:5.2,n:1,wall:[P,0x565c5f],margin:.1,bays:[bay(2.9,2.6,4.2,.4,{c:2,r:2,glass:0x7c919d,blind:false})]},{n:7,wall:[P,chrome],margin:.05,bays:[x01Glass()]}],
    [{h:5.2,n:1,wall:[P,0x565c5f],bays:[bay(2.9,2.3,3.4,.4,{glass:0x454c50,blind:false})]},
      {n:7,wall:[P,chrome],margin:.05,bays:[x01Glass({balcony:{d:1.4,w:2.9,rail:'picket',tint:chrome,slab:0xb9bcba}})]}]],
  crown:{type:'coping',tint:0xb99c70},plant:sand,
  extra(m,b,plan,lod){
    // Three balconies look out over the roof of the lobby block.
    if(lod===2)return;
    const e=wallOf(plan,0);
    m.at(e.x,b[3],e.z,e.angle);
    for(const y of [20.9,24])m.box(e.len*.27,y,.65,3.4,.2,1.3,0xb9bcba,ENAMEL),
      m.panel(e.len*.27,y+.62,1.29,3.4,1.05,chrome,PICKETS,27,1)
  }
};
const x01Lobby={
  pick:e=>[1,2,3,4,5][e.index]??0,
  zones:[
    ...[[],[x01Balcony(4)],[],[x01Balcony(3.9),x01Window(3),x01Strip],[]].map((bays,i)=>[
      {h:5.2,n:1,wall:[B,sand],margin:.5,bays:[bay(3.4,2.9,3.9,.4,{c:2,r:2,glass:0x5f6c73,blind:false})]},
      {n:5,wall:[B,sand],margin:.35,...(i&&!bays.length?{}:{bays:bays.length?bays:[x01Window(4),x01Window(4)]})}]),
    [{wall:[B,sand]}]],
  crown:{type:'coping',tint:0xb99c70},roof:0xb9b2a4,plant:null,
  extra(m,b,plan,lod){
    // The gray canopy wraps the street sides only.
    for(const i of [0,1,2,3,4]){
      const e=wallOf(plan,i);
      m.at(e.x,b[3],e.z,e.angle);
      m.box(e.len/2,5.15,.6,e.len+(i===3?2.4:0),.42,1.2,0xa3a8a9,ENAMEL)
    }
    const e=wallOf(plan,4),x=e.len/2+.15,y=13.6;
    m.at(e.x,b[3],e.z,e.angle);
    bar(m,[x-1.15,y-1.5],[x+1.15,y+1.5],.95,.02,.42,0x1f86b8);
    bar(m,[x-1.15,y+1.5],[x+1.15,y-1.5],.95,.02,.44,0x1c78a8)
  }
};

export const students=[
  [360724943,x01],
];
