// Alumni Way (OSM 1292203521) ends *above* covered path 1374806918.
// Coordinates follow deck outline 1369780932. u is across the approach,
// v runs out toward Lake Mendota. Heights are relative to the lake.
export const heading=Math.atan2(2.57,9.81),level=4.4,length=10.14;
const c=Math.cos(heading),s=Math.sin(heading);
const across=(x,z)=>(x-97)*c+(z-33.85)*s;
const along=(x,z)=>(x-97)*s-(z-33.85)*c;
export const point=(u,v)=>({x:97+u*c+v*s,z:33.85+u*s-v*c});
export const edge=(side,v)=>side*(2.76+.018*v)-.006*v;
export const nearPoint=(x,z)=>x>89&&x<109&&z>16&&z<41;
const within=(u,v,pad)=>v>=-pad&&v<=length+pad&&u>=edge(-1,v)-pad&&u<=edge(1,v)+pad;

export function pointDeck(x,z,pad=0){
  return within(across(x,z),along(x,z),pad)?level:null
}

// The mapped garden occupies the whole bank, including ground beneath
// the approach. Keep its tall shrubs on either side of the railing.
export function pointShrub(x,z){
  const u=across(x,z),v=along(x,z);
  if(v<-.35||v>4.4||Math.abs(u)>3.59)return null;
  return point((u<0?-1:1)*(3.54+.19*Math.abs(u)),v)
}

export function pointBlocked(x,z,r,last){
  const u=across(x,z),v=along(x,z);
  if(!within(u,v,r))return false;
  if(Math.abs(last-level)<=.51){
    // Open at Alumni Way, with rails along both sides and the lake end.
    // The ends of the side posts are round in the player's swept
    // footprint. A bicycle can turn across the entrance behind them.
    const gap=Math.max(0,.047-v);
    if(gap>r)return false;
    const margin=.19+Math.sqrt(r*r-gap*gap);
    return u<edge(-1,v)+margin||u>edge(1,v)-margin||v>length-margin
  }
  // Keep the covered aisle clear under the projecting slab. The abutment
  // stops behind the stone seat wall (v ≈ 8.7 m at the centre).
  return v>1.6-r&&v<8.81+.122*Math.abs(u-1.25)+r
}

export function pointExit({x,z,foot}){
  if(!(Math.abs(foot-level)<=.51)||pointDeck(x,z)===null)return null;
  return point(0,-3.8)
}

export function restorePoint(w){
  // The 2 m raster folds the deck into the bank. The 2017 Dane County
  // lidar returns on the overlook cluster at 4.4 m. Those on the lower
  // walk run from 1.4 m in the west to 1.3 m in the east. Keep a sample
  // of clearance on both sides of the path for the terrain triangles.
  const [x0,z0]=w.bounds;
  for(let x=90;x<=108;x+=2)for(let z=18;z<=38;z+=2){
    const u=across(x,z),v=along(x,z);
    const fade=Math.max(0,(-v-.4)/3.5,(v-10.4)/2.6,(Math.abs(u)-4.26)/3.2);
    if(fade>=1)continue;
    const i=(z-z0)*w.cols*.5+(x-x0)*.5;
    const t=Math.max(0,Math.min(1,(v-1.7)/4.81));
    const target=(level-.012)*(1-t)+(1.35-.011*u)*t;
    w.elevation[i]=Math.round(target*100*(1-fade)+w.elevation[i]*fade)
  }
}
