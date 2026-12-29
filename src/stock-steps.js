// Linden Drive doorway in the OSM outline. The stairs centre on the recessed
// bay, half a metre east of the directory's approach along the sidewalk.
export const stock={x:-1233.26,z:218.8,y:6.95};
export const stairs={centre:.5,rail:3.37,edge:5.59,top:.335,run:.38,rise:.14,steps:7};

export function stockFloor(x,z,ground){
  const d=stock.z-z;
  const {centre,rail,edge,top,run,rise,steps}=stairs;
  if(d<0||d>edge+.54||Math.abs(x-stock.x-centre)>rail+.22)return ground;
  // Continuous through the tread centres. Use the same surface on a bike.
  const n=Math.max(0,steps-.5-(edge-d)/run);
  return Math.max(ground,stock.y+top-rise*n)
}

export function stockWall(x,z,r){
  const d=stock.z-z,u=Math.abs(x-stock.x-stairs.centre);
  if(d< -r||d>stairs.edge+r)return false;
  if(Math.abs(u-stairs.rail)<.177+r)return true;
  if(Math.abs(u-stairs.rail+.23)<.032+r&&d>1.26-r&&d<stairs.edge-.12+r)return true;
  if(u<.032+r&&d>1.26-r&&d<stairs.edge-.12+r)return true;
  return d<.32+r&&u>2.57-r&&u<3.45+r
}
