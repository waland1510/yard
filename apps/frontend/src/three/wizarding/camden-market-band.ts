import { BEAT } from '../../core/camden-set';
import { crescent, star } from '../stagecraft/camden-market-signs';
import { flock, puppet } from '../stagecraft/camden-market-tools';
import type { Ctx, Painter } from '../street-atlas';
import { BULB, lit } from '../street-kit';
import { solidly } from '../throng';
import { fiddle, fiddleBow } from '../wizard-fiddles';
import type { Stage } from '../world-set';
import { drumKit, drumstick, squeezebox } from './camden-market-instruments';

const STAGE_Z = -8.35;
const GROUND = 0.085;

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
  const face = atlas.cell('drumhead', 160, 160, drumhead);
  kit.at(1.15, GROUND, STAGE_Z - 0.45, 0, () => drumKit(kit, face, fine));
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

  const violin = puppet(
    group,
    'haunted-violin',
    (own) => fiddle(own, { long: 0.62, varnish: 0xb8602a }, fine),
    'gloss'
  );
  const stick = puppet(group, 'haunted-bow', (own) => fiddleBow(own, 0.95, fine));
  violin.add(stick);
  const bass = puppet(
    group,
    'haunted-bass',
    (own) => fiddle(own, { long: 1.05, varnish: 0x8a4422, deep: 0.09, spike: 0.27 }, fine),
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

  const inTheWay = solidly(group, [{ of: bass, at: [[0, -0.8, 0]], wide: 0.4, tall: 1.9 }]);
  onTick((t) => {
    const beat = t / BEAT;
    const phase = beat * Math.PI * 2;
    violin.position.set(-1.15, 1.5 + 0.06 * Math.sin(t * 1.7), STAGE_Z + 0.25);
    violin.rotation.set(-0.2, 0.3 + 0.14 * Math.sin(t * 0.8), 0.7 + 0.08 * Math.sin(phase / 2));
    stick.position.set(0.26 * Math.sin(phase / 2), -0.008, 0.105);
    stick.rotation.set(Math.PI / 2, 0.09 * Math.sin(phase / 4), 0);
    bass.position.set(
      -0.12 + 0.05 * Math.sin(phase / 4),
      GROUND + 0.83 + 0.03 * Math.abs(Math.sin(phase / 2)),
      STAGE_Z - 0.35
    );
    bass.rotation.set(0, 0.35 * Math.sin(phase / 8), 0.09 * Math.sin(phase / 4));
    inTheWay();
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
