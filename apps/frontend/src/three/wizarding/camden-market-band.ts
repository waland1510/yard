import * as THREE from 'three';
import { BEAT } from '../../core/camden-set';
import { DISC, DRUM, FINE_RING } from '../front-shapes';
import { crescent, star } from '../stagecraft/camden-market-signs';
import { flock, puppet } from '../stagecraft/camden-market-tools';
import type { Ctx, Painter } from '../street-atlas';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const STAGE_Z = -8.35;
const GROUND = 0.085;
const BRASS = 0xd9a648;
const EBONY = 0x1c161c;

const BODY = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(-0.36, -0.5, -0.36, -0.12, -0.2, -0.04);
  shape.bezierCurveTo(-0.13, 0.02, -0.17, 0.1, -0.25, 0.14);
  shape.bezierCurveTo(-0.3, 0.38, -0.14, 0.42, 0, 0.4);
  shape.bezierCurveTo(0.14, 0.42, 0.3, 0.38, 0.25, 0.14);
  shape.bezierCurveTo(0.17, 0.1, 0.13, 0.02, 0.2, -0.04);
  shape.bezierCurveTo(0.36, -0.12, 0.36, -0.5, 0, -0.5);
  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 8,
  }).translate(0, 0, -0.06);
})();

/** A violin or a double bass, `size` metres long in the body, facing z with its middle at the origin. */
function fiddle(kit: StreetKit, size: number, varnish: number) {
  const s = size;
  kit.shape(BODY, 'solid', varnish, [0, 0, 0], [s, s, s]);
  kit.slab('solid', EBONY, [0, 0.42 * s, 0.13 * s], [0.07 * s, 0.86 * s, 0.03 * s], [0.03, 0, 0]);
  kit.slab('solid', varnish, [0, 0.66 * s, 0.07 * s], [0.07 * s, 0.56 * s, 0.07 * s]);
  kit.ball('solid', varnish, [0, 0.97 * s, 0.08 * s], [0.06 * s, 0.07 * s, 0.08 * s]);
  for (const side of [-1, 1]) {
    kit.rod('solid', EBONY, [side * 0.03 * s, 0.9 * s, 0.07 * s], [side * 0.12 * s, 0.9 * s, 0.07 * s], 0.016 * s);
    kit.slab('solid', EBONY, [side * 0.13 * s, -0.12 * s, 0.1 * s], [0.02 * s, 0.17 * s, 0.01 * s], [0, 0, side * 0.2]);
    kit.rod(
      'solid',
      0xe6dcc0,
      [side * 0.014 * s, -0.3 * s, 0.14 * s],
      [side * 0.014 * s, 0.84 * s, 0.14 * s],
      0.005 * s
    );
  }
  kit.slab('solid', 0xe0c48a, [0, -0.14 * s, 0.12 * s], [0.16 * s, 0.025 * s, 0.05 * s]);
  kit.slab('solid', EBONY, [0, -0.33 * s, 0.11 * s], [0.07 * s, 0.24 * s, 0.03 * s]);
}

function bow(kit: StreetKit, long: number) {
  kit.rod('solid', 0x5a2f1c, [-long / 2, 0.03, 0], [long / 2, 0.012, 0], 0.012);
  kit.slab('solid', 0xf2ead6, [0, -0.012, 0], [long * 0.94, 0.016, 0.014]);
  kit.slab('solid', EBONY, [long * 0.44, 0.004, 0], [0.09, 0.05, 0.03]);
}

function drumstick(kit: StreetKit) {
  kit.rod('solid', 0xe0bd84, [0, 0, 0], [0, 0, -0.42], 0.016);
  kit.ball('solid', 0xe0bd84, [0, 0, -0.43], [0.024, 0.024, 0.034]);
}

function squeezebox(kit: StreetKit) {
  for (const side of [-1, 1]) {
    kit.slab('solid', 0x8e1f2c, [side * 0.27, 0, 0], [0.12, 0.44, 0.24]);
    kit.slab('solid', BRASS, [side * 0.335, 0, 0], [0.012, 0.36, 0.17]);
    for (let i = 0; i < 6; i++)
      kit.slab('solid', 0xf4ecda, [side * 0.27, 0.17 - i * 0.065, 0.125], [0.09, 0.045, 0.02]);
  }
  for (let i = 0; i < 9; i++)
    kit.slab(
      'solid',
      i % 2 ? 0x2a2230 : 0xc99a45,
      [-0.2 + i * 0.05, 0, 0],
      [0.03, 0.42 - (i % 2) * 0.06, 0.23 - (i % 2) * 0.04]
    );
}

function drums({ kit }: Stage, face: Parameters<StreetKit['shape']>[6]) {
  const red = 0x8e2030;
  const ahead: Point = [Math.PI / 2, 0, 0];
  kit.at(1.15, GROUND, STAGE_Z - 0.45, 0, () => {
    kit.shape(DRUM, 'solid', red, [0, 0.42, -0.24], [0.42, 0.44, 0.42], ahead);
    kit.shape(DISC, 'pane', 0xffffff, [0, 0.42, 0.205], [0.4, 0.4, 1], [0, 0, 0], face);
    kit.shape(FINE_RING, 'trim', BRASS, [0, 0.42, 0.2], [0.42, 0.42, 0.7]);
    for (const [x, y, z, r] of [
      [-0.56, 0.62, 0.05, 0.2],
      [0.24, 0.92, -0.05, 0.17],
      [0.68, 0.6, 0.08, 0.23],
    ]) {
      kit.shape(DRUM, 'solid', red, [x, y - 0.17, z], [r, 0.19, r]);
      kit.shape(DISC, 'trim', 0xefe6d2, [x, y + 0.021, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
      kit.shape(FINE_RING, 'trim', BRASS, [x, y + 0.02, z], [r, r, 0.4], ahead);
      if (y < 0.8)
        for (const a of [0, 2.1, 4.2])
          kit.rod('trim', 0x8f8a80, [x, y - 0.15, z], [x + Math.cos(a) * 0.2, 0, z + Math.sin(a) * 0.2], 0.012);
    }
    for (const [x, y] of [
      [-0.72, 1.18],
      [0.86, 1.3],
    ]) {
      kit.rod('trim', 0x8f8a80, [x, 0, -0.35], [x, y, -0.35], 0.014);
      kit.shape(DISC, 'trim', BRASS, [x, y, -0.35], [0.27, 0.27, 1], [-Math.PI / 2 + 0.22, 0, 0]);
    }
  });
}

const drumhead: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#efe2c0';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#3a2160';
  crescent(ctx, w * 0.5, h * 0.5, w * 0.32, 1);
  star(ctx, w * 0.66, h * 0.44, w * 0.1);
  glow.fillStyle = 'rgba(110, 86, 50, 0.4)';
  glow.fillRect(0, 0, w, h);
};

const rug: Painter = (ctx, _, w, h) => {
  const bands = [
    ['#2c1846', 0],
    ['#c39a4a', 7],
    ['#5a1f3c', 11],
    ['#c39a4a', 30],
    ['#33205c', 33],
  ] as const;
  for (const [colour, inset] of bands) {
    ctx.fillStyle = colour;
    ctx.fillRect(inset, inset, w - inset * 2, h - inset * 2);
  }
  ctx.fillStyle = '#d8b25e';
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 4; k++) star(ctx, w * (0.15 + i * 0.0875), h * (0.24 + k * 0.175), (i + k) % 2 ? 3 : 7);
};

const notice: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#2a1b14';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#b98d42';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  const write = (layer: Ctx, colour: string) => {
    layer.fillStyle = colour;
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = '700 34px Georgia, serif';
    layer.fillText('THE BAND IS OUT', w / 2, h * 0.34, w * 0.88);
    layer.font = 'italic 600 26px Georgia, serif';
    layer.fillText('the instruments are not', w / 2, h * 0.68, w * 0.88);
  };
  write(ctx, '#f0d79a');
  write(glow, '#6a5a38');
};

export function hauntedBand(stage: Stage) {
  const { kit, atlas, group, fine, onTick } = stage;
  kit.sheet(
    'pane',
    0xffffff,
    [-2.35, GROUND + 0.012, STAGE_Z + 1.25],
    [4.7, 0, 0],
    [0, 0, -2.4],
    0xffffff,
    atlas.cell('rug', 300, 160, rug)
  );
  drums(stage, atlas.cell('drumhead', 96, 96, drumhead));
  kit.at(-1.75, GROUND, STAGE_Z + 1.12, 0.16, () => {
    kit.sheet(
      'pane',
      0xffffff,
      [-0.6, 0.02, 0.1],
      [1.2, 0, 0],
      [0, 0.44, -0.14],
      0xffffff,
      atlas.cell('band out', 300, 110, notice)
    );
    for (const x of [-0.5, 0.5]) kit.rod('trim', 0x4a3020, [x, 0.4, -0.05], [x, 0, -0.35], 0.018);
  });
  kit.light({ colour: 0xffbd72, intensity: 0.4, reach: 6, key: true }, [0, 2.7, STAGE_Z + 1.2]);

  const violin = puppet(group, 'haunted-violin', (own) => fiddle(own, 0.62, 0xb8602a), 'gloss');
  const stick = puppet(group, 'haunted-bow', (own) => bow(own, 0.95));
  const bass = puppet(
    group,
    'haunted-bass',
    (own) => {
      fiddle(own, 1.05, 0x8a4422);
      own.rod('solid', 0x9a9690, [0, -0.5, 0], [0, -0.78, 0], 0.016);
    },
    'gloss'
  );
  const box = fine ? puppet(group, 'haunted-squeezebox', squeezebox, 'gloss') : undefined;
  const sticks = fine ? flock(group, 'haunted-sticks', 2, drumstick) : undefined;
  const notes = flock(
    group,
    'haunted-notes',
    fine ? 9 : 5,
    (own) => {
      const ink = lit(0xffd27a, 1.5);
      own.shape(BULB, 'solid', ink, [0, 0, 0], [0.085, 0.065, 0.04]);
      own.slab('solid', ink, [0.075, 0.17, 0], [0.018, 0.34, 0.018]);
      own.slab('solid', ink, [0.13, 0.29, 0], [0.13, 0.055, 0.018], [0, 0, -0.6]);
    },
    'glow'
  );

  onTick((t) => {
    const beat = t / BEAT;
    const phase = beat * Math.PI * 2;
    violin.position.set(-1.15, 1.5 + 0.06 * Math.sin(t * 1.7), STAGE_Z + 0.25);
    violin.rotation.set(-0.2, 0.3 + 0.14 * Math.sin(t * 0.8), 0.7 + 0.08 * Math.sin(phase / 2));
    const saw = 0.24 * Math.sin(phase / 2);
    stick.position.set(-1.0 + saw * 0.75, 1.52 + saw * 0.5 + 0.06 * Math.sin(t * 1.7), STAGE_Z + 0.43);
    stick.rotation.set(0, 0.1, 0.62);
    bass.position.set(
      -0.12 + 0.05 * Math.sin(phase / 4),
      GROUND + 0.83 + 0.03 * Math.abs(Math.sin(phase / 2)),
      STAGE_Z - 0.35
    );
    bass.rotation.set(0, 0.35 * Math.sin(phase / 8), 0.09 * Math.sin(phase / 4));
    const squeeze = 1 + 0.28 * Math.sin(phase / 4);
    box?.position.set(1.95, 1.62 + 0.08 * Math.sin(t * 1.3 + 2), STAGE_Z + 0.35);
    box?.rotation.set(0.1, -0.35, 0.14 * Math.sin(phase / 4));
    box?.scale.set(squeeze * 1.15, 1.15, 1.15);
    sticks?.pose((each, i) => {
      const hit = Math.abs(Math.sin(phase / 2 + (i ? Math.PI / 2 : 0)));
      each.position.set(1.15 + (i ? 0.72 : -0.52), GROUND + 0.7 + hit * 0.32, STAGE_Z + 0.12);
      each.rotation.set(-0.14 + hit * 0.75, i ? 0.3 : -0.2, 0);
    });
    notes.pose((each, i) => {
      const life = (t * 0.13 + i * 0.382) % 1;
      const from = [-1.1, 0, 1.3, 1.95][i % 4];
      each.position.set(
        from + 0.35 * Math.sin(life * 7 + i),
        1.85 + life * 0.95,
        STAGE_Z + 0.5 + 0.3 * Math.cos(i * 2)
      );
      each.rotation.set(0, 0.5 * Math.sin(t + i), 0.25 * Math.sin(t * 1.4 + i));
      each.scale.setScalar(Math.max(0.001, 1.15 * Math.sin(Math.PI * life)));
    });
  });
}
