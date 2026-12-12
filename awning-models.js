import {
  CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, RoundedBoxGeometry,
  Shape, SphereGeometry, SRGBColorSpace, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';
import { makeLightSpill } from './viewer-lights.js?v=terrace-20261212';
import { batch } from './viewer-workshop.js?v=vista-20261212';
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
  return mesh(parent, new RoundedBoxGeometry(width, height, depth, radius < .008 ? 1 : 2, radius), material, ...position);
}

function roller(parent, width, radius, material, ...position) {
  const object = mesh(parent, new CylinderGeometry(radius, radius, width, 64), material, ...position);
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
    // Hollow body: leave the returned arms a real pocket behind the seam.
    if (scale === 1) {
      const inner = radius - .006;
      outline.lineTo(0, inner);
      outline.lineTo(backCenter, inner);
      outline.absarc(backCenter, 0, inner, Math.PI / 2, -Math.PI / 2, false);
      outline.lineTo(0, -inner);
    }
  }
  outline.closePath();
  const geometry = new ExtrudeGeometry(outline, { depth: width, bevelEnabled: false, curveSegments: 24 });
  geometry.translate(0, 0, -width / 2);
  const part = mesh(parent, geometry, material, x, y, z);
  part.rotation.y = -Math.PI / 2;
  return part;
}

function fabricMaterial(initialBands, width, depth) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  // Keep the size fixed after WebGL allocates storage for this texture.
  canvas.height = 512;
  const paint = canvas.getContext('2d');
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 8;
  function setBands(bands, { repeatCm, repeatDepthCm, paintMotif } = {}) {
    map.repeat.set(repeatCm ? width * 100 / repeatCm : 1, repeatDepthCm ? depth * 100 / repeatDepthCm : 1);
    const repeat = repeatCm || bands.length === 1 ? 1 : bands.length === 2 ? 10 : 5;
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
    paintMotif?.(paint, canvas.width, canvas.height);
    for (let x = 0; x < canvas.width; x += 2) {
      paint.fillStyle = x % 4 ? '#00000005' : '#ffffff09';
      paint.fillRect(x, 0, 1, canvas.height);
    }
    const threadHeight = paintMotif ? 1 : canvas.height / 64;
    for (let row = 0; row * threadHeight < canvas.height; row += 3) {
      paint.fillStyle = row % 2 ? '#00000004' : '#ffffff08';
      paint.fillRect(0, row * threadHeight, canvas.width, threadHeight);
    }
    map.needsUpdate = true;
  }
  // Keep yarn relief independent of the printed pattern.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 16;
  const yarn = tile.getContext('2d');
  yarn.fillStyle = '#777';
  yarn.fillRect(0, 0, 16, 16);
  for (let i = 0; i < 16; i += 4) {
    yarn.fillStyle = '#aaa';
    yarn.fillRect(i, 0, 2, 16);
    yarn.fillStyle = '#555';
    yarn.fillRect(0, i, 16, 1);
  }
  const relief = new CanvasTexture(tile);
  relief.wrapS = relief.wrapT = RepeatWrapping;
  relief.repeat.set(width * 17, depth * 17);
  setBands(initialBands);
  return { map, setBands, material: new MeshStandardMaterial({ map, bumpMap: relief, bumpScale: .001, roughness: .88, vertexColors: true, side: 2 }) };
}

function sheet(parent, width, material, reach, bottom = false) {
  const valanceRows = [1, .96, .94, .63, .31, 0];
  const columns = bottom ? 120 : 24;
  const rows = bottom ? valanceRows.length - 1 : 24;
  const geometry = new PlaneGeometry(width, 1, columns, rows);
  const panel = mesh(parent, geometry, material);
  const vertices = geometry.attributes.position;
  // Bound edges belong to the cloth so the hem follows the print and
  // scallops exactly, including on the underside, with no extra mesh.
  const colors = new Float32Array(vertices.count * 3);
  const tension = new Float32Array(columns + 1);
  const hem = new Float32Array(columns + 1);
  for (let col = 0; col <= columns; col++) {
    const edge = Math.min(col, columns - col);
    const offset = edge < 2 ? edge * .012 : .018 + (width - .036) * (edge - 2) / (columns - 4);
    const x = Math.sign(col - columns / 2) * (width / 2 - offset);
    tension[col] = .01 + .009 * Math.cos(x / width * Math.PI) ** 2;
    hem[col] = .024 * Math.cos(x / width * Math.PI * 20);
    for (let row = 0; row <= rows; row++) {
      const index = row * (columns + 1) + col;
      vertices.setX(index, x);
      geometry.attributes.uv.setX(index, .5 + x / width);
      const binding = bottom ? Math.min(edge, row) : edge;
      const shade = binding === 1 ? .67 : binding === 0 ? 1.12 : 1;
      colors.fill(shade, 3 * index, 3 * index + 3);
    }
  }
  geometry.setAttribute('color', new vertices.constructor(colors, 3));
  panel.frustumCulled = false;
  return (rearY, rearZ, frontY, frontZ) => {
    const span = Math.hypot(frontY - rearY, frontZ - rearZ);
    panel.visible = span > .0001;
    if (!panel.visible) return;
    for (let row = 0; row <= rows; row++) {
      const f = bottom ? valanceRows[row] : 1 - row / rows;
      const deflection = Math.sin(f * Math.PI) ** 2 * Math.min(1, frontZ - rearZ);
      const y = rearY + (frontY - rearY) * f;
      const z = rearZ + (frontZ - rearZ) * f;
      for (let col = 0; col <= columns; col++) {
        const index = row * (columns + 1) + col;
        // Anchor the print to the nose and continue it down the valance.
        const length = bottom ? -f * (span + hem[col]) : (1 - f) * span;
        geometry.attributes.uv.setY(index, length / reach);
        vertices.setY(index, y - (bottom ? hem[col] * f : deflection * tension[col]));
        vertices.setZ(index, z);
      }
    }
    geometry.attributes.uv.needsUpdate = vertices.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

function link(parent, material, width, thickness) {
  const bar = profile(parent, width, 1, thickness, .003, material);
  return (a, b, offset = 0) => {
    direction.subVectors(b, a);
    bar.position.copy(a).addScaledVector(direction, 0.5);
    bar.position.y += offset;
    bar.scale.y = direction.length();
    // Y follows the linkage; local Z stays on the underside throughout
    // the fold, so the two arms can nest on separate levels at the elbow.
    const { x, y, z } = direction;
    bar.rotation.set(Math.atan2(Math.hypot(x, z), y), Math.atan2(x, z), 0, 'YXZ');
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
  const hingeGeometry = new CylinderGeometry(.037, .037, .055, 28);
  const armLength = reach * .56;
  const sides = [-1, 1].map(sign => {
    const base = new Vector3(sign * (width / 2 - .28), light ? 1.325 : 1.178, light ? -.119 : -.014);
    const knee = new Vector3();
    const joint = mesh(arms, hingeGeometry, detail);
    const pivot = mesh(arms, hingeGeometry, finish, ...base.toArray());
    const bolt = new CylinderGeometry(.018, .018, .005, 12);
    for (const part of [pivot, joint]) mesh(part, bolt, steel, 0, -.029, 0);
    const tip = mesh(arms, hingeGeometry, detail);
    tip.scale.setScalar(.78);
    const first = link(arms, finish, .052, .022);
    const second = link(arms, finish, .047, .022);
    // Offset the wrist just enough for its bearing to meet the front profile.
    if (!light) profile(tip, .067, .094, .046, .009, finish, 0, .055, .025);
    const firstLight = light && link(arms, light, .016, .004);
    const secondLight = light && link(arms, light, .015, .004);
    return (y, z) => {
      end.set(base.x, y, z - (light ? .027 : .02));
      // The pivots share x; a perpendicular inboard fold keeps both
      // links rigid and parallel to the pitch, even as the nose docks.
      const bend = Math.sqrt(Math.max(0, armLength ** 2 - base.distanceToSquared(end) / 4));
      knee.copy(base).lerp(end, .5);
      knee.x -= sign * bend;
      joint.position.copy(knee);
      tip.position.copy(end);
      first(base, knee, .015);
      second(knee, end, -.015);
      firstLight?.(base, knee, .002);
      secondLight?.(knee, end, -.028);
    };
  });
  return (y, z) => sides.forEach(update => update(y, z));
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
  const diffuser = new MeshBasicMaterial({ color: 0x979797 });
  const light = cassette ? diffuser : null;
  const chosen = stripedFabrics.find(([code]) => code === (windowAwning ? '2165' : '1476'));
  const fabric = fabricMaterial(cassette ? [['#46484b', 1]] : chosen[2], width, reach);
  const y = 1.35;
  const cassetteSeam = -0.015;

  for (const sign of [-1, 1]) {
    const x = sign * width * 0.365;
    profile(group, 0.145, 0.26, 0.085, 0.014, trim, x, y - 0.032, -0.19);
    profile(group, .11, .09, cassette ? .05 : .13, .009, finish, x, y - .066, cassette ? -.151 : -.145);
    for (const offset of [-0.107, 0.061]) fastener(group, steel, x, y + offset, -0.143);
  }

  let roll;
  if (cassette) {
    cassettePart(group, width, finish, false, 0, y, cassetteSeam);
    profile(group, width - .075, .01, .012, .003, cavity, 0, y + .05, cassetteSeam - .006);
    profile(group, width - .055, .007, .012, .002, trim, 0, y - .068, cassetteSeam - .006);
    profile(group, width - 0.16, 0.005, 0.012, 0.002, light, 0, y - 0.079, cassetteSeam - 0.042);
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 + 0.012);
      cassettePart(group, 0.024, trim, false, x, y, cassetteSeam, 1.018);
      cassettePart(group, 0.006, finish, false, x + sign * 0.014, y, cassetteSeam, 0.9);
    }
  } else {
    const rollMaterial = new MeshStandardMaterial({ map: fabric.map, roughness: 0.88 });
    roll = roller(group, width - 0.11, 0.085, rollMaterial, 0, y, -0.066);
    // After rotating the axle its +Y points left. Match asymmetric patterns to the sheet.
    const uv = roll.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, 1 - uv.getY(i), uv.getX(i) * (2 * Math.PI * .085 / reach));
    for (const sign of [-1, 1]) {
      const x = sign * (width / 2 - 0.013);
      const cap = windowAwning ? 0.097 : 0.06;
      profile(group, cap, 0.168, 0.195, cap / 2, finish, x, y - 0.016, -0.098);
      roller(group, 0.08, 0.048, steel, x - sign * 0.07, y, -0.066);
      fastener(group, trim, x, y - 0.067, -0.001);
    }
    if (!windowAwning) {
      profile(group, width, .072, .075, .009, finish, 0, y - .15, -.09);
      for (const sign of [-1, 1]) profile(group, .104, .064, .06, .009, trim, sign * (width / 2 - .28), 1.18, -.046);
    }
    if (windowAwning) crank(group, width / 2 - 0.035, y, -0.025, finish, steel, cavity);
  }

  const spill = makeLightSpill(width, reach, -1.439);
  spill.position.z = reach * .44;
  spill.visible = false;
  group.add(spill);
  if (!cassette) {
    const line = windowAwning ? 1.22 : 1.159;
    profile(group, width - .71, .016, .04, .004, trim, 0, line, -.11);
    profile(group, width - .79, .008, .035, .003, diffuser, 0, line - .009, -.107);
  }
  // The roller has its own material and stays independent of the fixed mounts.
  batch(group);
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
  batch(front);
  const cloth = sheet(group, width - 0.11, fabric.material, reach);
  const valance = !cassette && !windowAwning ? sheet(group, width - 0.11, fabric.material, reach, true) : null;
  const updateArms = windowAwning ? dropdownArms(group, width, finish, steel, reach)
    : foldingArms(group, width, finish, trim, steel, reach, light);

  let lastAmount;
  function update(amount) {
    if (amount === lastAmount) return;
    lastAmount = amount;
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
    if (cassette) {
      cloth(y + .036, cassetteSeam, frontY + .036, z);
      updateArms(frontY - .025, z);
    } else {
      const r = .085 * (1.12 - .36 * amount);
      const nose = windowAwning ? .048 : .029;
      const dy = frontY - y;
      const dz = z - roll.position.z;
      // External tangent between both rollers: no cloth through a cylinder.
      const theta = Math.atan2(dy, dz) + Math.acos((r - nose) / Math.hypot(dy, dz));
      const ny = Math.sin(theta);
      const nz = Math.cos(theta);
      cloth(y + ny * r, roll.position.z + nz * r, frontY + ny * nose, z + nz * nose);
      updateArms(windowAwning ? frontY : frontY - .086, z);
      valance?.(frontY - .016, z + .024, frontY - .24, z + .032);
      roll.scale.set(r / .085, 1, r / .085);
      roll.rotation.set(-Math.hypot(dz, dy) / ((.0952 + r) / 2), 0, Math.PI / 2);
    }
  }
  function setFinish([base, edge]) {
    finish.color.set(base);
    trim.color.set(edge);
  }
  return {
    group, update, setFinish, setFabric: fabric.setBands,
    setLighting(on, night) {
      spill.visible = on;
      spill.material.opacity = night ? 1 : .74;
      diffuser.color.set(on ? '#ffdcaa' : '#979797');
    },
  };
}
