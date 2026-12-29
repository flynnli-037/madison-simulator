// Metres east and south of the campus origin. Yaw is clockwise from north.
export const FLAMINGOS=[
  {
    id:'abe',approach:[-231.03,197.21],x:-233.44,z:196.94,yaw:29,place:'Bascom lawn',pin:'bascom',
    clue:'I missed the prank in 1979, but Abe saved me a patch of grass.',
    hint:'Start at Bascom Hill and walk about eight meters straight up the lawn toward the white columns.'
  },
  {
    id:'dome',approach:[-166.92,214.69],x:-164.56,z:214.15,yaw:332,place:'Capitol View',pin:'capitol',
    clue:'If I stand on tiptoe, I can see the golden figure on the State Capitol.',
    hint:'Face downhill at Capitol View and walk about 14 meters across the grass, a little left of the dome.'
  },
  {
    id:'fountain',approach:[78.08,193.44],x:79.44,z:191.44,yaw:151,place:'Library Mall fountain',pin:'library',
    clue:'I came to Library Mall for a drink, but the fountain keeps spitting at me.',
    hint:'From Library Mall, walk toward the fountain. Look just right of the path before it curves around the water.'
  },
  {
    id:'castle',approach:[115.17,116.54],x:116.56,z:114.56,yaw:276,place:'Red Gym lawn',pin:'redgym',
    clue:'So many turrets on this red castle, and no moat for me to swim in!',
    hint:'Cross Langdon Street toward the Red Gym and check the grass between the two paths to the arched doors.'
  },
  {
    id:'badger',approach:[109.26,15.08],x:111.5,z:16,yaw:181,place:'Alumni Park',pin:'terrace',
    clue:'My reading buddy in Alumni Park wears a striped sweater and sits on a stack of books.',
    hint:'Face the lake from the Terrace and follow the water to the right. Look at the far end of Lakefront Green, just before the sculpture.'
  },
  {
    id:'park-street',approach:[-41.06,4.99],x:-43.44,z:4.56,yaw:162,place:'Park Street landing',pin:'steps',
    clue:'I walked west past the sunburst chairs to see where Park Street runs out of land.',
    hint:'Follow the middle lakeside step west past the chairs. Climb the wide stairs and look on the grass before Park Street.'
  },
  {
    id:'north-hall',approach:[-263.49,159.27],x:-261.44,z:160.56,yaw:203,place:'North Hall overlook',pin:'bascom',
    clue:'Across the path from the flock, I keep watch by a red W near North Hall.',
    hint:'From Bascom Hill, go uphill and right. Cross both paths by North Hall and check the grass beside the red banner.'
  }
];

// Leave room to look at the bird instead of walking through its feet.
export function overlook(bird,world,mode='walk'){
  // Stop an upright bicycle 60 cm sooner so the pink body clears the
  // brake cables even when looking downhill. Keep the entire arrival
  // circle inside collection range, including for manual riders.
  const bike=mode==='bike',scale=bike?1.24:1;
  const [a,b]=bird.approach;
  const x=bird.x+(a-bird.x)*scale,z=bird.z+(b-bird.z)*scale;
  const yaw=(Math.atan2(bird.x-x,z-bird.z)*180/Math.PI+360)%360;
  const eye=bike?1.62:mode==='recumbent'?1.02:1.71;
  const height=world?world.floor(bird.x,bird.z)-world.floor(x,z):0;
  const pitch=Math.atan2(height+.52-eye,2.42*scale)*180/Math.PI-(bike?9:mode==='walk'?0:6);
  return {id:'flock-'+bird.id,name:'Flamingo',icon:'Bird',bird:bird.id,
    x,z,yaw,pitch,radius:bike?.15:.68,note:bird.place+' · Look for a pink lawn flamingo.'}
}
