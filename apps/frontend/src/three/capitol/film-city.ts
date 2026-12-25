import * as THREE from 'three';
import { allNodes, type LandmarkScene, landmarkScene } from '../../core/map-data';
import { paintTexture } from '../canvas-textures';
import { type CityLook, type CityStage, LONDON, LONDON_STREETS } from '../city-look';
import { CITY_HAZE_RANGE, cityPosition } from '../night-scale';
import { makeRng, pickFloat } from '../rng';
import { type Beam, hovercraft, type Patrol, searchlights } from './sky';

const EMBER = 0x3c2428;

const STOPS = new Map(
  allNodes().flatMap(({ id }) => {
    const landmark = landmarkScene(id);
    return landmark ? [[landmark, id] as const] : [];
  })
);

function over(landmark: LandmarkScene, height: number): [number, number, number] {
  const at = cityPosition(STOPS.get(landmark) ?? 0);
  return [at.x, height, at.z];
}

/** The lamps stand a little way from their stops, so the beams cross over them and not through the camera's subject. */
const LAMPS: readonly (readonly [LandmarkScene, number, number])[] = [
  ['buckingham-palace', -1.2, 0.9],
  ['westminster', 1.1, 1],
  ['st-pauls', -1, -1.2],
  ['tower-hill', 1.2, -0.8],
  ['trafalgar-square', 0.9, -1.1],
  ['kings-cross', -1.1, -0.9],
];

/** Outside the town, so that they never hang between the camera and the route. */
const PATROLS: readonly Patrol[] = [
  { centre: [0, 7.5, 0], radius: 74, speed: 3.2, from: 0.4, scale: 0.42 },
  { centre: [0, 9, 0], radius: 81, speed: -2.6, from: 2.6, scale: 0.5 },
  { centre: [-6, 8, 4], radius: 77, speed: 2.9, from: 4.5, scale: 0.42 },
];

function emberSky(): THREE.CanvasTexture {
  const rng = makeRng(74);
  const haze = new THREE.Color(EMBER).getStyle();
  const texture = paintTexture(1024, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#07080f');
    gradient.addColorStop(0.28, '#171a2a');
    gradient.addColorStop(0.4, '#3a2a34');
    gradient.addColorStop(0.46, '#7a4030');
    // The ground ends short of the horizon, so the sky down there has to look like the haze over it.
    gradient.addColorStop(0.5, haze);
    gradient.addColorStop(0.64, haze);
    gradient.addColorStop(1, '#100a0c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(255, 236, 214, ${pickFloat(rng, 0.15, 0.8)})`;
      const size = rng() < 0.1 ? 1.6 : 0.8;
      ctx.fillRect(rng() * 1024, rng() * 200, size, size);
    }
  });
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

/** The arena's force field over the park, which only shows where the light catches it. */
function forceField(group: THREE.Group, fine: boolean) {
  const [x, , z] = over('hyde-park', 0);
  const dome = new THREE.SphereGeometry(7.5, fine ? 24 : 12, fine ? 8 : 5, 0, Math.PI * 2, 0, Math.PI / 2);
  const shimmer = new THREE.MeshBasicMaterial({
    color: 0x9fd8ff,
    wireframe: true,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const field = new THREE.Mesh(dome, shimmer);
  field.name = 'force-field';
  field.position.set(x, 0, z);
  field.scale.y = 0.55;
  field.renderOrder = 3;
  group.add(field);
  return (t: number) => {
    shimmer.opacity = 0.08 + 0.05 * Math.sin(t * 0.8);
    field.rotation.y = t * 0.02;
  };
}

function raise({ group, plan }: CityStage) {
  const beams: Beam[] = LAMPS.map(([landmark, dx, dz], i) => {
    const [x, , z] = over(landmark, 0);
    return { at: [x + dx, 0.9, z + dz], reach: 17, speed: 0.3, from: i * 1.3 };
  });
  const moving = [
    hovercraft(group, PATROLS, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x5a6472, fog: false })),
    searchlights(group, beams, 0.22),
    forceField(group, plan !== null),
  ];
  return (t: number) => {
    for (const move of moving) move(t);
  };
}

export const CAPITOL_CITY: CityLook = {
  paint: {
    ...LONDON.paint,
    haze: EMBER,
    hazeRange: CITY_HAZE_RANGE,
    ground: { fine: 0x1a1516, plain: 0x150f12 },
    shade: [
      [0.07, 0.05, 0.05],
      [0.2, 0.17, 0.2],
    ],
    moon: [0.62, 0.58, 0.62],
    bricks: [
      [0.4, 0.37, 0.33],
      [0.32, 0.3, 0.28],
      [0.46, 0.43, 0.38],
    ],
    slates: [
      [0.13, 0.14, 0.17],
      [0.2, 0.16, 0.1],
      [0.17, 0.18, 0.2],
    ],
    lamplight: { walls: [1, 0.5, 0.16], kerbs: [1, 0.56, 0.22], roads: [1, 0.5, 0.18] },
    streets: { ...LONDON_STREETS, tarmac: [0.075, 0.07, 0.07], kerb: [0.2, 0.19, 0.18] },
    windows: [
      [1, 0.62, 0.24],
      [1, 0.84, 0.6],
      [0.95, 0.3, 0.22],
    ],
    shops: [
      [1, 0.7, 0.3],
      [0.95, 0.2, 0.16],
      [0.9, 0.75, 0.3],
      [0.95, 0.95, 1],
    ],
    glass: [
      [0.07, 0.07, 0.09],
      [1, 0.8, 0.5],
      [0.95, 0.42, 0.3],
    ],
    lamps: { main: [2.6, 1.25, 0.4], side: [1.8, 0.86, 0.28], pale: [1.25, 1.15, 1], bank: [2.3, 1.5, 0.8] },
    embankment: 0x8a8378,
    bridges: { deck: 0xb9b2a4, rail: 0xd8c27a, pier: 0xc4bdb0 },
    river: { deep: [0.016, 0.02, 0.034], sheen: [0.05, 0.045, 0.06], lamp: [1, 0.5, 0.18] },
    plain: {
      wall: '#3a3136',
      dark: '#2a2328',
      warm: '#ffb866',
      cool: '#ff8a6a',
      roof: 0x4a4048,
      road: 0x33282a,
      lamp: [2.5, 1.25, 0.45],
      stop: 0xe7c15a,
      skyline: [0.66, 0.4, 0.22],
    },
  },
  sky: emberSky,
  label: { font: '700 48px "Trajan Pro", "Cinzel", Georgia, serif', colour: '#ffe7b8', shadow: 'rgba(20,6,6,0.95)' },
  without: [],
  clearings: [],
  raise,
};
