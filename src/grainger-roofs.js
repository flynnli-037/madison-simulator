// Grainger Hall before the 2025–27 work in the south courtyard.
// 2017 USGS Dane County building returns provide the eaves and ridges.
// https://usgs-lidar-public.s3.amazonaws.com/WI_DaneCo_2017/ept.json
// Compare Dane County's spring imagery, centered on 43.07271, -89.40157.
// https://dcimapapps.danecounty.gov/arcgisimg/rest/services/ColorOrtho3Inch2024Web/ImageServer
// https://dcimapapps.danecounty.gov/arcgisimg/rest/services/ColorOrtho3Inch2026Web/ImageServer
// https://wsbcommons.wisc.edu/spaces/23/business-badgers/businessbadgerblueprint
// Internal returns, dormers, pitches and vent dimensions are estimates.
// All heights here are metres above the building datum, not street level.
import {hipRoof} from './landmark-kit.js';
import {belt,face} from './landmark-corridor-kit.js';
import {CUT_STONE,ENAMEL,IRON_SASH,LOUVRES} from './landmark-surfaces.js';
import {SEAM_ROOF,TILE_ROOF} from './building-masonry.js';

export const eave=19.24,upper=23.78,north=14.91,link=9.39,brooks=9.69,south=14.15;
const clay=0xffb290,stone=0xe5d7bd,metal=0x776b5c,slate=0x655d52;

// Close the exposed ends of the taller floors at the internal setbacks.
// Perimeter wall vertices stay on the same walkable footprint at every LOD.
function returnWall(m,y,line,lo,hi){
  for(let i=2;i<line.length;i+=2){
    const dx=line[i-2]-line[i],dz=line[i-1]-line[i+1],a=Math.hypot(dx,dz);
    m.at(line[i],y,line[i+1],Math.atan2(dz,dx));
    if(a<2.2||hi-lo<3)face(m,0,a,lo,hi,stone,CUT_STONE);
    else m.panel(a/2,(lo+hi)/2,0,a,hi-lo,0xfff5eb,136,Math.round(a/3.1),Math.round((hi-lo)/3.8));
    if(!m.buildingLod)belt(m,0,a,hi-.23,hi+.03,.094,stone)
  }
}
function decks(m,b){
  const p=b[6][0],y=b[3],edge=(a,z=a)=>p.slice(2*a,2*z+2);
  const deck=(ring,h)=>m.at().flat([ring],y+h,slate,10,3.4);
  const wall=(line,lo,hi)=>returnWall(m,y,line,lo,hi);
  // Low strips on Brooks, and the link wrapped around the learning commons.
  deck(p,link);
  const nw=[-182,438.45,-174.72,438.55,-175.31,469.7];
  const sw=[-175.46,481.1,-176.04,510.64,-165.2,510.79];
  deck([...edge(81),...nw],brooks);
  deck([...edge(76,78),...sw],brooks);
  const west=[...edge(8),-157.5,474.5,...edge(73)];
  const corner=[...edge(76),...sw.slice(4),...sw.slice(2,4),...sw.slice(0,2),...edge(78)];
  const setback=[...edge(81),...nw.slice(4),...nw.slice(2,4),...nw.slice(0,2)];
  deck([...edge(0,7),...west,...edge(74,75),...corner,...edge(79,80),...setback],upper);
  wall(west,link,upper);wall(corner,brooks,upper);wall([...setback,...edge(0)],brooks,upper);
  const library=[...edge(16),-104.57,468.19,-146.76,466.82,...edge(9)];
  deck([...edge(10,15),...library],north);
  wall(library,link,north);
  const center=[...edge(72),-147.28,473.22,-99.76,473.91,-99.76,493.19,...edge(56,57),-128.7,493.2,...edge(60)];
  deck([...edge(61,71),...center],upper);
  wall(center.slice(0,10),link,upper);
  wall(center.slice(10),south,upper);
  // Two short radiused bays face the open courtyard off Johnson Street.
  deck([...edge(72,73),-157.5,477.32,-147.2,477.47],south);
  deck([...edge(57,60),-128.7,493.2],south);
  deck([...edge(52,56),-94.01,493.17],south);
  const east=[...edge(52),-94.01,493.17,-100.16,493.14,-100.16,473.83,
    -94.04,473.84,-93.92,459.58,-100.7,452.35,...edge(17)];
  deck([...edge(18,51),...east],eave);
  wall(east,south,eave);
  wall(east.slice(6),link,south)
}

// Four slopes enclose a flat equipment well. In the aerial view, daylight
// reaches a pair of dark capped vents here, not an open ground-level court.
function libraryRoof(m){
  const outside=[[-144.72,440.1],[-106.24,440.1],[-106.24,466.16],[-144.72,466.16]];
  const well=[[-135.58,448.24],[-115.38,448.24],[-115.38,457.72],[-135.58,457.72]];
  const pt=([x,z],y)=>[x,y,z];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.quad(pt(outside[j],north),pt(outside[i],north),pt(well[i],20.31),pt(well[j],20.31),clay,TILE_ROOF)
  }
  m.flat([well.flat()],20.31,0x8f8576,10,3);
  hipRoof(m,-131.42,north,441.78,9.02,9.72,3.09,clay,TILE_ROOF)
}

// Round only the exposed quadrant of the three outer corners. The roof
// tapers into the long ridge and the straight face along the courtyard.
function cornerHip(m,y,rise,x,z,radius,start,ridge,back,left,right){
  const count=m.buildingLod===2?4:9;
  const peak=[ridge[0],y+rise,ridge[1]],tail=[back[0],y+rise,back[1]];
  const A=[left[0],y,left[1]],B=[right[0],y,right[1]];
  const arc=t=>[x+radius*Math.cos(t),y,z+radius*Math.sin(t)];
  let old=arc(start);
  m.quad(old,B,tail,peak,clay,TILE_ROOF);
  for(let j=1;j<=count;j++){
    const p=arc(start+j*Math.PI/(2*count));
    m.tri(old,peak,p,clay,TILE_ROOF);
    old=p
  }
  m.quad(A,old,peak,tail,clay,TILE_ROOF);
  m.tri(B,A,tail,clay,TILE_ROOF)
}
function lantern(m,lod){
  const x=-87.56,z=445.85,r=6.37,n=lod===2?10:24;
  // The circular tiled skirts have sloping face normals. A cylinder with
  // a small top radius would shade these tiles as a vertical wall.
  function skirt(lo,hi,bottom,top){
    const pt=(j,r,y)=>[x+r*Math.cos(j*2*Math.PI/n),y,z+r*Math.sin(j*2*Math.PI/n)];
    for(let j=0;j<n;j++){
      m.quad(pt(j+1,bottom,lo),pt(j,bottom,lo),pt(j,top,hi),pt(j+1,top,hi),clay,TILE_ROOF)
    }
  }
  skirt(eave,24.35,12.65,r);
  m.cyl(x,25.46,z,r,2.24,stone,n,r,CUT_STONE,false);
  if(lod<2){
    for(let j=0;j<n;j++){
      const a=(j+.5)*2*Math.PI/n;
      m.at(x-Math.sin(a)*(r+.02),m.y,z+Math.cos(a)*(r+.02),a);
      m.panel(0,25.39,0,.84,1.10,0xb9c6cf,IRON_SASH)
    }
    m.at(0,m.y,0);
    m.cyl(x,26.45,z,6.42,.25,stone,n,6.46,CUT_STONE,false)
  }
  skirt(26.56,30.12,6.51,.48);
  if(lod<2)m.cyl(x,30.14,z,.53,.15,0xa35535,8,.22,ENAMEL);
  m.cyl(x,31.14,z,.067,1.94,metal,lod===2?3:6,.037,ENAMEL,false)
}
function vent(m,x,z,y){
  m.box(x,y-1.28,z,3.14,2.61,3.14,metal,LOUVRES,2,true);
  hipRoof(m,x,y,z,3.55,3.55,1.03,0x908f8b,SEAM_ROOF,.98)
}

export function roofs(m,b,lod){
  decks(m,b);
  m.at(0,b[3],0);
  libraryRoof(m);
  lantern(m,lod);
  // Brooks Street spine, east-west ridge and the two Johnson Street wings.
  const hip=(x,z,w,d,y,rise)=>hipRoof(m,x,y,z,w,d,rise,clay,TILE_ROOF,.96);
  cornerHip(m,upper,5.45,-173.56,443.12,15.84,-Math.PI/2,
    [-165.43,435.19],[-166.84,501.85],[-158.8,510.15],[-175.35,510.15]);
  hip(-172.9,434.2,15.92,6.68,upper,2.18);
  hip(-174.96,475.67,15.46,10.16,upper,3.51);
  hip(-161.51,511.31,5.46,13.64,upper,1.84);
  hip(-121.96,483.51,40.87,17.82,upper,5.45);
  cornerHip(m,upper,5.42,-130.13,515.45,16.04,Math.PI/2,
    [-137.55,523.09],[-136.93,483.52],[-145.22,474.63],[-129.09,474.63]);
  cornerHip(m,eave,5.54,-90.08,517.55,15.03,0,
    [-82.43,520.28],[-82.32,474.94],[-91.91,466.55],[-73.96,466.55]);
  if(lod<2){
    hip(-96.94,476.79,8.4,5.23,23.08,2.51);
    hip(-127.85,524.89,7.45,5.24,upper,1.92);
    hip(-94.6,525.05,7.42,5.31,eave,1.82)
  }
  // The lower machinery roof interrupts the ridge near Park Street.
  m.box(-96.39,21.16,483.51,15.3,3.85,18.72,0x857869,10,3,true);
  // The small glass pyramid above the west atrium and its paired towers.
  m.box(-151.95,16.57,476.32,19.62,14.4,9.43,stone,CUT_STONE,3.6,true);
  for(const x of [-158.77,-145.08]){
    m.box(x,27.13,476.71,5.84,7.18,8.49,0x988a78,CUT_STONE,2,true)
  }
  m.box(-151.92,26.33,476.32,8.41,5.43,9.33,0xbab1a2,IRON_SASH,1.68,true);
  hipRoof(m,-151.92,29.04,476.32,8.68,9.62,2.31,0x9eaaad,SEAM_ROOF,.96);
  if(lod)return;
  for(const z of [456.8,466.37,487.84,497.12])vent(m,-166.18,z,29.23);
  for(const x of [-131.5,-118.75])vent(m,x,452.68,21.44);
  for(const x of [-122.89,-113.42])vent(m,x,483.65,29.17);
  for(const z of [497.54,506.87])vent(m,-138.22,z,29.18);
  for(const z of [483.63,497.18,506.66,516.4])vent(m,-82.46,z,25.5)
}
