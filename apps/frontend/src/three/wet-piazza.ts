import * as THREE from 'three';
import { noise, vertexShader } from './night-shaders';

export function wetPiazza(group: THREE.Group) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      ${noise}
      void main(){
        vec2 p=vec2((vUv.x-.5)*40.,vUv.y*24.);
        float grain=noiseAt(p*vec2(10.,80.));
        float rain=noiseAt(p*vec2(1.8,5.));
        float x=abs(p.x+.49*(grain-.5)+.39*(rain-.5))*10./max(p.y,1.);
        float streak=exp(-abs(x-4.32)*1.86)+.7*exp(-abs(x-7.6)*1.7)+.69*exp(-abs(x-2.35)*2.6);
        float wet=smoothstep(.19,.93,.61*grain+.39*rain);
        vec3 light=vec3(1.65,.64,.18)*streak+vec3(.53,.12,.22)*exp(-x*.55);
        gl_FragColor=vec4(light,(.04+.68*wet)*smoothstep(1.,4.,p.y)*(1.-smoothstep(9.,17.,p.y)));
      }`,
    })
  );
  plane.name = 'painted-glow';
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(0, 0.079, -12);
  group.add(plane);
}
