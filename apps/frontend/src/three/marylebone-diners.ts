import * as THREE from 'three';
import type { Vec } from './figure-maths';
import { blend, hill, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import type { QualityTier } from './post-processing';
import { Mannequin, type Outfit } from './street-mannequin';
import { type Piece, type Prop, Puppets } from './street-puppets';
import { castAs, type Stance, strike } from './street-stance';
import { AXLES, townFrame, townWheel, WHEEL } from './town-bicycle';

export const TABLE_TOP = 0.745;
export const SEAT = 0.47;
export const CHAIR = 0.7;
export const PAVING = 0.071;
const MOUTH: Vec = [0, SEAT + 0.665, 0.115];

const TAU = Math.PI * 2;
const CHINA: Tone = [0.7, 0.68, 0.62];
const COFFEE: Tone = [0.06, 0.028, 0.014];

const CUP: Prop = {
  name: 'cafe-cup',
  model: (grain) => {
    const columns = grain === 'near' ? 14 : 7;
    const rows = [
      [0, 0, CHINA],
      [0, 0.022, CHINA],
      [0.012, 0.03, CHINA],
      [0.04, 0.04, CHINA],
      [0.066, 0.042, CHINA],
      [0.066, 0.038, CHINA],
      [0.056, 0.037, COFFEE],
      [0.056, 0, COFFEE],
    ] as const;
    const sculpt = new Sculpt().sheet(rows.length, columns, (r, c) => {
      const [y, wide, tone] = rows[r];
      const angle = (c / columns) * TAU;
      return { x: Math.sin(angle) * wide, y, z: Math.cos(angle) * wide, tone };
    });
    const ear = grain === 'near' ? 5 : 2;
    const spot = (i: number): Vec => {
      const angle = mix(1.25, -1.25, i / ear);
      return [0.036 + Math.cos(angle) * 0.022, 0.036 + Math.sin(angle) * 0.017, 0];
    };
    for (let i = 0; i < ear; i++) sculpt.bar(spot(i), spot(i + 1), 0.0042, 0.0042, 5, CHINA);
    return sculpt.finish();
  },
};

const TRAY: Prop = {
  name: 'cafe-tray',
  model: (grain) => {
    const near = grain === 'near';
    const [steel, glass, wine]: Tone[] = [
      [0.46, 0.47, 0.5],
      [0.42, 0.48, 0.5],
      [0.16, 0.01, 0.025],
    ];
    const columns = near ? 26 : 10;
    const rim = [
      [0, 0],
      [0, 0.15],
      [0.006, 0.185],
      [0.02, 0.19],
      [0.02, 0.186],
      [0.008, 0.18],
      [0.005, 0.15],
      [0.005, 0],
    ];
    const sculpt = new Sculpt().sheet(rim.length, columns, (r, c) => {
      const [y, wide] = rim[r];
      const angle = (c / columns) * TAU;
      return { x: Math.sin(angle) * wide, y, z: Math.cos(angle) * wide, tone: steel };
    });
    const turned = (x: number, z: number, profile: readonly (readonly [number, number, Tone])[]) =>
      sculpt.sheet(profile.length, near ? 12 : 6, (r, c) => {
        const [y, wide, tone] = profile[r];
        const angle = (c / (near ? 12 : 6)) * TAU;
        return { x: x + Math.sin(angle) * wide, y, z: z + Math.cos(angle) * wide, tone };
      });
    turned(-0.03, -0.05, [
      [0.006, 0.05, steel],
      [0.05, 0.058, steel],
      [0.11, 0.045, steel],
      [0.14, 0.04, steel],
      [0.155, 0.02, steel],
      [0.17, 0.008, COFFEE],
      [0.178, 0, COFFEE],
    ]);
    sculpt.bar([0.02, 0.075, -0.05], [0.085, 0.13, -0.05], 0.012, 0.006, 6, steel);
    for (const [x, z] of [
      [0.08, 0.06],
      [-0.07, 0.085],
    ]) {
      turned(x, z, [
        [0.006, 0.03, glass],
        [0.01, 0.005, glass],
        [0.08, 0.004, glass],
        [0.095, 0.026, wine],
        [0.125, 0.034, wine],
        [0.126, 0.034, glass],
        [0.165, 0.028, glass],
        [0.126, 0.03, wine],
        [0.126, 0, wine],
      ]);
    }
    return sculpt.finish();
  },
};

const TABBY: Prop = {
  name: 'cafe-tabby',
  model: (grain) => {
    const near = grain === 'near';
    const [ginger, stripe, cream, dark, pink]: [number, number, number][] = [
      [0.5, 0.2, 0.05],
      [0.24, 0.075, 0.016],
      [0.68, 0.58, 0.44],
      [0.02, 0.014, 0.01],
      [0.5, 0.2, 0.17],
    ];
    const [rows, columns] = near ? [22, 18] : [9, 9];
    const sculpt = new Sculpt().sheet(rows, columns, (r, c) => {
      const u = r / (rows - 1);
      const angle = (c / columns) * TAU;
      const plump = Math.sin(Math.min(1, u * 1.02 + 0.02) * Math.PI) ** 0.38;
      const haunch = 1 + 0.16 * hill(u, 0.72, 0.16);
      const [up, out] = [Math.cos(angle), Math.sin(angle)];
      const bow = 0.07 * Math.sin(u * Math.PI);
      const band = near ? smooth(0.35, 0.8, Math.sin(u * 46 + 0.8 * out)) * smooth(-0.5, 0.3, up) : 0;
      return {
        x: mix(-0.11, 0.17, u),
        y: Math.max(0.004, 0.088 + up * 0.088 * plump * haunch),
        z: -0.02 - bow * 0.4 + out * 0.105 * plump * haunch,
        tone: blend(blend(ginger, stripe, band), cream, smooth(-0.2, -0.75, up)),
      };
    });
    const ring = near ? 14 : 8;
    sculpt.sheet(near ? 11 : 6, ring, (r, c) => {
      const steps = near ? 10 : 5;
      const u = r / steps;
      const angle = (c / ring) * TAU;
      const wide = Math.sin(Math.min(1, u * 1.6 + 0.02) * Math.PI * 0.5) ** 0.75 * (1 - 0.5 * smooth(0.55, 1, u));
      const shut = r === 0 || r === steps ? 0 : 1;
      const [up, out] = [Math.cos(angle), Math.sin(angle)];
      const forehead = near ? smooth(0.2, 0.7, Math.sin(out * 26)) * smooth(0.5, 0.9, up) * smooth(0.8, 0.4, u) : 0;
      return {
        x: -0.115 + out * 0.058 * wide * shut,
        y: 0.105 + up * 0.05 * wide * shut - 0.012 * u,
        z: mix(0.03, 0.142, u),
        tone: blend(blend(ginger, stripe, forehead), cream, smooth(0.72, 0.85, u) * smooth(0.5, -0.1, up)),
      };
    });
    for (const side of [1, -1]) {
      sculpt.bar(
        [-0.115 + side * 0.034, 0.135, 0.065],
        [-0.115 + side * 0.049, 0.185, 0.062],
        0.023,
        0.002,
        near ? 6 : 4,
        ginger
      );
      if (near)
        sculpt.bar([-0.115 + side * 0.035, 0.137, 0.073], [-0.115 + side * 0.047, 0.173, 0.069], 0.014, 0.001, 5, pink);
      sculpt.bar([-0.115 + side * 0.014, 0.107, 0.133], [-0.115 + side * 0.036, 0.11, 0.12], 0.0035, 0.0035, 4, dark);
      sculpt.ball(-0.115 + side * 0.027, 0.028, 0.108, 0.026, 0.022, 0.046, near ? 8 : 5, near ? 6 : 3, cream);
    }
    sculpt.ball(-0.115, 0.1, 0.143, 0.007, 0.005, 0.005, 6, 4, pink);
    return sculpt.finish();
  },
};

function tabbyTail(near: boolean) {
  const [rows, columns] = near ? [14, 8] : [6, 5];
  return new Sculpt()
    .sheet(rows, columns, (r, c) => {
      const u = r / (rows - 1);
      const angle = (c / columns) * TAU;
      const wide =
        0.019 * Math.sin(Math.min(1, u * 3 + 0.25) * Math.PI * 0.5) * (1 - 0.35 * u) * (r === rows - 1 ? 0 : 1);
      const bent = 0.16 * u + 0.05 * Math.sin(u * 3.4);
      const ring = Math.sin(u * 34) > 0.2;
      return {
        x: bent + Math.cos(angle) * wide,
        y: 0.02 * Math.sin(u * 3) - 0.2 * u ** 1.6 + Math.sin(angle) * wide * 0.6,
        z: Math.sin(angle) * wide,
        tone: ring ? [0.24, 0.075, 0.016] : [0.5, 0.2, 0.05],
      };
    })
    .finish();
}

const DINERS: readonly { x: number; z: number; outfit: Outfit }[] = [
  {
    x: -2.44,
    z: -12.05,
    outfit: castAs('woman', {
      cut: 'jacket',
      coat: 0x8c2438,
      shirt: 0xe3d9c8,
      trim: 0xe3d9c8,
      legs: 0x22252e,
      shoes: 0x2a1712,
      skin: 0xdba684,
      hair: 0x1d1512,
      hairstyle: 'bob',
      scarf: 0xc9a04a,
    }),
  },
  {
    x: -2.44,
    z: -12.05,
    outfit: castAs('man', {
      cut: 'jacket',
      coat: 0x1f4a42,
      shirt: 0xc9cdd2,
      trim: 0x7a2c30,
      legs: 0x2b2a30,
      shoes: 0x3a2214,
      skin: 0x855039,
      hair: 0x6a3a22,
      beard: true,
    }),
  },
  {
    x: 10.86,
    z: -11.92,
    outfit: castAs('man', {
      cut: 'jacket',
      weave: 'plain',
      coat: 0x2c3444,
      shirt: 0xd8d3c6,
      trim: 0x2c4a66,
      legs: 0x1e2028,
      shoes: 0x1a120e,
      skin: 0xb9805d,
      hair: 0x9a9691,
      scarf: 0x4a3a52,
    }),
  },
  {
    x: 10.86,
    z: -11.92,
    outfit: castAs('woman', {
      cut: 'dress',
      coat: 0x6d4a34,
      shirt: 0xe9dfd0,
      trim: 0xe9dfd0,
      legs: 0x241a1c,
      shoes: 0x1c1210,
      skin: 0xe5b796,
      hair: 0x7c3d20,
      hairstyle: 'long',
    }),
  },
];

const WAITER = castAs('man', {
  cut: 'waistcoat',
  scale: 1.04,
  coat: 0x17171c,
  shirt: 0xece8df,
  trim: 0xe6e1d6,
  legs: 0x15151a,
  skin: 0xc99572,
  hair: 0x201713,
});

export function cafeGuests(group: THREE.Group, quality: QualityTier) {
  const grain = quality === 'high' ? 'near' : 'far';
  const puppets = new Puppets();
  const guests = DINERS.map(({ x, z, outfit }, i) => {
    const side = i % 2 ? 1 : -1;
    const gaze = new THREE.Group();
    gaze.name = 'cafe-guest';
    gaze.position.set(x + side * CHAIR, PAVING, z);
    gaze.rotation.y = (-side * Math.PI) / 2;
    group.add(gaze);
    return {
      gaze,
      side,
      figure: new Mannequin(puppets, outfit),
      cup: puppets.piece(CUP, 0xffffff, 'gloss'),
      quirk: i * 1.7,
    };
  });
  const waiter = new Mannequin(puppets, WAITER);
  const tray = puppets.piece(TRAY, 0xffffff, 'gloss');
  const tabby = puppets.piece(TABBY, 0xffffff);
  const frame: Prop = { name: 'town-frame', model: (each) => townFrame(each, [0.24, 0.012, 0.035]) };
  const roadster = puppets.piece(frame, 0xffffff, 'gloss');
  const tyres = AXLES.map((): Piece => puppets.piece({ name: 'town-wheel', model: townWheel }, 0xffffff));
  puppets.raise(group, grain, { mixed: true });

  const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  fur.userData.surface = 'none';
  const tail = new THREE.Mesh(tabbyTail(grain === 'near'), fur);
  tail.name = 'tabby-tail';
  tail.position.set(1.24 + CHAIR + 0.14, PAVING + SEAT + 0.05, -10.36);
  tail.castShadow = true;
  group.add(tail);

  function sit({ gaze, side, figure, cup, quirk }: (typeof guests)[number], t: number) {
    const chat = Math.sin(t * 0.37 + quirk * 2);
    const talking = smooth(-0.1, 0.35, side * Math.sin(t * 0.23));
    const sip = smooth(0.86, 0.97, Math.sin(t * 0.41 + quirk * 3)) * (1 - talking);
    const breath = 0.006 * Math.sin(t * 1.5 + quirk);
    const nod = 0.05 * talking * Math.sin(t * 3.1 + quirk);
    gaze.rotation.set(0, (-side * Math.PI) / 2 + 0.22 * chat, 0.03 * Math.sin(t * 0.9 + quirk));
    figure.stand(gaze.position.x, PAVING, gaze.position.z, (-side * Math.PI) / 2);
    const { rig } = figure;
    const down = SEAT + 0.085 - rig.hipHeight;
    const lean = mix(0.13, 0.03, talking) + 0.05 * sip;
    const rest: Vec = [-0.13, TABLE_TOP + 0.045, 0.44];
    const lifted: Vec = [-0.075, MOUTH[1] - 0.035, MOUTH[2] + 0.13];
    const wrist: Vec = [mix(rest[0], lifted[0], sip), mix(rest[1], lifted[1], sip), mix(rest[2], lifted[2], sip)];
    const speak: Vec = [
      0.2 + 0.05 * Math.sin(t * 1.9 + quirk),
      TABLE_TOP + 0.09 + (0.13 + 0.05 * Math.sin(t * 2.7 + quirk)) * talking,
      0.36 + 0.03 * Math.sin(t * 2.2),
    ];
    const stance: Stance = {
      hips: [0.01 * chat, down + breath * 0.3, -0.03],
      pelvis: [-0.06, 0, 0],
      chest: [lean + breath, 0.07 * chat, 0.02 * chat],
      head: [0.07 + nod - 0.16 * sip, 0.22 * chat, 0.03 * Math.sin(t * 0.9 + quirk)],
      feet: [
        { at: [0.11, 0.08, 0.33 + 0.05 * (side > 0 ? 1 : 0)], out: 0.15, pole: [0.15, 1, 0.6] },
        { at: [-0.12, 0.08, side > 0 ? 0.24 : 0.41], out: 0.12, pole: [-0.15, 1, 0.6] },
      ],
      hands: [
        { at: speak, still: true, curl: 0.35, pole: [0.8, -0.8, -0.3], twist: 0.7 * talking },
        { at: wrist, still: true, curl: 0.8, pole: [-0.8, -0.8, -0.2] },
      ],
    };
    strike(figure, stance);
    const tip = 0.75 * sip;
    puppets.put(
      cup,
      mix(-0.1, 0.0, sip),
      mix(TABLE_TOP + 0.012, MOUTH[1] - 0.03, sip),
      mix(CHAIR - 0.2, MOUTH[2] + 0.07, sip),
      1,
      -tip,
      1.9
    );
    figure.darken(0, 0.12, 0.34, 0.42);
  }

  function wait(t: number) {
    const shift = Math.sin(t * 0.33);
    const weight = smooth(0.1, 0.6, Math.abs(shift)) * Math.sign(shift);
    const look = Math.sin(t * 0.5);
    const bow = smooth(0.5, 0.95, Math.sin(t * 0.29 + 1));
    waiter.stand(-2.5, PAVING, -12.98, 0.12);
    const [palm] = strike(waiter, {
      hips: [weight * 0.03, -0.006 - 0.008 * Math.abs(weight), -0.05 * bow],
      pelvis: [0.12 * bow, 0, -0.05 * weight],
      chest: [0.03 + 0.2 * bow, 0.08 * look, 0.02 * weight],
      head: [0.06 + 0.1 * bow, 0.25 * look, 0],
      hands: [
        { at: [0.24, 1.27, 0.27], still: true, curl: 0.1, pole: [0.5, -1, -0.2], twist: 1.35 },
        { at: [-0.06, 1.0, -0.15], curl: 0.6, pole: [-1, -0.2, -0.4] },
      ],
    });
    puppets.put(tray, palm[0], palm[1] + 0.026, palm[2] + 0.02, 1, 0.02 * look, 0.6);
    waiter.darken(weight * 0.03, 0, 0.36, 0.38);
  }

  return (t: number) => {
    for (const guest of guests) sit(guest, t);
    wait(t);
    const breath = 1 + 0.02 * Math.sin(t * 1.3);
    puppets.frame(1.24 + CHAIR, PAVING + SEAT + 0.045, -10.41, 0);
    puppets.put(tabby, 0, 0, 0, [1, breath, 1]);
    tail.rotation.z = 0.16 * Math.sin(t * 1.1) + 0.1 * Math.sin(t * 2.36);
    const lean = 0.13;
    puppets.frame(8.05, PAVING - 0.009, -7.84, 0, 0.9);
    puppets.put(roadster, 0, 0, 0, 1, -lean);
    AXLES.forEach((x, i) => {
      puppets.put(tyres[i], x, WHEEL * Math.cos(lean), -WHEEL * Math.sin(lean), 1, -lean, 0, i * 0.4);
    });
    puppets.commit();
  };
}
