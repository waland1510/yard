/**
 * The swell, the chop and the grain of a painted river. They ring the player, who only turns, so every crest stays
 * several pixels long out to the far bank: crests of a single pixel flicker as white specks.
 */
export const ringedWaves = `
  vec3 ringedWaves(vec2 p,float time){
    vec2 at=vec2(atan(p.x,p.y),-inversesqrt(length(p)));
    return vec3(
      noiseAt(at*vec2(9.,215.)+vec2(.35,-.48)*time),
      noiseAt(at*vec2(36.,960.)+vec2(-.51,.91)*time),
      noiseAt(at*vec2(90.,1870.)+.55*time)
    );
  }`;
