import * as THREE from 'three';
import { CONE, FINE_RING } from '../front-shapes';
import { modelled } from '../modelled';
import { lit, type Point, tinted } from '../street-kit';

const MERIDIAN = new THREE.TorusGeometry(1, 0.014, 4, 18, Math.PI);
const LIGHT = 0x6fd8ff;

const arena = () =>
  modelled((kit) => {
    kit.shape(FINE_RING, 'solid', lit(LIGHT, 1.3), [0, 0, 0], [1, 1, 0.3], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * Math.PI * 2;
      const [x, z] = [Math.cos(turn), Math.sin(turn)];
      kit.rod('solid', tinted(LIGHT, 0.9), [x * 0.16, 0, z * 0.16], [x * 0.95, 0, z * 0.95], 0.009);
    }
    for (let i = 0; i < 4; i++)
      kit.shape(MERIDIAN, 'solid', tinted(LIGHT, 0.75), [0, 0, 0], [1, 1, 1], [0, (i * Math.PI) / 4, 0]);
    kit.shape(CONE, 'solid', lit(0xffc24a, 1.6), [0, 0, 0], [0.09, 0.22, 0.09]);
    for (let i = 0; i < 7; i++) {
      const [turn, reach] = [i * 2.4, 0.4 + (i % 3) * 0.22];
      const blip = i === 3 ? lit(0xff4a3a, 1.8) : lit(0xffb84a, 1.8);
      kit.ball('solid', blip, [Math.cos(turn) * reach, 0.04, Math.sin(turn) * reach], [0.04, 0.04, 0.04]);
    }
  });

export function arenaHologram(group: THREE.Group, [x, y, z]: Point, size = 1) {
  const light = new THREE.Mesh(arena(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  light.name = 'capitol-hologram';
  light.position.set(x, y, z);
  light.scale.setScalar(size);
  group.add(light);
  return (t: number) => {
    light.rotation.y = t * 0.35;
    light.position.y = y + Math.sin(t * 1.3) * 0.04;
  };
}
