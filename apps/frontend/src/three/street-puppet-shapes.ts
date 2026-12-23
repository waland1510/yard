import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Tone = number | readonly [number, number, number];

function toned(geometry: THREE.BufferGeometry, tone: Tone = 1) {
  const [r, g, b] = typeof tone === 'number' ? [tone, tone, tone] : tone;
  const count = geometry.attributes.position.count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

function joined(...parts: THREE.BufferGeometry[]) {
  const all = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return all;
}

const turned = (points: readonly (readonly [number, number])[], around: number) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    around
  );

const ball = (x: number, y: number, z: number, rx: number, ry: number, rz: number, w = 8, h = 6) =>
  new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z);

const slab = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const limb = () =>
  turned(
    [
      [0.5, -0.03],
      [0.98, 0.05],
      [0.8, 0.95],
      [0.4, 1.03],
    ],
    7
  );

const coat = (hem: number, flare: number, belt: boolean) => {
  const profile: [number, number][] = [
    [0.02, hem + 0.04],
    [flare, hem],
    [0.2, 0.9],
    [0.182, 1.04],
    [0.206, 1.22],
    [0.2, 1.32],
    [0.15, 1.4],
    [0.07, 1.45],
    [0.02, 1.46],
  ];
  const parts = [toned(turned(profile, 11).scale(1, 1, 0.76))];
  for (const y of [1.27, 1.15, 1.03]) parts.push(toned(ball(0, y, 0.158, 0.016, 0.016, 0.012, 5, 3), 0.3));
  if (belt)
    parts.push(
      toned(
        turned(
          [
            [0.19, 1],
            [0.199, 1.05],
          ],
          11
        ).scale(1, 1, 0.76),
        0.45
      )
    );
  for (const side of [-1, 1]) {
    parts.push(
      toned(
        slab(0, 0, 0, 0.1, 0.02, 0.012)
          .rotateZ(side * 0.9)
          .translate(side * 0.055, 1.37, 0.135),
        0.72
      )
    );
  }
  return joined(...parts);
};

const smile = () => new THREE.TorusGeometry(0.046, 0.0085, 3, 6, Math.PI * 0.7).rotateZ(Math.PI * 1.15);

const head = () =>
  joined(
    toned(ball(0, 0, 0, 0.15, 0.168, 0.152, 11, 8)),
    toned(ball(0, -0.012, 0.152, 0.024, 0.028, 0.03, 5, 4), [0.98, 0.86, 0.82]),
    ...[-1, 1].flatMap((side) => [
      toned(ball(side * 0.054, 0.03, 0.139, 0.0185, 0.026, 0.014, 5, 4), 0.02),
      toned(ball(side * 0.049, 0.039, 0.151, 0.006, 0.007, 0.005, 4, 3), 5),
      toned(ball(side * 0.079, -0.038, 0.121, 0.026, 0.018, 0.012, 5, 3), [1.05, 0.66, 0.62]),
      toned(ball(side * 0.15, 0, -0.005, 0.02, 0.036, 0.026, 4, 3), [0.96, 0.84, 0.8]),
      toned(
        slab(0, 0, 0, 0.044, 0.009, 0.01)
          .rotateZ(-side * 0.12)
          .translate(side * 0.055, 0.073, 0.139),
        0.25
      ),
    ]),
    toned(smile().translate(0, -0.05, 0.14), [0.5, 0.16, 0.16])
  );

function canopy() {
  const gores = 8;
  const position: number[] = [];
  const colour: number[] = [];
  const rings: readonly (readonly [number, number])[] = [
    [0, 0.26],
    [0.4, 0.23],
    [0.75, 0.13],
    [1, 0],
  ];
  for (let i = 0; i < gores; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / gores) * Math.PI * 2);
    const tone = i % 2 ? 1 : 0.8;
    const at = (angle: number, [r, y]: readonly [number, number]) => [Math.sin(angle) * r, y, Math.cos(angle) * r];
    const add = (...points: number[][]) => {
      for (const point of points) {
        position.push(...point);
        colour.push(tone, tone, tone);
      }
    };
    for (let k = 0; k < rings.length - 1; k++) {
      const [top, low] = [rings[k], rings[k + 1]];
      if (k < rings.length - 2) add(at(a, top), at(a, low), at(b, low), at(a, top), at(b, low), at(b, top));
      else {
        const middle = at((a + b) / 2, [0.9, 0.06]);
        add(at(a, top), at(a, low), middle, at(a, top), middle, at(b, top), at(b, top), middle, at(b, low));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function wheel() {
  const parts = [toned(new THREE.TorusGeometry(1, 0.055, 5, 18), 0.12)];
  for (let i = 0; i < 4; i++) parts.push(toned(slab(0, 0, 0, 1.96, 0.012, 0.012).rotateZ((i * Math.PI) / 4), 0.8));
  return joined(...parts.map((part) => part.rotateY(Math.PI / 2)));
}

function pigeon() {
  return joined(
    toned(ball(0, 0.12, 0, 0.066, 0.068, 0.125, 8, 6)),
    toned(ball(0, 0.19, 0.105, 0.042, 0.06, 0.044, 7, 5), [0.5, 0.78, 0.72]),
    toned(ball(0, 0.245, 0.13, 0.038, 0.038, 0.042, 7, 5), 0.8),
    toned(new THREE.ConeGeometry(0.012, 0.045, 4).rotateX(Math.PI / 2).translate(0, 0.24, 0.185), 0.3),
    toned(slab(0, 0.13, -0.15, 0.07, 0.014, 0.12), 0.45),
    ...[-1, 1].flatMap((side) => [
      toned(ball(side * 0.034, 0.253, 0.147, 0.008, 0.009, 0.008, 4, 3), [2.4, 0.9, 0.1]),
      toned(slab(side * 0.026, 0.03, 0.01, 0.01, 0.06, 0.01), [1.5, 0.5, 0.4]),
    ])
  );
}

function wing() {
  const geometry = new THREE.BufferGeometry();
  const points = [0, 0, 0.075, 0, 0, -0.085, 0.24, 0, -0.07, 0, 0, 0.075, 0.24, 0, -0.07, 0.2, 0, 0.03];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return toned(geometry, 0.86);
}

// A soft contact patch without a texture or an extra screen pass on phones.
function shade() {
  const patch = new THREE.RingGeometry(0, 1, 16, 4);
  const positions = patch.getAttribute('position');
  const colours = new Float32Array(positions.count * 4).fill(1);
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getY(i));
    colours[i * 4 + 3] = 1 - THREE.MathUtils.smoothstep(radius, 0.08, 1);
  }
  patch.setAttribute('color', new THREE.BufferAttribute(colours, 4));
  return patch.rotateX(-Math.PI / 2);
}

export function contactMaterial() {
  return new THREE.MeshBasicMaterial({
    color: 0x080a17,
    vertexColors: true,
    opacity: 0.58,
    transparent: true,
    depthWrite: false,
  });
}

function leaf() {
  const geometry = new THREE.CircleGeometry(1, 5).scale(0.7, 1, 1);
  return toned(geometry);
}

export const SHAPES = {
  ball: () => toned(ball(0, 0, 0, 1, 1, 1, 8, 5)),
  box: () => toned(new THREE.BoxGeometry()),
  cone: () => toned(new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0)),
  limb: () => toned(limb()),
  shin: () => joined(toned(limb()), toned(ball(0, 1.02, -0.85, 0.95, 0.13, 2.15, 7, 5), 0.3)),
  coat: () => coat(0.52, 0.275, true),
  jacket: () => coat(0.8, 0.205, false),
  dress: () => coat(0.46, 0.34, true),
  head,
  hair: () =>
    toned(new THREE.SphereGeometry(0.166, 11, 7, 0, Math.PI * 2, 0, 1.62).rotateX(-0.5).translate(0, 0.012, -0.012)),
  bob: () =>
    joined(
      toned(new THREE.SphereGeometry(0.17, 11, 7, 0, Math.PI * 2, 0, 1.6).rotateX(-0.5).translate(0, 0.012, -0.012)),
      toned(ball(0, -0.07, -0.05, 0.172, 0.15, 0.132, 9, 6), 0.92)
    ),
  bowler: () =>
    joined(
      toned(
        turned(
          [
            [0.158, 0.075],
            [0.17, 0.14],
            [0.15, 0.225],
            [0.08, 0.268],
            [0, 0.275],
          ],
          12
        )
      ),
      toned(
        turned(
          [
            [0.156, 0.07],
            [0.25, 0.078],
            [0.256, 0.095],
            [0.156, 0.086],
          ],
          14
        )
      ),
      toned(
        turned(
          [
            [0.166, 0.085],
            [0.172, 0.12],
          ],
          12
        ),
        0.35
      )
    ),
  brim: () =>
    joined(
      toned(
        turned(
          [
            [0.162, 0.07],
            [0.168, 0.16],
            [0.13, 0.2],
            [0, 0.205],
          ],
          12
        )
      ),
      toned(
        turned(
          [
            [0.158, 0.062],
            [0.35, 0.03],
            [0.35, 0.045],
            [0.158, 0.082],
          ],
          16
        )
      ),
      toned(
        turned(
          [
            [0.168, 0.075],
            [0.174, 0.115],
          ],
          12
        ),
        0.5
      )
    ),
  beanie: () =>
    joined(
      toned(
        turned(
          [
            [0.168, 0.05],
            [0.172, 0.12],
            [0.13, 0.2],
            [0, 0.235],
          ],
          11
        )
      ),
      toned(
        turned(
          [
            [0.166, 0.03],
            [0.186, 0.05],
            [0.184, 0.09],
            [0.166, 0.1],
          ],
          11
        ),
        0.74
      ),
      toned(ball(0, 0.258, 0, 0.05, 0.05, 0.05, 7, 5), 1.35)
    ),
  cap: () =>
    joined(
      toned(ball(0, 0.095, 0.02, 0.182, 0.075, 0.2, 10, 6)),
      toned(ball(0, 0.066, 0.15, 0.115, 0.018, 0.095, 8, 4), 0.7)
    ),
  wizard: () =>
    joined(
      toned(
        turned(
          [
            [0.17, 0.06],
            [0.12, 0.2],
            [0.072, 0.35],
          ],
          10
        )
      ),
      toned(new THREE.ConeGeometry(0.072, 0.26, 8).translate(0, 0.13, 0).rotateX(-0.5).translate(0, 0.345, 0)),
      toned(
        turned(
          [
            [0.158, 0.055],
            [0.31, 0.04],
            [0.31, 0.055],
            [0.158, 0.075],
          ],
          14
        )
      ),
      toned(
        turned(
          [
            [0.166, 0.075],
            [0.156, 0.115],
          ],
          10
        ),
        0.4
      )
    ),
  crown: () => {
    const parts = [
      toned(
        turned(
          [
            [0.9, 0],
            [1, 0.5],
          ],
          10
        )
      ),
    ];
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const [x, z] = [Math.sin(angle) * 0.98, Math.cos(angle) * 0.98];
      parts.push(toned(new THREE.ConeGeometry(0.24, 0.7, 4).translate(x, 0.78, z)));
      parts.push(toned(ball(x, 1.2, z, 0.13, 0.13, 0.13, 5, 4), 1.4));
    }
    return joined(...parts);
  },
  scarf: () =>
    toned(
      turned(
        [
          [0.075, 1.36],
          [0.128, 1.375],
          [0.132, 1.43],
          [0.085, 1.455],
        ],
        10
      ).scale(1, 1, 0.94)
    ),
  canopy,
  wheel,
  pigeon,
  wing,
  leaf,
  shade,
} satisfies Record<string, () => THREE.BufferGeometry>;

export type Shape = keyof typeof SHAPES;
