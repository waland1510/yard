import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { LED_PANEL } from './led-panel';
import { billboardArt, cinemaArcade, shopBills } from './piccadilly-art';
import { type Facet, piccadillyFront } from './piccadilly-front';

const SHOW = `
  uniform float time;
  uniform sampler2D art;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 display(vec2 uv,float side){
    vec2 p=uv-.5;
    vec3 bg;
    if(side<-.5){
      // Orange sunburst and staggered streams of rising soda bubbles.
      float rays=sin(atan(p.y,p.x)*22.-time*.86+length(p)*5.);
      bg=mix(vec3(.84,.006,.016),vec3(1.68,.29,.016),.5+.5*rays);
      vec2 grid=uv*vec2(13.,7.);
      grid.y-=time*(.48+.47*hash(vec2(floor(grid.x),1.)));
      float r=length((fract(grid)-.5)*vec2(1.,1.85));
      float size=.09+.24*hash(floor(grid));
      bg+=vec3(1.,.7,.22)*(.61*smoothstep(size-.08,size,r))*(1.-smoothstep(size,size+.045,r));
      p.y+=.018*sin(time*1.36);
    }else if(side>.5){
      float d=length(p-vec2(0.,.1));
      float ring=.5+.5*sin(51.*d-3.2*time);
      bg=mix(vec3(.015,.007,.24),vec3(.27,.03,.9),ring*.42+smoothstep(.12,.48,p.y)*.2);
      float column=floor(uv.x*37.);
      float bars=.06+.3*(.5+.5*sin(column*8.7+time*2.6))*(.63+.37*sin(time*4.+column));
      float cells=step(.12,fract(uv.x*37.))*step(.13,fract(uv.y*49.));
      bg+=vec3(.0,.75,1.8)*cells*(1.-smoothstep(bars,bars+.012,abs(p.y-.05)));
      bg+=vec3(.015,.21,.5)*pow(ring,5.);
      p.y+=.013*sin(time*2.5);
    }else{
      vec2 sun=(p+vec2(0.,.14))*vec2(1.42,1.);
      bg=mix(vec3(1.,.18,.026),vec3(.026,.005,.15),smoothstep(.32,.98,uv.y));
      bg+=vec3(.38,.015,.095)*exp(-pow(abs(p.y-.18)*6.,2.));
      float radius=.255+.014*sin(time*.72);
      float disc=1.-smoothstep(radius,radius+.004,length(sun));
      float bands=smoothstep(.015,.07,fract((uv.y+time*.014)*26.));
      bg+=vec3(1.9,1.16,.3)*disc*mix(bands,1.,smoothstep(.25,.4,uv.y));
      // Wisps of light travel across the skyline.
      for(int i=0;i<5;i++){
        float j=float(i);
        vec2 d=uv-vec2(fract(.236*j+time*(.055+j*.008)),.21+j*.075);
        bg+=vec3(.99,.34,.13)*exp(-abs(d.y)*260.-d.x*d.x*84.);
      }
    }
    vec2 tex=vec2((clamp(p.x+.5,.001,.999)+side+1.)/3.,clamp(p.y+.5,.001,.999));
    vec4 label=texture2D(art,tex);
    return mix(bg,label.rgb*1.44,label.a);
  }`;

const DISTANCE = 24;
const HALF_WIDTH = 8.4;
const ANGLE = 0.49;
const WING = 11.65;
const HEIGHT = 11.8;
const FOOT = 4.45;
const PIER = 1.15;
const LAMP_PITCH = 0.055;

function facets(): Facet[] {
  return ([-1, 0, 1] as const).map((side) => ({
    side,
    x: side * (HALF_WIDTH + Math.cos(ANGLE) * WING * 0.5),
    z: -DISTANCE - (side ? Math.sin(ANGLE) * WING * 0.5 : 0),
    yaw: side * ANGLE,
    width: side ? WING : HALF_WIDTH * 2,
    bend: Math.tan(ANGLE / 2),
  }));
}

function screen(facet: Facet, common: Record<string, THREE.IUniform>, fine: boolean) {
  const { side } = facet;
  const width = facet.width - (fine ? (side ? PIER + 0.12 : 0.24) : 0.11);
  const height = HEIGHT;
  const lamps = new THREE.Vector2(Math.round(width / LAMP_PITCH), Math.round(height / LAMP_PITCH));
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.ShaderMaterial({
      uniforms: { ...common, side: { value: side }, lamps: { value: lamps } },
      vertexShader: `varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
          varying vec2 vUv;
          uniform float side;
          uniform vec2 lamps;
          ${SHOW}
          ${fine ? LED_PANEL : ''}
          void main(){
            ${
              fine
                ? 'vec3 rgb=display(ledCell(vUv,lamps),side)*ledGlow(vUv,lamps,vec2(22.));'
                : 'vec3 rgb=display(vUv,side)*(1.-.125*step(.984,fract(vUv.y*12.)));'
            }
            gl_FragColor=vec4(rgb,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
    })
  );
  panel.name = 'piccadilly-screen';
  panel.position.set(fine ? (-side * PIER) / 2 : 0, FOOT + HEIGHT / 2, fine ? 0.42 : 0);
  return panel;
}

export function piccadillyLights(group: THREE.Group, fine: boolean) {
  const art = billboardArt();
  const arcade = fine ? shopBills() : cinemaArcade();
  const time = { value: 0 };
  const common = { time, art: { value: art } };
  for (const facet of facets()) {
    const wall = new THREE.Group();
    wall.rotation.y = facet.yaw;
    wall.position.set(facet.x, 0, facet.z);
    wall.add(screen(facet, common, fine));
    group.add(wall);
  }
  if (fine) piccadillyFront(group, facets(), arcade, { foot: FOOT, height: HEIGHT, pier: PIER });
  else plainArcade(group, arcade);
  group.add(screenReflections(common));
  return { art, arcade, time };
}

function plainArcade(group: THREE.Group, arcade: THREE.Texture) {
  const { block, cube, addTo } = landmarkDetails();
  const windows = new THREE.MeshBasicMaterial({ map: arcade });
  const frame = new THREE.MeshStandardMaterial({ color: 0x141428, roughness: 0.35 });
  const trim = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.4, 0.71) });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.79, 0.27) });
  const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.14, 1.1, 2.9) });
  const stone = new THREE.MeshStandardMaterial({ color: 0xb3a793, roughness: 0.9 });
  const lamplit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.66, 0.34) });
  const pane = new THREE.PlaneGeometry();
  for (const { side, x: left, z: back, yaw, width } of facets()) {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const slab = (
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      shape: THREE.BufferGeometry = cube
    ) => block(mat, left + x * c + z * s, y, back - x * s + z * c, w, h, d, yaw, shape);
    slab(frame, 0, 8.32, -1.8, width + 0.17, 16.64, 3.49);
    slab(trim, 0, FOOT - 0.14, 0.04, width, 0.082, 0.13);
    slab(side === 1 ? neon : amber, 0, FOOT + HEIGHT + 0.17, 0.04, width, 0.073, 0.13);
    slab(frame, 0, 3.72, 0.41, width, 0.86, 1.12);
    slab(trim, 0, 3.31, 0.84, width, 0.068, 0.39);
    const bays = side ? 2 : 3;
    for (let i = 0; i < bays; i++) {
      const x = ((i + 0.5) / bays - 0.5) * width;
      slab(windows, x, 1.68, 0.04, width / bays - 0.14, 3.14, 1, pane);
      slab(frame, x - width / bays / 2, 1.59, 0.14, 0.18, 3.2, 0.32);
      slab(trim, x - width / bays / 2, 1.62, 0.32, 0.045, 2.97, 0.05);
    }
    if (!side) continue;
    const end = side * (width / 2 + 0.2);
    slab(stone, end, 8.55, -3.5, 0.36, 17.1, 7.2);
    for (const [y, h] of [
      [0.3, 0.6],
      [4.4, 0.24],
      [8.5, 0.18],
      [12.6, 0.18],
      [16.9, 0.5],
    ])
      slab(stone, end, y, -3.5, 0.56, h, 7.4);
    for (const [i, y] of [6.4, 10.5, 14.6].entries())
      for (const [k, z] of [-1.8, -5.2].entries()) {
        slab((i + k) % 2 ? frame : lamplit, end + side * 0.17, y, z, 0.06, 2.2, 1.16);
        slab(stone, end + side * 0.2, y - 1.18, z, 0.2, 0.14, 1.44);
      }
  }
  addTo(group);
  for (const part of group.children)
    if (part instanceof THREE.Mesh && part.material === windows) part.name = 'piccadilly-arcade';
  // A single row of theatre bulbs runs below each fascia.
  const points: number[] = [];
  for (let i = -94; i <= 94; i++) {
    const x = i * 0.207;
    const wing = Math.max(0, Math.abs(x) - HALF_WIDTH);
    points.push(
      Math.sign(x) * (Math.abs(x) - wing + Math.cos(ANGLE) * wing),
      3.78,
      1 - DISTANCE - Math.sin(ANGLE) * wing
    );
  }
  const bulbs = new THREE.BufferGeometry();
  bulbs.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  group.add(new THREE.Points(bulbs, new THREE.PointsMaterial({ color: new THREE.Color(3.9, 1.68, 0.57), size: 0.15 })));
}

function screenReflections(common: Record<string, THREE.IUniform>) {
  const wet = new THREE.Mesh(
    new THREE.PlaneGeometry(40, DISTANCE),
    new THREE.ShaderMaterial({
      uniforms: {
        ...common,
        distanceToWall: { value: DISTANCE },
        halfWidth: { value: HALF_WIDTH },
        wing: { value: WING },
        angle: { value: ANGLE },
        height: { value: HEIGHT },
        foot: { value: FOOT },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
      varying vec2 ground;
      varying vec3 ray;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        vec3 v=world.xyz-cameraPosition;
        ray=vec3(dot(v,modelMatrix[0].xyz),-v.y,dot(v,modelMatrix[1].xyz));
        ground=position.xy;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
      fragmentShader: `
      varying vec2 ground;
      varying vec3 ray;
      uniform float distanceToWall,halfWidth,angle,wing,height,foot;
      ${SHOW}
      float noiseAt(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=ground+vec2(0.,distanceToWall*.5);
        float dz=distanceToWall-p.y;
        vec2 slope=ray.xy/max(.1,ray.z);
        float grain=noiseAt(p*vec2(12.,92.));
        float wetness=smoothstep(.17,.85,noiseAt(p*1.62)*.67+grain*.33);
        vec2 hit=vec2(p.x,0.)+slope*dz;
        hit+=(vec2(grain,noiseAt(p*vec2(3.,21.)+time*.15))-.5)*vec2(2.6,7.)*(1.32-wetness*.72);
        float side=0.;
        float u=.5+.5*hit.x/halfWidth;
        if(abs(hit.x)>halfWidth){
          side=sign(hit.x);
          float across=(abs(hit.x)-halfWidth)/max(.08,cos(angle)-side*slope.x*sin(angle));
          hit.y+=slope.y*across*sin(angle);
          u=side>0.?across/wing:1.-across/wing;
        }
        float v=(hit.y-foot)/height;
        float mask=smoothstep(0.,2.,ray.z)*smoothstep(0.,3.,dz)*(1.-smoothstep(.88,1.1,v));
        mask*=1.-smoothstep(.48,.54,abs(u-.5))*abs(side);
        vec3 light=display(clamp(vec2(u,v),0.,1.),side);
        light=mix(vec3(.31,.12,.06),light,smoothstep(-.38,.02,v));
        gl_FragColor=vec4(light,mask*(.055+wetness*.46));
      }`,
    })
  );
  wet.name = 'screen-reflections';
  wet.rotation.x = -Math.PI / 2;
  wet.position.set(0, 0.074, -DISTANCE / 2);
  return wet;
}
