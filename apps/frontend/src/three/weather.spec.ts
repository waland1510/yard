import * as THREE from 'three';
import { createWeather } from './weather';

it('weather_stationArrivalAndDeparture_respectsTierAndRestoresRain', () => {
  const scene = new THREE.Scene();
  const weather = createWeather(scene);
  const visible = () => scene.children.filter((child) => child.visible).map((child) => child.type);
  weather.setStyle('streaks');
  expect(visible()).toEqual([]);
  weather.setEnabled(true);
  weather.tick(0.016, 1);
  expect(visible()).toEqual(['LineSegments']);
  weather.setEnabled(false);
  expect(visible()).toEqual([]);
  weather.setStyle('none');
  weather.setEnabled(true);
  expect(visible()).toEqual([]);
  weather.setStyle('drops');
  weather.setEnabled(true);
  expect(visible()).toEqual(['Points']);
  weather.dispose();
  expect(scene.children).toHaveLength(0);
});
