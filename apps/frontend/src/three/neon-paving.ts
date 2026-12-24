import * as THREE from 'three';
import { noise, vertexShader } from './night-shaders';

export function neonPaving(group: THREE.Group) {
  const sheen = new THREE.Mesh(
    new THREE.PlaneGeometry(45, 16),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vUv*vec2(45.,16.)-vec2(22.5,0.);
        float grain=noiseAt(p*vec2(11.,61.));
        float puddle=smoothstep(.27,.88,noiseAt(p*vec2(1.5,3.2))*.63+grain*.37);
        float x=(p.x+.65*(grain-.5))*10./max(1.,p.y);
        float pink=exp(-abs(x+4.7)*.98)+.54*exp(-abs(x-10.)*.63);
        float cyan=exp(-abs(x-4.7)*.98)+.6*exp(-abs(x+11.)*.69);
        vec3 c=vec3(1.,.022,.216)*pink+vec3(.012,.75,1.)*cyan;
        c+=vec3(.95,.25,.051)*exp(-abs(x)*.87);
        gl_FragColor=vec4(c,(.09+.59*puddle)*smoothstep(1.,3.,p.y)*(1.-smoothstep(8.,12.,p.y)));
      }`,
    })
  );
  sheen.name = 'painted-glow';
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(0, 0.076, -8);
  group.add(sheen);
}
