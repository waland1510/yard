/** A flat card that is seen edge-on or from within shows as a hard line. */
export const mistVertex = `
  varying vec2 vUv;
  varying vec3 vSeen, vFace;
  void main(){
    vUv=uv;
    vec4 seen=modelViewMatrix*vec4(position,1.);
    vSeen=seen.xyz;
    vFace=normalize(normalMatrix*normal);
    gl_Position=projectionMatrix*seen;
  }`;

export const mistThinning = `
  varying vec3 vSeen, vFace;
  float thinned(){
    float away=length(vSeen);
    return smoothstep(1.5,6.5,away)*smoothstep(.12,.6,abs(dot(vFace,vSeen))/away);
  }`;
