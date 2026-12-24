import * as THREE from 'three';
import { DRUM, FINE_RING } from '../front-shapes';
import { modelled } from '../modelled';
import type { Point } from '../street-kit';
import type { Stage } from '../world-set';

function outline<Path extends THREE.Path>(shape: Path, size: number): Path {
  const curve = (...at: readonly number[]) => {
    const [a, b, c, d, e, f] = at.map((value) => value * size);
    shape.bezierCurveTo(a, b, c, d, e, f);
  };
  shape.moveTo(0, -0.46 * size);
  curve(-0.2, -0.24, -0.52, -0.1, -0.52, 0.18);
  curve(-0.52, 0.52, -0.1, 0.56, 0, 0.28);
  curve(0.1, 0.56, 0.52, 0.52, 0.52, 0.18);
  curve(0.52, -0.1, 0.2, -0.24, 0, -0.46);
  return shape;
}

function heartFrame(size: number) {
  const ring = new THREE.Shape();
  outline(ring, size);
  const hole = new THREE.Path();
  outline(hole, size * 0.8);
  ring.holes.push(hole);
  return new THREE.ExtrudeGeometry(ring, {
    depth: 0.16,
    curveSegments: 12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  }).translate(0, 0, -0.08);
}

/** A magnifying glass with a heart for a lens, swinging from a bracket on the wall behind it. */
export function heartGlass({ kit, group, fine, onTick }: Stage, [x, y, z]: Point, size: number, wall: number) {
  const gold = 0xe8b04a;
  const drop = size * 0.62;
  kit.rod('trim', gold, [x, y + drop + 0.12, wall], [x, y + drop + 0.12, z + 0.25], 0.055);
  kit.rod('trim', gold, [x, y + drop - 0.5, wall], [x, y + drop + 0.06, z - 0.5], 0.035);
  kit.ball('trim', 0xff4f9e, [x, y + drop + 0.12, z + 0.3], [0.11, 0.11, 0.11]);
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05 });
  const frame = new THREE.Mesh(
    modelled((form) => {
      form.shape(heartFrame(size), 'solid', 0xff4f9e, [0, -drop, 0], [1, 1, 1]);
      form.shape(FINE_RING, 'solid', gold, [0, -drop + size * 0.42, 0], [0.13, 0.13, 0.5]);
      form.rod('solid', gold, [0, -drop + size * 0.44, 0], [0, 0.1, 0], 0.03);
      const foot = -drop - size * 0.47;
      form.shape(DRUM, 'solid', gold, [0, foot - 0.3, 0], [0.15, 0.32, 0.15]);
      form.shape(DRUM, 'solid', 0xfff4ee, [0, foot - 0.3 - size * 0.56, 0], [0.17, size * 0.56, 0.17]);
      for (let i = 0; i < 4; i++)
        form.shape(DRUM, 'solid', 0xff8fc0, [0, foot - 0.52 - i * size * 0.14, 0], [0.18, size * 0.06, 0.18]);
      form.ball('solid', gold, [0, foot - 0.36 - size * 0.56, 0], [0.2, 0.2, 0.2]);
    }),
    paint
  );
  frame.castShadow = fine;
  const lens = new THREE.Mesh(
    new THREE.ShapeGeometry(outline(new THREE.Shape(), size * 0.83), 12),
    new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 p;
      void main(){
        p=position.xy/${size.toFixed(2)};
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float time;
      void main(){
        float sweep=fract(time*.16)*3.4-1.7;
        float gleam=(1.-smoothstep(0.,.11,abs(p.x+p.y*.6-sweep)));
        float glint=(1.-smoothstep(.03,.07,length((p-vec2(-.24,.22))*vec2(1.,1.5))));
        vec3 c=mix(vec3(1.,.62,.82),vec3(1.,.9,.96),smoothstep(-.4,.45,p.y));
        gl_FragColor=vec4(c+gleam*.5+glint,.62+.35*gleam+.3*glint);
      }`,
    })
  );
  lens.position.y = -drop;
  const swing = new THREE.Group();
  swing.name = 'heart-glass';
  swing.position.set(x, y + drop, z);
  swing.add(frame, lens);
  group.add(swing);
  onTick((t) => {
    swing.rotation.set(0, 0.22 * Math.sin(t * 0.5), 0.05 * Math.sin(t * 1.15));
    lens.material.uniforms.time.value = t;
  });
}
