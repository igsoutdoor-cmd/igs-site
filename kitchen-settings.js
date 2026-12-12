import { MeshBasicMaterial, Vector3 } from './assets/vendor/three-awning-0.183.2.min.js';
import { batch, box, finish, group, oval, rod, sides, span, turn } from './viewer-workshop.js?v=atelier-20261212';
import { figure } from './viewer-people.js?v=atelier-20261212';

// This setting is independent of the product: anything added here, including
// food, serving pieces and foliage, disappears completely in the studio.
export function dress({
  id, weather, root, block, round, at, olive, table, bench, contact, stone,
  oak, dark, ivory, trim, bronze, plaster, glass, accent,
}) {
  const night = weather === 'night';
  const snow = weather === 'snow';
  const lamp = new MeshBasicMaterial({ color: night ? '#ffcc7d' : '#f9e2b4' });
  const awning = stone(snow ? '#edeff2' : '#97523d');
  const green = stone(snow ? '#dce6e4' : '#587448');
  const blossom = stone(snow ? '#eff4f7' : '#ca906a');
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

  if (id === 'cafe') {
    // The timber dining lodge and pendant lights are beyond the maximum
    // camera radius. At the counter, guests and tables remain separate.
    const lodge = at(.66, -10.73);
    block(root, trim, 0, -.093, -8.35, 15.01, .174, 4.01);
    block(lodge, oak, 0, 1.624, -1.747, 13.9, 3.39, 3.52);
    panes(lodge, 1.431, 13.22, 2.76, 9);
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.507;
      block(lodge, trim, x, 3.364, -.988, 1.48, .194, 5.49);
      block(lodge, dark, x, 3.427, -1.08, 1.49, .104, 5.61);
      round(lodge, dark, x, 2.935, 1.165, .024, .703);
      round(lodge, bronze, x, 2.59, 1.165, .269, .191);
      round(lodge, lamp, x, 2.463, 1.165, .181, .098);
    }
    for (const s of sides) {
      block(lodge, trim, s * 6.67, 1.659, 1.379, .25, 3.364, .25);
      block(lodge, plaster, s * 4.62, .452, 1.193, 2.85, .917, .74);
      block(lodge, ivory, s * 4.62, .934, 1.193, 2.96, .091, .827);
      hedge(s * 4.98, -4.33, 3.58);
      table(s * 4.55, .47, true);
      table(s * 2.85, -2.37, true);
      table(s * 1.65, -5.15, true);
      olive(s * 5.89, -2.484, 1.24);
      olive(s * 2.44, 1.651, .81);
    }
    const canopy = at(2.82, -10.68);
    for (let i = -8; i <= 8; i++) {
      const fabric = i % 2 === 0 ? awning : ivory;
      block(canopy, fabric, i * .301, 2.909, 1.366, .3, .042, 2.77).rotation.x = .185;
      block(canopy, fabric, i * .301, 2.562, 2.72, .3, .167, .039);
    }
  } else if (id === 'garden') {
    // Gabled cottage, timber decking, flower boxes and a garden bench.
    const cottage = at(1.93, -10.64);
    block(cottage, ivory, 0, 1.493, -2.43, 8.54, 3.179, 4.88);
    panes(cottage, 1.445, 8.08, 2.558, 5);
    for (let i = 0; i < 25; i++) {
      block(cottage, oak, 0, 3.125 + i * .082, -2.43, 8.51 - .334 * i, .084, 4.875);
    }
    for (const s of sides) {
      block(cottage, snow ? ivory : dark, 2.28 * s, 4.04, -2.417, 5.153, .213, 6.038)
        .rotation.z = -s * .45;
      block(cottage, trim, s * 4.261, 1.554, .231, .186, 3.178, .553);
      block(cottage, lamp, s * 3.394, 2.889, .09, .47, .08, .104);
    }
    block(cottage, plaster, -2.64, 4.468, -3.786, .66, 2.63, .81);
    block(cottage, dark, -2.64, 5.816, -3.786, .72, .083, .92);
    bench(-1.688, -2.815, 2.17);
    table(-1.688, -1.811);
    for (const s of sides) {
      olive(s * 3.18, -2.569, 1.05);
      hedge(2.061 * s, 2.977, 1.975);
    }
    hedge(1.625, -2.768, 2.07);
    for (const s of sides) {
      for (let i = -7; i <= 7; i++) {
        block(root, oak, s * 4.522, .352, i * .371, .064, .718, .139);
      }
      for (const y of [.252, .645]) block(root, trim, s * 4.465, y, 0, .061, .066, 5.741);
    }
  } else {
    // Pool terrace: keep the water and swimmer visible over the right side.
    for (const s of sides) {
      olive(-2.858, s * 1.922, s < 0 ? 1.04 : .784);
      const ottoman = at(-3.263, s * .563);
      block(ottoman, oak, 0, .149, 0, .892, .278, .913, .042);
      block(ottoman, accent, 0, .357, 0, .876, .154, .891, .069);
    }
    hedge(.034, -2.718, 3.43);
    for (const x of [-1.725, 1.793]) {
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
  if (weather === 'rain' || weather === 'snow') {
    // No open-air food preparation in a downpour.
    add({ x: 1.985, z: -.41, yaw: -.9, action: weather === 'rain' ? 'umbrella' : 'tea', second: true });
    return time => extra.forEach(move => move(time));
  }
  if (id === 'cafe') {
    for (const s of sides) add({ x: 2.85 + s * .71, z: -2.37, yaw: -s * (turn + .26),
      seat: .475, action: s === -1 ? 'tea' : 'talk', second: s === 1 });
  } else if (id === 'pool' && weather === 'day') {
    add({ x: 3.13, z: -.36, yaw: Math.PI, action: 'swim' });
  } else if (id === 'garden') {
    add({ x: -1.39, z: -2.744, yaw: .45, seat: .434, action: 'phone', second: true });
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
