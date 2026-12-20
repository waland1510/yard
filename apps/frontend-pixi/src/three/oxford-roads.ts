import * as THREE from 'three';

// These objects live in the scenery, outside the selectable vehicle list.
// Face each road in turn, independent of the angle of the corner building.
export function oxfordRoads(group: THREE.Group) {
  const roads = new THREE.Group();
  roads.rotation.y = -group.rotation.y;
  group.add(roads);
  const point = new THREE.Vector3();
  const bulbs: number[] = [];
  const colours: number[] = [];
  const warm = new THREE.Color(4.6, 2.3, 0.67);
  const cool = new THREE.Color(0.62, 1.83, 3.8);
  const up = new THREE.Vector3(0, 1, 0);
  for (let arm = 0; arm < 4; arm++) {
    for (const z of [19, 31, 46, 62]) {
      const y = z === 19 ? 9.9 : 8.6;
      function bulb(x: number, h: number, colour: THREE.Color) {
        point.set(x, h, z).applyAxisAngle(up, (arm * Math.PI) / 2);
        bulbs.push(point.x, point.y, point.z);
        colours.push(colour.r, colour.g, colour.b);
      }
      for (let j = -32; j <= 32; j++) {
        const x = j * 0.246;
        bulb(x, y + 0.029 * x * x, j % 5 === 0 ? cool : warm);
        if (j % 4 === 0) bulb(x, y - 0.56 + 0.037 * x * x, cool);
      }
      // Suspended eight-point star with a pendant at the centre.
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const r = i % 2 === 0 ? 1.18 : 0.45;
        const b = a + Math.PI / 8;
        const s = i % 2 === 0 ? 0.45 : 1.18;
        for (let k = 0; k < 5; k++) {
          const t = k / 5;
          bulb(
            Math.sin(a) * r * (1 - t) + Math.sin(b) * s * t,
            y - 1.29 + Math.cos(a) * r * (1 - t) + Math.cos(b) * s * t,
            warm
          );
        }
      }
      bulb(0, y - 1.29, cool);
    }
  }
  const garlands = new THREE.BufferGeometry();
  garlands.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
  garlands.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  roads.add(new THREE.Points(garlands, new THREE.PointsMaterial({ size: 0.09, vertexColors: true })));

  // Traffic crosses the far end of each shopping street. Cars loop behind
  // the terraces, so they never pop into view or pass through a parked ride.
  const cars = Array.from({ length: 16 }, (_, i) => ({
    yaw: (Math.floor(i / 4) * Math.PI) / 2,
    side: i % 2 === 0 ? 1 : -1,
    offset: Math.floor((i % 4) / 2) * 16 + (((i % 2) * 7 + Math.floor(i / 4) * 3) % 16),
    paint: [0x191830, 0x831336, 0x25496f, 0x211631][i % 4],
  }));
  const parts = 10;
  const fleet = new THREE.InstancedMesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial(),
    cars.length * parts
  );
  fleet.name = 'cross-traffic';
  fleet.frustumCulled = false;
  fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  roads.add(fleet);
  const dark = new THREE.Color(0x0d0a1b);
  const glass = new THREE.Color(0x201637);
  const glint = new THREE.Color(0xa76eb3);
  const red = new THREE.Color(4, 0.02, 0.07);
  const white = new THREE.Color(4, 3.7, 2.6);
  cars.forEach(({ paint }, i) => {
    const body = new THREE.Color(paint);
    [body, glass, body, glint, dark, dark, white, white, red, red].forEach((colour, j) =>
      fleet.setColorAt(i * parts + j, colour)
    );
  });
  const root = new THREE.Object3D();
  const local = new THREE.Matrix4();
  const world = new THREE.Matrix4();
  function tick(time: number) {
    let index = 0;
    function box(x: number, y: number, z: number, w: number, h: number, d: number) {
      local.makeScale(w, h, d).setPosition(x, y, z);
      fleet.setMatrixAt(index++, world.multiplyMatrices(root.matrix, local));
    }
    for (const { side, yaw, offset } of cars) {
      const x = ((time * (side === 1 ? 6.8 : 5.2) + offset) % 32) - 16;
      root.position.set(x * side, 0, 41 - side * 2.1).applyAxisAngle(up, yaw);
      root.rotation.y = yaw + (side === 1 ? 0 : Math.PI);
      root.updateMatrix();
      box(0, 0.67, 0, 4.2, 0.86, 1.85);
      box(-0.18, 1.28, 0, 2.64, 0.56, 1.72);
      box(-0.18, 1.59, 0, 2.48, 0.11, 1.74);
      box(0, 1.07, 0, 4.16, 0.06, 1.89);
      for (const end of [-1, 1]) box(end * 1.36, 0.3, 0, 0.64, 0.58, 1.9);
      for (const end of [1, -1])
        for (const lane of [-1, 1]) box(end * 1.89, 0.81, lane * 0.91, 0.46, 0.21, 0.09);
    }
    fleet.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return tick;
}
