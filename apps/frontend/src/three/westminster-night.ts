import * as THREE from 'three';
import { noise, vertexShader } from './night-shaders';
import { CLOCK_DEPTH, CLOCK_X } from './westminster-clock';

export function westminsterNight(group: THREE.Group) {
  const time = { value: 0 };
  function layer(name: string, width: number, height: number, y: number, z: number, fragment: string, phase = 0) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader,
      uniforms: { time, phase: { value: phase } },
      fragmentShader: `
        varying vec2 vUv;
        uniform float time, phase;
        ${noise}
        ${fragment}
      `,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    plane.name = name;
    plane.position.set(0, y, z);
    group.add(plane);
    return plane;
  }

  layer(
    'midnight-moon',
    214,
    94,
    47,
    -72,
    `
    void main(){
      vec2 p=vUv*vec2(214.,94.);
      vec2 delta=p-vec2(96.,36.);
      float d=length(delta*vec2(1.,.93));
      float moon=1.-smoothstep(4.72,4.88,d);
      float halo=exp(-.097*d);
      vec2 q=p*vec2(.061,.198)+vec2(.045*time,0.);
      q.y+=noiseAt(q*.37)*.83;
      float cloud=.58*noiseAt(q)+.29*noiseAt(q*2.14)+.16*noiseAt(q*4.7)+.083*noiseAt(q*9.);
      float veil=smoothstep(.34,.74,cloud);
      float terrain=.32*noiseAt(p*1.27)+.14*noiseAt(p*3.4);
      vec3 light=vec3(.54,.8,1.)*(moon*(1.57-terrain)+halo*halo*.72);
      vec3 cloudColor=mix(vec3(.006,.013,.034),vec3(.15,.28,.38),halo)*(.36+cloud);
      float edge=smoothstep(0.,.16,min(vUv.x,1.-vUv.x))*smoothstep(0.,.21,vUv.y)*(1.-smoothstep(.78,1.,vUv.y));
      gl_FragColor=vec4(mix(light,cloudColor,veil*.79),edge*max(veil*.87,min(1.,moon+halo*3.)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  );

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(158, 27),
    new THREE.ShaderMaterial({
      uniforms: { time, tower: { value: new THREE.Vector2(CLOCK_X, CLOCK_DEPTH) } },
      vertexShader: `
      varying vec2 point;
      varying vec3 eye;
      void main(){
        point=position.xy+vec2(0.,27.6);
        eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        eye.y+=27.6;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 point;
      varying vec3 eye;
      uniform vec2 tower;
      uniform float time;
      ${noise}
      void main(){
        vec2 p=point;
        float swell=noiseAt(p*vec2(.57,3.7)+vec2(time*.35,-time*.48));
        float chop=noiseAt(p*vec2(1.62,11.)+vec2(-time*.51,time*.91));
        float grain=noiseAt(p*vec2(5.,31.)+.55*time);
        float distortion=(swell-.5)*1.22+(chop-.5)*1.42+(grain-.5)*.78;
        float glint=smoothstep(.43,.82,.61*chop+.39*grain);
        float ray=(p.x-eye.x)/max(.1,p.y-eye.y);
        float x=eye.x+ray*(tower.y-eye.y)+distortion*(.71+(tower.y-p.y)*.16);
        float h=eye.z*(tower.y-p.y)/max(.1,p.y-eye.y)+distortion*2.;
        float building=smoothstep(-47.,-42.,x)*(1.-smoothstep(12.,17.,x));
        float gold=building*smoothstep(.04,.86,noiseAt(vec2(x*.57,h*.37)));
        float lights=exp(-abs(mod(x+1.4,2.8)-1.4)*4.);
        float shaft=exp(-abs(x-tower.x)*.33);
        float moon=exp(-abs(ray+.153+distortion*.073)*15.);
        vec3 c=vec3(.002,.011,.036)+vec3(.009,.038,.075)*(.25+swell*.43+glint);
        c+=vec3(.87,.255,.025)*(.044+glint)*(.63*gold+shaft+.47*lights);
        c+=vec3(.36,.66,.94)*moon*(.05+1.21*glint);
        c+=vec3(.008,.125,.112)*smoothstep(12.,17.,x)*chop;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  water.name = 'westminster-thames';
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.048, -27.6);
  group.add(water);
  // Independent wisps at three depths reveal and obscure the opposite shore.
  for (const [i, d] of [38, 29, 19].entries()) {
    const height = 9.7 - i * 2.11;
    layer(
      'thames-fog',
      d * 3,
      height,
      height * 0.5,
      -d,
      `
      void main(){
        vec2 p=vUv*vec2(9.,2.)+vec2(phase*17.-time*(.063+.025*phase),0.);
        p.y+=.49*noiseAt(p*1.64+time*.065);
        float n=noiseAt(p)+.5*noiseAt(p*2.24-time*.081)+.24*noiseAt(p*5.61);
        float density=smoothstep(.46,1.23,n-.16*vUv.y)*(1.-smoothstep(.12,.97,vUv.y));
        float edge=smoothstep(0.,.17,min(vUv.x,1.-vUv.x))*smoothstep(0.,.24,vUv.y);
        gl_FragColor=vec4(vec3(.16,.29,.52),density*edge*(.78-.08*phase));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      i
    );
  }
  return time;
}
