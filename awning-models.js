import {
  CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, RoundedBoxGeometry,
  SphereGeometry, SRGBColorSpace, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';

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

function fabricMaterial(colors) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const paint = canvas.getContext('2d');
  paint.fillStyle = colors[0];
  paint.fillRect(0, 0, canvas.width, canvas.height);
  if (colors[1]) {
    paint.fillStyle = colors[1];
    for (let x = 7; x < canvas.width; x += 32) paint.fillRect(x, 0, 4, canvas.height);
  }
  for (let x = 0; x < canvas.width; x += 2) {
    paint.fillStyle = x % 4 ? '#00000005' : '#ffffff09';
    paint.fillRect(x, 0, 1, canvas.height);
  }
  for (let y = 0; y < canvas.height; y += 3) {
    paint.fillStyle = y % 2 ? '#00000004' : '#ffffff08';
    paint.fillRect(0, y, canvas.width, 1);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 4;
  return new MeshStandardMaterial({ map, roughness: 0.92, side: 2 });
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

function foldingArms(parent, width, finish, detail, steel, reach) {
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
  const finish = metal(cassette ? 0x323b3e : windowAwning ? 0x4b4440 : 0xcac5b7);
  const trim = metal(cassette ? 0x667075 : windowAwning ? 0x2a2523 : 0x8a877d);
  const cavity = metal(0x222525, 0.62);
  const steel = metal(0xabb0ad, 0.29);
  const fabric = fabricMaterial(cassette ? ['#aaa192'] : windowAwning ? ['#943d32', '#d8aa80'] : ['#d2bea0']);
  const y = 1.35;

  for (const sign of [-1, 1]) {
    const x = sign * width * 0.365;
    profile(group, 0.145, 0.26, 0.085, 0.014, trim, x, y - 0.032, -0.19);
    profile(group, 0.11, 0.095, 0.17, 0.017, finish, x, y - 0.066, -0.13);
    for (const offset of [-0.107, 0.061]) fastener(group, steel, x, y + offset, -0.143);
  }

  let roll;
  if (cassette) {
    profile(group, width, 0.155, 0.225, 0.067, finish, 0, y, -0.073);
    profile(group, width - 0.055, 0.038, 0.036, 0.011, cavity, 0, y + 0.005, 0.04);
    profile(group, width - 0.08, 0.012, 0.016, 0.005, trim, 0, y + 0.032, 0.048);
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 - 0.012);
      profile(group, 0.037, 0.155, 0.226, 0.017, trim, x, y, -0.074);
    }
  } else {
    const rollMaterial = new MeshStandardMaterial({
      color: windowAwning ? 0x813b30 : 0xbead93,
      roughness: 0.88,
    });
    roll = roller(group, width - 0.11, 0.085, rollMaterial, 0, y, -0.066);
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 - 0.013);
      profile(group, 0.06, 0.225, 0.18, 0.024, finish, x, y - 0.016, -0.098);
      roller(group, 0.08, 0.039, steel, x - sign * 0.05, y, -0.066);
      fastener(group, trim, x, y - 0.067, -0.001);
    }
    if (!windowAwning) profile(group, width, 0.091, 0.082, 0.014, trim, 0, y - 0.16, -0.09);
  }

  const front = new Group();
  group.add(front);
  profile(front, width, cassette ? 0.145 : 0.062, cassette ? 0.104 : 0.076, 0.027, finish);
  profile(front, width - 0.09, 0.012, 0.014, 0.005, trim, 0, 0.008, cassette ? 0.052 : 0.038);
  const cloth = sheet(group, width - 0.11, fabric);
  const valance = !cassette && !windowAwning ? sheet(group, width - 0.11, fabric, true) : null;
  const updateArms = windowAwning ? dropdownArms(group, width, finish, steel, reach)
    : foldingArms(group, width, finish, trim, steel, reach);

  function update(amount) {
    let z;
    let frontY;
    if (windowAwning) {
      const angle = 0.04 + amount * 2.17;
      z = reach * Math.sin(angle);
      frontY = 1.27 - reach * (1 - Math.cos(angle));
    } else {
      z = (cassette ? 0.057 : 0.122) + reach * amount;
      frontY = (cassette ? y : 1.30) - amount * (cassette ? 0.61 : 0.54);
    }
    front.position.set(0, frontY, z);
    cloth(y + 0.042, cassette ? 0.039 : -0.027, frontY + 0.036, z);
    updateArms(windowAwning ? frontY : frontY - 0.085, z, !cassette || amount > 0.027);
    valance?.(frontY - 0.028, z + 0.035, frontY - 0.24, z + 0.045);
    if (roll) roll.scale.set(1, 1.12 - 0.36 * amount, 1.12 - 0.36 * amount);
  }
  return { group, update };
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
