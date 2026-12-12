import {
  CylinderGeometry, ExtrudeGeometry, Mesh, PlaneGeometry, Shape, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';
import { batch, box, finish, group, oval, rod, sides, span, texture, turn } from './viewer-workshop.js?v=vista-20261212';
import { dress, guests } from './kitchen-settings.js?v=vista-20261212';

// Reconstructed from the straight showroom unit. These are proportions
// for the illustration, not fabrication dimensions or a technical drawing.
const top = .928;
const grillX = .372;
const hingeZ = -.229;
const hingeY = .999;
const left = -1.455;
const right = 1.455;

function rounded(path, x, y, w, h, r) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  path.closePath();
  return path;
}

function slab(parent, material, x, y, z, width, depth, height, radius, cut) {
  const shape = rounded(new Shape(), 0, 0, width, depth, radius);
  if (cut) shape.holes.push(cut);
  const geometry = new ExtrudeGeometry(shape, {
    depth: height, bevelEnabled: false, curveSegments: 10,
  });
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / width, uv.getY(i) / depth);
  const plate = new Mesh(geometry, material);
  plate.rotation.x = -turn;
  plate.position.set(x - width / 2, y - height, z + depth / 2);
  parent.add(plate);
  return plate;
}

function counterTexture() {
  return texture(1024, 512, (ctx, w, h) => {
    let seed = 42;
    const noise = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
    ctx.fillStyle = '#34383e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 17000; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff0a' : '#0000001a';
      ctx.fillRect(noise() * w, noise() * h, 1.3, 1.3);
    }
    for (const [x, y, dx, dy] of [[67, 445, 443, -474], [-4, 428, 1120, -224],
      [532, -20, 400, 607], [846, 277, 237, -70], [553, 297, 215, -88]]) {
      for (let j = 0; j < 4; j++) {
        ctx.strokeStyle = j ? '#e3e4e925' : '#e8ecf267';
        ctx.lineWidth = j ? .72 : 1.85;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 1; k <= 64; k++) {
          const p = k / 64;
          const drift = 3 * Math.sin(p * 14) + Math.sin(p * 23) * 4;
          ctx.lineTo(x + p * dx + drift + noise() * j, y + p * dy + drift + noise() * j * 2.3);
        }
        ctx.stroke();
      }
    }
  });
}

function boardTexture() {
  return texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e7bd8b';
    ctx.fillRect(0, 0, w, h);
    // Edge-glued oak strips with flowing grain and a few darker pores.
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ['#99602f15', '#fff7c626', '#692f0712'][i % 3];
      ctx.fillRect(i * w / 8, 0, w / 8, h);
    }
    for (let i = 0; i < w; i++) {
      ctx.strokeStyle = i % 5 ? '#80451926' : '#fff4c477';
      ctx.beginPath();
      for (let y = 0; y <= h; y += 8) {
        const bend = Math.sin(y * .017 + i * .05) * 3 + Math.cos(y * .031 + i * .033) * 2;
        ctx.lineTo(i + bend + .4 * Math.sin(i * y), y);
      }
      ctx.stroke();
    }
  });
}

function brushedSteel() {
  const grain = texture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#faf9f8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i++) {
      ctx.fillStyle = i % 5 ? '#66646018' : '#a19e9a30';
      ctx.fillRect(0, i, w * (.68 + .32 * Math.cos(i * 11)), 1);
    }
  });
  grain.anisotropy = 4;
  return grain;
}

export function makeKitchen() {
  const assembly = group();
  const body = group();
  const hood = group();
  const black = finish('#26282b', .49, .4);
  const graphite = finish('#313337', .46, .38);
  const dark = finish('#151719', .57, .3);
  const brushed = brushedSteel();
  const steel = finish('#d2d0ca', .28, .8, { map: brushed, roughnessMap: brushed });
  const satin = finish('#999892', .43, .64, { map: brushed, roughnessMap: brushed });
  const cast = finish('#525354', .49, .45);
  const brass = finish('#bf9d63', .31, .74);
  const ceramic = finish('#fff3db', .62, .01);
  const rubber = finish('#19181b', .85, .01);
  const stone = counterTexture();
  stone.anisotropy = 4;
  const worktop = finish('#ffffff', .32, .12, { map: stone, bumpMap: stone, bumpScale: .00025 });
  const wood = finish('#fff4df', .77, .02, { map: boardTexture() });
  const blue = finish('#294692', .22, .44, { emissive: '#0c27ca' });
  const aperture = finish('#374861', .17, .19, { transparent: true, opacity: .48,
    depthWrite: false, envMapIntensity: 2 });
  aperture.userData.noShadow = true;

  function button(parent, mat, x, y, z, r, length) {
    const part = rod(parent, mat, x, y, z, r, length);
    part.rotation.x = turn;
    return part;
  }

  // Three independent bases, recessed reveals and visible rear fixings.
  const units = [[left, -.102], [-.099, .843], [.846, right]];
  for (const [a, b] of units) {
    const x = (a + b) / 2;
    const w = b - a;
    box(body, dark, x, .11, 0, w, .067, .691, .003);
    if (a === left) {
      // Keep the sink volume empty; only the front and rear rails continue under it.
      for (const s of sides) box(body, black, x, .853, s * .302, w, .092, .092, .004);
      box(body, dark, x, .422, -.041, w - .018, .591, .568);
    } else {
      box(body, black, x, .853, 0, w, .092, .698, .004);
      box(body, dark, x, .471, -.041, w - .018, .696, .57);
    }
    box(body, graphite, x, .474, -.338, w - .02, .696, .018, .004);
    for (const s of sides) {
      const edgeX = x + s * (w - .019) / 2;
      box(body, black, edgeX, .476, 0, .018, .71, .689, .003);
      for (const z of [-.264, .254]) {
        const wheelX = x + s * (w / 2 - .109);
        box(body, satin, wheelX, .061, z, .057, .067, .047, .006);
        button(body, rubber, wheelX, .039, z, .039, .038);
        button(body, satin, wheelX, .039, z, .017, .041);
      }
      for (const y of [.156, .81, .866]) button(body, steel, edgeX - s * .024, y, -.35, .007, .006);
    }
  }

  function door(x, y, w, h, pull = true) {
    box(body, graphite, x, y, .296, w, h, .091, .004);
    if (!pull) return;
    const lip = y + h / 2 - .026;
    box(body, dark, x, lip, .344, w - .01, .043, .012);
    box(body, satin, x, lip + .008, .356, w - .015, .023, .02, .002);
    box(body, steel, x, lip, .369, w - .016, .013, .009, .002);
  }
  door(-1.091, .5, .655, .707);
  door(.151, .558, .435, .166);
  door(.151, .308, .435, .319);
  door(.596, .395, .439, .492);
  door(1.151, .5, .561, .704, false);
  for (const x of [-.1, .845]) box(body, satin, x, .49, .349, .009, .748, .011);
  for (let row = 0; row < 9; row++) {
    for (let col = -3; col <= 3; col++) {
      box(body, dark, grillX + col * .106, .789 - row * .024, -.348, .087, .01, .004);
    }
  }
  button(body, dark, .115, .239, -.35, .032, .007);

  // Stainless display fridge, three wire shelves, blue interior and gasket.
  const fridge = -.437;
  const cavity = finish('#1a234b', .38, .33, { emissive: '#0a154c' });
  const bottle = finish('#315949', .29, .32);
  const label = finish('#e7d6a6', .74, .04);
  box(body, cavity, fridge, .493, .242, .504, .604, .012);
  for (const s of sides) {
    box(body, steel, fridge + s * .273, .496, .304, .049, .684, .084, .004);
    box(body, satin, fridge, .496 + s * .314, .304, .508, .055, .084, .002);
    box(body, dark, fridge + s * .246, .496, .329, .009, .573, .015);
    box(body, blue, fridge + s * .235, .496, .258, .007, .569, .009);
  }
  for (let i = 0; i < 3; i++) {
    const y = .229 + i * .172;
    box(body, satin, fridge, y, .294, .486, .009, .073);
    box(body, blue, fridge, y + .005, .328, .472, .005, .008);
    for (let j = -5; j <= 5; j++) box(body, steel, fridge + j * .042, y + .005, .293, .003, .004, .075);
    for (let j = -2; j <= 2; j++) {
      if ((j + 4 * i) % 5 === 2 || i === 1 && j === -2) continue;
      const x = fridge + j * .079;
      const withNeck = (i + j) % 2 !== 0;
      rod(body, withNeck ? bottle : steel, x, y + .059, .292, .031, .099);
      rod(body, withNeck ? label : blue, x, y + .065, .292, .032, .058);
      if (withNeck) {
        const shoulder = new Mesh(new CylinderGeometry(.016, .031, .019, 28), bottle);
        shoulder.position.set(x, y + .1175, .292);
        body.add(shoulder);
        rod(body, bottle, x, y + .137, .292, .016, .02);
        rod(body, brass, x, y + .149, .292, .017, .007);
      } else {
        rod(body, satin, x, y + .112, .292, .029, .008);
        rod(body, steel, x, y + .116, .292, .031, .003);
      }
    }
  }
  const window = new Mesh(new PlaneGeometry(.49, .576), aperture);
  window.position.set(fridge, .495, .34);
  body.add(window);
  for (const y of [.274, .691]) box(body, steel, fridge - .274, y, .359, .021, .02, .032);
  box(body, steel, fridge - .274, .482, .374, .021, .435, .022, .006);
  button(body, dark, fridge - .135, .178, .349, .011, .009);

  // The through-cut in the stone exposes an actual drawn steel basin.
  const sinkX = -1.099;
  const sinkZ = .032;
  const cut = rounded(new Shape(), sinkX - left - .218, .355 - sinkZ - .193, .436, .386, .109);
  slab(body, worktop, (left - .102) / 2, top, 0, 1.353, .71, .037, .006, cut);
  slab(body, worktop, (.846 + right) / 2, top, 0, right - .846, .71, .037, .006);
  const bowl = new PlaneGeometry(1, 1, 56, 7);
  const curves = [[.222, .197, .93], [.214, .189, .93], [.208, .183, .924], [.201, .176, .91],
    [.191, .166, .778], [.177, .152, .75], [.144, .119, .736], [.001, .001, .733]];
  curves.forEach(([rx, rz, y], row) => {
    for (let i = 0; i <= 56; i++) {
      const a = Math.PI * i / 28;
      const f = v => Math.sign(v) * Math.sqrt(Math.abs(v));
      bowl.attributes.position.setXYZ(row * 57 + i, sinkX + rx * f(Math.cos(a)), y, sinkZ + rz * f(Math.sin(a)));
    }
  });
  bowl.computeVertexNormals();
  const polished = finish('#b6b2aa', .24, .71, { side: 2 });
  body.add(new Mesh(bowl, polished));
  rod(body, steel, sinkX, .738, sinkZ, .054, .009);
  rod(body, dark, sinkX, .744, sinkZ, .039, .004);
  for (let i = 0; i < 7; i++) box(body, satin, sinkX, .747, sinkZ, .076, .003, .004).rotation.y = i * Math.PI / 7;
  const boardHole = new Shape();
  boardHole.absarc(.049, .198, .016, 0, 2 * Math.PI);
  slab(body, wood, -.659, .952, .052, .394, .366, .024, .085, boardHole);
  for (let j = 0; j < 11; j++) span(body, steel, [-.411 + .023 * j, .941, -.173], [-.411 + .023 * j, .941, .256], .0038);
  for (const z of [-.166, .248]) box(body, satin, -.296, .936, z, .265, .013, .016);
  box(body, worktop, -.704, 1.076, -.286, 1.016, .024, .146, .004);
  for (const x of [-1.178, -.23]) box(body, black, x, .997, -.279, .023, .14, .102, .006);

  // A tapered flexible hose, coiled spring and separate pull-down nozzle.
  const tapX = -1.297;
  const tapZ = -.214;
  rod(body, dark, tapX, .939, tapZ, .039, .022);
  rod(body, black, tapX, 1.044, tapZ, .025, .231);
  rod(body, black, tapX, 1.177, tapZ, .017, .075);
  span(body, black, [tapX, .975, tapZ], [tapX + .067, 1.079, tapZ + .013], .008);
  const path = t => new Vector3(tapX + .171 * (.5 - .5 * Math.cos(Math.PI * t)),
    1.169 + .232 * Math.sin(t * Math.PI), tapZ + .251 * (.5 - .5 * Math.cos(Math.PI * t)));
  for (let j = 1; j <= 30; j++) span(body, dark, path((j - 1) / 30).toArray(), path(j / 30).toArray(), .009);
  const orthogonal = new Vector3(.251, 0, -.171).normalize();
  function springPoint(t) {
    const a = 56 * Math.PI * t;
    const normal = path(t + .0001).sub(path(t - .0001)).normalize().cross(orthogonal);
    return path(t).addScaledVector(orthogonal, .021 * Math.cos(a)).addScaledVector(normal, .021 * Math.sin(a)).toArray();
  }
  const coil = new PlaneGeometry(1, 1, 6, 336);
  for (let j = 0; j <= 336; j++) {
    const t = j / 336;
    const p = new Vector3(...springPoint(t));
    const radial = p.clone().sub(path(t)).normalize();
    const tangent = new Vector3(...springPoint(t + .0001)).sub(new Vector3(...springPoint(t - .0001))).normalize();
    const side = tangent.cross(radial).normalize();
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * i / 3;
      const q = p.clone().addScaledVector(radial, .003 * Math.cos(a)).addScaledVector(side, .003 * Math.sin(a));
      coil.attributes.position.setXYZ(j * 7 + i, q.x, q.y, q.z);
    }
  }
  coil.computeVertexNormals();
  body.add(new Mesh(coil, black));
  const nozzle = path(1);
  rod(body, black, nozzle.x, 1.12, nozzle.z, .021, .146);
  rod(body, steel, nozzle.x, 1.047, nozzle.z, .022, .009);
  span(body, graphite, [tapX, 1.129, tapZ], [nozzle.x, 1.129, nozzle.z], .009);

  // Five rotary dials, indicator ticks, ignition controls and a brushed
  // front lip. All of these remain stationary while the hood pivots.
  box(body, black, grillX, .766, .306, .886, .205, .084, .009);
  box(body, steel, grillX, .655, .354, .871, .016, .018, .003);
  for (const x of [-.019, .021]) button(body, satin, x, .804, .356, .013, .021);
  button(body, steel, .001, .734, .36, .021, .023);
  for (const x of [.139, .31, .481, .653, .768]) {
    button(body, steel, x, .782, .354, .057, .014);
    button(body, dark, x, .782, .368, .052, .026);
    button(body, satin, x, .782, .387, .044, .026);
    button(body, graphite, x, .782, .401, .04, .006);
    button(body, satin, x, .782, .404, .032, .003);
    button(body, graphite, x, .782, .406, .03, .003);
    box(body, ceramic, x, .812, .408, .004, .014, .002);
    for (let i = -4; i <= 4; i++) {
      const a = i * .394;
      box(body, satin, x + .063 * Math.sin(a), .782 + .063 * Math.cos(a), .349,
        .003, .007, .003).rotation.z = -a;
    }
  }

  // Wave-profile cast bars modelled as a continuous grid of narrow strips.
  box(body, dark, grillX, .897, 0, .876, .016, .572);
  for (const side of sides) {
    box(body, steel, grillX, .918, side * .303, .906, .032, .053, .004);
    box(body, steel, grillX + side * .437, .919, 0, .031, .032, .586, .002);
    box(body, dark, grillX + side * .434, .957, -.128, .019, .051, .292, .004);
  }
  for (let i = -16; i <= 16; i++) {
    const grid = new PlaneGeometry(1, 1, 3, 26);
    for (let row = 0; row <= 26; row++) {
      const p = row / 26;
      for (let col = 0; col <= 3; col++) {
        grid.attributes.position.setXYZ(row * 4 + col,
          grillX + i * .0248 + .006 * Math.sin(4 * Math.PI * p) + (col < 2 ? -.008 : .008),
          col === 1 || col === 2 ? .927 : .909, p * .548 - .274);
      }
    }
    grid.computeVertexNormals();
    body.add(new Mesh(grid, cast));
  }
  for (let i = 0; i < 7; i++) rod(body, steel, grillX, 1.081, -.184 + i * .014, .003, .827).rotation.z = turn;
  for (const s of sides) {
    const x = grillX + s * .411;
    box(body, satin, x, 1.011, -.146, .007, .139, .089, .002);
    box(body, dark, x, .998, -.022, .012, .119, .052, .002);
  }
  const spit = group();
  rod(spit, steel, 0, 0, 0, .006, 1.036).rotation.z = turn;
  for (const side of sides) {
    const x = side * .177;
    rod(spit, steel, x, 0, 0, .016, .025).rotation.z = turn;
    for (const v of sides) {
      span(spit, steel, [x, 0, 0], [x, .042 * v, 0], .0025);
      span(spit, steel, [x, .042 * v, 0], [x - .106 * side, .042 * v, 0], .0025);
    }
  }
  batch(spit);
  spit.position.set(grillX, 1.046, -.023);
  assembly.add(spit);
  box(body, graphite, -.135, 1.046, -.023, .087, .139, .098, .018);
  rod(body, steel, .902, 1.046, -.023, .009, .036).rotation.z = turn;

  // Thin formed end caps and a hollow underside: unlike a solid box the
  // closed hood clears both the warming rack and the separate spit.
  const profile = [[-.055, -.049], [-.055, .193], [-.023, .221],
    [.391, .221], [.415, .207], [.506, .044], [.506, -.049]];
  const shell = new Shape();
  for (const [i, [z, y]] of profile.entries()) {
    if (i === 0) shell.moveTo(-z, y);
    else shell.lineTo(-z, y);
  }
  shell.closePath();
  for (const side of sides) {
    const end = new Mesh(new ExtrudeGeometry(shell, { depth: .011, bevelEnabled: false }), graphite);
    end.rotation.y = turn;
    end.position.x = .452 * side - .0055;
    hood.add(end);
    rod(body, steel, grillX + side * .456, hingeY, hingeZ, .019, .02).rotation.z = turn;
    box(hood, graphite, side * .422, .033, .543, .033, .029, .084, .003);
  }
  for (let i = 1; i < profile.length; i++) {
    const [z0, y0] = profile[i - 1], [z1, y1] = profile[i];
    const length = Math.hypot(y1 - y0, z1 - z0);
    const angle = -Math.atan2(y1 - y0, z1 - z0);
    const y = (y1 + y0) / 2, z = (z1 + z0) / 2;
    box(hood, graphite, 0, y, z, .895, .012, length + .003, .001).rotation.x = angle;
    box(hood, satin, 0, y - .008 * Math.cos(angle), z - .008 * Math.sin(angle),
      .889, .004, length - .001).rotation.x = angle;
  }
  rod(hood, steel, 0, .035, .583, .018, .892).rotation.z = turn;
  const gauge = group();
  button(gauge, steel, 0, 0, 0, .046, .018);
  button(gauge, dark, 0, 0, .011, .038, .006);
  for (let i = -4; i <= 4; i++) {
    box(gauge, ceramic, .03 * Math.sin(i * .431), .03 * Math.cos(i * .431), .015, .002, .007, .001)
      .rotation.z = -i * .431;
  }
  box(gauge, brass, -.009, .011, .016, .003, .028, .001).rotation.z = .73;
  button(gauge, steel, 0, 0, .017, .0045, .002);
  box(gauge, brass, 0, -.069, .006, .071, .021, .006, .002);
  gauge.rotation.x = -.509;
  gauge.position.set(0, .145, .456);
  hood.add(gauge);

  batch(body);
  batch(hood);
  hood.position.set(grillX, hingeY, hingeZ);
  assembly.add(body, hood);
  return {
    group: assembly, dress, guests, reframeLocation: true,
    update(progress) { hood.rotation.x = -1.39 * progress; },
  };
}
