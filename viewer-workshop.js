// Small metric construction kit, using the same locally bundled renderer
// and material batching as the rest of the outdoor viewers.
import {
  CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, RoundedBoxGeometry,
  SphereGeometry, SRGBColorSpace, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';
export { batch } from './viewer-locations.js?v=atelier-20261212';

export const sides = [-1, 1];
export const turn = Math.PI / 2;
export const finish = (color, roughness = .49, metalness = .24, extra) =>
  new MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function texture(width, height, draw) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  draw(surface.getContext('2d'), width, height);
  const map = new CanvasTexture(surface);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function group(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const node = new Group();
  parent?.add(node);
  node.position.set(x, y, z);
  node.rotation.y = yaw;
  return node;
}

const cube = new RoundedBoxGeometry(1, 1, 1, 0, 0);
const sphere = new SphereGeometry(1, 20, 14);
const cylinder = new CylinderGeometry(1, 1, 1, 28);
const axis = new Vector3(0, 1, 0);

function mesh(parent, shape, material, x, y, z) {
  const piece = new Mesh(shape, material);
  piece.position.set(x, y, z);
  parent.add(piece);
  return piece;
}

export function box(parent, material, x, y, z, width, height, depth, radius = 0) {
  const node = mesh(parent, radius ? new RoundedBoxGeometry(width, height, depth, 1, radius) : cube,
    material, x, y, z);
  if (!radius) node.scale.set(width, height, depth);
  return node;
}

export function oval(parent, material, x, y, z, width, height, depth) {
  const node = mesh(parent, sphere, material, x, y, z);
  node.scale.set(width, height, depth);
  return node;
}

export function rod(parent, material, x, y, z, radius, length) {
  const node = mesh(parent, cylinder, material, x, y, z);
  node.scale.set(radius, length, radius);
  return node;
}

export function span(parent, material, a, b, radius) {
  const first = new Vector3(...a);
  const delta = new Vector3(...b).sub(first);
  const midpoint = first.addScaledVector(delta, .5);
  const node = rod(parent, material, midpoint.x, midpoint.y, midpoint.z, radius, delta.length());
  node.quaternion.setFromUnitVectors(axis, delta.normalize());
  return node;
}
