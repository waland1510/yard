const MOON = 'normalize(vec3(0.23, 0.2, -1.0))';

export const THEATRE = /* glsl */ `
  const vec3 MOON = ${MOON};
  const vec3 GLOW = vec3(1.0, 0.66, 0.36);

  vec3 veiled(float turn) {
    vec3 colour = mix(vec3(0.02, 0.034, 0.115), vec3(0.06, 0.05, 0.18), smoothstep(-1.0, -0.1, turn));
    colour = mix(colour, vec3(0.24, 0.085, 0.19), smoothstep(-0.2, 0.55, turn));
    colour = mix(colour, vec3(0.53, 0.2, 0.13), smoothstep(0.5, 0.88, turn));
    return mix(colour, vec3(0.74, 0.4, 0.17), smoothstep(0.86, 1.0, turn));
  }
  vec3 airy(vec3 dir) {
    vec3 flat3 = normalize(vec3(dir.x, 0.0, dir.z) + vec3(0.0, 0.0, 1e-4));
    float down = smoothstep(0.0, -0.9, dir.y);
    return veiled(dot(flat3, normalize(vec3(MOON.x, 0.0, MOON.z)))) * mix(0.86, 0.34, down);
  }
  float fibre(vec2 at) {
    float long2 = noise(at * vec2(7.0, 90.0)) + noise(at * vec2(80.0, 9.0) + 31.0);
    return 0.9 + 0.1 * long2 + 0.09 * (noise(at * 150.0) - 0.5);
  }`;

export const TONES = {
  ink: 0,
  indigo: 1,
  petrol: 2,
  teal: 3,
  plum: 4,
  rose: 5,
  ochre: 6,
  cream: 7,
  moss: 8,
  leaf: 9,
  water: 10,
  gold: 11,
} as const;
export type Tone = keyof typeof TONES;

export const TONED = /* glsl */ `
  vec3 toned(float tint) {
    int k = int(tint + 0.5);
    if (k == 0) return vec3(0.045, 0.06, 0.14);
    if (k == 1) return vec3(0.085, 0.09, 0.25);
    if (k == 2) return vec3(0.03, 0.14, 0.2);
    if (k == 3) return vec3(0.05, 0.25, 0.27);
    if (k == 4) return vec3(0.21, 0.07, 0.2);
    if (k == 5) return vec3(0.46, 0.13, 0.13);
    if (k == 6) return vec3(0.56, 0.29, 0.075);
    if (k == 7) return vec3(0.76, 0.63, 0.44);
    if (k == 8) return vec3(0.09, 0.2, 0.09);
    if (k == 9) return vec3(0.24, 0.37, 0.11);
    if (k == 10) return vec3(0.035, 0.2, 0.46);
    return vec3(0.95, 0.62, 0.17);
  }`;
