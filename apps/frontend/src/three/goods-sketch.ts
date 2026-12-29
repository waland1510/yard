import * as THREE from 'three';
import { lathed, type Profile } from './lathe';

const SIZES = { line: 0.016, unseen: 0.06, chip: 0.13, lump: 0.22, odd: 0.36, hoop: 0.4 };
const AWAY = 13;
const PLAIN = 12;
const RINGS = 5;

const CHIP = new THREE.OctahedronGeometry(1);
const LUMP = lathed(
  [
    [0.82, 0],
    [1, 0.45],
    [0.72, 1],
    [0, 1],
  ],
  6
);
const ROUND = new THREE.SphereGeometry(1, 8, 5);

type Form = 'chip' | 'lump' | 'coarse';
const forms: Record<Form, WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>> = {
  chip: new WeakMap(),
  lump: new WeakMap(),
  coarse: new WeakMap(),
};

const trianglesOf = ({ index, attributes }: THREE.BufferGeometry) => (index ?? attributes.position).count / 3;

function boxOf(source: THREE.BufferGeometry): THREE.Box3 {
  if (!source.boundingBox) source.computeBoundingBox();
  return source.boundingBox ?? new THREE.Box3();
}

function filling(box: THREE.Box3, form: THREE.BufferGeometry): THREE.BufferGeometry {
  const [from, to] = [boxOf(form), box].map((each) => each.getSize(new THREE.Vector3()));
  const made = form.clone();
  const { min } = boxOf(form);
  const across = (a: number, b: number) => (a > 0 ? b / a : 1);
  return made
    .translate(-min.x, -min.y, -min.z)
    .scale(across(from.x, to.x), across(from.y, to.y), across(from.z, to.z))
    .translate(box.min.x, box.min.y, box.min.z);
}

function coarse(source: THREE.BufferGeometry): THREE.BufferGeometry {
  if (source instanceof THREE.TorusGeometry) return new THREE.TorusGeometry(1, source.parameters.tube, 3, 12);
  if (source instanceof THREE.SphereGeometry && source.parameters.thetaLength === Math.PI) return ROUND;
  if (!(source instanceof THREE.LatheGeometry)) return source;
  const { points } = source.parameters;
  const kept = points.filter((_, i) => i === points.length - 1 || i % Math.ceil(points.length / RINGS) === 0);
  return lathed(kept.map(({ x, y }) => [x, y]) satisfies Profile, 7);
}

function formOf(source: THREE.BufferGeometry, form: Form): THREE.BufferGeometry {
  const known = forms[form].get(source);
  if (known) return known;
  const box = boxOf(source);
  const rough = form === 'coarse' ? coarse(source) : form === 'chip' ? CHIP : LUMP;
  const made = rough === source ? source : filling(box, rough);
  forms[form].set(source, made);
  return made;
}

export function isLine(w: number, h: number, d: number, away: number): boolean {
  const middle = w + h + d - Math.max(w, h, d) - Math.min(w, h, d);
  return middle * Math.min(1, AWAY / away) < SIZES.line;
}

export function sketched(
  source: THREE.BufferGeometry,
  size: THREE.Vector3,
  away: number,
  light: boolean
): THREE.BufferGeometry | null {
  const spans = boxOf(source).getSize(new THREE.Vector3()).multiply(size).toArray().map(Math.abs);
  const [w, h, d] = spans;
  if (!light && isLine(w, h, d, away)) return null;
  const reach = Math.max(w, h, d) * Math.min(1, AWAY / away);
  const hoop = source instanceof THREE.TorusGeometry;
  if (!light && reach < (hoop ? SIZES.hoop : SIZES.unseen)) return null;
  if (trianglesOf(source) <= PLAIN) return source;
  if (Math.min(...spans) < 1e-6) return !light && reach < SIZES.chip ? null : source;
  if (reach < SIZES.chip) return formOf(source, 'chip');
  const turned = hoop || source instanceof THREE.LatheGeometry || source instanceof THREE.SphereGeometry;
  return formOf(source, reach > (turned ? SIZES.lump : SIZES.odd) ? 'coarse' : 'lump');
}
