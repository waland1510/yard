import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { modelled } from '../modelled';
import { noise, vertexShader } from '../night-shaders';
import { makeRng } from '../rng';
import { BREACH, HALL, hallPicture, WALL } from '../stagecraft/kings-cross-engine';

const opened = (visitSeconds = 99) => smooth(0, 1.3, visitSeconds);

/** The solid wall between platforms nine and ten, on an evening when it is not. */
export function breach(group: THREE.Group, fine: boolean) {
  const time = { value: 0 };
  const open = { value: 1 };
  const wall = hallPicture(
    fine,
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: { time, open },
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time, open;
      ${noise}
      const vec2 HOLE=vec2(0.,${BREACH.toFixed(2)});
      const vec2 BRICK=vec2(.5,.205);
      void main(){
        float row=floor(vUv.y/BRICK.y);
        float shift=.5*mod(row,2.);
        vec2 spot=vec2(vUv.x/BRICK.x+shift,vUv.y/BRICK.y);
        vec2 cell=floor(spot), inside=fract(spot);
        float luck=hash(cell+7.);
        float away=length((cell+.5-vec2(shift,0.))*BRICK-HOLE);
        float rim=open*(2.62+.55*luck+.09*sin(time*1.4+luck*40.));
        vec2 from=vUv-HOLE;
        float r=length(from);
        vec3 paint;
        if(away<rim){
          float turn=(3.3-r)*1.15-time*.4;
          vec2 p=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*from;
          float n=.62*noiseAt(p*1.25+time*.13)+.38*noiseAt(p*3.3-time*.21);
          paint=mix(vec3(.13,.02,.1),vec3(.95,.3,.05),smoothstep(.28,.62,n));
          paint=mix(paint,vec3(1.7,1.15,.5),smoothstep(.55,.82,n));
          paint*=mix(1.15,.5,smoothstep(.6,2.9,r));
          paint+=vec3(1.5,.72,.2)*(1.-smoothstep(0.,.5,rim-away))*(.5+.5*luck);
        }else{
          vec2 edge=min(inside,1.-inside)*BRICK;
          float body=smoothstep(.008,.026,min(edge.x,edge.y));
          vec3 clay=mix(vec3(.1,.035,.024),vec3(.23,.09,.052),luck);
          clay*=.75+.5*noiseAt(vUv*13.);
          clay*=1.+.5*smoothstep(.72,.98,inside.y)-.4*(1.-smoothstep(.0,.2,inside.y));
          paint=mix(vec3(.05,.04,.036),clay,body);
          float near=exp(-(away-rim)*.95)*open;
          paint*=.62+.5*(1.-smoothstep(0.,4.,vUv.y));
          paint+=paint*vec3(9.,5.,2.)*near;
          paint+=vec3(.5,.22,.05)*(1.-body)*near;
        }
        gl_FragColor=vec4(paint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  wall.name = 'platform-wall';
  group.add(wall);

  const count = fine ? 44 : 26;
  const clay = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    emissive: 0x7a3410,
    emissiveIntensity: 0.55,
  });
  clay.userData.surface = 'none';
  const loose = new THREE.InstancedMesh(
    modelled((kit) => kit.slab('solid', 0xffffff, [0, 0, 0], [0.46, 0.17, 0.24])),
    clay,
    count
  );
  loose.name = 'loose-bricks';
  loose.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  loose.frustumCulled = false;
  const luck = makeRng(934);
  const bricks = Array.from({ length: count }, (_, i) => {
    loose.setColorAt(i, new THREE.Color(0xa4512f).multiplyScalar(0.55 + luck() * 0.7));
    return { angle: (i / count) * Math.PI * 2 + luck() * 0.2, far: luck(), out: luck(), spin: luck() * 6 };
  });
  group.add(loose);
  const brick = new THREE.Object3D();
  return (t: number, visitSeconds?: number) => {
    time.value = t;
    open.value = opened(visitSeconds);
    const burst = opened(visitSeconds) + 0.35 * Math.sin(Math.PI * smooth(0.2, 2.6, visitSeconds ?? 99));
    bricks.forEach(({ angle, far, out, spin }, i) => {
      const turn = angle + t * 0.045;
      const reach = (2.75 + 0.85 * far + 0.07 * Math.sin(t * 0.9 + spin)) * burst;
      brick.position.set(
        HALL.x + Math.cos(turn) * reach,
        HALL.spring + BREACH + Math.sin(turn) * reach,
        WALL + (fine ? -0.45 : 0.3) + (0.25 + 2 * out * out) * burst
      );
      brick.rotation.set(spin + t * 0.21, spin * 2 + t * 0.17, turn + 0.5 * Math.sin(t * 0.3 + spin));
      brick.scale.setScalar(Math.min(1, burst * 1.5) * (0.7 + 0.45 * far));
      brick.updateMatrix();
      loose.setMatrixAt(i, brick.matrix);
    });
    loose.instanceMatrix.needsUpdate = true;
  };
}
