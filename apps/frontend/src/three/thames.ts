import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';
import { EYE } from './london-eye';
import { noise } from './night-shaders';

export const BANK_DEPTH = 42;
export const QUAY = 7.5 * Math.SQRT2;
const WATER_LEVEL = 0.055;

function riverBoat(ferry: boolean) {
  const boat = new THREE.Group();
  boat.name = ferry ? 'river-clipper' : 'evening-launch';
  const { block, round, addTo } = landmarkDetails();
  const paint = new THREE.MeshStandardMaterial({ color: 0xfff1ce, emissive: 0x5c3c44 });
  const hullMat = new THREE.MeshStandardMaterial({
    color: ferry ? 0x153868 : 0xb12038,
    emissive: ferry ? 0x101537 : 0x5e0b16,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x162240 });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.3, 1.18, 0.27) });
  const cool = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.75, 3.2) });
  const outline = new THREE.Shape();
  outline.moveTo(-3.7, -0.24);
  outline.lineTo(2.95, -0.24);
  outline.lineTo(3.97, 0.59);
  outline.lineTo(1.7, 0.42);
  outline.lineTo(-3.86, 0.42);
  outline.closePath();
  const hull = new THREE.ExtrudeGeometry(outline, {
    depth: 1.36,
    bevelThickness: 0.075,
    bevelSize: 0.055,
    bevelSegments: 2,
  });
  const vessel = new THREE.Mesh(hull.translate(0, 0, -0.68), hullMat);
  boat.add(vessel);
  block(paint, -0.43, 0.46, 0, 6.91, 0.105, 1.54);
  block(ferry ? cool : gold, -0.43, 0.29, 0, 6.73, 0.051, 1.56);
  block(gold, -0.39, 0.86, 0, 5.63, 0.68, 1.26);
  for (let i = -6; i <= 5; i++) block(dark, i * 0.5 - 0.4, 0.88, 0, 0.083, 0.76, 1.31);
  block(paint, -0.4, 1.24, 0, 6.1, 0.14, 1.49);
  // Lifebuoys and the stern ensign stay attached through the turns.
  const ring = new THREE.TorusGeometry(0.192, 0.052, 6, 16);
  const red = new THREE.MeshBasicMaterial({ color: 0xfc3733 });
  block(dark, -3.49, 1.26, 0, 0.027, 1.63, 0.027, 0, round);
  block(red, -3.86, 1.88, 0, 0.75, 0.37, 0.026);
  block(paint, -3.62, 1.96, 0, 0.25, 0.17, 0.039);
  block(paint, 1.85, 1.41, 0, 1.29, 0.36, 1.17);
  block(cool, 1.85, 1.68, 0, 1.2, 0.31, 1.12);
  block(dark, 1.85, 1.89, 0, 1.38, 0.14, 1.34);
  block(dark, 0.91, 1.96, 0, 0.043, 1.41, 0.043, 0, round);
  block(gold, 0.91, 2.72, 0, 0.089, 0.15, 0.089, 0, round);
  block(gold, 3.61, 0.67, 0, 0.149, 0.1, 0.29);
  for (const side of [-1, 1]) {
    block(red, -2.98, 0.91, side * 0.685, 1, 1, 1, 0, ring);
    block(paint, -1.31, 1.72, side * 0.61, 3.91, 0.045, 0.044);
    for (let i = 0; i < 9; i++) block(paint, -3.23 + i * 0.48, 1.51, side * 0.61, 0.03, 0.45, 0.03);
    for (const x of [-2.55, -0.98, 0.43]) block(dark, x, 0.36, side * 0.81, 0.098, 0.49, 0.098, 0, round);
  }
  addTo(boat);
  const size = ferry ? 1 : 0.65;
  boat.scale.setScalar(size);
  const track = new THREE.Vector4();
  function tick(t: number) {
    const a = ferry ? t * 0.103 - 0.61 : t * 0.076 + 3.05;
    const span = ferry ? 7.8 : 19.5;
    const x = span * Math.sin(a);
    const depth = (ferry ? 25 : 36) + 3.15 * Math.cos(a);
    const yaw = Math.atan2(-3.15 * Math.sin(a), span * Math.cos(a));
    boat.position.set(x, WATER_LEVEL + 0.035 * Math.sin(t * 2.35 + a), -depth);
    boat.rotation.set(0.023 * Math.sin(t * 1.64), yaw, 0.011 * Math.sin(t * 1.75), 'YXZ');
    track.set(x, depth, yaw, size);
  }
  tick(0);
  return { boat, tick, track };
}

export function thames() {
  const group = new THREE.Group();
  const clipper = riverBoat(true);
  const launch = riverBoat(false);
  const length = BANK_DEPTH - QUAY;
  // In the local XY plane, y is distance along the bisector between the two roads.
  const water = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-length, BANK_DEPTH, 0),
    new THREE.Vector3(0, QUAY, 0),
    new THREE.Vector3(length, BANK_DEPTH, 0),
  ]);
  // The ambient occlusion pass needs surface normals even for custom shaders.
  water.computeVertexNormals();
  const surface = new THREE.Mesh(
    water,
    new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        bank: { value: BANK_DEPTH },
        eye: { value: new THREE.Vector4(EYE.x, EYE.y - WATER_LEVEL, EYE.depth, EYE.radius) },
        tilt: { value: new THREE.Vector2(Math.cos(EYE.yaw), Math.sin(EYE.yaw)) },
        ferry: { value: clipper.track },
        launch: { value: launch.track },
      },
      vertexShader: `
        varying vec2 point;
        varying vec3 viewer;
        void main(){
          point=position.xy;
          viewer=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
      varying vec2 point;
      varying vec3 viewer;
      uniform float bank,time;
      uniform vec4 eye,ferry,launch;
      uniform vec2 tilt;
      ${noise}

      // Rotate the wake into the vessel’s heading. Reflect its cabin towards the viewer.
      vec3 boatLight(vec4 boat,vec2 ray,float ripple,float glint){
        vec2 d=point-boat.xy;
        vec2 dir=vec2(cos(boat.z),sin(boat.z));
        vec2 p=vec2(dot(d,dir),dot(d,vec2(-dir.y,dir.x)))/boat.w;
        float stern=-p.x-3.2;
        float wash=abs(p.y)-.64-stern*.21+ripple*.38;
        float wake=(1.-smoothstep(.02,.39,abs(wash)))*smoothstep(-.9,.8,stern)*(1.-smoothstep(1.,6.,stern));
        float dx=point.x-ray.x*d.y-boat.x+ripple*.48;
        float trail=(1.-smoothstep(.5,3.4,abs(dx)/boat.w))*exp(-abs(d.y)*.45/boat.w)*step(d.y,0.);
        return vec3(.61,.81,1.)*wake*(.24+glint)+vec3(1.65,.49,.12)*trail*(.22+glint);
      }
      void main(){
        vec2 p=point;
        vec2 ray=(point-viewer.xy)/max(.15,point.y-viewer.y);
        float chop=noiseAt(p*vec2(1.2,9.)+vec2(-time*.51,time*.72));
        float swell=noiseAt(p*vec2(.59,3.)+vec2(time*.34,-time*.54));
        float grain=noiseAt(p*vec2(4.5,22.)+time*.84);
        float ripple=(chop-.5)*1.35+(swell-.5)*.94+(grain-.5)*.65;
        float glint=smoothstep(.46,.86,.61*chop+.39*grain);
        float distanceToBank=bank-point.y;
        float far=1.-smoothstep(1.,31.,distanceToBank);
        vec3 water=mix(vec3(.002,.014,.047),vec3(.035,.028,.091),far);
        water+=vec3(.033,.066,.12)*(.6*swell+ripple*.64);
        float blur=.33+(1.-far)*1.15;
        float x=point.x+ray.x*distanceToBank+ripple*blur*1.28;
        float lamp=floor(x/3.+.5);
        float stripe=abs(x-3.*lamp);
        vec3 light=mix(vec3(3.5,1.25,.17),vec3(.053,.86,2.9),step(.5,cos(lamp*2.0944)));
        float broken=.045+glint*2.2;
        water+=light*broken*exp(-stripe*4.7)*(.17+far*.76);
        water+=vec3(2.,.75,.17)*exp(-abs(x+17.6)*.68)*broken;
        // Project the tilted rim into the waves without a second render of the scene.
        float ex=(point.x-eye.x+ray.x*(eye.z-point.y))/(tilt.x-ray.x*tilt.y);
        float ey=viewer.z*(eye.z+ex*tilt.y-point.y)/max(.15,point.y-viewer.y);
        vec2 reflected=vec2(ex,ey-eye.y)+blur*vec2(ripple*2.3,(grain-.5)*4.);
        float rim=abs(length(reflected)-eye.w);
        water+=vec3(2.,.005,.37)*exp(-rim*1.61)*(.091+glint*1.5);
        water+=vec3(.126,.007,.066)*exp(-rim*.51);
        water+=boatLight(ferry,ray,ripple,glint)+boatLight(launch,ray,ripple,glint);
        gl_FragColor=vec4(max(vec3(.001),water),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  surface.name = 'thames';
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = WATER_LEVEL;
  group.add(surface, clipper.boat, launch.boat);
  function tick(t: number) {
    clipper.tick(t);
    launch.tick(t);
    surface.material.uniforms.time.value = t;
  }
  return { group, tick };
}
