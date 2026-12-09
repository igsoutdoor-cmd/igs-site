import {
  CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, RoundedBoxGeometry,
  Shape, SphereGeometry, SRGBColorSpace, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';
import { stripedFabrics } from './awning-fabrics.js';

const up = new Vector3(0, 1, 0);
const start = new Vector3();
const end = new Vector3();
const direction = new Vector3();

function metal(color, roughness = 0.36) {
  return new MeshStandardMaterial({ color, roughness, metalness: 0.34 });
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function profile(parent, width, height, depth, radius, material, ...position) {
  return mesh(parent, new RoundedBoxGeometry(width, height, depth, 2, radius), material, ...position);
}

function roller(parent, width, radius, material, ...position) {
  const object = mesh(parent, new CylinderGeometry(radius, radius, width, 36), material, ...position);
  object.rotation.z = Math.PI / 2;
  return object;
}

// The rear shell and moving nose meet to form the 155 × 247 mm capsule.
function cassettePart(parent, width, material, front, x, y, z, scale = 1) {
  const radius = 0.0775 * scale;
  const backCenter = -0.092 * scale;
  const outline = new Shape();
  outline.moveTo(0, -radius);
  if (front) {
    outline.absarc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
  } else {
    outline.lineTo(backCenter, -radius);
    outline.absarc(backCenter, 0, radius, -Math.PI / 2, Math.PI / 2, true);
    outline.lineTo(0, radius);
  }
  outline.closePath();
  const geometry = new ExtrudeGeometry(outline, { depth: width, bevelEnabled: false, curveSegments: 24 });
  geometry.translate(0, 0, -width / 2);
  const part = mesh(parent, geometry, material, x, y, z);
  part.rotation.y = -Math.PI / 2;
  return part;
}

function fabricMaterial(initialBands) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 64;
  const paint = canvas.getContext('2d');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 4;
  function setBands(bands) {
    const repeat = bands.length === 1 ? 1 : bands.length === 2 ? 10 : 5;
    const span = canvas.width / repeat;
    const total = bands.reduce((sum, [, weight]) => sum + weight, 0);
    for (let tile = 0; tile < repeat; tile += 1) {
      let cursor = tile * span;
      for (const [color, weight] of bands) {
        const next = cursor + weight / total * span;
        paint.fillStyle = color;
        paint.fillRect(Math.round(cursor), 0, Math.round(next) - Math.round(cursor), canvas.height);
        cursor = next;
      }
    }
    for (let x = 0; x < canvas.width; x += 2) {
      paint.fillStyle = x % 4 ? '#00000005' : '#ffffff09';
      paint.fillRect(x, 0, 1, canvas.height);
    }
    for (let y = 0; y < canvas.height; y += 3) {
      paint.fillStyle = y % 2 ? '#00000004' : '#ffffff08';
      paint.fillRect(0, y, canvas.width, 1);
    }
    map.needsUpdate = true;
  }
  setBands(initialBands);
  return { map, setBands, material: new MeshStandardMaterial({ map, roughness: 0.92, side: 2 }) };
}

function sheet(parent, width, material, bottom = false) {
  const geometry = new PlaneGeometry(width, 1, 42, 5);
  const panel = mesh(parent, geometry, material);
  const vertices = geometry.attributes.position;
  panel.frustumCulled = false;
  return (rearY, rearZ, frontY, frontZ) => {
    for (let index = 0; index < vertices.count; index += 1) {
      const x = vertices.getX(index);
      const fraction = 1 - (Math.floor(index / 43) / 5);
      const sag = bottom ? Math.cos(x / width * Math.PI * 20) * fraction * 0.024
        : Math.sin(fraction * Math.PI) * 0.036 * Math.min(1, frontZ - rearZ);
      vertices.setXYZ(index, x, rearY + (frontY - rearY) * fraction - sag, rearZ + (frontZ - rearZ) * fraction);
    }
    vertices.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

function link(parent, material, width, thickness) {
  const bar = profile(parent, width, 1, thickness, thickness * 0.4, material);
  return (a, b) => {
    direction.subVectors(b, a);
    bar.position.copy(a).addScaledVector(direction, 0.5);
    bar.scale.y = direction.length();
    bar.quaternion.setFromUnitVectors(up, direction.normalize());
  };
}

function fastener(parent, material, x, y, z, radius = 0.022) {
  const bolt = mesh(parent, new CylinderGeometry(radius, radius, 0.016, 6), material, x, y, z);
  bolt.rotation.x = Math.PI / 2;
}

function crank(parent, x, y, z, finish, steel, dark) {
  const rod = (a, b, radius, material) => {
    const start = new Vector3(...a);
    const end = new Vector3(...b);
    const axis = end.clone().sub(start);
    const piece = mesh(parent, new CylinderGeometry(radius, radius, axis.length(), 12), material);
    piece.position.copy(start).lerp(end, 0.5);
    piece.quaternion.setFromUnitVectors(up, axis.normalize());
  };
  const hook = [x, y - 0.20, z + 0.015];
  const collar = [x, y - 0.29, z + 0.024];
  const bend = [x, y - 1.32, z + 0.15];
  const handle = [x + 0.105, y - 1.41, z + 0.17];
  rod([x, y - 0.065, z], hook, 0.019, dark);
  rod(hook, collar, 0.012, steel);
  rod(collar, bend, 0.013, finish);
  rod(bend, handle, 0.014, finish);
  rod(handle, [handle[0], handle[1] - 0.18, handle[2]], 0.022, dark);
}

function foldingArms(parent, width, finish, detail, steel, reach, light) {
  const arms = new Group();
  parent.add(arms);
  const elbowGeometry = new SphereGeometry(0.055, 14, 8);
  const hingeGeometry = new SphereGeometry(0.061, 14, 8);
  const sides = [-1, 1].map(sign => {
    const base = new Vector3(sign * (width / 2 - 0.28), 1.22, 0.027);
    const knee = new Vector3();
    const joint = mesh(arms, elbowGeometry, detail);
    const foot = mesh(arms, hingeGeometry, finish, ...base.toArray());
    foot.scale.set(1.2, 0.73, 1);
    fastener(arms, steel, base.x, base.y, base.z - 0.06);
    const tip = mesh(arms, hingeGeometry, detail);
    tip.scale.setScalar(0.72);
    const first = link(arms, finish, 0.071, 0.055);
    const second = link(arms, finish, 0.061, 0.047);
    const firstLight = light && link(arms, light, 0.016, 0.011);
    const secondLight = light && link(arms, light, 0.015, 0.011);
    const lowerBase = base.clone().add(new Vector3(0, -0.032, 0));
    const lowerKnee = new Vector3();
    const lowerEnd = new Vector3();
    return (y, z) => {
      const slider = 0.13 * Math.min(1, z);
      end.set(base.x - sign * slider, y, z);
      const dx = end.x - base.x;
      const dz = end.z - base.z;
      const horizontal = Math.max(0.01, Math.hypot(dx, dz));
      const distance = base.distanceTo(end);
      const armLength = reach * 0.592;
      const bend = Math.sqrt(Math.max(0, armLength ** 2 - (distance / 2) ** 2));
      knee.copy(base).lerp(end, 0.5);
      knee.x -= sign * dz / horizontal * bend;
      knee.z += sign * dx / horizontal * bend;
      joint.position.copy(knee);
      tip.position.copy(end);
      first(base, knee);
      second(knee, end);
      if (firstLight) {
        lowerKnee.copy(knee);
        lowerKnee.y -= 0.032;
        lowerEnd.copy(end);
        lowerEnd.y -= 0.028;
        firstLight(lowerBase, lowerKnee);
        secondLight(lowerKnee, lowerEnd);
      }
    };
  });
  return (y, z, visible) => {
    arms.visible = visible;
    if (visible) sides.forEach(update => update(y, z));
  };
}

function dropdownArms(parent, width, finish, steel, reach) {
  const sides = [-1, 1].map(sign => {
    const x = sign * (width / 2 - 0.11);
    const update = link(parent, finish, 0.049, 0.043);
    const hingeY = 1.27 - reach;
    profile(parent, 0.1, 0.16, 0.11, 0.025, finish, x, hingeY, -0.061);
    fastener(parent, steel, x, hingeY - 0.036, -0.002, 0.018);
    mesh(parent, new SphereGeometry(0.044, 14, 8), steel, x, hingeY, 0);
    return (y, z) => {
      start.set(x, hingeY, 0);
      end.set(x, y, z);
      update(start, end);
    };
  });
  return (y, z) => sides.forEach(update => update(y, z));
}

export function makeAwning(kind) {
  const group = new Group();
  const windowAwning = kind === 'window';
  const cassette = kind === 'cassette';
  const width = windowAwning ? 3.35 : 4.8;
  const reach = windowAwning ? 1.62 : 3.06;
  const finish = metal(cassette ? 0x474a50 : 0xdddcd5);
  const trim = metal(cassette ? 0x393d44 : 0xa8a9a6);
  const cavity = metal(0x222525, 0.62);
  const steel = metal(0xabb0ad, 0.29);
  const light = cassette ? new MeshBasicMaterial({ color: 0xffd5a2 }) : null;
  const chosen = stripedFabrics.find(([code]) => code === (windowAwning ? '2165' : '1476'));
  const fabric = fabricMaterial(cassette ? [['#46484b', 1]] : chosen[2]);
  const y = 1.35;
  const cassetteSeam = -0.015;

  for (const sign of [-1, 1]) {
    const x = sign * width * 0.365;
    profile(group, 0.145, 0.26, 0.085, 0.014, trim, x, y - 0.032, -0.19);
    profile(group, 0.11, 0.095, 0.17, 0.017, finish, x, y - 0.066, -0.13);
    for (const offset of [-0.107, 0.061]) fastener(group, steel, x, y + offset, -0.143);
  }

  let roll;
  if (cassette) {
    cassettePart(group, width, finish, false, 0, y, cassetteSeam);
    profile(group, width - 0.075, 0.027, 0.006, 0.003, cavity, 0, y + 0.026, cassetteSeam + 0.003);
    profile(group, width - 0.16, 0.005, 0.012, 0.002, light, 0, y - 0.079, cassetteSeam - 0.042);
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 + 0.012);
      cassettePart(group, 0.024, trim, false, x, y, cassetteSeam, 1.018);
      cassettePart(group, 0.006, finish, false, x + sign * 0.014, y, cassetteSeam, 0.9);
    }
  } else {
    const rollMaterial = new MeshStandardMaterial({ map: fabric.map, roughness: 0.88 });
    roll = roller(group, width - 0.11, 0.085, rollMaterial, 0, y, -0.066);
    // Cylinder UVs run along the axle on V, while the cloth's stripes run across U.
    const uv = roll.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getY(i), uv.getX(i));
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 - 0.013);
      const cap = windowAwning ? 0.097 : 0.06;
      profile(group, cap, 0.168, 0.195, cap / 2, finish, x, y - 0.016, -0.098);
      roller(group, 0.08, 0.048, steel, x - sign * 0.07, y, -0.066);
      fastener(group, trim, x, y - 0.067, -0.001);
    }
    if (!windowAwning) profile(group, width, 0.072, 0.075, 0.009, finish, 0, y - 0.15, -0.09);
    if (windowAwning) crank(group, width / 2 - 0.065, y, -0.025, finish, steel, cavity);
  }

  const front = new Group();
  group.add(front);
  if (cassette) {
    cassettePart(front, width, finish, true, 0, 0, 0);
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 + 0.012);
      cassettePart(front, 0.024, trim, true, x, 0, 0, 1.018);
      cassettePart(front, 0.006, finish, true, x + sign * 0.014, 0, 0, 0.9);
    }
  } else {
    const radius = windowAwning ? 0.048 : 0.029;
    roller(front, width, radius, finish);
    profile(front, width - 0.08, 0.008, 0.011, 0.003, trim, 0, -0.014, radius - 0.002);
  }
  const cloth = sheet(group, width - 0.11, fabric.material);
  const valance = !cassette && !windowAwning ? sheet(group, width - 0.11, fabric.material, true) : null;
  const updateArms = windowAwning ? dropdownArms(group, width, finish, steel, reach)
    : foldingArms(group, width, finish, trim, steel, reach, light);

  function update(amount) {
    let z;
    let frontY;
    if (windowAwning) {
      const angle = 0.04 + amount * 1.19;
      z = reach * Math.sin(angle);
      frontY = 1.27 - reach * (1 - Math.cos(angle));
    } else {
      z = (cassette ? cassetteSeam : 0.122) + reach * amount;
      frontY = (cassette ? y : 1.30) - amount * (cassette ? 0.61 : 0.54);
    }
    front.position.set(0, frontY, z);
    cloth(y + 0.042, cassette ? cassetteSeam : -0.027, frontY + 0.036, z);
    updateArms(windowAwning ? frontY : frontY - 0.085, z, !cassette || amount > 0.027);
    valance?.(frontY - 0.028, z + 0.035, frontY - 0.24, z + 0.045);
    if (roll) {
      const radiusScale = 1.12 - 0.36 * amount;
      roll.scale.set(radiusScale, 1, radiusScale);
    }
  }
  function setFinish([base, edge]) {
    finish.color.set(base);
    trim.color.set(edge);
  }
  return { group, update, setFinish, setFabric: fabric.setBands };
}

export function makeShadow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, '#342d2440');
  gradient.addColorStop(0.53, '#342d2422');
  gradient.addColorStop(1, '#342d2400');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const shadow = new Mesh(new PlaneGeometry(7.5, 4.8),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, -1.44, 1);
  return shadow;
}
