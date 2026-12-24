import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Point, type Shade, shade } from './street-kit';
import { carvedWall, WALL_TILE, type WallRecipe } from './wall-relief';

export class Ashlar {
  private readonly pieces: THREE.BufferGeometry[] = [];

  add(source: THREE.BufferGeometry, colour: Shade, [x, y, z]: Point, yaw = 0, along = 0) {
    const piece = source.index ? source.toNonIndexed() : source;
    piece.applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    const { position, normal } = piece.attributes;
    const [uv, colours] = [new Float32Array(position.count * 2), new Float32Array(position.count * 3)];
    const tone = shade(colour);
    for (let i = 0; i < position.count; i++) {
      const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
      const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
      const flat = Math.abs(ny) > 0.7;
      uv[i * 2] = (along + (flat ? px : px * nz - pz * nx)) / WALL_TILE;
      uv[i * 2 + 1] = (flat ? -pz : py) / WALL_TILE;
      tone.toArray(colours, i * 3);
    }
    piece.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    piece.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    this.pieces.push(piece);
  }

  box(colour: Shade, [x, y, z]: Point, [w, h, d]: Point, yaw = 0, along = 0) {
    this.add(new THREE.BoxGeometry(w, h, d), colour, [x, y, z], yaw, along);
  }

  raise(recipe: WallRecipe, group: THREE.Group): THREE.Mesh {
    const wall = new THREE.Mesh(mergeGeometries(this.pieces), carvedWall(recipe));
    for (const piece of this.pieces) piece.dispose();
    wall.material.userData.surface = 'none';
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    return wall;
  }
}
