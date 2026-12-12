import {
  CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, RoundedBoxGeometry, SRGBColorSpace,
} from './assets/vendor/three-awning-0.183.2.min.js';

const opening = 3.5;
const guideWidth = 0.04;
const guideDepth = 0.05;
const headSize = 0.108;
const railHeight = 0.07;
const railDepth = 0.03;
const top = 2.4;
const front = 1.43;

function addProfile(group, material, size, position, radius = 0.0025) {
  const mesh = new Mesh(new RoundedBoxGeometry(...size, 2, radius), material);
  mesh.position.set(...position);
  group.add(mesh);
  return mesh;
}

function makeWeave() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 32;
  const context = tile.getContext('2d');
  context.fillStyle = '#e7e7e7';
  context.fillRect(0, 0, 32, 32);
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 2; column++) {
      const x = column * 16;
      const y = row * 16;
      context.fillStyle = (row + column) % 2 ? '#fafafa' : '#cdcdcd';
      context.fillRect(x, y + 2, 16, 12);
      context.fillStyle = '#acacac';
      context.fillRect(x + 13, y, 2, 16);
      context.clearRect(x + 14, y + 14, 2, 2);
    }
  }
  const texture = new CanvasTexture(tile);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export function makeZip(kind) {
  const group = new Group();
  const finish = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.21 });
  const trim = new MeshStandardMaterial({ roughness: 0.58, metalness: 0.23 });
  const gasket = new MeshStandardMaterial({ color: '#242624', roughness: 0.86 });
  const fastener = new MeshStandardMaterial({ color: '#90918d', roughness: 0.35, metalness: 0.7 });
  const box = (material, size, position, radius) => addProfile(group, material, size, position, radius);
  const cassetteWidth = opening + 2 * guideWidth;
  const cassetteCenter = top + headSize / 2;

  // Compact cassette, with an opening along the underside for the fabric.
  box(finish, [cassetteWidth, 0.017, headSize], [0, top + headSize - 0.0085, front], 0.004);
  for (const side of [-1, 1]) {
    box(finish, [cassetteWidth, headSize - 0.012, 0.022], [0, cassetteCenter, front + side * 0.043], 0.004);
    box(trim, [cassetteWidth - 0.018, 0.003, 0.03], [0, top + 0.003, front + side * 0.024]);
    box(gasket, [opening, 0.006, 0.006], [0, top + 0.004, front + side * 0.007]);
    box(trim, [0.008, headSize, headSize], [side * (cassetteWidth / 2 - 0.004), cassetteCenter, front], 0.004);
    const guideX = side * (opening / 2 + guideWidth / 2);
    box(finish, [guideWidth, top, guideDepth], [guideX, top / 2, front]);
    box(gasket, [0.004, top - 0.012, 0.012], [side * (opening / 2 + 0.001), top / 2, front]);
    box(trim, [0.004, top - 0.012, 0.004], [guideX, top / 2, front + guideDepth / 2]);
    for (const z of [front - 0.032, front + 0.032]) {
      const screw = new Mesh(new CylinderGeometry(0.005, 0.005, 0.002, 12), fastener);
      screw.rotation.z = Math.PI / 2;
      screw.position.set(side * cassetteWidth / 2, cassetteCenter, z);
      group.add(screw);
    }
  }

  if (kind === 'pergola') {
    const column = 0.14;
    const postX = cassetteWidth / 2 + column / 2;
    const beamY = top + headSize + 0.105;
    const rear = -1.27;
    const midpoint = (front + rear) / 2;
    const length = front - rear - column;
    for (const x of [-postX, postX]) {
      for (const z of [rear, front]) {
        box(finish, [column, beamY, column], [x, beamY / 2, z], 0.005);
        box(trim, [0.19, 0.018, 0.18], [x, 0.009, z]);
      }
      box(finish, [column, 0.21, length], [x, beamY, midpoint], 0.005);
      box(trim, [0.026, 0.025, length - 0.22], [x, beamY - 0.109, midpoint]);
    }
    for (const z of [rear, front]) {
      box(finish, [cassetteWidth + 2 * column, 0.21, column], [0, beamY, z], 0.005);
      box(trim, [cassetteWidth, 0.009, 0.012], [0, beamY - 0.065, z + column / 2]);
    }
    const slatCount = 17;
    const pitch = (front - rear - column) / slatCount;
    for (let i = 0; i < slatCount; i++) {
      const slat = box(trim, [cassetteWidth, 0.037, pitch - 0.012],
        [0, beamY + 0.047, rear + column / 2 + (i + 0.5) * pitch], 0.004);
      slat.rotation.x = -0.18;
    }
  }

  const weave = makeWeave();
  const screen = new Group();
  const fabricGeometry = new PlaneGeometry(opening - .002, 1);
  const exterior = new MeshStandardMaterial({
    map: weave, bumpMap: weave, bumpScale: .00045, roughness: .94,
    transparent: true, opacity: .97, depthWrite: false,
  });
  const interior = new MeshStandardMaterial({
    map: weave, roughness: 0.97, transparent: true, opacity: 0.73, depthWrite: false,
  });
  const insideFace = new Mesh(fabricGeometry, interior);
  insideFace.rotation.y = Math.PI;
  // Opposite front faces, not two double-sided transparent sheets.
  screen.add(new Mesh(fabricGeometry, exterior), insideFace);
  group.add(screen);
  const rail = new Group();
  addProfile(rail, finish, [opening - .003, railHeight, railDepth], [0, 0, 0]);
  addProfile(rail, trim, [opening - .004, 0.008, 0.004], [0, -0.016, railDepth / 2]);
  addProfile(rail, gasket, [opening - .004, 0.008, 0.022], [0, -railHeight / 2 - .004, 0]);
  group.add(rail);

  function update(progress) {
    const railY = top - railHeight / 2 - 0.012 - (top - railHeight - 0.027) * progress;
    // Terminate at the receiving slot, not through the middle of the rail.
    const drop = top - (railY + railHeight / 2);
    rail.position.set(0, railY, front);
    screen.position.set(0, top - drop / 2, front);
    screen.scale.y = drop;
    // UV zero stays anchored to the bottom rail as fabric unrolls.
    weave.repeat.set(190, drop * 54);
  }

  return {
    group, update,
    setFinish([base, edge]) {
      finish.color.set(base);
      trim.color.set(edge);
    },
    setFabric([[color]]) {
      exterior.color.set(color);
      interior.color.copy(exterior.color).multiplyScalar(0.65);
    },
  };
}
