import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { Glazing, type Outlook } from './room-glass';

const PARLOUR: Outlook = { kind: 'home', room: [3, 3, 4, 1], panes: [2, 4], light: 1, drapes: 0 };
const HERE = new THREE.Matrix4();

function glazed(outlook: Outlook, luck = 0.5) {
  const glazing = new Glazing();
  glazing.pane(HERE, outlook, [2, 1, 0], [1, 2], luck);
  return glazing.meshes(1)[0].geometry;
}

const roomNumber = (outlook: Outlook) => glazed(outlook).getAttribute('roomMood').getZ(0);

beforeEach(installFakeCanvas);

it('glazing_manyPanesOfOneKind_isOneMesh', () => {
  const glazing = new Glazing();
  for (let i = 0; i < 5; i++) glazing.pane(HERE, PARLOUR, [i * 2, 1, 0], [1, 2], i / 5);
  const meshes = glazing.meshes(1);
  expect(meshes).toHaveLength(1);
  expect(meshes[0].geometry.getAttribute('position').count).toBe(20);
});

it('glazing_oneOfEachKind_isAMeshForEach', () => {
  const glazing = new Glazing();
  for (const kind of ['home', 'office', 'shop'] as const)
    glazing.pane(HERE, { ...PARLOUR, kind }, [0, 1, 0], [1, 2], 0);
  expect(glazing.meshes(1).map(({ name }) => name)).toEqual(['rooms-home', 'rooms-office', 'rooms-shop']);
});

it('glazing_oneOfEachKind_sharesOneProgramAndTellsTheRoomsApart', () => {
  const glazing = new Glazing();
  for (const kind of ['home', 'office', 'shop'] as const)
    glazing.pane(HERE, { ...PARLOUR, kind }, [0, 1, 0], [1, 2], 0);
  const materials = glazing.meshes(1).flatMap(({ material }) => material);
  const rooms = materials.map((material) => {
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' } as THREE.WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    return shader.uniforms.roomKind.value;
  });
  expect(new Set(materials.map((material) => material.customProgramCacheKey())).size).toBe(1);
  expect(rooms).toEqual([0, 1, 2]);
});

it('glazing_onePane_standsOnTheMiddleOfItsSill', () => {
  const geometry = glazed(PARLOUR);
  geometry.computeBoundingBox();
  expect(geometry.boundingBox?.min.toArray()).toEqual([1.5, 1, 0]);
  expect(geometry.boundingBox?.max.toArray()).toEqual([2.5, 3, 0]);
});

it('glazing_windowsOneCanLookInto_haveRealRoomsWaitingBehindThem', () => {
  const real = (outlook: Outlook, size: readonly [number, number] = [1, 2]) => {
    const glazing = new Glazing();
    glazing.pane(HERE, outlook, [0, 1, 0], size, 0.5);
    return glazing.meshes(1)[0].children.length > 0;
  };
  const shop: Outlook = { ...PARLOUR, kind: 'shop' };
  const overADoor: Outlook = { ...PARLOUR, room: [3, 4, 4, 2.3] };
  expect([PARLOUR, { ...PARLOUR, kind: 'office' } as const].map((outlook) => real(outlook))).toEqual([true, true]);
  expect([shop, { ...shop, guest: 'drinkers' } as const].map((outlook) => real(outlook))).toEqual([false, true]);
  expect([real(overADoor), real(PARLOUR, [0.5, 1])]).toEqual([false, false]);
});

it('glazing_warmthLeftToLuck_asksForNone', () => {
  expect(roomNumber(PARLOUR) % 1).toBe(0);
});

it.each([0, 0.5, 1])('glazing_withWarmth_%s_keepsTheRoomItWouldHaveHad', (warmth) => {
  const asked = roomNumber({ ...PARLOUR, warmth });
  expect(Math.floor(asked)).toBe(roomNumber(PARLOUR));
  expect((asked % 1) * 2 - 0.5).toBeCloseTo(warmth);
});
