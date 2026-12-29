// Keep the Terrace stage solid to bicycles and the ordinary street graph.
// Use the metre coordinates from bandstand.js for the two walk-off routes.
const c=Math.cos(.129),s=Math.sin(.129),x0=26.54,z0=10.483;
const along=p=>(p.x-x0)*c+(p.z-z0)*s;
const across=p=>(p.z-z0)*c-(p.x-x0)*s;
const at=(u,v)=>({x:x0+u*c-v*s,z:z0+u*s+v*c});
const deck=2.952,radius=.219;
const innerPost=5-radius,outerRail=1.178+.046+radius;
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const inFlight=(u,v)=>Math.abs(u)>4.65&&Math.abs(u)<6.55&&Math.abs(v-1.32)<.915;

export function stageSide(world,p,goal){
  if(p.mode!=='walk'||p.x<19||p.x>34||p.z<5||p.z>16)return 0;
  const u=along(p),v=across(p);
  // Once between the rails, finish the flight even for a destination
  // on the other side. Ignore people on the plaza below the stage.
  if(inFlight(u,v))return Math.sign(u);
  if(!(p.foot>=deck-.03)||Math.abs(u)>5.61||Math.abs(v)>3.86||
     world.support(p.x,p.z,radius,deck)!==deck)return 0;
  return along(goal)<0?-1:1
}

// The aisle between the stairs is clear. Retain approaches behind the
// monitors, microphone, posts and cabinets as well. Only the segment from
// the visitor to the first of these points changes when moving on stage.
function approaches(side){
  const top=at(4.42*side,1.32),routes=[[top]];
  for(const u of [-4.42,-3.2,-1.5,0,1.5,3.2,4.42]){
    if(u!==side*4.42)routes.push([at(u,1.32),top])
  }
  for(const sign of [-1,1]){
    const p=(u,v)=>at(sign*u,v);
    const front=[p(3.12,1.32),top],back=[p(2.62,-2.92),p(2.62,1.32),top];
    routes.push([p(3.12,3.2),...front],[p(3.12,3.64),...front],
      [p(.42,3.2),p(.42,1.32),top],
      [p(4.44,-2.44),p(4.42,1.32),top],[p(4.44,-.32),p(4.42,1.32),top],
      back,[p(4.38,-3.36),...back],[p(5.13,-2.69),p(4.44,-2.24),p(4.42,1.32),top]);
    // Only the west edge has space between the outer speaker and tables.
    if(sign<0)routes.push([p(4.95,3.65),p(3.12,3.64),...front],[p(5.02,-3.42),p(4.38,-3.36),...back])
  }
  return routes.map(via=>({via,length:via.reduce((d,p,i)=>i?d+distance(via[i-1],p):d,0)}))
}

// Only build this short list after someone actually walks onto the deck.
const cache=new WeakMap();
function layout(world){
  if(!cache.has(world)){
    const gear=[...world.solid.near(x0,z0,6)].filter(o=>o.r&&Math.abs(along(o))<6.5&&Math.abs(across(o))<5&&world.topOf(o)>deck);
    cache.set(world,{gear,west:approaches(-1),east:approaches(1)})
  }
  return cache.get(world)
}

function clear(gear,a,b){
  const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
  // The four handrails start at |u|=5. Keep the capsule on its own side
  // until it has passed the post, even on the approach from a corner.
  const u=Math.abs(along(a)),v=across(a);
  if(u>innerPost){
    const end=Math.sign(along(a))*along(b);
    const t=end<innerPost?(u-innerPost)/(u-end):1;
    const z=v+t*(across(b)-v);
    if(Math.sign(v-1.32)*(z-1.32)<outerRail)return false
  }
  for(const o of gear){
    const x=o.x-a.x,z=o.z-a.z,r=o.r+radius;
    // A jump can land on a low monitor. Step off that object only.
    if(o.top<=a.foot+.03&&x*x+z*z<r*r)continue;
    const t=d2?Math.min(1,Math.max(0,(x*dx+z*dz)/d2)):0;
    if((x-t*dx)**2+(z-t*dz)**2<r*r)return false
  }
  return true
}

export function stageExit(world,start,side){
  const end=at(side*6.92,1.32);
  if(side*along(start)>4.15&&Math.abs(across(start)-1.32)<.915)return {...end,stage:side,via:[]};
  const {west,east,gear}=layout(world);
  let best=Infinity,via;
  for(const r of side<0?west:east){
    const p=r.via[0],d=distance(start,p)+r.length;
    if(d<best&&clear(gear,start,p)){via=r.via;best=d}
  }
  return {...end,stage:side,via}
}
