// Original articulated figures. Dimensions are in scene metres; each rigid
// body part is baked into a single coloured mesh, independent of the setting.
import {
  Group, Mesh, MeshStandardMaterial, PlaneGeometry, RoundedBoxGeometry, SphereGeometry, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';

const up = new Vector3(0, 1, 0);
const TAU = 2 * Math.PI;

function group(parent, x = 0, y = 0, z = 0) {
  const node = new Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

// Cross sections taper around the chin, shoulders, waist and individual
// joints. Ellipses can shift forward along z for the nose, brow and shoes.
function form(rings, count = 16) {
  const geometry = new PlaneGeometry(1, 1, count, rings.length - 1);
  const positions = geometry.attributes.position;
  rings.forEach(([y, rx, rz, z = 0], row) => {
    for (let i = 0; i <= count; i++) {
      const a = i / count * TAU;
      positions.setXYZ(row * (count + 1) + i, -rx * Math.sin(a), y, z + rz * Math.cos(a));
    }
  });
  geometry.computeVertexNormals();
  return geometry;
}

// CPU templates only. Baking reads these vertices without ever uploading
// the originals or changing them when individual parts are transformed.
const ball = new SphereGeometry(1, 12, 8);
const cube = new RoundedBoxGeometry(1, 1, 1, 0, 0);

function sculpt(target, material, draw) {
  const parts = [];
  let vertexCount = 0, indexCount = 0;
  function add(shape, color, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(shape, material);
    mesh.position.set(x, y, z);
    parts.push({ mesh, tint: material.color.clone().set(color) });
    vertexCount += shape.attributes.position.count;
    indexCount += shape.index?.count ?? shape.attributes.position.count;
    return mesh;
  }
  function oval(color, x, y, z, w, h, d) {
    const mesh = add(ball, color, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  function box(color, x, y, z, w, h, d, r = 0) {
    if (r) return add(new RoundedBoxGeometry(w, h, d, 1, r), color, x, y, z);
    const mesh = add(cube, color, x, y, z);
    mesh.scale.set(w, h, d);
    return mesh;
  }
  draw(oval, box, (color, rings, x, y, z) => add(form(rings), color, x, y, z));
  const geometry = new PlaneGeometry();
  const Attribute = geometry.attributes.position.constructor;
  const vertices = new Attribute(vertexCount * 3, 3);
  const normals = new Attribute(vertexCount * 3, 3);
  const colors = new Attribute(vertexCount * 3, 3);
  // A rigid part is at most a few thousand vertices, within 16-bit indices.
  const indices = new geometry.index.constructor(indexCount, 1);
  const scratch = new Vector3();
  let offset = 0, cursor = 0;
  for (const { mesh, tint } of parts) {
    mesh.updateMatrix();
    const basis = mesh.normalMatrix.getNormalMatrix(mesh.matrix);
    const shape = mesh.geometry;
    const { position, normal } = shape.attributes;
    for (let i = 0; i < position.count; i++) {
      scratch.fromBufferAttribute(position, i).applyMatrix4(mesh.matrix).toArray(vertices.array, 3 * (offset + i));
      scratch.fromBufferAttribute(normal, i).applyNormalMatrix(basis).toArray(normals.array, 3 * (offset + i));
      colors.setXYZ(offset + i, tint.r, tint.g, tint.b);
      if (!shape.index) indices.array[cursor++] = offset + i;
    }
    if (shape.index) for (const index of shape.index.array) indices.array[cursor++] = offset + index;
    offset += position.count;
  }
  geometry.setAttribute('position', vertices);
  geometry.setAttribute('normal', normals);
  geometry.setAttribute('color', colors);
  geometry.deleteAttribute('uv');
  geometry.setIndex(indices);
  const result = new Mesh(geometry, material);
  result.castShadow = result.receiveShadow = true;
  target.add(result);
  return result;
}

export function figure(root, material, { x, z, yaw = 0, action, seat, second, weather, path, doorway, hat, cook }) {
  const cold = weather === 'snow';
  const wet = weather === 'rain';
  const swimming = action === 'swim';
  const tea = action === 'tea';
  const umbrella = action === 'umbrella';
  const phone = action === 'phone';
  const skin = second ? '#c38963' : '#dca783';
  const hair = second ? '#342520' : '#4b3124';
  const shirt = cold ? (second ? '#99472d' : '#446359') : wet ? (second ? '#bc782c' : '#527486')
    : swimming ? '#274858' : second ? '#407373' : '#efe4ca';
  const trousers = second ? '#c3ac8e' : '#394855';
  const ink = '#282728';
  const cream = '#f8f3e5';
  const rig = group(root, x, seat ? seat + .082 : .912, z);
  rig.rotation.y = yaw;
  const torso = group(rig);
  const head = group(torso, 0, .583, .015);
  const coat = cold || wet;
  const width = coat ? .025 : 0;
  // Only share identical left/right meshes within this rig. Joints retain
  // independent transforms and each location owns its own GPU resources.
  const paired = new Map();
  const limb = (parent, draw, pair) => {
    const node = group(parent);
    if (paired.has(pair)) node.add(paired.get(pair).clone());
    else {
      const mesh = sculpt(node, material, draw);
      if (pair) paired.set(pair, mesh);
    }
    return node;
  };

  sculpt(torso, material, (oval, box, loft) => {
    loft(shirt, [
      [-.026, .156 + width, .118], [.037, .157 + width, .115],
      [.117, .15 + width, .108], [.29, .167 + width, .127, .008],
      [.398, .195 + width, .119, .008], [.464, .203 + width, .106],
      [.498, .163 + width, .093], [.528, .087, .07], [.53, 0, 0],
    ]);
    oval(skin, 0, .55, .012, .062, .104, .065);
    if (swimming) return;
    if (coat) {
      oval(cold ? '#c1a17b' : shirt, 0, .511, 0, .138, .052, .119);
      if (cold) box('#c1a17b', .074, .397, .127, .086, .256, .023, .01).rotation.z = .12;
      else oval(shirt, 0, .53, -.104, .162, .135, .078);
      box(ink, 0, .264, .13, .01, .426, .009);
      for (let i = 0; i < 4; i++) oval(shirt, 0, .071 + i * .106, 0, .189, .074, .136);
    } else {
      for (const sign of [-1, 1]) {
        const collar = box(second ? '#32605f' : '#d9cbae', sign * .063, .484, .087, .065, .098, .016, .007);
        collar.rotation.set(-.44, -.23 * sign, .5 * sign);
      }
      for (let i = 0; i < 3; i++) oval(cream, 0, .263 + i * .065, .134, .007, .007, .005);
    }
  });
  if (cook) sculpt(torso, material, (oval, box, loft) => {
    const apron = '#34494a';
    const edge = '#b38350';
    loft(apron, [[-.125, .187 + width, .147], [.08, .176 + width, .145], [.22, .17 + width, .146]]);
    box(apron, 0, .311, .133, .228, .222, .029, .012);
    for (const s of [-1, 1]) {
      box(edge, s * .083, .451, .115, .021, .131, .018, .005).rotation.x = -.38;
      oval(edge, s * .082, .387, .149, .01, .01, .006);
    }
    box(edge, 0, .088, .146, .189, .017, .014);
  });
  sculpt(head, material, (oval, box, loft) => {
    loft(skin, [
      [-.026, .025, .037, .049], [-.009, .057, .069, .032],
      [.045, .083, .089, .008], [.092, .091, .102, .002],
      [.154, .087, .097, -.005], [.194, .061, .081, -.016], [.215, 0, 0],
    ]);
    for (const s of [-1, 1]) {
      oval(skin, s * .089, .071, -.004, .014, .029, .016);
      if (second && !swimming) oval('#e6c581', s * .092, .042, .004, .008, .012, .008);
      if (weather === 'day') {
        oval(ink, s * .036, .086, .101, .036, swimming ? .018 : .023, .009).rotation.y = s * .27;
        box(ink, s * .078, .091, .046, .006, .008, .109).rotation.y = -s * .18;
      } else {
        oval(ink, s * .035, .086, .097, .01, .005, .005);
        oval(hair, s * .035, .105, .096, .023, .004, .004).rotation.z = -.12 * s;
      }
    }
    if (weather === 'day') box(ink, 0, .088, .107, .036, .007, .006);
    oval(skin, 0, .058, .102, .017, .028, .018);
    oval('#915b48', 0, .025, .103, .023, .004, .004);
    const cap = cold ? '#b17746' : swimming ? '#487c84' : hair;
    oval(cap, 0, .162, -.025, .106, .091, .119);
    oval(cap, 0, .097, -.067, .094, .107, .063);
    if (hat) {
      // Woven crown, narrow red ribbon and broad turned brim.
      oval('#d4a34d', 0, .186, -.002, .206, .014, .213);
      oval('#ebbe62', 0, .189, -.002, .196, .011, .203);
      loft('#e3b760', [[.187, .132, .137], [.209, .126, .133], [.261, .117, .124],
        [.295, .098, .101], [.31, .056, .058], [.313, 0, 0]]);
      loft('#bb2c24', [[.201, .132, .137], [.231, .126, .133]]);
    } else if (cold || swimming) {
      oval(cap, 0, .148, -.002, .109, .035, .12);
      if (cold) oval(cap, 0, .249, -.016, .037, .043, .035);
    } else if (second) {
      oval(hair, 0, .19, -.12, .072, .068, .076);
      oval(hair, 0, .154, .038, .096, .053, .07).rotation.z = .19;
    } else {
      for (let i = -2; i <= 2; i++) {
        oval(hair, i * .034, .175 - .008 * i, .046, .039, .051, .064).rotation.z = -.32;
      }
    }
  });

  const legs = swimming ? [] : [-1, 1].map(s => {
    const thigh = limb(rig, (oval, box, loft) => {
      loft(trousers, [[-.04, 0, 0], [0, .094, .093], [.138, .095, .087], [.32, .068, .079], [.416, .063, .065], [.43, 0, 0]]);
    }, 'thigh');
    thigh.position.x = s * .088;
    const calf = limb(rig, (oval, box, loft) => {
      loft(trousers, [[-.01, .063, .071], [.084, .059, .074], [.287, .054, .058], [.39, .055, .055]]);
      oval(trousers, 0, 0, 0, .064, .068, .071);
    }, 'calf');
    const shoe = limb(rig, (oval, box) => {
      box(cream, 0, -.04, .043, .117, .033, .255, .016);
      oval(second ? '#ebe4d3' : '#5a4a3b', 0, -.004, .043, .059, .057, .124);
    }, 'shoe');
    return (step, stride) => {
      const swing = s * step;
      const height = rig.position.y;
      const kneeY = seat ? -.018 : -.43 + .02 * Math.abs(swing);
      const kneeZ = seat ? .39 : .152 * swing;
      const knee = calf.position.set(s * .105, kneeY, kneeZ);
      const foot = shoe.position.set(s * .104, -height + .057 + stride * Math.max(0, swing) * .047,
        seat ? .445 : .291 * swing);
      aim(thigh, knee, .416);
      aim(calf, foot, .39);
    };
  });

  const point = new Vector3();
  function aim(piece, end, length) {
    point.subVectors(end, piece.position);
    piece.scale.y = point.length() / length;
    piece.quaternion.setFromUnitVectors(up, point.normalize());
  }
  const arms = [-1, 1].map(s => {
    const upper = limb(torso, (oval, box, loft) => {
      oval(shirt, 0, 0, 0, .073 + width, .069, .075);
      loft(shirt, [[0, .073 + width, .072], [.18, .063 + width, .067], [.209, .064 + width, .068], [.21, .021, .023]]);
      loft(coat ? shirt : skin, [[.17, .056 + width, .052 + width], [.296, .047 + width, .045 + width]]);
    }, 'upperArm');
    const lower = limb(torso, (oval, box, loft) => {
      oval(coat ? shirt : skin, 0, 0, 0, .048 + width, .05 + width, .05 + width);
      loft(coat ? shirt : skin, [[0, .047 + width, .046 + width], [.06, .05 + width, .048 + width], [.251, .03 + width, .03 + width]]);
      if (s === -1) loft(ink, [[.212, .036 + width, .036 + width], [.23, .036 + width, .036 + width]]);
    });
    const hand = limb(torso, (oval, box, loft) => {
      oval(skin, 0, .016, .008, .034, .048, .043);
      oval(skin, -s * .025, .045, .01, .014, .029, .018);
      if (s < 0) return;
      if (tea) {
        loft(cream, [[-.008, .03, .03], [.078, .048, .048], [.081, .041, .041]], -.055, 0, 0);
        oval('#7e4d2b', -.055, .077, 0, .042, .003, .042);
      }
      if (umbrella) {
        box(ink, 0, .374, 0, .012, .889, .012);
        box(ink, 0, .012, 0, .027, .187, .027);
        loft('#483e43', [[.601, .469, .469], [.698, .356, .356], [.777, .172, .172], [.808, 0, 0]]);
        oval(ink, 0, .817, 0, .014, .023, .014);
      }
      if (phone) {
        box('#283238', -.032, .062, .005, .087, .155, .014, .007);
        box('#94b9c5', -.032, .063, -.003, .076, .138, .003);
        oval('#6a7780', -.055, .117, .014, .01, .01, .003);
      }
    });
    const shoulder = upper.position.set(s * (.187 + width), .44, .003);
    const axis = new Vector3(), bend = new Vector3();
    return (t, lift, stride, step) => {
      const beat = Math.sin(t * 2.1);
      const wrist = hand.position;
      wrist.set(s * .173, seat ? .13 : -.072, seat ? .313 : .112);
      if (cook) {
        cook.pose(s, wrist, torso);
      } else if (s > 0 && tea) {
        wrist.set(.167 - .103 * lift, .199 + .344 * lift, .318 - .131 * lift);
        hand.rotation.x = -.36 * lift;
      } else if (s > 0 && umbrella) {
        wrist.set(.135, .32, .181);
      } else if (s > 0 && phone) {
        wrist.set(.093, .306 + .013 * beat, .331);
        hand.rotation.x = -.42 + .055 * beat;
      } else if (action === 'talk') {
        const emphasis = Math.max(0, Math.sin(t * 1.68 + s)) ** 2;
        wrist.set(s * (.187 + .061 * emphasis), .205 + .091 * emphasis, .341 + .039 * beat);
        hand.rotation.z = -s * (.35 + emphasis * .35);
      } else if (swimming) {
        wrist.set(s * (.305 + .161 * beat), .592 + .273 * Math.cos(t * 2.1), .12);
      } else if (path || doorway) {
        wrist.set(.235 * s, -.068 + stride * .082, .087 - s * step * .226);
      }
      // Two-bone elbow solve in shoulder space; the hand stays with the prop.
      axis.subVectors(wrist, shoulder);
      const distance = Math.max(.001, axis.length());
      axis.normalize();
      const along = (.296 ** 2 - .251 ** 2 + distance ** 2) / (2 * distance);
      const out = Math.sqrt(Math.max(0, .296 ** 2 - along ** 2));
      bend.set(s * .46, -.86, -.23);
      bend.addScaledVector(axis, -bend.dot(axis)).normalize();
      lower.position.copy(shoulder).addScaledVector(axis, along).addScaledVector(bend, out);
      aim(upper, lower.position, .296);
      aim(lower, wrist, .251);
    };
  });

  return time => {
    const t = time + (second ? 1.8 : .26);
    const amount = Math.min(1, time / 3.15);
    let stride = path ? Math.min(1, (1 - amount) * 6) : 0;
    if (doorway) {
      const phase = time % 16;
      const ease = n => {
        const v = Math.max(0, Math.min(1, n));
        return v * v * (3 - 2 * v);
      };
      // First get out of the rain, then move between the room and the
      // sheltered seating through the unobstructed side opening.
      const toDoor = ease((phase - 7.3) / 2.85);
      const toDeck = ease((phase - 12.05) / 2.85);
      const turnIn = ease((phase - 6.48) / .82);
      const turnOut = ease((phase - 10.67) / 1.3);
      const outside = doorway === 'from-rain' && time < 4.01;
      const arriving = time < 4.01 && !outside;
      const u = ease(time / 3.34);
      rig.position.x = x - 2.61 * (arriving ? 1 - u : toDoor - toDeck);
      rig.position.z = z + (outside ? 2.41 * (1 - u) : 0);
      rig.rotation.y = Math.PI / 2 - Math.PI * (turnIn - turnOut)
        + (outside ? Math.PI / 2 * (1 - ease((time - 3.18) / .71)) : 0);
      const walk = arriving || outside ? u : toDoor - toDeck;
      stride = Math.min(1, 6 * walk, 6 * (1 - walk));
    }
    const step = Math.sin(time * 6.15) * stride;
    if (doorway) rig.position.y = .912 + .018 * Math.abs(step) + (rig.position.x < -2.04 ? .011 : 0);
    if (path) {
      rig.position.x = x + path[0] * (1 - amount);
      rig.position.z = z + path[1] * (1 - amount);
      rig.position.y = .912 + .018 * Math.abs(step);
      rig.rotation.y = yaw + (1 - stride) * .53;
    }
    const lift = tea ? (.5 + .5 * Math.cos(t * .92)) ** 4 : 0;
    head.rotation.y = phone ? .13 : .146 * Math.sin(t * .99) * (1 - lift);
    head.rotation.x = phone ? .53 + .035 * Math.sin(t * 2) : .102 + .059 * Math.sin(t * (second ? 2.4 : 1.62));
    torso.rotation.x = (phone ? .127 : .026) + .015 * Math.sin(t * 1.4);
    torso.rotation.y = path || doorway ? -.149 * step : .04 * Math.sin(t * .91);
    if (cook) {
      head.rotation.x = .57 + .05 * Math.sin(t * 1.42);
      head.rotation.y = .19 + .08 * Math.sin(t * .85);
      torso.rotation.x = .157 + .021 * Math.cos(t * 2);
      torso.rotation.y = .025 * Math.sin(t * 1.03);
    }
    if (swimming) {
      torso.rotation.x = 1.29;
      head.rotation.x = -1.14;
      rig.position.y = -.106 + .026 * Math.cos(t * 2.1);
      rig.position.z = z + .246 * Math.cos(t * .69);
    } else legs.forEach(update => update(step, stride));
    arms.forEach(update => update(t, lift, stride, step));
  };
}

export function addGuests(root, kind, id, weather, z0, house) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .78 });
  const actors = [];
  const add = options => actors.push(figure(root, material, { ...options, weather }));
  const pergola = ['bioclimatic', 'tent', 'pergola'].includes(kind);
  if (kind === 'panorama') {
    // The folding leaves sweep outside the frame. No walking through glass.
    add({ x: -.43, z: -.62, yaw: .34, seat: .434, action: 'tea' });
    add({ x: .43, z: -.62, yaw: -.43, seat: .434, action: 'talk', second: true });
    if (id === 'pool' && weather === 'day') add({ x: 3.02, z: 1.67, yaw: Math.PI, action: 'swim' });
  } else if (house) {
    add({ x: .33, z: -.62, yaw: -.63, seat: .434, action: 'tea',
      hat: id === 'roof' && kind === 'bioclimatic' && weather === 'day' });
    add({ x: -.977, z: .765, second: true, action: 'phone',
      doorway: weather === 'rain' && kind !== 'pergola' ? 'from-rain' : 'from-room' });
  } else if (weather === 'rain') {
    if (id === 'parking') add({ x: -1.42, z: .37, yaw: Math.PI, path: [0, 3.1] });
    else if (pergola) {
      // Approach from the open side, never through a moving ZIP curtain.
      const side = id === 'pool' ? -1 : 1;
      add({ x: 1.06 * side, z: .94, yaw: -side * Math.PI / 2, path: [2.13 * side, 0] });
    } else if (kind === 'standalone') add({ x: 1.36, z: .53, action: 'phone', yaw: -.6 });
    else if (kind === 'window') {
      // Pass in front, not through the low swing arms of a drop-arm awning.
      add({ x: -1.02, z: 2.19, yaw: Math.PI / 2, path: [-2.12, 0], action: 'umbrella' });
    }
    else add({ x: id === 'cafe' ? -.1 : -1.35, z: .51, yaw: Math.PI, path: [0, 2.1] });
  } else if (id === 'parking') {
    add({ x: 1.395, z: .29, yaw: -.67, action: 'phone' });
  } else if (kind === 'window') {
    add({ x: -.91, z: id === 'kiosk' ? 2.03 : 2.32,
      yaw: id === 'kiosk' ? 2.44 : 1.08, action: id === 'kiosk' ? 'tea' : 'phone', second: true });
  } else if (id === 'cafe') {
    for (const s of [-1, 1]) add({ x: 1.19 + s * .71, z: z0, yaw: -s * (Math.PI / 2 + .26),
      seat: .475, action: s === -1 ? 'tea' : 'talk', second: s === 1 });
  } else {
    add({ x: -.43, z: z0 - .62, yaw: .34, seat: .434, action: id === 'pool' ? 'phone' : 'tea' });
    if (id === 'pool' && weather === 'day') add({ x: 3.02, z: 1.67, yaw: Math.PI, action: 'swim' });
    else add({ x: .43, z: z0 - .62, yaw: -.43, seat: .434,
      action: ['balcony', 'loggia'].includes(id) ? 'phone' : 'talk', second: true });
  }
  return t => actors.forEach(update => update(t));
}
