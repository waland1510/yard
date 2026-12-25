import * as THREE from 'three';
import { modelled } from '../modelled';
import { barrel, TIN } from './trafalgar-square-tin';

export const wheel = (fine: boolean) =>
  modelled((kit) => {
    barrel(kit, fine, TIN.ink, [0, 0, 0], 0.55, 0.2);
    barrel(kit, fine, TIN.saffron, [0, 0, 0], 0.45, 0.23);
    barrel(kit, fine, TIN.gold, [0, 0, 0], 0.13, 0.32);
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * Math.PI * 2;
      kit.slab('solid', TIN.coral, [0, Math.cos(turn) * 0.27, Math.sin(turn) * 0.27], [0.27, 0.26, 0.1], [turn, 0, 0]);
    }
  });

/** The shaft lies along x and enters the toy at x = 0. */
export const windingKey = (fine: boolean) =>
  modelled((kit) => {
    barrel(kit, fine, TIN.gold, [-0.45, 0, 0], 0.085, 0.95);
    barrel(kit, fine, TIN.gold, [-0.06, 0, 0], 0.2, 0.12);
    const bow = new THREE.TorusGeometry(0.33, 0.095, fine ? 8 : 5, fine ? 22 : 10).rotateY(Math.PI / 2);
    for (const side of [-1, 1]) kit.shape(bow, 'solid', TIN.gold, [-0.98, 0, side * 0.38], [1, 0.86, 1]);
    bow.dispose();
  });
