// From Well Red toward the Red Gym. u climbs OSM way 565476595, v goes
// southwest. Garden outlines 1292203522 and 1292203523 leave 2.68 m.
// Dane County's 2017 lidar places the walks at about 1.2 and 2.13 m above
// the lake. The count, tread spacing and rail dimensions are estimates.
// https://www.alumnipark.com/exhibits/bucky-sculpture/
export const stair={
  x:118.57,z:18.95,angle:Math.atan2(2.61,2.49),
  left:-1.4,right:1.28,low:1.21,first:.72,run:.4125,rise:.132,count:7,
  start:-.51,end:4.61,rails:[-1.14,1.02],bottom:.3075,top:3.76
};
const {x,z,angle,first,run,rise,count,left,right,low,start,end,bottom,top}=stair;
const c=Math.cos(angle),s=Math.sin(angle);

// The lower apron joins the concrete approach, the upper one the
// crossfall on the brick walk (OSM 565476591). Keep both ends open.
export function tread(u,v){
  if(u<.25)return low-(.25-u)*.041;
  const n=Math.min(count,Math.max(0,Math.floor((u-first)/run)+1));
  // Only the northeast corner falls away. Keep the same diagonal as
  // the two triangles in the landing so the shoe meets the paving.
  const drop=.161*Math.max(0,(u-end)/(end-top)-v-.4);
  return low+rise*n-drop
}

export function alumniFloor(X,Z,ground){
  const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s;
  if(u<start||u>end||v<left||v>right)return ground;
  return Math.max(ground,tread(u,v))
}

// The sloped grips extend over the first and last nosings, then turn
// down on both landings.
export function grip(u){
  const t=Math.max(0,Math.min(count,(u-first)/run+1));
  return low+t*rise+.916
}

export function restoreSteps(w){
  // The 2 m terrain grid used to cut through the bottom steps and
  // flatten the top of the bank. Leave a recess beneath the treads.
  const [x0,z0]=w.bounds;
  for(const [X,Z,y] of [[118,20,116],[120,18,117],[118,22,134],[120,20,128],
    [122,20,194],[120,22,194],[122,22,212]]){
    w.elevation[(Z-z0)*w.cols*.5+(X-x0)*.5]=y
  }
  for(const v of stair.rails)for(let i=0;i<=20;i++){
    const u=bottom+(top-bottom)*i/20;
    w.circle(x+u*c-v*s,z+u*s+v*c,.071,'railing',{top:grip(u)+.024})
  }
}
