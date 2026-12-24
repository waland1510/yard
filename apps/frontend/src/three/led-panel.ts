export const LED_PANEL = `
  vec2 ledCell(vec2 at, vec2 lamps) {
    return (floor(at * lamps) + .5) / lamps;
  }
  float ledGlow(vec2 at, vec2 lamps, vec2 cabinet) {
    vec2 spot = at * lamps;
    float blur = max(fwidth(spot.x), fwidth(spot.y));
    float lamp = 1. - smoothstep(.26, .48, length(fract(spot) - .5));
    float pattern = mix(.3 + 1.9 * lamp, 1., smoothstep(.25, .6, blur));
    vec2 box = spot / cabinet;
    vec2 edge = min(fract(box), 1. - fract(box)) * cabinet;
    float joint = smoothstep(0., max(blur * 1.3, .2), min(edge.x, edge.y));
    float drift = fract(sin(dot(floor(box), vec2(12.9898, 78.233))) * 43758.5453);
    return pattern * mix(.55, 1., joint) * (.93 + .14 * drift);
  }`;
