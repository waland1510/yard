export const GREEN_FIRE = /* glsl */ `
  vec4 greenFire(float body, float lick) {
    float heat = smoothstep(0.0, 0.8, body) * (0.42 + 0.82 * lick);
    vec3 colour = mix(vec3(0.0, 0.05, 0.016), vec3(0.0, 0.3, 0.085), smoothstep(0.0, 0.28, heat));
    colour = mix(colour, vec3(0.035, 0.82, 0.22), smoothstep(0.22, 0.58, heat));
    colour = mix(colour, vec3(0.4, 1.3, 0.42), smoothstep(0.56, 0.84, heat));
    colour = mix(colour, vec3(1.35, 1.9, 1.0), smoothstep(0.82, 1.08, heat));
    return vec4(colour, smoothstep(0.0, 0.12, body) * (0.62 + 0.38 * smoothstep(0.1, 0.5, heat)));
  }`;
