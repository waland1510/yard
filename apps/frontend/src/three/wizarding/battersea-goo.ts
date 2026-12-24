import * as THREE from 'three';
import { markRestless } from '../mesh-flags';
import { noise } from '../night-shaders';

/** Brew that shines by itself but still looks round and wet. */
export function goo(deep: number, bright: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { deep: { value: new THREE.Color(deep) }, bright: { value: new THREE.Color(bright) } },
    vertexShader: `
      varying vec3 face;
      void main(){
        vec4 at=vec4(position,1.);
        vec3 out_=normal;
        #ifdef USE_INSTANCING
          at=instanceMatrix*at;
          out_=mat3(instanceMatrix)*normal;
        #endif
        face=normalize(mat3(modelViewMatrix)*out_);
        gl_Position=projectionMatrix*modelViewMatrix*at;
      }`,
    fragmentShader: `
      uniform vec3 deep, bright;
      varying vec3 face;
      void main(){
        vec3 n=normalize(face);
        float light=clamp(.5+.5*dot(n,normalize(vec3(-.35,.8,.5))),0.,1.);
        vec3 c=mix(deep,bright,light*light);
        float rim=1.-abs(n.z);
        c+=bright*.5*rim*rim*rim;
        c+=vec3(1.1,1.2,.8)*smoothstep(.93,.985,dot(n,normalize(vec3(-.4,.62,.68))));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** One sheet of fire, a metre wide and high before it is scaled, standing on its lower edge. */
export function fire(name: string) {
  const time = { value: 0 };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 at;
        void main(){
          at=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 at;
        uniform float time;
        ${noise}
        void main(){
          float x=(at.x-.5)*2.;
          vec2 p=vec2(x*4.6,at.y*2.1-time*1.9);
          float lick=noiseAt(p+vec2(.5*sin(at.y*5.+time*3.),0.))*.66+noiseAt(p*vec2(2.3,2.1)-time*.7)*.34;
          float tall=(1.-x*x)*(.38+.75*noiseAt(vec2(x*3.4+7.,time*1.3)));
          float heat=smoothstep(0.,.34,lick*.55+tall-at.y*1.25-.12);
          vec3 c=mix(vec3(1.5,.2,.03),vec3(1.7,.62,.08),heat);
          c=mix(c,vec3(1.9,1.25,.42),smoothstep(.7,1.1,heat*(1.25-at.y)));
          gl_FragColor=vec4(c,heat*smoothstep(.02,.16,at.y-.16*x*x)*.85);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  mesh.name = name;
  mesh.renderOrder = 2;
  markRestless(mesh);
  return { mesh, time };
}
