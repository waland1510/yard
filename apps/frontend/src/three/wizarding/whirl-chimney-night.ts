export const NIGHT = /* glsl */ `
  uniform float haze;
  const vec3 MIST = vec3(0.05, 0.026, 0.086);
  const vec3 OURS = vec3(2.4, 0.86, 0.48);
  float misty(float high, float away) {
    return clamp(max(1.0 - exp(-away * away * haze), smoothstep(-5.0, -19.0, high)), 0.0, 1.0);
  }
  vec3 nightly(vec3 base, vec3 n, float high, float away, vec3 glow) {
    vec3 light = vec3(0.05, 0.043, 0.105) * (0.65 + 0.35 * n.y);
    light += vec3(0.32, 0.38, 0.66) * max(dot(n, vec3(-0.55, 0.66, 0.51)), 0.0);
    light += vec3(0.26, 0.08, 0.11) * max(dot(n, vec3(0.76, -0.2, -0.62)), 0.0);
    return mix(base * (light + glow), MIST, misty(high, away));
  }`;

export const MASONRY = /* glsl */ `
  vec3 brickwork(vec3 spot, vec3 n) {
    vec2 at = vec2(abs(n.x) > 0.7 ? spot.z : spot.x, spot.y) / vec2(1.1, 0.38);
    at.x += 0.5 * mod(floor(at.y), 2.0);
    vec2 rim = abs(fract(at) - 0.5);
    vec2 soft = clamp(fwidth(at), 0.001, 0.4);
    float gap = max(smoothstep(0.475 - soft.x, 0.475 + soft.x, rim.x), smoothstep(0.43 - soft.y, 0.43 + soft.y, rim.y));
    vec3 brick = mix(vec3(0.17, 0.06, 0.09), vec3(0.34, 0.14, 0.17), hash(floor(at) * 0.37));
    return mix(brick, vec3(0.13, 0.11, 0.12), gap * 0.6 * (1.0 - 2.0 * max(soft.x, soft.y)));
  }
  vec3 clay(float tint, vec3 spot) {
    vec3 base = tint < 0.3 ? vec3(0.45, 0.19, 0.105) : tint < 0.5 ? vec3(0.55, 0.4, 0.24)
      : tint < 0.7 ? vec3(0.13, 0.2, 0.25) : tint < 0.85 ? vec3(0.32, 0.1, 0.09) : vec3(0.2, 0.36, 0.33);
    float round = atan(spot.z, spot.x) / TAU;
    base *= 0.72 + 0.42 * noise(spot.xz * 1.7 + spot.y * 1.3);
    float runs = noiseRound(vec2(round * 23.0, spot.y * 0.35), 23.0);
    return base * (1.0 - 0.72 * smoothstep(-3.4 + 2.4 * runs, 0.4, spot.y));
  }`;

export const EMBERS = /* glsl */ `
  const vec3 COPPER = vec3(1.0, 0.43, 0.15);
  const vec3 ROSE = vec3(1.0, 0.16, 0.31);
  const vec3 VIOLET = vec3(0.42, 0.13, 0.95);
  vec3 embery(float t) {
    return t < 0.5 ? mix(COPPER, ROSE, t * 2.0) : mix(ROSE, VIOLET, t * 2.0 - 1.0);
  }`;
