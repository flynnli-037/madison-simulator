/** Close-range surface treatments for the architecture batches. The original
 * object shader handles the shared palette, distant geometry, sunlight and
 * shadow map. Extra channels are local to the architecture batches. */
import * as T from 'three';
import {material} from './light.js';
import {reliefMasks} from './landmark-relief.js';
import {facadeGrid,reflectedFacadeShader} from './landmark-reflections.js';
import {distantFacade} from './landmark-distance.js';
import {picketShader} from './landmark-pickets.js';

export const GLASS=-1,ENAMEL=-2,CUT_STONE=-3,OAK=-4,BRONZE=-5,
  COLUMN=-6,MILK_GLASS=-7,TERRACOTTA=-8,PAVING=-9,STAIR=-10,PATINA=-11,LETTERS=-12;
export const PAINTED_SASH=-13,IRON_SASH=-14,GLASS_BLOCK=-15,CREST=-16,
  DENTIL=-17,TYMPANUM=-18,BALUSTER=-19,SCROLL=-20,GRILLE=-21;
export const VOLUTE=-22,CARTOUCHE=-23,FRET=-24,ROSETTE=-25,LEADED=-26;
export const STRAP=-27,CORBEL=-28,DATE=-29;
export const GRANITE=-30,BUFF_BRICK=-31,LOUVRES=-32;
export const SIDING=-48,PANELS=-49,PICKETS=-50;
// Distant elevations: a whole wall, or one column of bays, in a single quad.
// U counts bays, V counts floors, and the tint is the wall.
export const FAR_BRICK=-51,FAR_WALL=-52,FAR_STRIP=-53;
// Modular brick of any color, for the ordinary buildings on the streets.
export const STREET_BRICK=-54;

// Roman capitals for metal lettering, packed into a single mipmapped mask.
// The geometry only has to carry a quad per glyph, independent of font size.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function letterMasks(){
  const c=document.createElement('canvas');
  c.width=1024;c.height=640;
  const g=c.getContext('2d');
  g.font='bold 112px Georgia, "Liberation Serif", serif';
  g.fillStyle='#fff';
  for(let i=0;i<alphabet.length;i++){
    const glyph=alphabet[i],metrics=g.measureText(glyph);
    const width=metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight;
    const height=metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent;
    const aspect=glyph==='I'?.469:glyph==='W'||glyph==='M'?1.059:1;
    g.save();
    g.translate((i%8)*128+64,(i>>3)*128+64);
    g.scale(105*aspect/Math.max(1,width),103/Math.max(1,height));
    g.fillText(glyph,(metrics.actualBoundingBoxLeft-metrics.actualBoundingBoxRight)*.5,
      (metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)*.5);
    g.restore()
  }
  reliefMasks(g);
  const texture=new T.CanvasTexture(c);
  texture.anisotropy=4;
  return texture
}
export function capitals(m,text,x,y,z,w,h,color){
  w=Math.min(w,h*1.216*text.length);
  const step=w/text.length;
  // Short inscriptions often have wide tracking. Keep actual glyphs narrow.
  const r=Math.min(step*.468,h*.618),v=h*.617;
  for(let i=0;i<text.length;i++){
    const k=alphabet.indexOf(text[i]);
    if(text[i]==="'")m.panel(x-w*.5+(i+.5)*step,y+h*.343,z,.117*h,.293*h,color);
    if(k<0)continue;
    const u=x-w*.5+(i+.5)*step;
    m.quad([u-r,y-v,z],[u+r,y-v,z],[u+r,y+v,z],[u-r,y+v,z],
      color,LETTERS,1/8,.2,(k%8)/8,.8-(k>>3)*.2)
  }
}

// A sparse grid of the actual nearby tree positions keeps reflections fixed
// to the landscape as the camera walks past the glass. Render targets and
// mirrored scene draws are unnecessary. The leaf masks are already loaded.
function reflectionGrid(world){
  const W=384,H=288,S=6,ox=-1728,oz=-432;
  const data=new Float32Array(W*H*4),score=new Float32Array(W*H).fill(1e7);
  for(const [x,z,h,evergreen] of world.trees){
    if(x<ox||x>=ox+W*S||z<oz||z>=oz+H*S||h<2.25)continue;
    const gx=(x-ox)/S-.5,gz=(z-oz)/S-.5,k=Math.round(gx),l=Math.round(gz);
    const y=world.altitude(x,z),r=h>16?2:1;
    for(let i=Math.max(0,k-r);i<=Math.min(W-1,k+r);i++){
      for(let j=Math.max(0,l-r);j<=Math.min(H-1,l+r);j++){
        const cell=i+j*W,d=((gx-i)**2+(gz-j)**2)/(h+5);
        if(d>=score[cell])continue;
        score[cell]=d;
        const n=cell*4;
        data[n]=x;data[n+1]=y;data[n+2]=z;data[n+3]=evergreen?-h:h
      }
    }
  }
  const t=new T.DataTexture(data,W,H,T.RGBAFormat,T.FloatType);
  t.needsUpdate=true;
  return t
}

const surfaceShader=picketShader+`
uniform sampler2D letterMask,canopyAtlas,treeGrid;
vec2 facadePoint(vec3 p,vec3 n){
  vec3 a=abs(n);
  if(a.y>.75)return p.xz;
  return vec2(a.x>a.z?p.z:p.x,p.y);
}
vec3 reflectedTree(vec3 outdoor,vec3 ray,vec2 horizontal,float depth){
  vec2 pos=vP.xz+horizontal*depth;
  ivec2 cell=ivec2(floor((pos+vec2(1728.,432.))/6.));
  if(cell.x<0||cell.y<0||cell.x>=384||cell.y>=288)return outdoor;
  vec4 tree=texelFetch(treeGrid,cell,0);
  if(abs(tree.w)<1.)return outdoor;
  vec2 delta=tree.xz-vP.xz;
  float along=dot(delta,horizontal);
  if(along<=.5)return outdoor;
  float x=dot(delta,vec2(-horizontal.y,horizontal.x));
  float h=abs(tree.w);
  float y=vP.y+along*ray.y/max(.05,length(ray.xz))-tree.y;
  if(y<.07&&y> -1.74&&abs(x)<h*.38){
    float shade=(1.-smoothstep(.12,h*.373,abs(x)))*smoothstep(-1.747,.019,y);
    outdoor*=1.-.496*shade;
  }
  vec2 uv=vec2(x/(h*(tree.w<0.?.61:.89))+.5,y/h);
  vec2 edge=min(uv,1.-uv);
  if(min(edge.x,edge.y)<.006)return outdoor;
  float f=hash12(floor(tree.xz*31.));
  float cellX=tree.w<0.?3.:floor(f*2.99);
  // Different projected trees may occupy adjacent fragments. Implicit
  // gradients would select the atlas's last mip and leave dark border seams.
  float level=clamp(log2(max(.01,along*1.27/h)),.44,3.7);
  vec4 crown=textureLod(canopyAtlas,(vec2(mod(cellX,2.),1.-floor(cellX*.5))+uv)*.5,level);
  vec3 color=tree.w<0.?vec3(.135,.216,.17):mix(vec3(.65,.218,.045),vec3(.93,.66,.15),f);
  color*=crown.rgb*(.48+uv.y*.73);
  if(lowSun()>.01){
    float through=sat(dot(ray,sun));
    color*=mix(vec3(.932,.883,.842),vec3(1.264,1.072,.678),through*through);
  }
  if(uv.y<.29&&crown.r<.52)color=vec3(.115,.093,.075);
  float edgeFade=smoothstep(.006,.036,min(edge.x,edge.y));
  return mix(outdoor,color,edgeFade*smoothstep(.052,.59,crown.a));
}
vec3 reflection(vec3 n,vec3 V,float detail){
  vec3 ray=reflect(-V,n);
  vec2 horizontal=normalize(ray.xz+vec2(.0001));
  float h=ray.y;
  vec3 sky=skybox(ray);
  float sunFacing=max(dot(ray,sun),0.);
  float late=lowSun();
  float glow=pow(sunFacing,12.),shine=pow(sunFacing,793.);
  if(late>.01){
    // The low disc is already in the environment. A narrow reflection
    // catches the exposed upper windows and disappears behind tree shade
    // or the facing roof. Keep the ambient sky visible through that shade.
    float cover=1.;
    if(sunFacing>.979&&shadeOn>.5)cover=visibility(vP,n);
    float shadow=(1.-cover)*smoothstep(.979,.995,sunFacing);
    sky=mix(sky,min(sky,vec3(.768,.689,.605)),shadow);
    float glint=.428*shine+1.06*smoothstep(.99948,.99996,sunFacing);
    sky+=vec3(1.,.744,.409)*(.116*glow+glint)*(1.-shadow);
  }else sky+=vec3(.96,.762,.55)*(.254*glow+1.48*shine);
  bool lake=vP.z<101.&&vP.x>-212.&&vP.x<149.&&ray.z<-.42;
  vec3 surface=lake?vec3(.226,.449,.571):vec3(.328,.352,.253);
  surface=mix(surface,vec3(.485,.435,.371),smoothstep(.038,lake?.114:.317,-h));
  surface*=mix(vec3(1.),lake?vec3(1.113,.966,.944):vec3(1.067,.927,.834),late);
  surface*=.86+.27*tex(31.,ray.xz*vec2(1.3,1.6)/(.148+abs(h))).g;
  vec3 outdoor=mix(surface,sky,smoothstep(.006,lake?.043:.172,h));
  if(detail>.21&&h<.867&&h>-.412)outdoor=facingWall(outdoor,ray,horizontal,detail);
  if(detail>.08&&h<.9&&h>-.53){
    if(detail>.55)outdoor=reflectedTree(outdoor,ray,horizontal,26.);
    outdoor=reflectedTree(outdoor,ray,horizontal,14.);
    outdoor=reflectedTree(outdoor,ray,horizontal,7.);
    if(detail>.55)outdoor=reflectedTree(outdoor,ray,horizontal,2.6);
  }
  return outdoor;
}
vec3 glassColor(vec3 n,vec3 V,vec2 uv,float seed,float detail){
  vec2 m=facadePoint(vP,n);
  vec3 speckle=tex(31.,m*vec2(.21,.104)).rgb;
  // A slight bow in each pane breaks up the specular reflection. Keep it
  // in the glazing plane so west and south windows catch the same light.
  vec3 warp=vec3((uv.x-.5)*.006,(uv.y-.5)*.012,0.);
  if(lowSun()>.01)warp.xz=warp.x*vec2(n.z,-n.x);
  vec3 normal=normalize(n+(speckle-.5)*.013+warp);
  vec3 outside=reflection(normal,V,detail);
  float facing=abs(dot(n,V));
  vec2 slope=vec2(dot(V.xz,vec2(n.z,-n.x)),V.y)/max(.109,facing);
  // Recess and repeated panes sit at distinct depths behind the front glass.
  vec2 rear=uv-slope*vec2(.737,.63);
  float s=seed;
  vec3 wall=mix(vec3(.111,.137,.138),vec3(.204,.191,.161),s);
  float light=step(.831,hash12(floor(rear*vec2(2.,1.))+s*31.));
  vec2 grid=fract(rear*vec2(2.,1.));
  float lamps=smoothstep(.073,.08,grid.x)*smoothstep(.07,.078,1.-grid.x)*
    smoothstep(.022,.041,grid.y)*smoothstep(.868,.907,1.-grid.y);
  wall+=lamps*light*vec3(.31,.259,.175);
  wall*=.81+.24*smoothstep(.02,.21,grid.y);
  float mullion=1.-smoothstep(.012,.043,abs(fract(rear.x+.31)-.5));
  wall*=1.-mullion*.53;
  float blind=step(.65,s)*(1.-smoothstep(.029+.56*fract(s*6.),.05+.56*fract(s*6.),uv.y+slope.y*.081));
  float band=(m.y-.086*slope.y)*84.;
  float louver=sin(band)*(1.-smoothstep(.7,3.,fwidth(band)));
  wall=mix(wall,vec3(.34,.31,.264)+louver*.044,blind*.671);
  if(detail>.47&&abs(n.y)<.267){
    vec3 room=behindGlass(n,V,wall,s);
    wall=mix(wall,room,.743*smoothstep(.47,.882,detail));
  }
  float fresnel=.377+.493*pow(1.-min(1.,facing),3.1);
  vec3 tint=mix(vec3(.766,.861,.906),vec3(.843,.873,.904),lowSun());
  vec3 col=mix(wall,outside*tint,fresnel);
  float distanceToFrame=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  col*=.804+.196*smoothstep(0.,.062,distanceToFrame);
  col*=.965+.083*speckle.g;
  return col;
}
// UV dimensions of the four sash styles in objects.webp. The unlit
// reflections inside the frames remain visible on the shaded lake side.
bool windowSurface(float style,vec3 n,vec3 V,float detail,out vec3 color){
  vec4 rect=style<.5?vec4(127.,90.,258.,312.):style<1.5?vec4(95.,72.,322.,337.):
    style<2.5?vec4(17.,54.,478.,360.):vec4(110.,48.,292.,381.);
  vec2 local=fract(vUv);
  vec2 q=(vec2(local.x,1.-local.y)*512.-rect.xy)/rect.zw;
  vec2 delta=min(q,1.-q)*rect.zw;
  float rim=min(delta.x,delta.y);
  if(style>2.5&&q.y*rect.w<rect.z*.5){
    rim=rect.z*.5-length(vec2((q.x-.5)*rect.z,q.y*rect.w-rect.z*.5));
  }
  if(rim<10.)return false;
  float seed=hash12(floor(vUv)+floor(n.xz*6.)+floor(dot(vP,n)*.6));
  color=glassColor(n,V,q,seed,detail);
  // Narrow glints and iron glazing bars, filtered by projected pixel size.
  float divisions=style<.5?2.:style<1.5?3.:style<2.5?4.:3.;
  float x=abs(fract(q.x*divisions+.5)-.5)/divisions;
  float y;
  if(style<.5)y=min(min(abs(q.y-.26),abs(q.y-.73)),abs(q.y-.5)*.64);
  else if(style<1.5)y=min(abs(q.y-.33),abs(q.y-.64));
  else if(style<2.5)y=abs(q.y-.66);
  else y=min(min(abs(q.y-.4),abs(q.y-.62)),abs(q.y-.8));
  float d=min(x*rect.z,y*rect.w);
  float aa=clamp(length(fwidth(q)*rect.zw)*.41,.58,4.);
  float width=style<1.5?2.64:3.102;
  float bar=1.-smoothstep(max(0.,width-aa),width+aa,d);
  vec3 trim=style<1.5?vec3(.766,.725,.615):vec3(.164,.166,.151);
  color=mix(color,litAt(trim,n,frameExposure(vP,n,bar,.74),vP)*(.853+.21*smoothstep(0.,width+.61,d)),bar);
  color*=.722+.278*smoothstep(10.,21.,rim);
  return true;
}

void main(){
  float id=floor(vTile+.5);
  vec3 d=cameraPosition-vP;
  float dist=length(d);
  vec3 V=d/max(.001,dist),n=normalize(vN);
  float detail=highQuality<.5?.52*(1.-smoothstep(12.,36.,dist)):1.-smoothstep(42.,91.,dist);
  if(id>=0.){
    if((id>=100.||(id>=16.&&id<=19.))&&dist<103.){
      vec3 pane;
      float style=id>=100.?mod(id-100.,4.):id-16.;
      if(windowSurface(style,n,V,detail,pane)){
        gl_FragColor=vec4(fogged(pane,vP),1.);
        return;
      }
    }
    campusSurface();
    if(detail>.03&&(id==0.||(id>=7.&&id<=10.)||id>=100.)){
      vec2 point=facadePoint(vP,n);
      vec3 noise=tex(31.,point*.323).rgb;
      float stain=tex(31.,point*vec2(.83,.043)+noise.r*.045).g;
      float weathering=.892+.14*noise.b+.057*noise.g+.041*(stain-.39);
      if(id!=0.&&dist<19.&&abs(n.y)<.4){
        // Fine aggregate continues across each masonry joint. Sample
        // opposite the light to suggest shallow relief in raking sunlight.
        vec2 grid=point*1.636;
        vec2 sunDir=vec2(abs(n.x)>abs(n.z)?sun.z:sun.x,sun.y);
        float grain=tex(37.,grid).g;
        float groove=tex(37.,grid-sunDir*.0047).g;
        weathering+=(1.-smoothstep(7.,19.,dist))*(.172*(grain-.535)+.284*(grain-groove));
      }
      if(id>=100.)weathering*=.852+.148*smoothstep(.02,.29,vUv.y);
      gl_FragColor.rgb*=mix(1.,weathering,detail);
    }
    return;
  }
  if(id==-1.){
    vec3 pane=glassColor(n,V,vec2(vUv.x,1.-vUv.y),.452,detail);
    gl_FragColor=vec4(fogged(pane*vColor,vP),1.);
    return;
  }
  if((id<=-13.&&id>=-15.)||id==-26.){
    // The glass and each painted muntin share the same opening plane.
    // Use continuous coordinates behind it to keep the reflected trees
    // and the room lights aligned across adjacent panes.
    vec2 local=fract(vUv),dEdge=min(local,1.-local);
    vec2 pixel=clamp(fwidth(vUv),vec2(.0003),vec2(.28));
    float width=id==-15.?.048:id==-13.?.032:.025;
    vec2 edge=1.-smoothstep(max(vec2(0.),width-.44*pixel),width+.44*pixel,dEdge);
    float bar=max(edge.x,edge.y);
    vec2 coord=facadePoint(vP,n);
    float seed=hash12(floor(vec2(dot(vP,n),n.x+n.z)*61.));
    vec3 field;
    if(id==-15.){
      vec3 rough=tex(37.,coord*1.724).rgb;
      float block=hash12(floor(vUv));
      float rim=smoothstep(.056,.223,min(dEdge.x,dEdge.y));
      field=litAt(vec3(.57,.637,.594)*(.66+.34*rough.r+.11*block)*(.83+.19*rim),n,.89,vP);
      field+=vec3(.056,.086,.11)*smoothstep(.09,.27,rough.g);
    }else{
      vec2 room=.093+.814*fract(coord*vec2(.121,-.248));
      field=glassColor(n,V,room,seed,detail)*vColor;
    }
    if(id==-26.){
      vec2 diagonal=abs(fract(vec2(vUv.x+vUv.y,vUv.x-vUv.y)+.5)-.5);
      float px=max(pixel.x,pixel.y);
      bar=max(bar,1.-smoothstep(.007,.034+px*.56,min(diagonal.x,diagonal.y)));
    }
    vec3 frame=id==-14.||id==-26.?vec3(.165,.198,.177):vec3(.788,.769,.676);
    if(id==-15.)frame=vec3(.719,.722,.661);
    vec3 result=mix(field,litAt(frame,n,frameExposure(vP,n,bar,.88),vP),bar*.973);
    gl_FragColor=vec4(fogged(result,vP),1.);
    return;
  }
  if(id<=-16.&&id>=-29.){
    vec2 unit=vec2(.125,.2);
    vec2 cell=id<=-27.?vec2(-id-23.,0.):id<=-22.?vec2(-id-22.,0.):vec2(-id-14.,1.);
    vec2 atlas=cell+(.017+fract(vUv)*.966);
    vec4 mask=textureGrad(letterMask,atlas*unit,dFdx(vUv)*unit,dFdy(vUv)*unit);
    if(mask.a<.285)discard;
    float occlusion=.196+.98*mask.r;
    float grain=tex(37.,facadePoint(vP,n)*.721).g;
    vec3 relief=vColor*occlusion*(.842+.236*grain);
    gl_FragColor=vec4(fogged(litAt(relief,n,visibility(vP,n),vP),vP),1.);
    return;
  }
  if(id==-12.){
    float mark=texture2D(letterMask,vUv).a;
    if(mark<.29)discard;
    float glint=sat(.31+dot(normalize(sun+V),n));
    vec3 color=vColor*(.761+.189*glint)*(.911+.089*mark);
    gl_FragColor=vec4(fogged(color,vP),1.);
    return;
  }
  float rail=id==-50.?cutPickets(vUv):1.;
  vec2 p=facadePoint(vP,n);
  vec3 speckle=tex(31.,p*vec2(.532,.177)).rgb;
  vec3 base=vColor*rail,lightAdd=vec3(0.);
  float sh=visibility(vP,n);
  float sunlit=mix(1.,sh*smoothstep(.0,.148,dot(n,sun)),lowSun());
  if(id==-2.||id==-5.){
    float metal=step(-6.,id)*step(id,-4.);
    vec3 H=normalize(sun+V);
    float glint=pow(max(0.,dot(n,H)),mix(37.,26.,metal));
    float grazing=pow(1.-min(1.,abs(dot(n,V))),3.);
    float roughness=tex(37.,p*vec2(.76,1.51)).r;
    base*=.839+.193*speckle.b+.094*roughness;
    lightAdd+=mix(vec3(.199,.214,.212),vec3(.399,.302,.147),metal)*
      (.047+.231*grazing+glint*sunlit*(.622+roughness));
  }else if(id==-3.||id==-6.||id==-8.||id==-9.||id==-10.){
    vec3 stone=tex(37.,p*.71).rgb;
    float pores=.721+.331*stone.g+.208*speckle.r;
    base*=pores;
    float grime=tex(31.,p*vec2(1.16,.088)+speckle.gb*.031).r;
    base*=.814+.307*grime;
    if(id==-6.){
      float flutes=.5+.5*cos(vUv.x*125.663706);
      base*=.92+.08*flutes;
      base*=.801+.199*smoothstep(0.,.167,min(vUv.y,1.-vUv.y));
    }
    if(id==-9.||id==-10.){
      // Mortar joints on ashlar landings run in alternating bond. On the
      // stair treads the same joint continues uninterrupted down the riser.
      vec2 q=vUv;
      if(id==-9.){
        q.y*=1.83;
        q.x+=.5*mod(floor(q.y),2.);
      }
      vec2 joint=min(fract(q),1.-fract(q));
      float gap=id==-9.?min(joint.x,joint.y*.547):joint.x;
      float pixel=clamp(fwidth(gap)*.6,.0005,.046);
      float grout=1.-smoothstep(.001,.0037+pixel,gap);
      base*=1.-.413*grout*min(1.,.0063/pixel);
      base*=.91+.147*hash12(floor(q)+142.);
      base*=.823+.291*tex(37.,p*1.83).r;
      if(id==-9.)base*=.764+tex(46.,p*.551).rgb*vec3(.395,.388,.366);
    }
  }else if(id==-32.){
    vec2 pitch=vec2(p.x*.851,p.y*12.2);
    float sharp=1.-smoothstep(.09,.611,fwidth(pitch.y));
    float slat=.663+.65*fract(pitch.y);
    base*=mix(.828,slat,sharp)*(1.-.37*smoothstep(.479,.494,abs(fract(pitch.x)-.5)));
  }else if(id==-48.){
    // Lapped boards. The lower edge of each course throws a thin shadow.
    // Widen and fade that line with the pixel, or it turns into moire.
    float lap=p.y*7.3,f=fract(lap),px=max(fwidth(lap),.001);
    float sharp=1.-smoothstep(.12,.42,px);
    float line=clamp((.07-abs(fract(lap+.43)-.5))/px+.5,0.,1.)*min(1.,.14/px);
    base*=mix(.958,.971+.085*f-.31*line,sharp);
    base*=.945+.07*speckle.g+.045*mix(.5,hash12(vec2(floor(lap),7.)),sharp);
  }else if(id==-49.){
    // Cassette and fibre-cement panels, with dark open joints. Follow the
    // wall itself so the joint spacing is the same on a diagonal street.
    vec2 q=vec2(dot(vP.xz,vec2(n.z,-n.x)),vP.y)/vec2(1.22,.784);
    vec2 cell=floor(q),e=min(fract(q),1.-fract(q))*vec2(1.22,.784);
    float px=max(fwidth(q.x),fwidth(q.y));
    float sharp=1.-smoothstep(.06,.4,px);
    float joint=1.-smoothstep(.008,.013+px*.7,min(e.x,e.y));
    base*=mix(1.,.93+.14*hash12(cell+floor(n.xz*9.)),sharp);
    base*=(1.-.24*joint*sharp)*(.96+.07*speckle.g);
  }else if(id==-54.){
    // Running bond at true size: 203 mm bricks in 68 mm courses.
    vec2 q=p/vec2(.2032,.0677);
    q.x+=.5*mod(floor(q.y),2.);
    vec2 cell=floor(q),e=min(fract(q),1.-fract(q))*vec2(.2032,.0677);
    vec2 w=fwidth(p);
    float sharp=1.-smoothstep(.012,.05,max(w.x,w.y));
    float joint=1.-smoothstep(.0035,.0065+max(w.x,w.y)*.8,min(e.x,e.y));
    float fire=hash12(cell+floor(n.xz*7.));
    float patchy=tex(31.,p*vec2(.089,.054)).g;
    base=mix(vec3(dot(base,vec3(.299,.587,.114))),base,.8);
    vec3 mortar=mix(vec3(.62,.59,.54),base,.35);
    base*=1.+sharp*(.34*fire-.2)*step(.0,fire);
    base=mix(base,mortar,joint*sharp*.8+.1*(1.-sharp));
    base*=.86+.09*speckle.b+.15*patchy;
  }else if(id==-31.){
    // Cream brick, with the same fired faces and recessed mortar as the
    // red clay courses. Desaturate before applying the local wall tint.
    vec3 clay=tex(7.,p*.92).rgb;
    float weather=tex(31.,p*vec2(.089,.054)).g;
    float fired=(clay.r-.625)*.907+(clay.g-.34)*.185;
    base*=.945+fired*(.218+.892*(1.-smoothstep(3.,19.,dist)));
    base*=.846+.127*speckle.b+.167*weather;
  }else if(id==-30.){
    vec2 grain=mat2(.788,.616,-.616,.788)*p;
    float stone=tex(37.,grain*1.043).g;
    float flake=tex(31.,grain*1.373).r;
    float fleck=tex(37.,p*2.54).b;
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    float crystal=hash12(floor(grain*148.+(stone-.536)*.817));
    float mineral=(1.-smoothstep(.002,.015,footprint))*(crystal-.5);
    base*=.559+.328*stone+.134*flake+.247*fleck+.267*mineral;
  }else if(id==-11.){
    // Cast bronze takes on a dull green patina in recesses. The hands and
    // boot tips are burnished where visitors touch the sculpture.
    vec2 surface=vec2(vP.x+vP.z*.617,vP.y+vP.z*.284);
    float scale=tex(37.,surface*3.718).g;
    float oxide=tex(31.,surface*vec2(2.323,.641)).r;
    float polished=smoothstep(.356,.584,vColor.r);
    float verdigris=(.268+.391*smoothstep(.343,.794,oxide))*(1.-polished);
    base=mix(vColor,vec3(.118,.311,.281),verdigris);
    base*=.698+.351*scale+.214*oxide;
    float spec=pow(max(0.,dot(n,normalize(sun+V))),mix(18.,42.,polished));
    float grazing=pow(1.-min(1.,abs(dot(n,V))),2.);
    lightAdd=vec3(.506,.369,.201)*((.021+.116*grazing)+(.132+.443*polished)*spec*sunlit*(.51+scale));
  }else if(id==-4.){
    vec3 oak=tex(12.,p*vec2(1.54,.17)).rgb;
    base*=.63+.614*oak.rgb;
    lightAdd+=vec3(.054,.042,.028)*pow(1.-min(1.,abs(dot(n,V))),2.);
  }else if(id==-7.){
    base*=.92+.08*speckle.g;
    lightAdd=vec3(.443,.338,.188);
  }
  // In addition to the texture-array materials, the carved sections use
  // the directional daylight model. Give fluting and weathered cast metal
  // a physical height gradient, preserving the wide sun glint on bronze.
  float metal=step(-5.5,id)*step(id,-4.5);
  float patina=id==-11.?1.:0.;
  float polish=patina*smoothstep(.368,.571,vColor.r);
  float coated=id==-2.?1.:0.;
  float rough=.816-.424*metal-.372*patina-.124*polish-.411*coated;
  float gloss=.213+.47*metal+.734*patina+.431*coated;
  float grain=dot(base,vec3(.266,.613,.121))-.42;
  float chisel=id==-6.?.029:id==-11.?.0054:id==-30.?.0037:.0023;
  vec3 reliefN=surfaceNormal(vP,n,grain,chisel*detail);
  reliefN=normalize(n+clamp(reliefN-n,vec3(-.23),vec3(.23)));
  vec3 col=daylight(base,reliefN,vP,sh,rough,.971+.022*speckle.g,gloss);
  col+=lightAdd*(.482+.33*sh);
  gl_FragColor=vec4(fogged(col,vP),1.);
}`;

const cache=new WeakMap(),masks=new WeakMap();
function atlas(base){
  if(!masks.has(base))masks.set(base,letterMasks());
  return masks.get(base)
}
export function facadeMaterial(light,world){
  const base=light.solid;
  if(cache.has(base))return cache.get(base);
  if(typeof document==='undefined'||!light.plants?.uniforms?.trees)return base;
  const shared=base.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,'void campusSurface(){');
  const uniforms={...base.uniforms,letterMask:{value:atlas(base)},
    canopyAtlas:light.plants.uniforms.trees,treeGrid:{value:reflectionGrid(world)},wallGrid:{value:facadeGrid(world)}};
  const result=material(uniforms,base.vertexShader,shared+reflectedFacadeShader+surfaceShader);
  result.name='Stone, joinery and reflected trees';
  cache.set(base,result);
  return result
}

// A 128 m block can contain both the building at the camera and a whole
// facade across the hill. On software renderers, choose the material for
// each visible partition on its next draw. Three has already selected the
// current draw's material. Starting with full detail protects the first
// frame after relocation. Neither the mirror nor shadow pass drives LOD.
function nextFacade(renderer,scene,camera,geometry,object){
  const pair=object.userData.facades;
  if(!pair||camera.position.y<=0||scene.overrideMaterial)return;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const d=geometry.boundingBox.distanceToPoint(camera.position);
  if(d>58)object.material=pair.far;
  else if(d<46)object.material=pair.close
}
export function facadeMesh(batch,w,light,lod){
  if(!batch.idx.length)return null;
  if(typeof document==='undefined'||!light.plants?.uniforms?.trees)
    return batch.mesh(light.solid,lod!==2);
  const software=light.software&&light.u.highQuality.value<.5;
  const special=t=>t<0||t>=16&&t<100;
  const decorated=batch.tile.some(special);
  // Reflections and rooms behind the glass are for landmarks at this range.
  // Street buildings use the same materials all over town, and the distant
  // shader draws every one of them.
  const street=batch.street||[];
  let k=0;
  const landmark=lod===1&&decorated&&batch.tile.some((t,i)=>{
    while(k<street.length&&i>=street[k][1])k++;
    return special(t)&&!(k<street.length&&i>=street[k][0])
  });
  if(!software&&(lod===0||landmark))
    return batch.mesh(facadeMaterial(light,w),true);
  const far=distantFacade(light,decorated,decorated?atlas(light.solid):null);
  if(lod)return batch.mesh(far,lod!==2);
  const close=facadeMaterial(light,w),mesh=batch.mesh(close);
  close.onBeforeRender=far.onBeforeRender=nextFacade;
  mesh.userData.facades={close,far};
  return mesh
}
