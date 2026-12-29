/** Two buildings on Regent Street at Randall Avenue: the dark brick
 * restaurant at 1403 and Regent Mart. The elevations are drawn by hand from
 * the photographs that are listed in tests/street-references.md. Local x runs
 * from left to right as seen from outside the wall. */
import {shade} from './mesh.js';
import {address,entrance,lettering} from './street-kit.js';
import {belt,blade,face,glazing,recess} from './landmark-corridor-kit.js';
import {CUT_STONE,ENAMEL,GLASS_BLOCK,IRON_SASH,SIDING,STREET_BRICK} from './landmark-surfaces.js';
import {cabinet,leaf,wall} from './street-regent.js';

const ink=0x25272a,steel=0xaeb1b0,white=0xe9e8e1;

/** 1403 Regent Street: black brick over a red base, a wall of glass block, a
 * flat canopy, and a barrel vault behind the parapet. */
const blackBrick=[STREET_BRICK,0x4a4644],mauve=[STREET_BRICK,0x77717a],soot=[STREET_BRICK,0x454347];
const red=0xb1302a,bowl=0xe2a13a;
const base=1.05,porch=1.1,front=4.72;
function redBase(m,l,r,foot,d=0){face(m,l,r,foot,base,red,STREET_BRICK,d+.015)}
function chopsticksFront(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,back=near?-porch:0,l=1.1,r=5.8,g=level(7.6);
  face(m,0,l,foot,top,blackBrick[1],STREET_BRICK);
  redBase(m,0,l,foot);
  // Three lights of glass block between dark steel posts.
  face(m,l,r,foot,base,red,STREET_BRICK);
  face(m,l,r,3.86,top,blackBrick[1],STREET_BRICK);
  const w=(r-l)/3;
  for(let i=0;i<3;i++)
    glazing(m,l+w*i,l+w*(i+1),base,3.86,near?-.08:0,m.buildingLod===2?2:7,m.buildingLod===2?3:13,0xc9cfbf,GLASS_BLOCK);
  if(near)recess(m,l,r,base,3.86,.08,ink,ENAMEL);
  if(m.buildingLod<2)for(let i=0;i<4;i++)blade(m,l+w*i,.14,base,3.86,.05,ink,ENAMEL,-.08);
  if(near)cabinet(m,(l+r)/2+.35,1.62,.62,.62,white,ink,.06);
  // The porch: a door under the sign, with a long low window on each side.
  if(near)m.quad([r,foot,0],[r,foot,back],[r,3.95,back],[r,3.95,0],shade(blackBrick[1],.8),STREET_BRICK,.4,1.4);
  const at=back+.012,door=[7.15,8.15];
  face(m,r,L,foot,near?3.95:top,blackBrick[1],STREET_BRICK,back);
  for(const [a,b] of [[r,door[0]],[door[1],L]])redBase(m,a,b,foot,back);
  leaf(m,...door,g,g+2.15,at+.01,ink,.3);
  entrance(m,'Chopsticks',(door[0]+door[1])/2,g,back);
  if(near){
    face(m,r,L,3.95,top,blackBrick[1],STREET_BRICK);
    m.quad([r,g-.03,0],[L,g-.03,0],[L,g-.03,back],[r,g-.03,back],0x9b968d,CUT_STONE,1.4,.4)
  }
  if(m.buildingLod===2)return;
  for(const [a,b] of [[r+.12,7],[8.3,9.6]])glazing(m,a,b,1.95,2.5,at,2,1,0x8f9998);
  m.panel(7.7,3.18,back+.05,1.75,.85,0xb9bab6,ENAMEL);m.panel(7.7,3.18,back+.07,1.63,.73,white,ENAMEL);
  chopsticks(m,7.18,3.18,back+.085,.62);
  lettering(m,'Chopsticks',7.96,3.22,back+.085,1.02,.17,ink);
  m.panel(9.45,1.55,at+.01,.72,.32,0x7a2430,ENAMEL);
  if(near)address(m,'1403',9.45,1.55,at+.025,.2,white)
}
/** The red panel with a bowl and its flames. */
function chopsticks(m,x,y,z,h){
  const w=h*.72;
  m.panel(x,y,z,w,h,red,ENAMEL);
  m.panel(x,y-h*.24,z+.008,w*.62,h*.16,0xe9d9b0,ENAMEL);
  for(const [u,k] of [[-.18,.3],[0,.5],[.18,.36]])
    m.tri([x+w*(u-.13),y-h*.14,z+.008],[x+w*(u+.13),y-h*.14,z+.008],[x+w*u,y+h*(k-.14),z+.008],bowl)
}
/** The short wall that turns the corner. Its street end is the open porch. */
function chopsticksSide(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,l=near?porch:0;
  face(m,l,L,foot,near?3.95:top,blackBrick[1],STREET_BRICK);
  if(near)face(m,0,L,3.95,top,blackBrick[1],STREET_BRICK);
  redBase(m,l,L,foot);
  if(m.buildingLod===2)return;
  cabinet(m,2.1,2.75,1.15,1.75,white,0xb9bab6,.1);
  chopsticks(m,1.95,2.75,.125,1.3)
}
/** The Jefferson Street side: brick at the corner, then painted masonry. */
function chopsticksLong(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,k=L-3.6;
  const tall=x=>[{l:x-.62,r:x-.12,y:1.15,h:3,c:1,n:2,trim:near?ink:undefined},{l:x+.12,r:x+.62,y:1.15,h:3,c:1,n:2,trim:near?ink:undefined}];
  wall(m,0,k,foot,top,mauve,[4.2,9.2,14,k-2.4].flatMap(tall));
  wall(m,k,L,foot,top,blackBrick,[{l:k+1.05,r:k+1.75,y:1.6,h:2.55},{l:k+2.15,r:k+2.6,y:1.6,h:2.55}]);
  redBase(m,k,L,foot)
}
function chopsticksYard(m,e,top,level,foot){
  const L=e.len;
  face(m,0,L,foot,top,soot[1],STREET_BRICK);
  if(m.buildingLod===2)return;
  cabinet(m,1.9,2.5,1.7,1.05,white,0xb9bab6,.05);
  m.panel(1.9,2.86,.07,1.56,.2,red,ENAMEL);
  lettering(m,'No parking',1.9,2.46,.07,1.4,.24,red)
}
function chopsticksRoof(m,b,plan,lod){
  const e=plan.walls.find(e=>e.index===3&&!e.ring),L=e.len;
  m.at(e.x,b[3],e.z,e.angle);
  // The brick parapet around the front block.
  const lo=b[4]-.3,deep=4.5;
  m.box(L/2,(lo+front)/2,-.14,L+.02,front-lo,.3,blackBrick[1],STREET_BRICK,3);
  m.box(.14,(lo+front)/2,-deep/2,.3,front-lo,deep,blackBrick[1],STREET_BRICK,3);
  m.box(L-.14,(lo+front)/2,-1.8,.3,front-lo,3.4,blackBrick[1],STREET_BRICK,3);
  m.box(L/2,front+.03,-.14,L+.12,.07,.4,ink,ENAMEL);
  // The vault runs along the front. Its curved ends are the olive gables.
  const x0=.25,x1=5.4,near=2.5,far=7.4,c=(near+far)/2,R=(far-near)/2,spring=4.5,rise=1.7,n=lod?6:12;
  const P=(t,x)=>[x,spring+Math.sin(t)*rise,-c+Math.cos(t)*R];
  for(let i=0;i<n;i++){
    const a=Math.PI*i/n,t=Math.PI*(i+1)/n;
    m.quad(P(a,x0),P(a,x1),P(t,x1),P(t,x0),0xdfe0da,ENAMEL);
    m.tri([x0+.1,spring,-c],P(a,x0+.1),P(t,x0+.1),0x8b8a72);
    m.tri([x1-.1,spring,-c],P(t,x1-.1),P(a,x1-.1),0x8b8a72)
  }
  for(const z of [-near,-far])m.box((x0+x1)/2,spring-.12,z,x1-x0,.36,.08,0xcfcfc8,ENAMEL);
  // The canopy reaches past the open corner to a post.
  m.box((L+.35)/2,4.08,-.05,L+1.15,.27,2.1,0x5d5852,ENAMEL);
  if(lod<2)m.box(L-.12,1.9,.62,.14,4.1,.14,ink,ENAMEL)
}
const chopsticksSpec={
  zones:[[{h:4.28,wall:soot}],...[[blackBrick,chopsticksFront],[blackBrick,chopsticksSide],[mauve,chopsticksLong],[soot,chopsticksYard]]
    .map(([skin,draw])=>[{h:4.28,wall:skin,draw}])],
  pick:e=>({3:1,2:2,4:3,1:4})[e.index]??0,
  crown:{type:'coping',h:.12,d:.05,tint:ink},roof:0x8b8984,extra:chopsticksRoof
};

/** Regent Mart: a stone front under a brown shingle roof. A wide gable over
 * the doors carries the sign. */
const rubble=[CUT_STONE,0x7f6d5b],tan=[STREET_BRICK,0xc9b189],brown=0x3a2f2a,shingle=0x5b4a42;
const eave=3.2,ridge=5.72,half=8.2;
const peak=6.8,reach=5.6,crest=5.55;
function martFront(m,e,top,level,foot){
  const L=e.len,near=!m.buildingLod,g=level(6.1),sill=g+.42,head=2.72;
  const pane=(l,r,c)=>({l,r,y:sill,h:head,c,n:1,d:.12,sash:IRON_SASH,glass:0xb5bdb8,sill:0xa79a87});
  wall(m,0,L,foot,top,rubble,[
    pane(3.4,5,2),
    {l:5.05,r:7.25,y:g,h:head,d:.12,draw(d){
      // Sliding doors in a pale frame.
      face(m,5.05,7.25,g,head,0xd9d8d2,ENAMEL,d);
      glazing(m,5.17,6.13,g+.1,g+2.05,d+.02,1,2,0xaab3b1);
      glazing(m,6.17,7.13,g+.1,g+2.05,d+.02,1,2,0xaab3b1);
      glazing(m,5.17,7.13,g+2.12,head-.08,d+.02,2,1,0xaab3b1);
      entrance(m,'Regent Mart',6.15,g,d)
    }},
    pane(7.3,11.1,4),pane(14.7,18.1,3)
  ]);
  if(m.buildingLod===2)return;
  // Ice boxes stand against the stone on both sides of the windows.
  for(const [x,w] of [[1.9,1.5],[12.6,1.5]]){
    const y=level(x)+.02;
    m.box(x,y+.92,.42,w,1.84,.72,0xe3e6e8,ENAMEL);
    m.panel(x,y+1.52,.79,w-.16,.44,0x3f86bd,ENAMEL);
    if(near)m.panel(x,y+.68,.79,w-.16,1.05,0xb8c4ca,IRON_SASH,2,1)
  }
  // Fascia and soffit under the eave.
  belt(m,-.05,L+.05,top-.28,top+.02,.55,brown,ENAMEL)
}
/** The end wall is a tan gable that stands a little above the roof. */
function martEnd(m,e,top,level,foot){
  face(m,0,e.len,foot,top,tan[1],STREET_BRICK);
}
/** The west end: dark boards between stone piers, below a dark gable. */
function martWest(m,e,top,level,foot){
  const L=e.len;
  face(m,0,L,foot,top,0x3b3a36,SIDING);
  if(m.buildingLod===2)return;
  for(const x of [.4,L*.36,L*.68,L-.4])m.box(x,(foot+top)/2,.06,.8,top-foot,.2,rubble[1],CUT_STONE,3)
}
function martRoof(m,b,plan,lod){
  const e=plan.walls.find(e=>e.index===3&&!e.ring),L=e.len,D=plan.walls.find(e=>e.index===2&&!e.ring).len;
  m.at(e.x,b[3],e.z,e.angle);
  const o=.55,left=.3,right=L+.35,k=(ridge-eave)/half,low=eave-k*o,t=.16;
  const back=D+o,behind=ridge-(ridge-eave)/(D-half)*(back-half);
  const slope=(z,y,Z,Y,s)=>s>0?m.quad([left,y,z],[right,y,z],[right,Y,Z],[left,Y,Z],shingle,13,(right-left)/3,3)
    :m.quad([right,y,z],[left,y,z],[left,Y,Z],[right,Y,Z],shingle,13,(right-left)/3,3);
  slope(o,low+t,-half,ridge+t,1);slope(-back,behind+t,-half,ridge+t,-1);
  face(m,left,right,low-.06,low+t,brown,ENAMEL,o);
  // The rake and the dark boards of the west gable.
  const x=right;
  m.quad([x,low-.06,o],[x,ridge-.1,-half],[x,ridge+t,-half],[x,low+t,o],brown,ENAMEL);
  m.quad([x,ridge-.1,-half],[x,behind-.06,-back],[x,behind+t,-back],[x,ridge+t,-half],brown,ENAMEL);
  m.tri([L+.03,eave-.02,0],[L+.03,eave-.02,-D],[L+.03,ridge,-half],0x34332f,SIDING,D/3,1);
  // The tan wall closes the other end, with a stone pier on the street.
  const cap=.32;
  for(const [u,s] of [[-.02,-1],[left,1]]){
    const f=[u,eave-.1,0],r=[u,eave-.1,-D],F=[u,eave+cap,0],R=[u,eave+cap,-D],P=[u,ridge+cap,-half];
    if(s<0){m.quad(r,f,F,R,tan[1],STREET_BRICK,D/3,.15);m.tri(R,F,P,tan[1],STREET_BRICK,D/3,.8)}
    else{m.quad(f,r,R,F,tan[1],STREET_BRICK,D/3,.15);m.tri(F,R,P,tan[1],STREET_BRICK,D/3,.8)}
  }
  m.quad([-.05,eave+cap,0],[left+.03,eave+cap,0],[left+.03,ridge+cap,-half],[-.05,ridge+cap,-half],0xb5aa96,CUT_STONE,.1,2.8);
  m.quad([left+.03,eave+cap,-D],[-.05,eave+cap,-D],[-.05,ridge+cap,-half],[left+.03,ridge+cap,-half],0xb5aa96,CUT_STONE,.1,2.8);
  m.box(.13,(eave+cap)/2-.4,.05,.62,eave+cap+.8,.3,shade(rubble[1],1.12),CUT_STONE,3);
  // The sign gable, flush with the eave, runs back into the main roof.
  const a=peak-reach,c=peak+reach,y0=low+.02,z=o+.02,into=-(crest-eave)/k,z0=o-.02;
  m.tri([a+.35,y0+.12,z],[c-.35,y0+.12,z],[peak,crest-.12,z],0xcdc0a5,ENAMEL);
  m.quad([a,y0+t,z0],[peak,crest+t,z0],[peak,crest+t,into],[a,y0+t,z0],shingle,13,2,2);
  m.quad([peak,crest+t,z0],[c,y0+t,z0],[c,y0+t,z0],[peak,crest+t,into],shingle,13,2,2);
  const rake=(p,q)=>m.quad([p[0],p[1]-.16,z+.05],[q[0],q[1]-.16,z+.05],[q[0],q[1]+t,z+.05],[p[0],p[1]+t,z+.05],brown,ENAMEL);
  rake([a,y0],[peak,crest]);rake([peak,crest],[c,y0]);
  if(lod===2)return;
  m.box(peak+.15,4.18,z+.1,3.1,.92,.2,0x33201f,ENAMEL);
  m.panel(peak+.15,4.18,z+.212,2.96,.78,0xb3262b,ENAMEL);
  lettering(m,'Regent Mart',peak+.15,4.18,z+.225,2.7,.42,white);
  // A lamp beside the sign and the kitchen fan on the roof.
  m.cyl(peak-2.1,3.72,z+.3,.22,.3,white,lod?6:10,.08);
  m.box(13.4,5.62,-half+1.1,.75,.5,.75,steel,ENAMEL);
  m.oval(13.4,6,-half+1.1,.55,.34,.55,0xc3c6c4,lod?7:12,lod?3:5)
}
const mart={
  eave,covered:true,crown:{type:'none'},extra:martRoof,
  zones:[[{h:eave,wall:tan}],...[[rubble,martFront],[tan,martEnd],[[SIDING,0x3b3a36],martWest]].map(([skin,draw])=>[{h:eave,wall:skin,draw}])],
  pick:e=>({3:1,0:2,2:3})[e.index]??0
};

export const regentCorner=new Map([
  [392534758,chopsticksSpec],
  [212096876,mart]
]);
