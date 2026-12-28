import * as T from 'three';
import {unpack} from './geo.js';
import {getImage} from './light.js';

// Aligned streams are kept in one immutable array buffer. Per-visitor
// pose palettes live on the actor. This prevents a tessellated head or
// jacket from being duplicated for every instance of the same model.
export function decodeVisitors(bytes){
  const header=new DataView(bytes).getUint32(0,true);
  const list=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,header)));
  const models=new Map();
  let offset=4+header;
  const stream=(type,n,size,normalized=false)=>{
    const array=new type(bytes,offset,n*size);
    offset=(offset+array.byteLength+3)&~3;
    return new T.BufferAttribute(array,size,normalized)
  };
  for(const {id,joints,vertices:n,indices,opacity} of list){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',stream(Float32Array,n,3));
    geometry.setAttribute('normal',stream(Int8Array,n,3,true));
    geometry.setAttribute('uv',stream(Float32Array,n,2));
    geometry.setAttribute('region',stream(Uint8Array,n,1));
    geometry.setAttribute('jointIds',stream(Uint8Array,n,4));
    geometry.setAttribute('weights',stream(Uint8Array,n,4,true));
    geometry.setAttribute('mimic',stream(Uint8Array,n,4,true));
    geometry.setIndex(stream(Uint16Array,indices,1));
    geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.94,0),1.43);
    geometry.name='Campus visitor '+id;
    models.set(id,{id,geometry,joints,opacity})
  }
  // Far and near refer to exactly the same vertices, UV seams and joint
  // influences. Upload only a second element buffer for the distant mesh.
  for(const {id,farIndices} of list)if(farIndices){
    const model=models.get(id),{geometry}=model;
    const distant=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(geometry.attributes))distant.setAttribute(name,attr);
    distant.setIndex(stream(Uint16Array,farIndices,1));
    distant.boundingSphere=geometry.boundingSphere;
    distant.name=geometry.name+' distant';
    model.distant=distant
  }
  if(offset!==bytes.byteLength)throw new Error('Unexpected character library length');
  return models
}

function paint(image,compact){
  const map=new T.Texture(image);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.anisotropy=compact?1:2;
  map.needsUpdate=true;
  return map
}
// Each WebP atlas is shared by all matching visitors. In UV coordinates
// the upper two thirds hold the body. The bottom row contains head and
// opacity, in that order. Detail maps include a corresponding roughness.
export async function loadVisitors(compact=false){
  const models=decodeVisitors(await unpack('visitors'));
  await Promise.all(Array.from(models,async ([id,actor])=>{
    const path='visitors/'+id;
    const [map,detail]=await Promise.all([
      getImage(path,compact),getImage(path+'-surface',compact)
    ]);
    actor.map=paint(map,compact);
    actor.detail=paint(detail,compact)
  }));
  return models
}
