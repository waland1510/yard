import * as THREE from 'three';
import { lathed } from './lathe';

export function searchlights(group: THREE.Group, fine: boolean) {
  const cone = new THREE.PlaneGeometry(8, 32);
  cone.translate(0, 16, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec2 vUv;
    void main(){
      float d=abs(vUv.x-.5)/(.022+.478*vUv.y);
      float core=1.-smoothstep(0.,1.,d);
      float intensity=core*core*(.16+.84*exp(-5.*vUv.y))*(1.-smoothstep(.25,1.,vUv.y));
      gl_FragColor=vec4(.78,.83,1.,intensity*.46);
    }`,
  });
  const housing = fine
    ? {
        drum: lathed(
          [
            [0, -0.5],
            [0.24, -0.46],
            [0.4, -0.2],
            [0.42, 0.28],
            [0.46, 0.28],
            [0.46, 0.36],
            [0.38, 0.36],
          ],
          16
        ),
        steel: new THREE.MeshStandardMaterial({ color: 0x4a4c55, roughness: 0.5, side: THREE.DoubleSide }),
        lens: new THREE.CircleGeometry(0.38, 16).rotateX(-Math.PI / 2).translate(0, 0.3, 0),
        light: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.7, 4.4) }),
      }
    : null;
  const beams = [-1, 1].flatMap((side) =>
    [0, 1].map((i) => {
      const beam = new THREE.Mesh(cone, material);
      beam.name = 'premiere-searchlight';
      beam.position.set(side * (8.82 + 1.42 * i), fine ? 12.75 : 11.7, -24.2);
      if (housing) beam.add(new THREE.Mesh(housing.drum, housing.steel), new THREE.Mesh(housing.lens, housing.light));
      group.add(beam);
      return { beam, side, i };
    })
  );
  function aim(t: number) {
    for (const { beam, side, i } of beams)
      beam.rotation.z = side * (i ? -0.68 : 0.55) + 0.34 * Math.sin(0.49 * t + side * 0.54 + i);
  }
  aim(0);
  return aim;
}

// A broken streak of reflected light on each side of the carpet. The
// crossing stripes still show through even at the brightest part.
export function marqueeReflections() {
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 15),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 street;
        void main(){
          street=position.xy+vec2(0.,7.5);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 street;
        float hash(vec2 p){
          vec3 q=fract(p.xyx*.1031);
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          float ripple=hash(floor(street*vec2(4.,75.)));
          float fleck=hash(floor(street*vec2(15.,120.)));
          float z=street.y;
          float x=abs(street.x)+.42*(ripple-.5);
          float dx=x-.386*z;
          float trail=exp(-dx*dx*1.94);
          float pool=exp(-.42*x*x);
          vec3 warm=vec3(1.,.44,.12)*trail+vec3(.81,.019,.032)*pool;
          float edge=smoothstep(.5,4.,z)*(1.-smoothstep(7.,14.,z));
          gl_FragColor=vec4(warm,edge*(.04+.54*ripple*fleck));
        }`,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.name = 'marquee-reflection';
  pool.position.set(0, 0.072, -7.5);
  return pool;
}
