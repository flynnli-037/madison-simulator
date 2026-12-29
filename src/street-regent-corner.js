/** The dark brick restaurant at 1403 Regent Street. The elevations are drawn
 * by hand from the photographs that are listed in tests/street-references.md.
 * Local x runs from left to right as seen from outside the wall. */
import {shade} from './mesh.js';
import {address,entrance,lettering} from './street-kit.js';
import {blade,face,glazing,recess} from './landmark-corridor-kit.js';
import {CUT_STONE,ENAMEL,GLASS_BLOCK,STREET_BRICK} from './landmark-surfaces.js';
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

export const regentCorner=new Map([
  [392534758,chopsticksSpec]
]);
