import * as THREE from 'three';
import { createWeather } from './weather';

const visible = (scene: THREE.Scene) => scene.children.filter((child) => child.visible).map((child) => child.type);

function drops(scene: THREE.Scene): THREE.BufferGeometry {
  const [rain] = scene.children;
  if (!(rain instanceof THREE.LineSegments)) throw new Error('no rain');
  return rain.geometry;
}

it('weather_stationArrivalAndDeparture_respectsTierAndRestoresRain', () => {
  const scene = new THREE.Scene();
  const weather = createWeather(scene);
  weather.setStyle('streaks');
  expect(visible(scene)).toEqual([]);
  weather.setEnabled(true);
  weather.tick(0.016, 1);
  expect(visible(scene)).toEqual(['LineSegments']);
  weather.setEnabled(false);
  expect(visible(scene)).toEqual([]);
  weather.setStyle('none');
  weather.setEnabled(true);
  expect(visible(scene)).toEqual([]);
  weather.setStyle('drops');
  weather.setEnabled(true);
  expect(visible(scene)).toEqual(['LineSegments']);
  weather.dispose();
  expect(scene.children).toHaveLength(0);
});

it('weather_untilAStyleIsChosen_staysDry', () => {
  const scene = new THREE.Scene();
  createWeather(scene).setEnabled(true);
  expect(visible(scene)).toEqual([]);
});

it('weather_builtTwice_fallsTheSameWay', () => {
  const [one, two] = [new THREE.Scene(), new THREE.Scene()];
  createWeather(one);
  createWeather(two);
  expect(drops(one).getAttribute('position').array).toEqual(drops(two).getAttribute('position').array);
});

it('weather_drizzle_drawsFewerDropsThanAShower', () => {
  const scene = new THREE.Scene();
  const weather = createWeather(scene);
  weather.setStyle('streaks');
  const shower = drops(scene).drawRange.count;
  weather.setStyle('drops');
  expect(drops(scene).drawRange.count).toBeLessThan(shower);
});

describe('setSeason', () => {
  const SEASON_DRIFT = 'season-drift';
  const falling = (scene: THREE.Scene) => scene.children.filter(({ visible }) => visible).map(({ name }) => name);
  const pieces = (scene: THREE.Scene) => {
    const drift = scene.getObjectByName(SEASON_DRIFT);
    if (!(drift instanceof THREE.Points)) throw new Error('nothing in the air');
    return drift.geometry.drawRange.count;
  };

  it('setSeason_inWinter_snowsInsteadOfRaining', () => {
    const scene = new THREE.Scene();
    const weather = createWeather(scene);
    weather.setStyle('streaks');
    weather.setEnabled(true);
    weather.setSeason('winter');
    expect(falling(scene)).toEqual([SEASON_DRIFT]);
    weather.setSeason('autumn');
    expect(falling(scene)).toEqual(['rain', SEASON_DRIFT]);
    weather.setSeason(null);
    expect(falling(scene)).toEqual(['rain']);
    weather.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('setSeason_onAPhone_dropsFarFewerFlakes', () => {
    const scene = new THREE.Scene();
    const weather = createWeather(scene);
    weather.setSeason('winter');
    const blizzard = pieces(scene);
    weather.setQuality('low');
    expect(pieces(scene)).toBeLessThan(blizzard / 2);
    weather.setSeason('spring');
    expect(pieces(scene)).toBeLessThan(blizzard / 10);
  });
});

it('setRoofs_afterOneIsGone_forgetsIt', () => {
  const scene = new THREE.Scene();
  const weather = createWeather(scene);
  const [rain] = scene.children;
  const { roofHigh } = ((rain as THREE.LineSegments).material as THREE.ShaderMaterial).uniforms;
  const room = new THREE.Box3(new THREE.Vector3(1, 0, 1), new THREE.Vector3(3, 3, 3));
  weather.setRoofs(Array.from({ length: 9 }, () => room));
  expect(roofHigh.value.every((corner: THREE.Vector3) => corner.equals(room.max))).toBe(true);
  weather.setRoofs([room]);
  expect(roofHigh.value.map((corner: THREE.Vector3) => corner.y)).toEqual([3, 0, 0, 0, 0, 0]);
});

it('setRoofs_ofMoreRoomsThanFitInTheShader_keepsTheNearestDry', () => {
  const scene = new THREE.Scene();
  const weather = createWeather(scene);
  const [rain] = scene.children;
  if (!(rain instanceof THREE.LineSegments)) throw new Error('no rain');
  const row = Array.from({ length: 9 }, (_, i) =>
    new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(i * 9, 2, 0), new THREE.Vector3(2, 4, 8))
  );
  weather.setRoofs(row);
  const camera = new THREE.PerspectiveCamera();
  const coveredFrom = (x: number) => {
    camera.position.set(x, 1.7, 0);
    camera.updateMatrixWorld();
    Reflect.apply(rain.onBeforeRender, rain, [null, scene, camera]);
    const low: THREE.Vector3[] = rain.material.uniforms.roofLow.value;
    return low.map(({ x }) => (x + 1) / 9).sort((a, b) => a - b);
  };
  expect(coveredFrom(72)).toEqual([3, 4, 5, 6, 7, 8]);
  expect(coveredFrom(0)).toEqual([0, 1, 2, 3, 4, 5]);
  weather.setRoofs(row.slice(0, 1));
  expect(coveredFrom(72).filter((at) => at === 0)).toHaveLength(1);
});
