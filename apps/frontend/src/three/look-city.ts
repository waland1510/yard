import * as THREE from 'three';
import { cityDragon } from './city-dragon';
import type { DistrictLook, Dressing, Rng } from './district-look';
import { ARCHIVOLT, beam } from './front-shapes';
import { entrance, panelledDoor } from './house-doors';
import type { GroundFloor, House } from './house-plan';
import { type Casement, fitWindow } from './house-windows';
import type { UvRect } from './mesh-batch';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import type { Painter, StreetAtlas } from './street-atlas';
import { castBin, cycleStands, nearKerb, newsStand } from './street-furniture';
import { nightWall } from './street-houses';
import { DOME, lit, type StreetKit, shade } from './street-kit';
import { FRONTAGE } from './street-plan';
import { bollard, columns, lantern, leafPicture, ledge, pillarBox, steps, tree } from './street-props';
import { board, lettering } from './street-shops';
import { homely, quiet } from './street-windows';
import { wallOf } from './wall-relief';

const STONE = [0xf1dfc0, 0xe8d6bb, 0xf6e6cb, 0xdccfb8];
const DUSK = 0x7f8fb4;

const GHERKIN = new THREE.LatheGeometry(
  [0.72, 0.86, 0.96, 1, 0.98, 0.9, 0.76, 0.56, 0.3, 0].map((r, i) => new THREE.Vector2(r, i / 9)),
  14
);
const FLARE = new THREE.CylinderGeometry(1.28, 1, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const WEDGE = new THREE.BufferGeometry();
{
  const [l, r] = [-0.5, 0.5];
  const quads = [
    [l, 0, 0.5, r, 0, 0.5, r, 1, -0.45, l, 1, -0.45],
    [l, 0, -0.5, l, 0, 0.5, l, 1, -0.45, l, 1, -0.5],
    [r, 0, 0.5, r, 0, -0.5, r, 1, -0.5, r, 1, -0.45],
    [r, 0, -0.5, l, 0, -0.5, l, 1, -0.5, r, 1, -0.5],
  ];
  WEDGE.setAttribute('position', new THREE.Float32BufferAttribute(quads.flat(), 3));
  WEDGE.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      quads.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]),
      2
    )
  );
  WEDGE.setIndex(quads.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)));
  WEDGE.computeVertexNormals();
}

const offices =
  (columnsWide: number, rows: number, tint: string, lattice: boolean): Painter =>
  (ctx, glow, w, h) => {
    const rng = makeRng(columnsWide * rows);
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, '#5d86b4');
    fade.addColorStop(1, tint);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
    const [cw, ch] = [w / columnsWide, h / rows];
    for (let y = 0; y < rows; y++) {
      const late = rng() < 0.2 ? 0.85 : 0.24;
      for (let x = 0; x < columnsWide; x++) {
        if (rng() > late) continue;
        const colour = pickFrom(rng, ['#ffe2a4', '#ffd07c', '#fff3d2', '#bfe4ff']);
        for (const target of [ctx, glow]) {
          target.fillStyle = colour;
          target.fillRect(x * cw + 1, y * ch + 2, cw - 2, ch - 4);
        }
      }
    }
    ctx.fillStyle = 'rgba(16, 28, 52, 0.75)';
    glow.fillStyle = '#000';
    for (const target of [ctx, glow]) for (let y = 0; y <= rows; y++) target.fillRect(0, y * ch - 1, w, 2.4);
    if (!lattice) return;
    for (const target of [ctx, glow]) {
      target.strokeStyle = target === ctx ? '#1b2f52' : '#000';
      target.lineWidth = 5;
      for (let i = -8; i < 16; i++) {
        for (const lean of [-1, 1]) {
          target.beginPath();
          target.moveTo((i * w) / 8, h);
          target.lineTo((i * w) / 8 + lean * w * 0.55, 0);
          target.stroke();
        }
      }
    }
  };

const clockFace: Painter = (ctx, glow, w) => {
  for (const target of [ctx, glow]) {
    target.fillStyle = target === ctx ? '#d9ba74' : '#000';
    target.fillRect(0, 0, w, w);
    target.fillStyle = target === ctx ? '#fff6dc' : '#ffe9b5';
    target.beginPath();
    target.arc(w / 2, w / 2, w * 0.45, 0, Math.PI * 2);
    target.fill();
    target.strokeStyle = '#1a1512';
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      target.lineWidth = i % 3 ? 4 : 9;
      target.beginPath();
      target.moveTo(w / 2 + Math.cos(angle) * w * 0.35, w / 2 + Math.sin(angle) * w * 0.35);
      target.lineTo(w / 2 + Math.cos(angle) * w * 0.42, w / 2 + Math.sin(angle) * w * 0.42);
      target.stroke();
    }
    for (const [angle, reach, thick] of [
      [-0.62, 0.23, 9],
      [-1.98, 0.33, 6],
    ]) {
      target.lineWidth = thick;
      target.beginPath();
      target.moveTo(w / 2, w / 2);
      target.lineTo(w / 2 + Math.cos(angle) * w * reach, w / 2 + Math.sin(angle) * w * reach);
      target.stroke();
    }
  }
};

const CASEMENT: Casement = {
  panes: [2, 4],
  frame: 0xb7ab94,
  head: 'lintel',
  first: 'keystone',
  kind: 'office',
  drapes: 0.4,
  guests: ['reader', 'lookout'],
  reveal: 0.24,
};
const HALL: Casement = {
  panes: [3, 5],
  frame: 0x2c2f33,
  head: 'none',
  kind: 'office',
  drapes: 0,
  guests: ['lookout', 'coffee'],
  reveal: 0.36,
};

function dress(atlas: StreetAtlas, rng: Rng): Dressing {
  const sash = { frame: '#d9cbb0', columns: 2, rows: 4, glass: ['#6f93c0', '#1a2946'] as const };
  const tall = { ...sash, columns: 3, rows: 5, arch: 0.24 };
  const dark = [
    atlas.cell('office-a', 150, 250, quiet(sash, null)),
    atlas.cell('office-b', 150, 250, quiet(sash, '#8d95a6')),
    atlas.cell('office-c', 150, 250, quiet({ ...sash, glass: ['#a08bb4', '#22304f'] }, null)),
  ];
  const lit_ = [
    atlas.cell('late-a', 150, 250, homely(sash, 'lamp', '#ffd98f', '#5a6b4c')),
    atlas.cell('late-b', 150, 250, homely(sash, 'reader', '#ffd98f', '#6b4a3a')),
    atlas.cell('late-c', 150, 250, homely(sash, 'blind', '#ffd07a')),
  ];
  const hall = [
    atlas.cell('hall-a', 230, 380, homely(tall, 'lamp', '#ffcf7a', '#7c3a30')),
    atlas.cell('hall-b', 230, 380, homely(tall, 'reader', '#ffcf7a', '#7c3a30')),
    atlas.cell('hall-c', 230, 380, quiet(tall, '#8a4a40')),
  ];
  const curtainWall = atlas.cell('curtain-wall', 420, 520, offices(9, 12, '#1d3357', false));
  const lattice = atlas.cell('lattice', 420, 520, offices(26, 36, '#1c3660', true));
  const tower = atlas.cell('tower', 420, 520, offices(22, 40, '#16294a', false));
  const clock = atlas.cell('clock', 256, 256, clockFace);
  const leaf = atlas.cell('leaf', 256, 256, leafPicture('leaf'));
  const doors = ['#1a2c25', '#3a1c1c', '#141c30'].map((paint, i) =>
    entrance(
      atlas,
      `door-${i}`,
      { paint, surround: '#cbbb9d', number: ['1694', '24', '199'][i], light: '#ffd996' },
      [190, 400]
    )
  );
  const names = ['SAFE & SOUND', 'BANK OF DISCRETION', 'BOWLER & BRIM, HATTERS', 'ALIBI ASSURANCE'];
  const first = pickInt(rng, 0, names.length);
  const plates = [0, 1, 2, 3].map((i) =>
    atlas.cell(`name-${i}`, 460, 84, board(names[(first + i) % 4], '#171a24', '#f3cf86', true))
  );
  const frieze = atlas.cell('frieze', 1000, 90, (ctx, glow, w, h) => {
    ctx.fillStyle = '#d8c5a2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#4a3a2a';
    lettering(ctx, 'BANK OF DISCRETION', w / 2, h * 0.54, w * 0.8, 62);
    glow.fillStyle = '#3a2a16';
    glow.fillRect(0, 0, w, h);
  });

  const arcade: GroundFloor = (kit, width, height, random, near, carve) => {
    const bays = Math.max(2, Math.round(width / 2.9));
    const middle = Math.floor(bays / 2);
    const arches = Array.from({ length: bays }, (_, i) => {
      const x = ((i + 0.5) / bays - 0.5) * width;
      const luck = random();
      const wide = i === middle ? 1.5 : 1.7;
      return { x, y: i === middle ? 0.12 : 0.7, w: wide, h: height - (i === middle ? 0.97 : 1.55), arched: true, luck };
    });
    carve?.(arches);
    arches.forEach((hole, i) => {
      const { x, luck } = hole;
      const way = doors[Math.floor(luck * doors.length)];
      if (near) ledge(kit, 0xe9d9ba, [x, height - 0.72, 0], [0.5, 0.42, 0.24]);
      if (!carve) {
        if (i === middle) kit.pane(way.picture, x, 0.05, 0.03, 1.6, height - 0.9);
        else kit.pane(hall[Math.floor(luck * hall.length)], x, 0.7, 0.03, 1.7, height - 1.55);
        return;
      }
      if (i === middle) return panelledDoor(kit, hole, way, { trim: 0xcbbb9d, lit: true, back: 0.5 });
      const room = [width / bays, height, 0.7] as const;
      fitWindow(kit, hole, { casement: HALL, brick: 0, trim: 0xd9c9aa, lit: luck < 0.6, luck, room });
      kit.shape(ARCHIVOLT, 'trim', 0xe0d0b0, [x, hole.y + hole.h - hole.w / 2, 0], [hole.w, hole.w, 0.06]);
    });
    const lightStrip = (x: number, long: number) =>
      kit.box('glow', lit(0xffb765, 1.5), [x, 0.63, 0.07], [long * 0.92, 0.03, 0.03]);
    const plinth = arches.filter((_, i) => i === middle);
    if (carve)
      for (const [x0, x1] of [
        [-width / 2, plinth[0].x - 0.8],
        [plinth[0].x + 0.8, width / 2],
      ]) {
        kit.box('trim', 0x8b8272, [(x0 + x1) / 2, 0, 0.05], [x1 - x0, 0.62, 0.14]);
        if (near) lightStrip((x0 + x1) / 2, x1 - x0);
      }
    else {
      kit.box('trim', 0x8b8272, [0, 0, 0.05], [width, 0.62, 0.14]);
      if (near) lightStrip(0, width);
    }
    ledge(kit, 0xecdcbf, [0, height - 0.18, 0], [width, 0.28, 0.32]);
    if (!near) return;
    kit.light({ colour: 0xffb765, intensity: 0.2, reach: 7, size: 1.6 }, [0, 0.8, 0.9]);
  };
  const stone = (random: Rng): House => {
    const pale = pickFrom(random, STONE);
    const pilasters = random() < 0.55;
    return {
      width: pickFloat(random, 8.2, 10.8),
      depth: 8,
      floors: pickInt(random, 3, 5),
      groundHeight: 4.7,
      floorHeight: 3.4,
      wall: nightWall(pale, 0xffb870, 0.4),
      wallTop: nightWall(pale, DUSK, 0.72),
      trim: nightWall(pale, 0xd8c9b2, 0.5),
      roof: 0x3d4a5c,
      windows: { every: 2.3, width: 1.22, height: 2.1, rise: 0.6 },
      dark,
      lit: lit_,
      casement: CASEMENT,
      home: 0.36,
      top: random() < 0.5 ? 'cornice' : 'parapet',
      ground: arcade,
      extra: pilasters
        ? (kit, { width, groundHeight, trim }, height) => {
            const n = Math.round(width / 2.3) + 1;
            for (let i = 0; i < n; i++) {
              const x = (i / (n - 1) - 0.5) * (width - 0.5);
              kit.box('trim', trim, [x, groundHeight + 0.1, 0.1], [0.42, height - groundHeight - 0.7, 0.2]);
            }
          }
        : undefined,
    };
  };
  const glass = (random: Rng): House => ({
    width: pickFloat(random, 8.5, 11),
    depth: 8,
    floors: 0,
    groundHeight: pickFloat(random, 19, 27),
    floorHeight: 3,
    wall: 0x22344f,
    trim: 0x2c4263,
    roof: 0x1c2a40,
    windows: { every: 20, width: 1, height: 1, rise: 0 },
    dark,
    lit: lit_,
    casement: CASEMENT,
    home: 0,
    top: 'flat',
    ground: (kit, width, height, _, near, carve) => {
      if (kit.fine) glazedTower(kit, width, height, near);
      else {
        kit.pane(curtainWall, 0, 4.4, 0.03, width - 0.16, height - 4.6);
        kit.box('glow', lit(0xffdfa8, 0.95), [0, 0.3, 0.02], [width - 0.5, 3.5, 0.02]);
      }
      carve?.([]);
      for (let x = -width / 2 + 0.3; x <= width / 2; x += (width - 0.6) / 5) {
        kit.box('solid', 0x35507a, [x, 0, 0.24], [0.14, height, 0.34]);
      }
      kit.slab('solid', 0xb8d3e8, [0, 4.1, 0.9], [width * 0.5, 0.12, 1.7]);
    },
  });
  const house = (random: Rng) => (random() < 0.24 ? glass(random) : stone(random));

  return {
    house,
    corner: (random, turn) => {
      const base = { ...stone(random), floors: 3 + (turn % 2), top: 'parapet' as const };
      const crowned = turn % 2 === 0;
      return {
        house: base,
        front: {
          entrance: doors[turn % 3],
          name: plates[turn],
          windows: [lit_[turn % 3], dark[0]],
          trim: 0xf0ddb8,
          from: 5.4,
          storey: 3.4,
          signHeight: 3.55,
          clear: 2.4,
        },
        face: (kit, width, height) => {
          kit.slab('solid', 0xc9a45a, [0, height - 1.25, 0.2], [2, 2, 0.3]);
          kit.pane(clock, 0, height - 2.12, 0.37, 1.74, 1.74);
          ledge(kit, 0xf0ddb8, [0, height - 0.02, 0], [width + 0.3, 0.46, 0.5]);
          for (const side of [-1, 1]) lamp(kit, side * 1.2, 2.5);
          kit.light({ colour: 0xffc98a, intensity: 0.12, reach: 7, size: 1.2 }, [0, 2.8, 0.9]);
          if (!crowned) return;
          kit.post('solid', 0xd9c7a4, [0, height + 0.3, -1.1], 1.65, 1.5);
          for (let i = 0; i < 8; i++) {
            const angle = (i * Math.PI) / 4;
            kit.post('solid', 0xf2e0bd, [Math.sin(angle) * 1.8, height + 0.3, -1.1 + Math.cos(angle) * 1.8], 0.14, 1.5);
          }
          kit.shape(DOME, 'solid', 0x4f8a80, [0, height + 1.8, -1.1], [1.95, 1.8, 1.95]);
          kit.ball('glow', lit(0xffd88f, 1.7), [0, height + 3.75, -1.1], [0.2, 0.26, 0.2]);
          kit.rod('solid', 0xe3bb5c, [0, height + 3.9, -1.1], [0, height + 5, -1.1], 0.045);
        },
      };
    },
    court: (kit, random) => temple(kit, random, frieze, hall, leaf),
    lamp: (kit, near) => lantern(kit, 0x11151d, lit(0xffd58e, 3), near),
    furniture: (kit, _, spot) => {
      if (spot === 0) nearKerb(kit, [() => newsStand(kit, 0, 0), () => cycleStands(kit, 2), () => castBin(kit, 0, 0)]);
      else if (spot === 2) kit.at(0, 0, 0, Math.PI, () => pillarBox(kit, 0, 0));
      else for (const x of [-1.5, 0, 1.5]) bollard(kit, x, 0, 0xd23b32);
    },
    skyline: (kit, random, arm) => {
      const towers = [
        () => kit.shape(GHERKIN, 'pane', 0xffffff, [-19, 0, 138], [13, 66, 13], [0, 0, 0], lattice),
        () => kit.shape(FLARE, 'pane', 0xffffff, [21, 0, 142], [13, 58, 9], [0, 0, 0], tower),
        () => kit.shape(WEDGE, 'pane', 0xffffff, [4, 0, 158], [22, 78, 22], [0, Math.PI, 0], tower),
        () => kit.shape(FLARE, 'pane', 0xc9d8f2, [-5, 0, 128], [6, 44, 6], [0, 0.2, 0], tower),
      ];
      const skip = (arm + pickInt(random, 0, 4)) % 4;
      towers.forEach((raise, i) => {
        if (i !== skip) raise();
      });
      for (const [i, x, y] of [
        [0, -19, 67],
        [1, 21, 60],
      ]) {
        if (i !== skip) kit.ball('pulse', lit(0xff3a2a, 2), [x, y, 138], [0.5, 0.5, 0.5]);
      }
    },
  };
}

function glazedTower(kit: StreetKit, width: number, height: number, near: boolean) {
  const [bays, storey, foot, lobby] = [5, 3.55, 4.4, 3.8];
  const bay = (width - 0.6) / bays;
  const steel = { colour: shade(0x1a2940), width: 0.05 };
  const storeys = Math.floor((height - foot - 0.3) / storey);
  const office = { kind: 'office', room: [bay * 2, storey, 7, 0.1], drapes: 0.15 } as const;
  for (let floor = 0; floor < storeys; floor++) {
    const [y, late] = [foot + floor * storey, kit.extra() < 0.25 ? 0.8 : 0.22];
    for (let i = 0; i < bays; i++) {
      const x = (i + 0.5 - bays / 2) * bay;
      const light = kit.extra() < late ? 1 : 0;
      kit.room({ ...office, panes: [2, 1], light, bars: steel }, [x, y, 0.03], [bay - 0.12, storey - 0.55]);
    }
    kit.box('trim', 0x2d425f, [0, y + storey - 0.56, 0.02], [width - 0.2, 0.5, 0.05]);
  }
  kit.room(
    { kind: 'office', room: [width, 4.2, 8, 0.1], panes: [bays * 2, 1], light: 1.1, drapes: 0, bars: steel },
    [0, 0.12, 0.03],
    [width - 0.6, lobby]
  );
  if (!near) return;
  for (const side of [-1, 1]) {
    beam(kit, 'iron', 0x9aa4ad, [side * 0.98 - 0.05, 0.05, side * 0.98 + 0.05, 2.5], 0.03, 0.12);
    kit.rod('iron', 0xb8c0c6, [side * 0.1, 0.9, 0.12], [side * 0.1, 1.6, 0.12], 0.018);
  }
  beam(kit, 'iron', 0x9aa4ad, [-1.03, 2.5, 1.03, 2.62], 0.03, 0.12);
}

function lamp(kit: StreetKit, x: number, y: number) {
  kit.rod('solid', 0x11151d, [x, y, 0], [x, y + 0.1, 0.3], 0.03);
  kit.ball('glow', lit(0xffd58e, 2), [x, y + 0.26, 0.3], [0.13, 0.17, 0.13]);
}

function temple(kit: StreetKit, rng: Rng, frieze: UvRect, hall: readonly UvRect[], leaf: UvRect) {
  const half = FRONTAGE - 0.4;
  const warm = 0xffd9a0;
  kit.at(0, 0, 18, Math.PI, () => {
    steps(kit, 0xd9c8a6, 0, half * 2, 2.6, 5);
    kit.box(
      'wall',
      nightWall(0xf1dfc0, 0xffb870, 0.55),
      [0, 0.7, -4],
      [half * 2 + 6, 8.6, 5],
      nightWall(0xf1dfc0, DUSK, 0.3)
    );
    for (const x of [-4.4, 0, 4.4]) kit.pane(hall[x === 0 ? 0 : 1], x, 1, -1.45, 2.2, 5.6);
    columns(
      kit,
      warm,
      [-6.6, -4, -1.4, 1.4, 4, 6.6].map((x) => x * 0.96),
      0.9,
      7.4,
      0.42
    );
    kit.slab('solid', 0xe9d3a8, [0, 7.85, -0.2], [half * 2, 0.96, 3]);
    kit.pane(frieze, 0, 7.42, 1.32, half * 1.86, 0.86);
    const rise = 2.5;
    kit.sheet('wall', 0xf2d9ab, [-half, 8.35, 1], [half * 2, 0, 0], [0, 0.01, 0]);
    for (let i = 0; i < 6; i++) {
      const w = half * 2 * (1 - i / 6);
      kit.box('wall', nightWall(0xf1dfc0, 0xffc98a, 0.4), [0, 8.33 + (i * rise) / 6, -0.3], [w, rise / 6, 2.4]);
    }
    for (const side of [-1, 1]) {
      kit.slab(
        'solid',
        0xf6e3bd,
        [(side * half) / 2, 8.4 + rise / 2 + 0.12, 0.1],
        [Math.hypot(half, rise) + 0.3, 0.3, 3],
        [0, 0, -side * Math.atan2(rise, half)]
      );
    }
    for (const x of [-5.1, -2.6, 0, 2.6, 5.1]) kit.ball('glow', lit(0xffb765, 1.6), [x, 0.86, 1.9], [0.16, 0.06, 0.16]);
    for (const x of [-3.9, 3.9]) kit.light({ colour: 0xffb765, intensity: 0.45, reach: 10, size: 1.8 }, [x, 1.2, 2.4]);
  });
  for (const side of [-1, 1]) {
    kit.slab('solid', 0x8a8274, [side * 6.4, 0.3, 10.6], [1.6, 0.6, 1.6]);
    tree(kit, rng, leaf, side * 6.4, 10.6, 0.95, [0x6f9a78, 0x86ab7c, 0x5a8370]);
  }
  kit.at(0, 0, 10.4, Math.PI, () => cityDragon(kit));
}

export const CITY: DistrictLook = {
  wall: wallOf({ kind: 'stone', seed: 61 }, (ctx, size) => {
    ctx.fillStyle = '#fbfaf6';
    ctx.fillRect(0, 0, size, size);
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      for (let c = -1; c < 3; c++) {
        const tone = 236 + ((r * 7 + c * 5) % 5) * 4;
        ctx.fillStyle = `rgb(${tone}, ${tone - 2}, ${tone - 8})`;
        const x = (c + (r % 2) * 0.5) * (size / 3);
        ctx.fillRect(x + 2, (r * size) / rows + 2, size / 3 - 4, size / rows - 4);
      }
      ctx.fillStyle = 'rgba(70, 56, 40, 0.34)';
      ctx.fillRect(0, (r * size) / rows - 1.5, size, 3);
    }
  }),
  road: 0xb2b6bd,
  paving: 0xc8c8c8,
  wet: 0.5,
  night: true,
  shine: 1.25,
  lamps: { colour: 0xffc98a, intensity: 0.85, reach: 13 },
  setback: 0.3,
  dress,
};
