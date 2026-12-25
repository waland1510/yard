import { LED_PANEL } from '../led-panel';
import { noise } from '../night-shaders';
import { WIG } from './piccadilly-circus-adverts';
import { JAW } from './piccadilly-circus-broadcasts';
import { CELLS, type Picture } from './piccadilly-circus-sheet';

export const ID = Object.fromEntries(Object.keys(CELLS).map((name, i) => [name, i])) as Record<Picture, number>;
const is = (picture: Picture) => `id==${ID[picture]}`;

export const vertexShader = `
attribute float panel;
attribute vec2 place;
varying vec2 vUv,vPlace;
varying float vPanel;
void main(){
  vUv=uv;
  vPlace=place;
  vPanel=panel;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const pictures = `
vec4 art(int id,vec2 p){
  vec4 cell=cells[id];
  return texture2D(sheet,cell.xy+clamp(p,.003,.997)*cell.zw);
}
float badgeAt(vec2 q){
  vec2 p=(q-vec2(0.,6.75))/9.4+.5;
  return art(${ID.badge},p).a*step(max(abs(p.x-.5),abs(p.y-.5)),.5);
}
vec3 embers(float heat){
  vec3 paint=mix(vec3(0.),vec3(.62,.05,.012),smoothstep(.04,.36,heat));
  paint=mix(paint,vec3(1.15,.3,.03),smoothstep(.32,.68,heat));
  return mix(paint,vec3(1.5,.82,.22),smoothstep(.68,1.,heat));
}
float flames(vec2 q,float tall){
  float slow=noiseAt(vec2(q.x*.55,q.y*.4-time*1.7));
  float quick=noiseAt(vec2(q.x*1.8+9.,q.y*1.2-time*3.7));
  return smoothstep(0.,1.,(slow*tall+quick*1.7-.5-q.y)/(tall*.62));
}
vec3 blaze(vec2 q){
  float slow=noiseAt(vec2(q.x*.7+3.,q.y*.5-time*1.9))-.5;
  float quick=noiseAt(vec2(q.x*2.1,q.y*1.5-time*4.1))-.5;
  float halo=0.;
  for(int i=1;i<7;i++){
    float k=float(i)/6.;
    halo+=badgeAt(q-vec2((slow*2.2+quick*1.2)*k,k*2.5*(.75+slow)))*(1.15-k);
  }
  vec3 paint=vec3(.035,.004,.008)+embers(max(flames(q,6.4)*.82,min(.8,halo*.42)));
  vec2 grid=vec2(q.x*1.2+sin(q.y+time)*.2,q.y*.8-time*1.9);
  float luck=hash(floor(grid));
  float spark=(1.-smoothstep(.04,.13,length(fract(grid)-.5+(luck-.5)*.5)))*step(.8,luck);
  paint+=vec3(1.3,.55,.12)*spark;
  return mix(paint,vec3(1.45,1.12,.62),badgeAt(q));
}
vec3 stage(int id,vec2 p,vec2 q){
  if(${is('mandatory')}){
    vec2 from=(p-vec2(.5,.42))*vec2(1.4,1.);
    float ray=smoothstep(-.12,.12,sin(atan(from.y,from.x)*13.+time*.22));
    return mix(vec3(.13,.008,.016),vec3(.36,.03,.028),ray)*(1.15-.55*length(from));
  }
  if(${is('host')}){
    vec3 paint=mix(vec3(.035,.05,.21),vec3(.008,.01,.05),p.y);
    vec2 grid=p*vec2(30.,21.);
    float luck=hash(floor(grid));
    float star=(1.-smoothstep(.05,.3,length(fract(grid)-.5)))*step(.72,luck);
    paint+=vec3(.95,.86,.55)*star*(.35+.65*smoothstep(-.2,1.,sin(time*(1.+luck*2.)+luck*40.)));
    for(int i=0;i<2;i++){
      float side=float(i)*2.-1.;
      float lean=(p.x-.5+side*.42)-(p.y+.1)*(-side*.36+.3*sin(time*.6+side));
      paint+=vec3(.1,.14,.34)*(1.-smoothstep(.0,.06+.1*p.y,abs(lean)));
    }
    return paint;
  }
  if(${is('calm')}){
    float ring=sin(length((p-vec2(.5,.2))*vec2(1.4,1.))*34.-time*5.);
    return mix(vec3(.5,.035,.02),vec3(.62,.07,.028),smoothstep(-.3,.3,ring));
  }
  if(${is('hair')}){
    float swirl=sin(p.x*9.+sin(p.y*7.+time*.4)*2.6+p.y*5.);
    return mix(vec3(.012,.12,.135),vec3(.03,.235,.235),smoothstep(-.25,.25,swirl)*.5+.4*p.y);
  }
  return vec3(.022,.014,.016)+embers(flames(vec2(q.x,q.y),4.6))*.75;
}
vec3 shown(int id,vec2 p,vec2 q){
  float down=1.-p.y;
  float hide=0.;
  float bright=1.;
  vec2 at=p;
  if(${is('host')}&&p.x<.5){
    float laugh=smoothstep(.1,.5,sin(time*1.15))*max(0.,sin(time*13.));
    if(down>${JAW.toFixed(4)})at.y=1.-max(${JAW.toFixed(4)},down-laugh*.058);
  }else if(${is('calm')}&&down>.5){
    at.x+=sign(p.x-.5)*.075*smoothstep(-.6,1.,sin(time*7.));
  }else if(${is('hair')}){
    float grown=mix(.24,${(WIG.foot - WIG.top).toFixed(4)},smoothstep(.4,5.5,since));
    float up=(${WIG.foot.toFixed(4)}-down)/grown;
    if(up>0.&&up<1.)at.y=1.-(${WIG.foot.toFixed(4)}-up*${(WIG.foot - WIG.top).toFixed(4)});
    else if(up>=1.&&down>${WIG.top.toFixed(4)})hide=1.;
  }else if(${is('odds')}){
    float row=floor((down-.2)/.1271);
    bright+=.42*step(.2,down)*step(down,.835)*(1.-smoothstep(0.,.9,abs(row-mod(time*1.4,7.)+1.)));
  }
  vec4 ink=art(id,at);
  vec3 paint=mix(stage(id,p,q),ink.rgb*bright*.8,ink.a*(1.-hide));
  if(${is('host')}){
    vec2 glint=(p-vec2(.295,.27))*vec2(16.6,11.8);
    float shine=smoothstep(.86,1.,sin(time*1.15+2.4));
    paint+=vec3(1.4)*shine*(exp(-abs(glint.x)*11.-abs(glint.y)*1.6)+exp(-abs(glint.y)*11.-abs(glint.x)*1.6));
  }
  return paint;
}`;

const wall = (fine: boolean) => `
varying vec2 vUv,vPlace;
varying float vPanel;
uniform sampler2D sheet;
uniform float time,since,tear,fire;
uniform vec3 showing;
uniform vec4 cells[${Object.keys(CELLS).length}];
${noise}
${pictures}
${fine ? LED_PANEL : ''}
vec3 programme(vec2 p,vec2 q,int id){
  if(fire<.5)return shown(id,p,q);
  vec3 paint=blaze(q);
  if(abs(vPanel)<.5)return paint;
  vec2 at=vec2(p.x,(p.y-.6)/.14);
  float word=art(vPanel<0.?${ID.interrupt}:${ID.applause},at).a*step(abs(at.y-.5),.5);
  return mix(paint*mix(1.,.45,smoothstep(.5,.62,p.y)),vec3(1.05,.95,.78),word);
}
void main(){
  vec3 paint;
  if(vPanel>1.5){
    vec4 news=art(${ID.ticker},vec2(fract((vPlace.x+time*1.5)/19.76),vUv.y));
    paint=mix(vec3(.012,.01,.012),news.rgb*1.05,news.a);
  }else{
    int id=int((vPanel<-.5?showing.x:vPanel<.5?showing.y:showing.z)+.5);
    float beat=floor(time*7.);
    vec2 p=vUv;
    if(tear<=.01)paint=programme(p,vPlace,id);
    else{
      float row=floor(vUv.y*46.);
      float slip=(hash(vec2(row,beat))-.5)*step(1.-tear*.75,hash(vec2(row*.37+vPanel,beat+9.)))*tear;
      p.x+=slip*.24;
      vec2 q=vPlace+vec2(slip*4.,0.);
      vec2 split=vec2(.012*tear,0.);
      paint=vec3(programme(p-split,q,id).r,programme(p,q,id).g,programme(p+split,q,id).b);
      float snow=hash(floor(vPlace*vec2(9.,13.))+floor(time*18.));
      float torn=step(1.-tear*.62,hash(vec2(floor(vUv.y*13.)+vPanel*7.,beat+3.)));
      paint=mix(paint,vec3(.2,.24,.26)*(.3+1.2*snow),torn*.88);
    }
    paint*=.92+.08*smoothstep(0.,.012,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)));
    ${fine ? 'paint*=ledGlow(vUv,vec2(vPanel*vPanel>.5?199.:331.,236.),vec2(52.));' : ''}
  }
  gl_FragColor=vec4(paint,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const fragmentShader = wall;
