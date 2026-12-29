import * as THREE from 'three';
import { markWater } from '../mesh-flags';
import { noise, vertexShader } from '../night-shaders';
import { WATER_LEVEL } from '../serpentine';

const isWater = (material: unknown): material is { uniforms: Record<string, THREE.IUniform> } =>
  typeof material === 'object' && material !== null && 'uniforms' in material;

/** What the water shows of the boat and of the birds, which carry their colours in London's own shader. */
export function reflectionsOf(london: THREE.Group, boat: number, birds: number) {
  const lake = london.getObjectByName('serpentine');
  if (!(lake instanceof THREE.Mesh) || !isWater(lake.material)) return;
  for (const [name, { value }] of Object.entries(lake.material.uniforms))
    if (value instanceof THREE.Color && name.endsWith('Paint')) value.set(name.startsWith('bird') ? birds : boat);
}

const MOONLIT = `
        vec3 tint=mix(vec3(.004,.007,.016),vec3(.022,.024,.062),depth)*(.7+.8*n);
        float moon=abs(slope-.162+(n-.5)*.2);
        tint+=vec3(.5,.56,.74)*spark*(exp(-moon*17.)*.8+exp(-moon*5.)*.12);
        float far=1.-smoothstep(.0,1.,abs(slope+.02)*1.8);
        tint+=vec3(.42,.2,.05)*spark*far*smoothstep(24.,48.,p.y)*.35;`;
const SUNNY = `
        vec3 tint=mix(vec3(.09,.44,.4),vec3(.4,.72,.68),depth)*(.8+.4*n);
        tint=mix(tint,vec3(.86,.56,.7),.34*smoothstep(.3,.7,swell)*depth);
        tint+=vec3(.75,.72,.66)*spark*(.3+.5*depth);`;

/** London's plain lake is painted for a sunset, so the simple tier gets water for its own sky. */
export function plainLake(group: THREE.Group, london: THREE.Group, hour: 'moonlit' | 'sunny') {
  london.getObjectByName('serpentine')?.removeFromParent();
  const time = { value: 0 };
  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(174, 72).rotateX(-Math.PI / 2).translate(0, WATER_LEVEL, -42),
    new THREE.ShaderMaterial({
      uniforms: { time },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*174.,vUv.y*72.+6.);
        vec2 q=p*vec2(1.4,8.6);
        float swell=noiseAt(q*.28+vec2(time*.3,0.));
        float n=.6*noiseAt(q+vec2(.15*time,swell*2.4-time*.7))+.4*noiseAt(q*2.2+time*.6);
        float slope=p.x/p.y;
        float depth=smoothstep(6.,46.,p.y);
        float spark=smoothstep(.56,.74,n);
        ${hour === 'moonlit' ? MOONLIT : SUNNY}
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  lake.name = 'plain-lake';
  markWater(lake);
  group.add(lake);
  return (t: number) => {
    time.value = t;
  };
}
