import { Mesh, PlaneGeometry } from './assets/vendor/three-awning-0.183.2.min.js';
import { batch, box, finish, group, rod, sides, texture, turn } from './viewer-workshop.js?v=vista-20261212';

const width = 3.58;
const height = 2.508;
const jamb = .04;
const front = 1.43;
const rear = -1.27;
const leafBase = .034;
const leafTop = height - .067;

// A single two-sided pane with environment reflections, not overlapping
// front and back alpha boxes. A faint edge tint reads even in the studio.
function glassFinish() {
  const map = texture(256, 256, (ctx, w, h) => {
    const wash = ctx.createLinearGradient(0, 0, 0, h);
    for (const [p, c] of [[0, '#7799b5'], [.38, '#d2edf3'], [.64, '#adc7c8'], [1, '#688587']]) {
      wash.addColorStop(p, c);
    }
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    const glint = ctx.createLinearGradient(0, 0, w, h * .26);
    for (const [p, a] of [[0, 0], [.19, 0], [.34, .22], [.51, 0], [.55, .09], [.62, 0], [1, 0]]) {
      glint.addColorStop(p, 'rgba(255,255,255,' + a + ')');
    }
    ctx.fillStyle = glint;
    ctx.fillRect(0, 0, w, h);
  });
  const glass = finish('#f3ffff', .09, .14, { map, side: 2, transparent: true, opacity: .24,
    depthWrite: false, forceSinglePass: true, envMapIntensity: 1.65 });
  // Retain the standard environment shader. Strengthen its contribution
  // at grazing angles without a second render pass for transmission.
  glass.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float grazing = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);
      diffuseColor.a += 0.58 * pow(grazing, 3.0);
      #include <opaque_fragment>
    `);
  };
  return glass;
}

export function makeGlazing(kind, choices) {
  const assembly = group();
  const frame = finish('#383d43', .36, .33);
  const trim = finish('#2d3238', .42, .26);
  const seal = finish('#1b2529', .82, 0);
  const steel = finish('#c0c4c6', .24, .82);
  const edge = finish('#7eaaac', .22, .22);
  const glass = glassFinish();
  glass.userData.noShadow = true;

  function pane(parent, w, h, framed, horizontal = .052, vertical = .037) {
    const stile = framed ? vertical : .006;
    const clear = new Mesh(new PlaneGeometry(w - 2 * stile, h - 2 * horizontal), glass);
    parent.add(clear);
    for (const side of sides) {
      box(parent, frame, 0, side * (h - horizontal) / 2, 0, w, horizontal, .032, .002);
      box(parent, seal, 0, side * (h / 2 - horizontal - .002), 0, w - 2 * stile, .004, .016);
      box(parent, framed ? frame : edge, side * (w - stile) / 2, 0, 0, stile,
        h - 2 * horizontal, framed ? .032 : .01, framed ? .002 : 0);
      if (framed) box(parent, seal, side * (w / 2 - stile - .0015), 0, 0, .003, h - 2 * horizontal, .015);
    }
  }

  function surround(w, depth, lanes) {
    const casing = group();
    for (const side of sides) {
      box(casing, frame, side * (w - jamb) / 2, height / 2, 0, jamb, height, depth, .003);
      box(casing, trim, side * (w - jamb) / 2, height / 2, depth / 2, .017, height - .008, .002);
    }
    box(casing, frame, 0, height - .029, 0, w - 2 * jamb, .058, depth, .003);
    box(casing, trim, 0, .009, 0, w - 2 * jamb, .018, depth, .002);
    for (const track of lanes) {
      for (const y of [.025, height - .062]) {
        box(casing, steel, 0, y, track, w - jamb * 2, y < .1 ? .014 : .008, .009, .001);
      }
      for (const side of sides) {
        box(casing, seal, side * (w / 2 - jamb - .001), height / 2, track, .002, height - .116, .021);
      }
    }
    return casing;
  }

  function recessedPull(leaf, x) {
    // Flush pull with a satin rim and finger lip on both sides. The
    // clearance between adjacent rails stays intact when stacked.
    for (const sign of sides) {
      box(leaf, steel, x, -.155, sign * .017, .029, .214, .004, .002);
      box(leaf, seal, x, -.155, sign * .0195, .018, .163, .002);
      box(leaf, steel, x, -.094, sign * .021, .016, .013, .003);
      for (const y of [-.061, -.249]) box(leaf, seal, x, y, sign * .019, .005, .002, .001);
    }
  }

  function sliding(w, framed, split) {
    const count = split ? 2 : 4;
    const lanes = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * .047);
    const casing = surround(w, count * .047 + .005, lanes);
    const leaves = [];
    const overlap = framed ? .029 : .01;
    const space = w - 2 * jamb - .008;
    // Each half occupies exactly half the clear width, without an
    // interlock at the centre meeting line (two leaves share that rail).
    const leafWidth = (space / (split ? 2 : 1) - (split ? .002 : 0) + overlap * (count - 1)) / count;
    for (const side of split ? sides : [-1]) {
      for (let i = 0; i < count; i++) {
        const leaf = group();
        pane(leaf, leafWidth, leafTop - leafBase, framed, framed ? .052 : .039);
        if (i === count - 1) {
          const x = -side * (leafWidth / 2 - (framed ? .022 : .086));
          if (framed) {
            recessedPull(leaf, x);
          } else {
            rod(leaf, steel, x, -.148, .008, .051, .027).rotation.x = turn;
            for (const side of sides) {
              rod(leaf, trim, x, -.148, .008 + side * .014, .029, .004).rotation.x = turn;
              box(leaf, steel, x, -.148, .008 + side * .017, .008, .042, .004, .002);
            }
          }
        }
        batch(leaf);
        leaf.position.set(0, (leafBase + leafTop) / 2, lanes[i]);
        leaves.push({ side, i, leaf });
      }
    }
    batch(casing);
    casing.add(...leaves.map(item => item.leaf));
    return {
      group: casing,
      update(amount) {
        // The leading leaf first traverses one pitch, then collects its
        // neighbour. Reversal follows the exact same path on each rail.
        for (const { side, i, leaf } of leaves) {
          const bay = Math.min(i, (count - 1) * (1 - amount));
          leaf.position.x = side * ((space - leafWidth) / 2 - bay * (leafWidth - overlap));
        }
      },
    };
  }

  function folding(w) {
    const casing = surround(w, .098, [0]);
    const pitch = (w - 2 * jamb - .032) / 4;
    const pivot = .026;
    const start = -2 * pitch;
    const leaves = [];
    const hinges = [];
    for (let i = 0; i < 4; i++) {
      const leaf = group();
      pane(leaf, pitch - .011, leafTop - leafBase, true);
      if (i === 3) recessedPull(leaf, pitch / 2 - .027);
      batch(leaf);
      leaf.position.y = (leafTop + leafBase) / 2;
      leaves.push(leaf);
    }
    for (let i = 0; i <= 4; i++) {
      const joint = group();
      for (const y of [.23, 1.18, 2.194]) {
        rod(joint, steel, 0, y, 0, .011, .128);
        rod(joint, trim, 0, y, 0, .012, .031);
      }
      if (i % 2 === 0) {
        for (const y of [.033, leafTop + .004]) {
          box(joint, trim, 0, y, -pivot, .032, .008, .049);
        }
      }
      batch(joint);
      hinges.push(joint);
    }
    batch(casing);
    casing.add(...leaves, ...hinges);
    return {
      group: casing,
      update(amount) {
        // Alternating pivots sit on opposite faces, beyond the profile
        // thickness. Their offsets keep a gap even in the folded stack.
        const angle = 1.557 * amount;
        const c = Math.cos(angle), s = Math.sin(angle);
        const dx = pitch * c + 2 * pivot * s;
        const dz = pitch * s - 2 * pivot * c;
        hinges.forEach((joint, i) => joint.position.set(start + i * dx, 0, pivot + (i % 2) * dz));
        leaves.forEach((leaf, i) => {
          leaf.position.x = start + (i + .5) * dx;
          leaf.position.z = pivot + dz / 2;
          leaf.rotation.y = i % 2 ? angle : -angle;
        });
      },
    };
  }

  function guillotine(w) {
    const lanes = [.049, 0, -.049];
    const casing = surround(w, .162, []);
    for (const side of sides) for (const z of lanes) {
      box(casing, seal, side * (w / 2 - jamb - .003), height / 2, z, .006, height - .126, .041);
      box(casing, steel, side * (w / 2 - jamb - .006), height / 2, z, .003, height - .126, .008);
    }
    batch(casing);
    const pitch = (leafTop - .023) / 3;
    const panes = lanes.map(z => {
      const leaf = group();
      pane(leaf, w - jamb * 2 - .018, pitch - .003, true, .035, .029);
      batch(leaf);
      leaf.position.z = z;
      casing.add(leaf);
      return leaf;
    });
    return {
      group: casing,
      update(amount) {
        // A stationary lower guard with two vertically telescoping leaves;
        // each moves in its own guide and parks on a separate depth plane.
        panes.forEach((leaf, i) => {
          leaf.position.y = .023 + pitch * (.5 + i * (1 - amount));
        });
      },
    };
  }

  function mount(unit, x, z, angle = 0) {
    unit.group.position.set(x, 0, z);
    unit.group.rotation.y = angle;
    assembly.add(unit.group);
    return unit.update;
  }

  const animate = [];
  if (kind === 'panorama') {
    const canopy = group();
    const span = front - rear - .2;
    for (const z of [front, rear]) {
      for (const side of sides) box(canopy, frame, side * 1.89, height / 2, z, .2, height, .2, .005);
      box(canopy, frame, 0, height + .105, z, width + .4, .21, .21, .006);
      box(canopy, trim, 0, height + .03, z + (z === front ? .106 : -.106), width + .16, .012, .005);
    }
    for (const side of sides) {
      box(canopy, frame, side * 1.89, height + .105, .08, .2, .21, span - .01, .006);
    }
    const pitch = span / 19;
    for (let i = 0; i < 19; i++) {
      const z = rear + .1 + (i + .5) * pitch;
      box(canopy, trim, 0, height + .122, z, width, .055, pitch - .004, .003);
      box(canopy, frame, 0, height + .096, z, width - .012, .012, pitch - .018, .002);
    }
    batch(canopy);
    assembly.add(canopy);
    animate.push(
      mount(sliding(width, false, false), 0, front),
      mount(sliding(width, true, true), 0, rear, Math.PI),
      mount(folding(span), -1.89, .08, -turn),
      mount(guillotine(span), 1.89, .08, turn),
    );
  } else if (kind === 'sliding') {
    const variants = new Map();
    for (const framed of [false, true]) for (const split of [false, true]) {
      const unit = sliding(width, framed, split);
      mount(unit, 0, front);
      variants.set(Number(framed) * 2 + Number(split), unit);
    }
    animate.push(amount => {
      const key = Number(choices.framed) * 2 + Number(choices.split);
      for (const [code, unit] of variants) unit.group.visible = code === key;
      variants.get(key).update(amount);
    });
  } else {
    animate.push(mount(kind === 'folding' ? folding(width) : guillotine(width), 0, front));
  }
  return {
    group: assembly,
    setFinish([base, shade]) { frame.color.set(base); trim.color.set(shade); },
    update(amount) { for (const move of animate) move(amount); },
  };
}
