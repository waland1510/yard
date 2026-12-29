import type * as THREE from 'three';
import type { RoomKind } from './room-picture';
import { VISITS } from './window-guests';
import { HOME_HANGINGS, HOME_THINGS, rug } from './window-home';
import type { Block } from './window-kit';
import { BLOCKS, type RoomLight } from './window-light';
import { OFFICE_HANGINGS, OFFICE_THINGS } from './window-office';
import type { WindowPlan } from './window-plan';
import { homeShell, officeShell, pendants, tradeShell, windowDressing } from './window-shell';
import { sillThings } from './window-sill';
import { type Person, Stage } from './window-stage';
import { TRADE_THINGS, tradeWalls } from './window-trade';

export interface WindowRoom {
  geometry: THREE.BufferGeometry;
  light: RoomLight;
  folk: readonly Person[];
}

type Build = (stage: Stage, slot?: number) => void;

const footprint = ({ half: [x, , z] }: Block) => x * z;

function piecesOf({ kind, trade }: WindowPlan): { shell: Build; things: Record<string, Build> } {
  if (kind === 'office') return { shell: officeShell, things: { ...OFFICE_THINGS, ...OFFICE_HANGINGS } };
  if (kind === 'home') return { shell: homeShell, things: { ...HOME_THINGS, ...HOME_HANGINGS } };
  return { shell: tradeShell, things: { ...TRADE_THINGS[trade ?? 'pub'] } };
}

const USUAL: Record<RoomKind, number> = { home: 1.22, office: 1.45, shop: 0.8 };

function lightOf({ kit, pivot, plan }: Stage, shine: number): RoomLight {
  const { kind, across, up, depth, sill, windows, light, lampHue, more } = plan;
  const gloom = light > 0 ? 0.3 : 0;
  const ahead = windows.filter(({ yaw }) => yaw === 0);
  const edges = ahead.flatMap(({ x, w }) => [across / 2 + x - w / 2, across / 2 + x + w / 2]);
  return {
    box: [across, up, depth],
    hole: [Math.min(...edges), sill, Math.max(...edges), sill + windows[0].h],
    windows,
    gloom: [lampHue[0] * gloom, lampHue[1] * gloom, lampHue[2] * gloom],
    lit: light > 0,
    lamps: kit.lamps,
    blocks: [...kit.blocks].sort((a, b) => footprint(b) - footprint(a)).slice(0, BLOCKS),
    paper: more[0],
    pivot,
    strength: (((light || USUAL[kind]) * shine) / USUAL[kind]) ** 0.8,
  };
}

/** Every piece has to end with a `yield`: a room built in one go would hold up the picture. */
export function* roomSteps(plan: WindowPlan, shine: number): Generator<undefined, WindowRoom> {
  const stage = new Stage(plan);
  const { kit } = stage;
  const { shell, things } = piecesOf(plan);
  shell(stage);
  yield;
  pendants(stage);
  windowDressing(stage);
  sillThings(stage);
  if (plan.kind === 'home') rug(stage);
  if (plan.trade) tradeWalls(stage);
  yield;
  if (plan.guest) {
    const { who, take, x, back, way } = plan.guest;
    const y = who === 'cat' || who === 'plant' ? plan.sill : 0;
    kit.within([plan.across / 2 + x, y, -back], 0, () => VISITS[who](stage, take), way);
    yield;
  }
  for (const { what, slot, x, away } of plan.stood) {
    kit.within([x, 0, -away], 0, () => things[what]?.(stage, slot));
    yield;
  }
  for (const { what, wall, along } of plan.hung) {
    stage.onWall(wall, along, () => things[what]?.(stage));
    yield;
  }
  return { geometry: kit.geometry(), folk: stage.folk, light: lightOf(stage, shine) };
}
