// @vitest-environment jsdom
import * as THREE from 'three';
import { allNodes, landmarkScene } from '../core/map-data';
import { getActiveDirections } from '../game/connections';
import { everyVehicle } from '../test/every-vehicle';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { buildIntersection } from './intersection';
import { lampsUnder, lightLamps, markLamp } from './lamp-light';
import { LANDMARKS } from './landmarks';
import { createVehicle } from './vehicle-factory';

const LAMP = { colour: 0xffe09a, intensity: 1, reach: 12 };

beforeAll(everyVehicle);
describe('lampsUnder', () => {
  it('lampsUnder_aMovedAndTurnedPost_returnsTheLampInWorldSpace', () => {
    const street = new THREE.Group();
    const post = new THREE.Group();
    post.position.set(10, 0, 5);
    post.rotation.y = Math.PI / 2;
    street.add(post);
    markLamp(post, LAMP, { x: 1, y: 4, z: 0 });

    const [spot] = lampsUnder(street);

    expect(spot.position.x).toBeCloseTo(10);
    expect(spot.position.y).toBeCloseTo(4);
    expect(spot.position.z).toBeCloseTo(4);
    expect(spot).toMatchObject(LAMP);
  });

  it('lampsUnder_aClonedPost_keepsItsLamp', () => {
    const street = new THREE.Group();
    const post = new THREE.Group();
    markLamp(post, LAMP, { x: 0, y: 4, z: 0 });
    const copy = post.clone();
    copy.position.x = 8;
    street.add(post, copy);

    expect(lampsUnder(street).map(({ position }) => position.x)).toEqual([0, 8]);
  });

  it('lampsUnder_aHiddenPost_leavesItsLampOut', () => {
    const street = new THREE.Group();
    const post = new THREE.Group();
    post.visible = false;
    street.add(post);
    markLamp(post, LAMP, { x: 0, y: 4, z: 0 });

    expect(lampsUnder(street)).toEqual([]);
  });

  it('lampsUnder_twoLampsOnOneHolder_returnsBoth', () => {
    const street = new THREE.Group();
    markLamp(street, LAMP, { x: -3, y: 4, z: 0 });
    markLamp(street, { ...LAMP, intensity: 0.5 }, { x: 3, y: 4, z: 0 });

    expect(lampsUnder(street).map(({ intensity }) => intensity)).toEqual([1, 0.5]);
  });
});

const FLOATS = 8;
const uniform = () => THREE.ShaderLib.standard.uniforms.lampSpots.value as Float32Array;

function look(scene: THREE.Scene, yaw = 0, { pitch = 0, height = 1.7, aspect = 1.6 } = {}) {
  const camera = new THREE.PerspectiveCamera(66, aspect, 0.05, 400);
  camera.position.y = height;
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  const draw = [undefined as unknown as THREE.WebGLRenderer, scene, camera] as const;
  scene.onBeforeRender(...draw, null as never, null as never, null as never);
  const spots = [];
  for (let i = 0; i < uniform().length && uniform()[i + 3] > 0; i += FLOATS) {
    const [x, y, z, , r, g, b] = uniform().slice(i, i + FLOATS);
    spots.push({ x, y, z, strength: r + g + b });
  }
  scene.onAfterRender(...draw, null as never, null as never, null as never);
  return spots;
}

function avenue(...depths: number[]) {
  const scene = new THREE.Scene();
  const street = new THREE.Group();
  const marks = depths.map((z) => markLamp(street, LAMP, { x: 0, y: 4, z }));
  scene.add(street);
  return { scene, marks };
}

describe('the lamp shader', () => {
  it('lampSpots_onEveryLitMaterial_isOneSharedArrayThatCloningKeeps', () => {
    for (const shader of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) {
      const { uniforms } = THREE.ShaderLib[shader];
      expect(uniforms.lampSpots.value).toBe(uniform());
      expect(THREE.UniformsUtils.clone(uniforms).lampSpots.value).toBe(uniform());
    }
  });

  it('shaderChunks_oncePatched_declareReadAndKeepTheOriginal', () => {
    const { lights_pars_begin, lights_fragment_end, lights_physical_pars_fragment } = THREE.ShaderChunk;
    expect(lights_pars_begin).toContain(`uniform vec4 lampSpots[ ${uniform().length / 4} ]`);
    expect(lights_pars_begin).toContain('getHemisphereLightIrradiance');
    expect(lights_fragment_end).toContain('#pragma unroll_loop_start');
    expect(lights_fragment_end).toContain('RE_IndirectDiffuse');
    expect(lights_physical_pars_fragment).toContain('vec3 lampGlint(');
  });
});

describe('lightLamps', () => {
  it('lightLamps_whileDrawing_writesTheLampsInViewAndThenPutsBackWhatItFound', () => {
    const { scene } = avenue(-20, 40);
    lightLamps(scene, 'high');
    uniform().fill(7);
    const found = uniform().slice();
    expect(look(scene).map(({ z }) => z)).toEqual([-20]);
    expect(uniform()).toEqual(found);
    uniform().fill(0);
    expect(look(scene, Math.PI).map(({ z }) => z)).toEqual([40]);
  });

  it('lightLamps_withMoreLampsThanRoom_keepsTheNearestAndNeverMoreThanTheTierAllows', () => {
    const { scene } = avenue(...Array.from({ length: 30 }, (_, i) => -8 - i * 3));
    const lamps = lightLamps(scene, 'high');
    const high = look(scene);
    lamps.setQuality('low');
    const low = look(scene);
    expect(high.length).toBeLessThanOrEqual(16);
    expect(low.length).toBeLessThanOrEqual(4);
    expect(Math.min(...high.map(({ z }) => z))).toBeLessThan(Math.min(...low.map(({ z }) => z)));
    expect(high.map(({ z }) => z)).toEqual(expect.arrayContaining(low.map(({ z }) => z)));
  });

  it('lightLamps_aKeyLampAmongBrighterOnes_keepsItsPlaceOnLow', () => {
    const { scene } = avenue(-12, -13, -14, -15, -16);
    const holder = new THREE.Group();
    const spec = { ...LAMP, intensity: 0.2 };
    const mark = markLamp(holder, { ...spec, key: true }, { x: 2, y: 2, z: -18 });
    scene.add(holder);
    lightLamps(scene, 'low');
    expect(look(scene).map(({ z }) => z)).toContain(-18);
    mark.key = false;
    expect(look(scene).map(({ z }) => z)).not.toContain(-18);
  });

  it('lightLamps_streetLampsBehindThePlayer_giveWayToDimmerOnesInThePicture', () => {
    const { scene } = avenue();
    const [gate, street] = [new THREE.Group(), new THREE.Group()];
    for (const side of [-1, 1]) {
      markLamp(gate, { ...LAMP, intensity: 0.8, reach: 11 }, { x: side * 3.8, y: 3.3, z: -16.6 });
      markLamp(street, { ...LAMP, reach: 13 }, { x: side * 5.5, y: 3.9, z: 8.2 });
      markLamp(street, { ...LAMP, reach: 13 }, { x: side * 8.2, y: 3.9, z: 5.5 });
    }
    scene.add(gate);
    lightLamps(scene, 'low');
    const alone = look(scene);
    expect(alone).toHaveLength(2);
    scene.add(street);
    expect(look(scene).filter(({ z }) => z < 0)).toEqual(alone);
  });

  it('lightLamps_aVehicleHiddenForARide_takesItsLampsAlong', () => {
    const { scene } = avenue();
    const taxi = new THREE.Group();
    markLamp(taxi, LAMP, { x: 0, y: 1, z: -10 });
    scene.add(taxi);
    lightLamps(scene, 'high');
    taxi.layers.disable(0);
    expect(look(scene)).toEqual([]);
    taxi.layers.enable(0);
    expect(look(scene)).toHaveLength(1);
  });

  it('lightLamps_afterAStreetChanges_followsItWithoutBeingTold', () => {
    const { scene, marks } = avenue(-20);
    lightLamps(scene, 'high');
    const [before] = look(scene);
    marks[0].intensity = 0.5;
    expect(look(scene)[0].strength).toBeCloseTo(before.strength / 2);
    marks[0].intensity = 0;
    expect(look(scene)).toEqual([]);
    marks[0].intensity = 1;
    scene.children[0].position.x = 3;
    expect(look(scene)[0].x).toBe(3);
    scene.children[0].visible = false;
    expect(look(scene)).toEqual([]);
    scene.children[0].visible = true;
    expect(look(scene)).toHaveLength(1);
    scene.clear();
    expect(look(scene)).toEqual([]);
  });

  it('lightLamps_aStreetHiddenAtFirst_lightsUpOnceItIsShown', () => {
    const { scene } = avenue(-20);
    const [street] = scene.children;
    street.visible = false;
    lightLamps(scene, 'high');
    expect(look(scene)).toEqual([]);
    street.visible = true;
    expect(look(scene)).toHaveLength(1);
  });

  it('lightLamps_whileTurning_neverSwitchesALampOnOrOffAtOnce', () => {
    const { scene } = avenue();
    const ring = new THREE.Group();
    for (let i = 0; i < 90; i++) {
      const angle = (i * Math.PI) / 45;
      const far = 12 + (i % 7) * 4;
      markLamp(ring, LAMP, { x: Math.sin(angle) * far, y: 4, z: Math.cos(angle) * far });
    }
    scene.add(ring);
    lightLamps(scene, 'high');
    const full = Math.max(...look(scene).map(({ strength }) => strength));
    let last = new Map<string, number>();
    let jump = 0;
    for (let step = 0; step < 200; step++) {
      const now = new Map(look(scene, step * 0.002).map(({ x, z, strength }) => [`${x} ${z}`, strength]));
      if (step > 0)
        for (const key of new Set([...last.keys(), ...now.keys()]))
          jump = Math.max(jump, Math.abs((now.get(key) ?? 0) - (last.get(key) ?? 0)));
      last = now;
    }
    expect(jump).toBeLessThan(full * 0.12);
  });

  it('lightLamps_onceDisposed_leavesTheSceneAlone', () => {
    const { scene } = avenue(-20);
    lightLamps(scene, 'high').dispose();
    expect(look(scene)).toEqual([]);
  });
});

describe('street lamps', () => {
  beforeEach(() => {
    installMatchMedia();
    installFakeCanvas();
  });
  afterEach(() => vi.restoreAllMocks());

  const landmarks = allNodes().flatMap(({ id }) => {
    const name = landmarkScene(id);
    return name ? [[name, id] as const] : [];
  });

  const buildOnAPhone = (id: number, theme = 'classic') => {
    const scene = new THREE.Scene();
    buildIntersection(scene, id, getActiveDirections(id), undefined, undefined, undefined, landmarkScene(id), {
      theme,
      quality: 'low',
    });
    return scene;
  };

  it.each(landmarks)('lightLamps_arrivingOnAPhoneAt_%s_lightsThePlaceWithItsOwnLamps', (name, id) => {
    const scene = buildOnAPhone(id);
    const own = lampsUnder(scene.getObjectByName(name) as THREE.Object3D);
    expect(own.filter(({ key }) => key).length).toBeLessThanOrEqual(4);
    lightLamps(scene, 'low');
    const { yaw, ...view } = LANDMARKS[name].view;
    for (const aspect of own.length > 0 ? [0.46, 1.6] : []) {
      const spots = look(scene, yaw, { ...view, aspect });
      let shining = 0;
      for (const { position, mark } of own) {
        const spot = spots.find(({ x, z }) => Math.hypot(x - position.x, z - position.z) < 0.01);
        const alone = new THREE.Scene();
        markLamp(alone, mark, { x: 0, y: 1, z: -5 });
        lightLamps(alone, 'low');
        if (spot) shining += spot.strength / look(alone)[0].strength;
      }
      expect(shining).toBeGreaterThanOrEqual(1);
    }
  });

  it.each(['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'])(
    'createVehicle_%s_addsNoRealLightButItsStationGlows',
    (theme) => {
      for (const kind of ['taxi', 'bus', 'underground', 'river'] as const)
        expect(createVehicle(kind, 7, theme).group.getObjectByProperty('isLight', true)).toBeUndefined();
      expect(lampsUnder(createVehicle('underground', 7, theme).group)).not.toEqual([]);
    }
  );

  it('buildIntersection_byDay_leavesTheStreetLampsOff', () => {
    const lit = (id: number, theme?: string) =>
      lampsUnder(buildOnAPhone(id, theme)).filter(({ hooded }) => hooded).length;
    expect(lit(100, 'harry-potter')).toBeGreaterThan(8);
    expect(lit(100, 'hunger-games')).toBe(0);
    expect(lit(100, 'barbie')).toBe(0);
    expect(lit(59)).toBe(0);
  });

  it('buildIntersection_hungerGamesLandmark_keepsItsEveningLampsLit', () => {
    const bank = landmarks.find(([name]) => name === 'bank')?.[1] ?? 0;
    const lit = lampsUnder(buildOnAPhone(bank, 'hunger-games')).filter(({ hooded }) => hooded);
    expect(lit.length).toBeGreaterThan(8);
  });
});
