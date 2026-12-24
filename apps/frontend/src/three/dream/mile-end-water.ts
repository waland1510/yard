import * as THREE from 'three';
import { noise, vertexShader } from '../night-shaders';

/** London's plain canal carries an evening in its paint, so the simple tier gets a sunny one here. */
export function sunnyCanal(group: THREE.Group, london: THREE.Group) {
  const evening = london.getObjectByName('canal-water');
  const time = { value: 0 };
  if (evening instanceof THREE.Mesh) {
    const water = new THREE.Mesh(
      evening.geometry.clone(),
      new THREE.ShaderMaterial({
        uniforms: { time },
        vertexShader,
        fragmentShader: `
        varying vec2 vUv;
        uniform float time;
        ${noise}
        void main(){
          vec2 p=vUv;
          float drift=noiseAt(p*vec2(.73,3.6)+vec2(-time*.25,time*.32));
          float chop=noiseAt(p*vec2(1.6,13.)+vec2(time*.4,-time*.72));
          vec3 tint=mix(vec3(.12,.5,.45),vec3(.42,.78,.72),smoothstep(.25,.75,drift));
          tint+=vec3(.42,.4,.36)*smoothstep(.6,.8,chop);
          tint=mix(tint,vec3(.9,.55,.7),.2*smoothstep(1.5,4.5,abs(p.x)));
          gl_FragColor=vec4(tint,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      })
    );
    water.name = 'sunny-canal';
    water.position.copy(evening.position);
    water.rotation.copy(evening.rotation);
    group.add(water);
    evening.removeFromParent();
  }
  return (t: number) => {
    time.value = t;
  };
}

/** The brick of the plain warehouses glows by itself, so it takes its new colour twice. */
export function blushBricks(london: THREE.Group) {
  london.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const material: unknown = part.material;
    if (!(material instanceof THREE.MeshStandardMaterial) || !material.emissiveMap || !material.bumpMap) return;
    material.color.setRGB(2.4, 2.7, 3.7);
    material.emissive.setRGB(0.8, 0.62, 0.9);
  });
}
