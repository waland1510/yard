import * as THREE from 'three';
import { type CordonStyle, PANEL } from './cordon-styles';
import type { Direction } from './directions';
import { growHedge, underLeaves } from './foliage';
import { bushColours } from './foliage-season';
import { FrontKit } from './front-kit';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import type { StreetKit } from './street-kit';
import { PAVEMENT_Y } from './street-plan';

type Spot = readonly [x: number, z: number];

export interface Limit {
  line: readonly Spot[];
  of?: 'hedge' | 'scenery';
  only?: QualityTier;
  road?: Direction;
  ground?: (x: number, z: number) => number;
}

interface Piece {
  x: number;
  y: number;
  z: number;
  yaw: number;
  wide: number;
}

const HEDGE = { wide: 2.4, tall: 1.25, thick: 0.8 } as const;
export const UNCLIMBED = 3;
const ROOTED = 0.4;
const SPAN = 3;
const WHITE = new THREE.Color(1, 1, 1);

export const through = (...metres: readonly number[]): readonly Spot[] =>
  metres.flatMap((x, i): Spot[] => (i % 2 ? [] : [[x, metres[i + 1]]]));

export const onBothSides = (axis: 'x' | 'z', ...limits: readonly Limit[]): readonly Limit[] =>
  limits.flatMap((limit) => [
    limit,
    { ...limit, line: limit.line.map(([x, z]): Spot => (axis === 'x' ? [-x, z] : [x, -z])) },
  ]);

export function limitsAt(limits: readonly Limit[], tier: QualityTier, roads: readonly Direction[]): readonly Limit[] {
  const open = new Set(roads);
  return limits.filter(({ only = tier, road }) => only === tier && (!road || open.has(road)));
}

function stretches({ line, ground = () => PAVEMENT_Y }: Limit, size: number): Piece[][] {
  return line.slice(1).map(([toX, toZ], i) => {
    const [fromX, fromZ] = line[i];
    const long = Math.hypot(toX - fromX, toZ - fromZ);
    const count = Math.max(1, Math.round(long / size));
    return Array.from({ length: count }, (_, n) => {
      const [x, z] = [toX - fromX, toZ - fromZ].map((way) => (way * (n + 0.5)) / count);
      const at = [fromX + x, fromZ + z] as const;
      return {
        x: at[0],
        y: ground(...at),
        z: at[1],
        yaw: Math.atan2(fromZ - toZ, toX - fromX),
        wide: long / count,
      };
    });
  });
}

const isBarrier = ({ of }: Limit) => of === undefined;

export const limitPanels = (limits: readonly Limit[]): THREE.Matrix4[] =>
  limits.filter(isBarrier).flatMap((limit) =>
    stretches(limit, PANEL)
      .flat()
      .map(({ x, y, z, yaw, wide }) =>
        new THREE.Matrix4()
          .makeRotationY(yaw)
          .setPosition(x, y, z)
          .multiply(new THREE.Matrix4().makeTranslation(-wide / 2, 0, 0))
          .scale(new THREE.Vector3(wide / PANEL, 1, 1))
      )
  );

export function drawLimits(kit: StreetKit, style: CordonStyle, limits: readonly Limit[]) {
  const post = (x: number, y: number, z: number) =>
    kit.at(x, y, z, Math.atan2(-x, -z), () => kit.stall((own) => style.post(own, 'wall'), { afar: new FrontKit() }));
  for (const limit of limits.filter(isBarrier)) {
    for (const pieces of stretches(limit, PANEL))
      for (let i = 0; i < pieces.length; i += SPAN) {
        if (i > 0 && pieces.length - i < 2) continue;
        const { x, y, z, yaw, wide } = pieces[i];
        post(x - (Math.cos(yaw) * wide) / 2, y, z + (Math.sin(yaw) * wide) / 2);
      }
    const [x, z] = limit.line[limit.line.length - 1];
    post(x, limit.ground?.(x, z) ?? PAVEMENT_Y, z);
  }
  const hedges = limits.filter(({ of }) => of === 'hedge').flatMap((limit) => stretches(limit, HEDGE.wide).flat());
  if (hedges.length > 0) plant(kit, style.hedge, hedges);
}

function plant(kit: StreetKit, colour: number, pieces: readonly Piece[]) {
  const { wide, tall, thick } = HEDGE;
  const colours = bushColours([colour]);
  const leaves = kit.fine ? [3, 5].map((seed) => growHedge(makeRng(seed), { size: [wide, tall, thick], colours })) : [];
  pieces.forEach((piece, i) =>
    kit.at(piece.x, piece.y, piece.z, piece.yaw, () => {
      if (!kit.fine) {
        const high = tall - (i % 3) * 0.05;
        kit.box('leaf', colours[0], [0, -ROOTED, 0], [piece.wide, high + ROOTED, thick]);
        return;
      }
      const inside = underLeaves(colours[0]);
      kit.box('solid', inside, [0, -ROOTED, 0], [piece.wide - 0.1, tall + ROOTED - 0.08, thick - 0.16]);
      kit.shape(leaves[i % leaves.length], 'leaf', WHITE, [0, 0, 0], [piece.wide / wide, 1, 1]);
    })
  );
  for (const each of leaves) each.dispose();
}

export const limitSolids = (limits: readonly Limit[], thick: number): THREE.Mesh[] =>
  limits.flatMap((limit) =>
    stretches(limit, limit.of === 'hedge' ? HEDGE.wide : PANEL)
      .flat()
      .map(({ x, y, z, yaw, wide }) => {
        const deep = limit.of === 'hedge' ? HEDGE.thick : thick;
        const solid = new THREE.Mesh(
          new THREE.BoxGeometry(wide, UNCLIMBED + ROOTED, deep).translate(0, (UNCLIMBED - ROOTED) / 2, 0)
        );
        solid.position.set(x, y, z);
        solid.rotation.y = yaw;
        solid.updateMatrixWorld();
        return solid;
      })
  );
