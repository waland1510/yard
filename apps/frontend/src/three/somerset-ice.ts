import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { ICE_LEVEL } from './ice-skaters';
import { noise } from './night-shaders';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { reflectsStreet } from './street-mirror';
import { wetUniforms } from './wet-ground';

export const RINK = { width: 35.2, depth: 19.52, middle: -14.92 };
const [WIDE, HIGH] = [2048, 1024];

function skatingMarks(): THREE.CanvasTexture {
  const rng = makeRng(2014);
  const [ex, ey] = [WIDE / RINK.width, HIGH / RINK.depth];
  return paintTexture(WIDE, HIGH, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, WIDE, HIGH);
    ctx.globalCompositeOperation = 'lighter';
    const cut = (x: number, y: number, r: number, from: number, sweep: number) => {
      ctx.beginPath();
      ctx.arc(x, y, r, from, from + sweep);
      ctx.stroke();
    };
    for (let i = 0; i < 2800; i++) {
      const fresh = i % 4 === 0;
      const level = Math.round((fresh ? 110 : 50) + rng() * (fresh ? 145 : 90));
      ctx.strokeStyle = fresh ? `rgb(${level},0,0)` : `rgb(0,0,${level})`;
      ctx.lineWidth = fresh ? 0.8 + rng() * 0.7 : 1 + rng() * 1.6;
      if (rng() < 0.6) {
        const lane = 0.35 + rng() * 0.75;
        ctx.save();
        ctx.translate(WIDE / 2 + (rng() - 0.5) * 300, HIGH / 2 + (rng() - 0.5) * 260);
        ctx.scale(1, 0.36 + rng() * 0.16);
        cut(0, 0, lane * WIDE * 0.44, rng() * Math.PI * 2, 0.12 + rng() * 0.5);
        ctx.restore();
      } else cut(rng() * WIDE, rng() * HIGH, 50 + rng() * 420, rng() * Math.PI * 2, 0.2 + rng() * 1.1);
    }
    const [duetX, duetY] = [WIDE / 2, (0.5 + (RINK.middle + 9.763) / -RINK.depth) * HIGH];
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = `rgb(${Math.round(60 + rng() * 150)},0,0)`;
      ctx.lineWidth = 0.8 + rng() * 0.6;
      cut(
        duetX + (rng() - 0.5) * 3.6 * ex,
        HIGH - duetY + (rng() - 0.5) * ey,
        (0.8 + rng() * 0.6) * ex,
        rng() * 6.3,
        1.2 + rng() * 2
      );
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const [x, y, run, lean] = [rng() * WIDE, rng() * HIGH, 12 + rng() * 46, (rng() - 0.5) * 0.9];
      ctx.strokeStyle = `rgb(0,${Math.round(18 + rng() * 60)},0)`;
      ctx.lineWidth = 2 + rng() * 9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + run * 0.5, y + run * lean, x + run, y + run * lean * 0.4);
      ctx.stroke();
    }
    for (let i = 0; i < 620; i++) {
      const along = rng();
      const side = i % 4;
      const away = rng() ** 2 * 46;
      const x = side < 2 ? along * WIDE : side === 2 ? away : WIDE - away;
      const y = side === 0 ? away : side === 1 ? HIGH - away : along * HIGH;
      const r = 8 + rng() * 40;
      const drift = ctx.createRadialGradient(x, y, 0, x, y, r);
      drift.addColorStop(0, `rgb(0,${Math.round(20 + rng() * 60)},0)`);
      drift.addColorStop(1, 'rgb(0,0,0)');
      ctx.fillStyle = drift;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

const VERTEX = `
  varying vec2 vUv;
  varying vec2 court;
  varying vec3 spot;
  varying vec3 eye;
  void main(){
    vUv=uv;
    court=vec2(position.x,${RINK.middle.toFixed(2)}-position.y);
    eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    vec4 at=modelMatrix*vec4(position,1.);
    spot=at.xyz;
    gl_Position=projectionMatrix*viewMatrix*at;
  }`;

const FRAGMENT = `
  varying vec2 vUv;
  varying vec2 court;
  varying vec3 spot;
  varying vec3 eye;
  uniform sampler2D tracks;
  uniform samplerCube mirror;
  uniform vec3 mirrorEye;
  uniform float mirrorReady;
  ${noise}
  void main(){
    vec3 marks=texture2D(tracks,vUv).rgb;
    vec3 toEye=cameraPosition-spot;
    float away=length(toEye);
    toEye/=away;
    float cloud=noiseAt(court*.42)*.6+noiseAt(court*1.31+9.)*.4;
    float powder=min(1.,marks.g*1.5);
    float cut=min(1.,marks.r*1.2);
    #ifdef SEES_STREET
      cloud=cloud*.86+noiseAt(court*5.3+31.)*.14;
      powder*=.5+noiseAt(court*13.);
    #endif
    vec3 body=mix(vec3(.09,.19,.29),vec3(.19,.33,.46),smoothstep(.2,.85,cloud));
    body=mix(body,vec3(.74,.82,.9),min(1.,cut*.85+marks.b*.6));
    body=mix(body,vec3(.84,.89,.95),powder);
    float edge=min(17.6-abs(court.x),court.y+24.68);
    vec3 light=vec3(.34,.4,.56);
    light+=vec3(1.05,.68,.36)*(1./(1.+dot(court-vec2(0.,-25.),court-vec2(0.,-25.))/34.));
    light+=vec3(.6,.42,.25)*exp(-edge*1.1);
    light+=vec3(.16,.12,.09);
    float gloss=(1.-.85*powder)*(1.-.4*cut)*(1.-.25*cloud);
    float glance=pow(max(0.,1.-toEye.y),3.4);
    vec3 from=vec3(eye.x-court.x,eye.y-${ICE_LEVEL.toFixed(3)},eye.z-court.y);
    float tree=(court.y+28.42)/max(.4,from.z);
    float across=court.x-from.x*tree+(cloud-.5)*1.2;
    float high=from.y*tree;
    float fir=(1.-smoothstep(.3,1.5,abs(across)/max(.7,4.4-high*.32)))*smoothstep(.4,2.,from.z);
    vec3 seen;
    #ifdef SEES_STREET
      vec2 pit=vec2(noiseAt(court*31.),noiseAt(court*31.+19.7))-.5;
      vec2 swell=vec2(noiseAt(court*.9+3.),noiseAt(court*.9+57.))-.5;
      vec2 slope=swell*.012+pit*(.03+.12*cut+.2*powder)/(1.+away*.12);
      vec2 sight=normalize(toEye.xz);
      float spread=.05+.05*cloud+.07*cut+.12*powder;
      float blur=1.9+1.2*cloud+1.3*powder;
      float shake=(hash(gl_FragCoord.xy)-.5)*.7;
      float weights=0.;
      seen=vec3(0.);
      for(int i=-2;i<=2;i++){
        vec2 lean=slope+sight*(float(i)+shake)*spread;
        vec3 ray=reflect(-toEye,normalize(vec3(lean.x,1.,lean.y)));
        ray.y=max(abs(ray.y),.004);
        float share=exp(-.3*float(i*i));
        seen+=min(textureLod(mirror,spot+ray*18.-mirrorEye,blur).rgb,vec3(12.))*share;
        weights+=share;
      }
      seen*=mirrorReady/weights;
      seen+=vec3(.85,.52,.25)*fir*(.3+.7*noiseAt(vec2(court.x*7.,court.y*2.3)));
    #else
      float wing=(21.2-court.x*sign(-from.x))/max(.01,abs(from.x));
      float rear=(court.y+34.5)/max(.01,from.z);
      float wall=min(wing,rear);
      float run=(wing<rear?court.y-from.z*wing+21.22:court.x-from.x*rear)+(cloud-.5)*.8;
      float bay=(mod(run+1.71,3.42)-1.71)*1.1;
      float arch=.35+.65*exp(-bay*bay)*(1.-smoothstep(14.,40.,away));
      float facade=1.-smoothstep(1.,7.,from.y*wall);
      facade*=1.-step(-3.,court.y-from.z*wall);
      seen=vec3(.95,.6,.34)*arch*facade+vec3(.24,.17,.36);
      seen=mix(seen,vec3(.62,.42,.2),fir*.8);
    #endif
    vec3 c=body*light+seen*(.03+.97*glance)*gloss;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function rinkIce(quality: QualityTier) {
  const tracks = skatingMarks();
  const seen = wetUniforms();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...seen, tracks: { value: tracks } },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    defines: quality === 'high' ? { SEES_STREET: '' } : {},
  });
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(RINK.width, RINK.depth), material);
  ice.name = 'courtyard-ice';
  ice.rotation.x = -Math.PI / 2;
  ice.position.set(0, ICE_LEVEL, RINK.middle);
  if (quality === 'high') reflectsStreet(ice, seen);
  return { ice, tracks };
}
