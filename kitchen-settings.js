import { MeshBasicMaterial, Vector3 } from './assets/vendor/three-awning-0.183.2.min.js';
import { batch, box, finish, group, oval, rod, sides, span, turn } from './viewer-workshop.js?v=patio-20261212';
import { makePergola } from './pergola-models.js?v=terrace-20261212';
import { figure } from './viewer-people.js?v=atelier-20261212';

// This setting is independent of the product: anything added here, including
// food, serving pieces and foliage, disappears completely in the studio.
export function dress({
  id, weather, root, block, round, at, olive, table, bench, contact, stone,
  oak, dark, ivory, trim, bronze, plaster, glass, accent,
}) {
  const night = weather === 'night';
  const lamp = new MeshBasicMaterial({ color: night ? '#ffcc7d' : '#f9e2b4' });
  const green = stone('#587448');
  const blossom = stone('#ca906a');
  contact(root, 4.3, 1.42);
  for (const x of [-1.35, -.204, .011, .74, .954, 1.34]) {
    for (const z of [-.264, .254]) contact(root, .193, .157, x, z);
  }
  function hedge(x, z, length) {
    const bed = at(x, z);
    block(bed, plaster, 0, .19, 0, length, .386, .39, .019);
    block(bed, trim, 0, .384, 0, length - .047, .016, .36);
    for (let i = 0; i < length * 12; i++) {
      const dx = -length / 2 + (i + .5) / 12;
      const h = .18 + .12 * Math.sin(i * 1.944) ** 2;
      round(bed, green, dx, .378 + h / 2, .021, .013, h);
      for (const s of sides) {
        const leaf = block(bed, green, dx + s * .043, .4 + h / 2, s * .064, .071, h, .032);
        leaf.rotation.set(s * .7, Math.sin(i * 3), -s * .49);
      }
      if (!(i % 2)) round(bed, blossom, dx, .399 + h, .021, .034, .046);
    }
  }
  function panes(parent, y, w, h, count) {
    const step = w / count;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * step;
      block(parent, dark, x, y, .031, step - .035, h, .053);
      block(parent, glass, x, y, .063, step - .129, h - .122, .024);
      block(parent, trim, x, y + .267 * h, .088, step - .097, .067, .036);
      if (i % 3 === 0) block(parent, bronze, x + step * .356, y, .106, .022, .483, .044);
    }
  }

  function sconce(x, y, z) {
    block(root, dark, x, y, z, .108, .268, .098, .01);
    block(root, lamp, x, y, z + .052, .072, .19, .012, .003);
  }
  function lemonade(x, y, z) {
    round(root, ivory, x, y + .007, z, .081, .014);
    round(root, bronze, x, y + .08, z, .046, .132);
    round(root, ivory, x, y + .148, z, .049, .006);
    round(root, green, x + .024, y + .19, z, .006, .125).rotation.z = -.17;
  }

  if (id === 'pergola') {
    // Use the site's bioclimatic frame, with real open slats, no ZIP screen
    // and no studio plinth. Set the static pose before the material pass.
    const pergola = makePergola('bioclimatic');
    pergola.setInstalled(true, false);
    pergola.setFinish(['#383d43', '#30373d']);
    pergola.setLighting(night, night);
    pergola.update(.91);
    pergola.group.position.z = .72;
    for (const part of [...pergola.group.children]) {
      // batch() traverses all descendants, including hidden subtrees.
      if (!part.visible) part.removeFromParent();
    }
    pergola.group.traverse(part => {
      if (part.isMesh && !part.material.transparent) part.castShadow = part.receiveShadow = true;
    });
    root.add(pergola.group);
    for (const s of sides) {
      // An open service bay behind the grill. Only the two ends of the
      // rear elevation are screened, outside the travel of the hood.
      const x = s * 1.413;
      for (let i = -4; i <= 4; i++) {
        block(root, oak, x + i * .098, 1.217, -.88, .065, 2.41, .084, .003);
      }
      for (const y of [.17, 2.25]) block(root, trim, x, y, -.945, .913, .065, .047);
      sconce(x, 1.885, -.79);
      for (const z of [-.88, 2.32]) contact(root, .62, .61, s * 1.95, z);
      olive(s * 2.373, 2.127, .892);
      hedge(s * 4.939, -4.25, 3.34);
      table(s * 3.786, -.633, true);
      table(s * 4.949, -2.867, true);
      olive(s * 6.397, -.62, 1.12);
    }
    // A real dining terrace continues to a glass-fronted restaurant. Its
    // volume and projected eaves stay beyond the camera's 11.2 m orbit.
    const lodge = at(.26, -13.05);
    block(root, trim, 0, -.098, -9.8, 15.01, .18, 6.43);
    block(lodge, oak, 0, 1.624, -1.747, 13.9, 3.39, 3.52);
    panes(lodge, 1.431, 13.22, 2.76, 9);
    block(lodge, trim, 0, 3.364, -.988, 14.15, .194, 5.32);
    block(lodge, dark, 0, 3.427, -1.08, 14.2, .104, 5.41);
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.507;
      round(lodge, dark, x, 2.935, 1.165, .024, .703);
      round(lodge, bronze, x, 2.59, 1.165, .269, .191);
      round(lodge, lamp, x, 2.463, 1.165, .181, .098);
    }
    for (const s of sides) {
      block(lodge, trim, s * 6.67, 1.659, 1.379, .25, 3.364, .25);
      hedge(s * 2.122, -3.23, 1.971);
      table(s * 2.3, -5.35, true);
    }
  } else if (id === 'veranda') {
    // The stove sits along the outward-facing wall, not in the doorway.
    // The nearest cladding is behind z = -.77; the lifted hood stops at
    // z = -.46. Keep the paved approach in front and to its left clear.
    const wall = at(0, -.97);
    block(wall, plaster, 0, 1.539, -2.757, 13.98, 3.14, 5.514);
    block(wall, trim, 0, 3.145, -2.67, 14.4, .147, 5.94);
    block(wall, dark, 0, 3.238, -2.706, 14.47, .061, 6.02);
    block(wall, dark, 0, .069, .049, 13.93, .127, .091);
    // A recessed band of large-format staggered stone tiles.
    const tile = ['#a69785', '#ad9f8a', '#b8aa98', '#998f83'].map(color => stone(color));
    block(wall, trim, 0, 1.281, .066, 3.787, 2.43, .067);
    for (let row = 0; row < 8; row++) {
      const offset = row % 2 ? .5 : 0;
      for (let i = 0; i < 4 + offset; i++) {
        const x0 = Math.max(0, i - offset);
        const x1 = Math.min(4, i + 1 - offset);
        block(wall, tile[(row + i * 3) % 4], ((x0 + x1) * .5 - 2) * .942, .254 + row * .294,
          .111, (x1 - x0) * .942 - .008, .286, .028, .003);
      }
    }
    for (const s of sides) {
      const room = at(s * 4.572, -.97);
      panes(room, 1.265, 4.253, 2.493, 4);
      for (const x of [2.064, 2.193, 2.322]) block(wall, oak, s * x, 1.44, .052, .094, 2.884, .115);
      sconce(s * 2.193, 1.799, -.788);
      // Side bays of the veranda extend beyond the stone cooking recess.
      block(wall, trim, s * 4.771, 2.837, 1.368, 4.722, .16, 2.82);
      for (let j = 0; j < 15; j++) {
        block(wall, oak, s * (2.547 + j * .32), 2.711, 1.38, .114, .115, 2.76, .004);
      }
      block(wall, trim, s * 6.697, 1.36, 2.552, .194, 2.72, .194);
      block(wall, bronze, s * 4.566, 2.619, 1.375, 3.15, .077, .054);
      block(wall, lamp, s * 4.566, 2.573, 1.375, 2.95, .019, .036);
      hedge(s * 5.015, 3.315, 3.425);
    }
    // Wall-mounted herb shelf over the sink, clear of the open lid.
    block(wall, oak, -1.219, 1.699, .232, 1.17, .053, .217, .006);
    block(wall, lamp, -1.219, 1.669, .285, 1.069, .009, .017);
    for (const x of [-1.697, -.745]) block(wall, dark, x, 1.602, .163, .037, .147, .058);
    for (const [i, x] of [-1.602, -1.324, -.884].entries()) {
      const h = i === 2 ? .197 : .164;
      round(wall, i === 2 ? trim : ivory, x, 1.725 + h / 2, .232, .082, h);
      round(wall, bronze, x, 1.725 + h, .232, .086, .012);
      for (let n = -3; n <= 3; n++) {
        const leaf = block(wall, green, x + n * .019, 1.778 + h, .231 + .024 * Math.sin(n),
          .049, .156 + n * .009, .039, .012);
        leaf.rotation.z = -.279 * n;
      }
    }
    bench(3.879, -.253, 2.273);
    table(3.879, .842);
    olive(2.212, -.202, .738);
    olive(-2.063, -.205, .815);
    olive(-5.992, 1.545, 1.153);
    for (let i = 0; i < 6; i++) {
      block(root, oak, -6.627, .216 + i * .099, .105, .101, .068, 1.84);
    }
  } else {
    // The pool deck doubles as a serving bar. Seats face the kitchen
    // across the rear stone ledge, while the working side stays unobstructed.
    const bar = at(-.082, -1.062);
    block(bar, trim, 0, .482, 0, 3.63, .96, .322);
    block(bar, dark, 0, .109, 0, 3.682, .154, .361);
    block(bar, plaster, 0, 1.006, -.083, 3.806, .102, .601, .02);
    block(bar, bronze, 0, .941, -.155, 3.691, .027, .347);
    for (let i = -19; i <= 19; i++) {
      for (const s of sides) block(bar, oak, i * .09, .58, s * .189, .06, .753, .061, .004);
    }
    for (const side of sides) {
      block(bar, ivory, side * 1.797, .522, 0, .163, .861, .445);
      round(bar, bronze, side * 1.578, 1.132, .045, .078, .15);
      for (let i = -2; i <= 2; i++) {
        block(bar, green, side * 1.578 + i * .034, 1.278, .046, .046, .254, .044)
          .rotation.z = -.252 * i;
      }
      const stool = at(side * .983, -1.873);
      contact(stool, .854, .853);
      round(stool, dark, 0, .027, 0, .205, .053);
      round(stool, bronze, 0, .369, 0, .039, .722);
      round(stool, oak, 0, .711, 0, .208, .049);
      round(stool, accent, 0, .759, 0, .212, .064);
      block(stool, bronze, 0, .257, .126, .298, .028, .041, .007);
      lemonade(side * .983 - .23, 1.057, -1.212);
      olive(-2.851, side * 1.954, side < 0 ? 1.036 : .794);
      const seat = at(-3.263, side * .563);
      block(seat, oak, 0, .149, 0, .892, .278, .913, .042);
      block(seat, accent, 0, .357, 0, .876, .154, .891, .069);
    }
    hedge(.034, -2.897, 3.43);
    for (const x of [-1.82, 1.817]) {
      round(root, dark, x, .382, -2.737, .054, .771);
      round(root, lamp, x, .793, -2.737, .055, .113);
    }
  }
}

function steak(meat, marks) {
  const piece = group();
  oval(piece, meat, 0, 0, 0, .088, .018, .059);
  oval(piece, meat, -.035, -.001, -.026, .057, .016, .046);
  for (let i = -2; i <= 2; i++) {
    box(piece, marks, i * .027, .016 - .001 * i ** 2, -.003, .006, .004, .081 - i ** 2 * .006)
      .rotation.y = .32;
  }
  batch(piece);
  return piece;
}

export function guests(root, id, weather) {
  const people = finish('#ffffff', .78, 0, { vertexColors: true });
  const extra = [];
  const add = options => extra.push(figure(root, people, { weather, ...options }));
  if (id === 'pergola') {
    for (const s of sides) add({ x: 3.786 + s * .71, z: -.633, yaw: -s * (turn + .26),
      seat: .475, action: s === -1 ? 'tea' : 'talk', second: s === 1 });
  } else if (id === 'pool' && weather === 'day') {
    add({ x: 3.23, z: .12, yaw: Math.PI, action: 'swim' });
  } else if (id === 'veranda') {
    add({ x: 3.531, z: -.191, yaw: -.424, seat: .434, action: 'phone', second: true });
  }

  const meat = finish('#b56039', .52, .04);
  const marks = finish('#613225', .81, .04);
  const food = group();
  const porcelain = finish('#eee7d9', .28, .11);
  const tomato = finish('#bc3920', .51, .08);
  const herb = finish('#668541', .65, .04);
  const raw = finish('#b86558', .65, .04);
  const steel = finish('#babbbd', .29, .82);
  const grip = finish('#262927', .71, .14);
  rod(food, porcelain, 1.123, .936, .067, .214, .014);
  rod(food, porcelain, 1.123, .944, .067, .194, .005);
  for (let i = 0; i < 4; i++) {
    oval(food, tomato, 1.196 + (i % 2) * .062, .979, .047 + Math.floor(i / 2) * .074, .031, .032, .03);
    oval(food, herb, 1.196 + (i % 2) * .062, 1.011, .047 + Math.floor(i / 2) * .074, .019, .005, .011);
  }
  for (const x of [.197, .381]) {
    const item = steak(meat, marks);
    item.position.set(x, .948, .157);
    food.add(item);
  }
  const cooked = steak(meat, marks);
  const prepared = steak(raw, raw);
  batch(food);
  root.add(food, cooked, prepared);
  const tongs = group();
  // The tool points along local +Z; its origin is the working end.
  for (const s of sides) {
    span(tongs, steel, [s * .033, 0, 0], [s * .012, 0, -.353], .007);
    oval(tongs, steel, s * .032, 0, 0, .012, .011, .038);
    span(tongs, grip, [s * .012, 0, -.254], [s * .007, 0, -.385], .009);
  }
  batch(tongs);
  root.add(tongs);
  const wrist = new Vector3(), tip = new Vector3();
  const direction = new Vector3(), axis = new Vector3(0, 0, 1);
  const cook = {
    pose(side, hand, torso) {
      if (side === 1) hand.copy(wrist);
      else hand.set(1.307, 1.056, .284);
      torso.worldToLocal(hand);
    },
  };
  add({ x: 1.105, z: .694, yaw: -2.55, cook });
  for (const node of [food, cooked, prepared, tongs]) {
    node.traverse(part => { if (part.isMesh) part.castShadow = part.receiveShadow = true; });
  }
  return (time, amount) => {
    // Reach for the grate only after the lid has cleared the work area.
    // The arm's IK target and the gripping end follow the same world path.
    const phase = .5 - .5 * Math.cos(time * 1.64);
    const r = Math.max(0, Math.min(1, (amount - .71) / .29));
    const reach = r * r * (3 - 2 * r);
    const transfer = Math.sin(reach * Math.PI);
    const lift = Math.max(0, 2 * phase - 1) ** 2;
    const contact = Math.min(1, phase * 2);
    const flip = Math.PI * (.5 - .5 * Math.cos(time * 1.64)) ** 5;
    cooked.position.set(.569, .948 + .096 * lift * reach, .16);
    prepared.position.set(1.041, .966 + .047 * lift * (1 - reach), .102);
    cooked.rotation.x = reach * flip;
    prepared.rotation.x = (1 - reach) * .284 * lift;
    tip.lerpVectors(prepared.position, cooked.position, reach);
    tip.y += .015 + .07 * (1 - contact) + .122 * transfer;
    tongs.position.copy(tip);
    direction.set(-.079 - .14 * reach, -.141 + .05 * lift, -.273).normalize();
    tongs.quaternion.setFromUnitVectors(axis, direction);
    wrist.copy(tip).addScaledVector(direction, -.342);
    for (const move of extra) move(time);
  };
}
