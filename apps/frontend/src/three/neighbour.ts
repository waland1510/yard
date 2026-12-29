import type * as THREE from 'three';
import { DYES } from './figure-bones';
import { figureHead } from './figure-heads';
import { type Grain, mix, smooth } from './figure-sculpt';
import { keptFaces } from './kept-faces';
import { type StillLook, type StillPose, stillFigure } from './still-figure';

export type Dress = 'plain' | 'fine' | 'whole';

const COARSE: Record<Exclude<Dress, 'whole'>, ReadonlySet<number>> = {
  plain: new Set([DYES.coat, DYES.legs, DYES.shoes, DYES.shirt, DYES.trim]),
  fine: new Set([DYES.legs, DYES.shoes]),
};

/** Lies above the hem of every haircut in figure-heads and every wig, or the skull shows. */
function hairline(angle: number) {
  const away = Math.abs(angle);
  return mix(mix(0.155, 0.108, smooth(0.6, 1.2, away)), 0.035, smooth(1.9, 2.7, away));
}

let bare: readonly boolean[] | undefined;

function face(head: THREE.BufferGeometry) {
  if (!bare) {
    const { position } = figureHead('near').attributes;
    bare = Array.from({ length: position.count }, (_, i) => {
      return position.getY(i) < hairline(Math.atan2(position.getX(i), position.getZ(i)));
    });
  }
  const seen = bare;
  const corners = head.index?.array ?? [];
  const faces = new Set<number>();
  for (let i = 0; i < corners.length; i += 3)
    if (seen[corners[i]] || seen[corners[i + 1]] || seen[corners[i + 2]])
      for (let k = 0; k < 3; k++) faces.add(corners[i + k]);
  return keptFaces(head, (corner) => faces.has(corner));
}

export function neighbour(look: StillLook, pose: StillPose, grain: Grain, dress: Dress = 'plain') {
  const far = () => stillFigure(look, pose, 'far');
  if (grain === 'far') {
    const { body, head } = far();
    return [body, ...head];
  }
  const { wig } = look;
  const { body, head, dye } = stillFigure({ ...look, wig: wig && (() => wig('far')) }, pose, 'near');
  const [skull, ...rest] = head;
  const isWhole = !!wig || look.hairstyle === 'none';
  const looks = [isWhole ? skull : face(skull), ...rest];
  if (dress === 'whole') return [body, ...looks];
  const coarse = far();
  return [
    keptFaces(body, (corner) => !COARSE[dress].has(dye.getX(corner))),
    keptFaces(coarse.body, (corner) => COARSE[dress].has(coarse.dye.getX(corner))),
    ...looks,
  ];
}
