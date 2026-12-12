import {
  CanvasTexture, CylinderGeometry, DirectionalLight, Group, Mesh,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, RoundedBoxGeometry, SRGBColorSpace,
} from './assets/vendor/three-awning-0.183.2.min.js';

import { makeLightSpill } from './viewer-lights.js?v=terrace-20261212';
import { batch, texture } from './viewer-workshop.js?v=vista-20261212';
import { makeZip } from './zip-models.js?v=vista-20261212';

const DOUBLE_SIDE = 2; // THREE.DoubleSide is not exported by the shared viewer bundle.
const width = 3.9;
const depth = 3.2;
const height = 2.55;
const post = 0.145;
const beam = 0.22;
const innerWidth = width - post;
const innerDepth = depth - post;
const front = innerDepth / 2;
const rear = -front;

// The three directions of the PVC weave follow the raised cube pattern in the swatch card.
export function paintPergolaFabric(context, canvasWidth, canvasHeight, base = '#ececec') {
  const tileWidth = canvasWidth / 4;
  const tileHeight = canvasHeight / 3;
  context.fillStyle = base;
  context.fillRect(0, 0, canvasWidth, canvasHeight);
  const faces = [
    { vertices: [[0, 0], [-.5, -.25], [0, -.5], [.5, -.25]], shade: 'rgba(255,255,255,.12)', direction: 0.5 },
    { vertices: [[0, 0], [-.5, -.25], [-.5, .25], [0, .5]], shade: 'rgba(0,0,0,.08)', direction: -0.5 },
    { vertices: [[0, 0], [.5, -.25], [.5, .25], [0, .5]], shade: 'rgba(255,255,255,.04)', direction: null },
  ];
  for (let row = -1; row <= 5; row++) {
    for (let column = -1; column <= 4; column++) {
      const x = (column + (row % 2 ? .5 : 0)) * tileWidth;
      const y = row * tileHeight * .75;
      for (const { vertices, shade, direction } of faces) {
        context.save();
        context.translate(x, y);
        context.beginPath();
        vertices.forEach(([vx, vy], i) => {
          if (i === 0) context.moveTo(vx * tileWidth, vy * tileHeight);
          else context.lineTo(vx * tileWidth, vy * tileHeight);
        });
        context.closePath();
        context.fillStyle = shade;
        context.fill();
        context.clip();
        context.strokeStyle = 'rgba(255,255,255,.15)';
        context.lineWidth = Math.max(.42, tileHeight / 50);
        context.beginPath();
        for (let line = -10; line <= 10; line++) {
          if (direction === null) {
            context.moveTo(line * tileWidth / 14, -tileHeight);
            context.lineTo(line * tileWidth / 14, tileHeight);
          } else {
            context.moveTo(-tileWidth, (line / 12 - direction) * tileHeight);
            context.lineTo(tileWidth, (line / 12 + direction) * tileHeight);
          }
        }
        context.stroke();
        context.restore();
      }
    }
  }
}

function profile(parent, material, size, position, radius = .004) {
  const mesh = new Mesh(new RoundedBoxGeometry(...size, 1, radius), material);
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

function buildSlats(group, trim, seal, diffuser) {
  const slats = [];
  const count = 19;
  const pitch = innerDepth / count;
  const slatY = height + .021;
  // Build the moving profile once. Pins, seals and folded edges rotate
  // together, but each blade still has its own pivot.
  const blade = new Group();
  const length = innerWidth - .074;
  profile(blade, trim, [length, .035, pitch - .01], [0, 0, 0]);
  profile(blade, trim, [length - .006, .009, .016], [0, .018, pitch / 2 - .015], .002);
  profile(blade, seal, [length - .005, .007, .008], [0, .015, -pitch / 2 + .008], .002);
  for (const sign of [-1, 1]) {
    const pin = new Mesh(new CylinderGeometry(.009, .009, .034, 12), seal);
    pin.rotation.z = Math.PI / 2;
    pin.position.x = sign * (length / 2 + .017);
    blade.add(pin);
  }
  batch(blade);
  for (let i = 0; i < count; i++) {
    const pivot = blade.clone();
    pivot.position.set(0, slatY, rear + (i + .5) * pitch);
    if ([3, 9, 15].includes(i)) {
      profile(pivot, diffuser, [innerWidth - .075, .005, .014], [0, -.019, 0], .001);
    }
    group.add(pivot);
    slats.push(pivot);
  }
  return openness => {
    for (const slat of slats) slat.rotation.x = openness * Math.PI * .40;
  };
}

function buildCanopy(group, finish, diffuser, roofY) {
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 222;
  paintPergolaFabric(tile.getContext('2d'), tile.width, tile.height);
  const weave = new CanvasTexture(tile);
  weave.colorSpace = SRGBColorSpace;
  weave.wrapS = weave.wrapT = RepeatWrapping;
  weave.anisotropy = 4;

  const cloth = new MeshStandardMaterial({
    map: weave, bumpMap: weave, bumpScale: .00055, roughness: .82, side: DOUBLE_SIDE,
  });
  const bays = 8;
  const steps = 24;
  const trackStart = rear + .045;
  const spread = innerDepth - .112;
  const fabricWidth = innerWidth - .09;
  // Length of developed cloth between carriers, with shallow pretension.
  const arc = new Float64Array(steps + 1);
  function arcLength(span, sag) {
    let last = 0;
    for (let row = 1; row <= steps; row++) {
      const next = sag * Math.sin(Math.PI * row / steps);
      arc[row] = arc[row - 1] + Math.hypot(span / steps, next - last);
      last = next;
    }
    return arc[steps];
  }
  // The leading carrier is wider than the intermediate ones.
  const side = .0175;
  const end = .035;
  const gaps = [2 * side, side + end].map(inset => ({
    inset, length: arcLength(spread / bays - inset, .012),
  }));
  const folds = [];
  const ribs = [];
  for (let i = 0; i <= bays; i++) {
    const rib = new Group();
    profile(rib, finish, [innerWidth - .073, .042, i === bays ? .07 : .035], [0, 0, 0]);
    if ([2, 4, 6].includes(i)) {
      profile(rib, diffuser, [fabricWidth - .08, .005, .014], [0, -.023, 0], .001);
    }
    group.add(rib);
    ribs.push(rib);
    if (i === bays) break;

    const geometry = new PlaneGeometry(fabricWidth, 1, 1, steps);
    const uv = geometry.attributes.uv;
    // A consistent pattern scale on every bay, including while the cloth is folded.
    for (let vertex = 0; vertex < uv.count; vertex++) {
      uv.setXY(vertex, uv.getX(vertex) * 18, (i + 1 - uv.getY(vertex)) * 1.85);
    }
    const mesh = new Mesh(geometry, cloth);
    // Keep dynamic folds in the draw list across changes in their depth.
    mesh.frustumCulled = false;
    group.add(mesh);
    folds.push(geometry);
  }

  let lastOpenness;
  return {
    cloth,
    update(openness) {
      if (openness === lastOpenness) return;
      lastOpenness = openness;
      const span = (spread + (.52 - spread) * openness) / bays;
      // Solve the fold between carrier faces rather than stretching the
      // fabric or feeding it through a rail or its underside light strip.
      function solve({ inset, length }) {
        const clear = span - inset;
        let lo = 0;
        let hi = length / 2;
        for (let pass = 0; pass < 15; pass++) {
          const mid = (lo + hi) / 2;
          if (arcLength(clear, mid) < length) lo = mid;
          else hi = mid;
        }
        const sag = (lo + hi) / 2;
        const developed = arcLength(clear, sag);
        return { clear, sag, uv: arc.map(value => value / developed) };
      }
      const [fold, last] = gaps.map(solve);
      ribs.forEach((rib, i) => {
        const z = trackStart + i * span;
        rib.position.set(0, roofY(z) - .125, z);
      });
      folds.forEach((geometry, i) => {
        const { clear, sag, uv } = i === bays - 1 ? last : fold;
        const points = geometry.attributes.position;
        for (let row = 0; row <= steps; row++) {
          const u = row / steps;
          const z = trackStart + i * span + side + u * clear;
          const y = roofY(z) - .125 - sag * Math.sin(Math.PI * u);
          for (let column = 0; column < 2; column++) {
            const vertex = row * 2 + column;
            geometry.attributes.uv.setY(vertex, (i + uv[row]) * 1.85);
            points.setY(vertex, y);
            points.setZ(vertex, z);
          }
        }
        geometry.attributes.uv.needsUpdate = points.needsUpdate = true;
        geometry.computeVertexNormals();
      });
    },
  };
}

// A single atlas lets adjacent boards have different grain and stain
// while keeping the whole studio deck in one draw call.
function studioDeck() {
  const grain = texture(512, 512, (ctx, w, h) => {
    const stain = ctx.createLinearGradient(0, 0, w, 0);
    for (const [at, color] of [[0, '#e0bd96'], [.34, '#c09974'], [.6, '#deb992'], [1, '#cca37a']]) {
      stain.addColorStop(at, color);
    }
    ctx.fillStyle = stain;
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) {
      const drift = Math.sin(x * .47) * 2 + Math.cos(x * .218) * 2;
      ctx.strokeStyle = x % 3 ? '#71462324' : '#fff9d95e';
      ctx.beginPath();
      for (let y = 0; y <= h; y += 16) {
        ctx.lineTo(x + drift * Math.sin(y * .013) + Math.sin(y * .03 + x * .13), y);
      }
      ctx.stroke();
    }
  });
  grain.anisotropy = 4;
  const decking = new MeshStandardMaterial({ map: grain, roughness: .79 });
  const platform = new Group();
  const plankWidth = (width + .58) / 18;
  for (let i = 0; i < 18; i++) {
    const plank = profile(platform, decking, [plankWidth - .008, .066, depth + .58],
      [(i - 8.5) * plankWidth, -.034, 0], .003);
    const { uv, position } = plank.geometry.attributes;
    const offset = (i * .618) % .76;
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, offset + .12 + position.getX(j) * .85,
        .5 + position.getZ(j) / (depth + .58) * (i % 2 ? 1 : -1));
    }
  }
  batch(platform);
  return platform;
}

export function makePergola(kind) {
  const group = new Group();
  const tent = kind === 'tent';
  const fall = tent ? .21 : 0;
  const roofY = z => height - z * fall / depth;
  const finish = new MeshStandardMaterial({ roughness: .55, metalness: .24 });
  const trim = new MeshStandardMaterial({ roughness: .48, metalness: .22 });
  const seal = new MeshStandardMaterial({ color: '#292b2a', roughness: .88 });
  const diffuser = new MeshStandardMaterial({ color: '#a4a39d', roughness: .42, emissive: '#ffbf78', emissiveIntensity: 0 });
  const steel = new MeshStandardMaterial({ color: '#858780', metalness: .68, roughness: .43 });

  for (const x of [-width / 2, width / 2]) {
    for (const z of [-depth / 2, depth / 2]) {
      const postHeight = roofY(z) - beam / 2 + .017;
      profile(group, finish, [post, postHeight, post], [x, postHeight / 2, z]);
      profile(group, trim, [.22, .018, .22], [x, .009, z]);
      profile(group, finish, [.163, .034, .163], [x, .034, z], .003);
      // Recessed outside joint where the post meets the perimeter beam.
      profile(group, trim, [.147, .009, .147], [x, postHeight - .026, z], .001);
      for (const dx of [-.086, .086]) {
        const bolt = new Mesh(new CylinderGeometry(.008, .008, .007, 6), steel);
        bolt.position.set(x + dx, .02, z + dx);
        group.add(bolt);
      }
    }
    const side = new Group();
    side.position.set(x, height, 0);
    side.rotation.x = Math.atan(fall / depth);
    const run = Math.hypot(depth - post, (depth - post) * fall / depth);
    profile(side, finish, [post, beam, run], [0, 0, 0]);
    profile(side, trim, [.051, .038, run - .03], [-Math.sign(x) * .08, tent ? -.128 : .021, 0]);
    if (!tent) profile(side, diffuser, [.014, .005, run - .07], [0, -beam / 2, 0], .001);
    group.add(side);
  }
  for (const z of [-depth / 2, depth / 2]) {
    const y = roofY(z);
    profile(group, finish, [width + post, beam, post], [0, y, z]);
    profile(group, trim, [width + post - .012, .009, .005],
      [0, y + .083, z + Math.sign(z) * post / 2], .001);
    profile(group, trim, [innerWidth, .03, .035], [0, y - .078, z - Math.sign(z) * .071]);
    if (!tent) profile(group, diffuser, [innerWidth, .01, .014],
      [0, y - beam / 2 + .003, z + Math.sign(z) * (post / 2 - .005)], .001);
  }
  if (tent) {
    profile(group, trim, [innerWidth, .045, .54], [0, roofY(rear + .25) + .095, rear + .22]);
  }

  batch(group);
  const platform = studioDeck();
  group.add(platform);
  const canopy = tent ? buildCanopy(group, finish, diffuser, roofY) : null;
  const update = canopy ? canopy.update : buildSlats(group, trim, seal, diffuser);
  const fill = new DirectionalLight('#ffc78d', 0);
  fill.position.set(0, height - .22, .35);
  const spill = makeLightSpill(width, depth);
  spill.visible = false;
  group.add(fill, spill);

  // Optional side screen in house scenes only. Keep the front open for
  // access and the left side free for the doorway. Size to the lower beam.
  let sideScreen;
  function mountScreen() {
    if (sideScreen) return;
    sideScreen = makeZip('standalone');
    const screen = sideScreen.group;
    screen.rotation.y = Math.PI / 2;
    screen.scale.set((depth - .224) / 3.58, (roofY(depth / 2) - beam / 2 - .003) / 2.508, 1);
    screen.position.set(width / 2 - 1.43, 0, 0);
    sideScreen.setFinish([finish.color, trim.color]);
    sideScreen.setFabric([['#aaa293']]);
    screen.traverse(node => {
      if (node.isMesh) node.castShadow = node.receiveShadow = true;
    });
    // A level mounting bar bridges the difference on the sloped tent roof.
    if (tent) {
      const cap = new PlaneGeometry(.14, 2.95);
      const points = cap.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const x = i % 2 ? 1.73 : -1.73;
        const delta = ((x + 1.73) / 3.46) * .213;
        points.setXYZ(i, x, 2.508 + (i < 2 ? delta : 0), 1.45);
      }
      cap.computeVertexNormals();
      const shim = new Mesh(cap, finish);
      screen.add(shim);
    }
    group.add(screen);
  }

  return {
    group, update,
    setInstalled(installed, attached) {
      platform.visible = !installed;
      if (attached) mountScreen();
      if (sideScreen) sideScreen.group.visible = Boolean(attached);
    },
    updateScreen(amount) { sideScreen?.update(amount); },
    setFinish([base, edge]) {
      sideScreen?.setFinish([base, edge]);
      finish.color.set(base);
      trim.color.set(edge);
    },
    setFabric([[color]]) {
      canopy.cloth.color.set(color);
    },
    setLighting(on, night) {
      diffuser.emissiveIntensity = on ? 3.2 : 0;
      diffuser.color.set(on ? '#fff0d5' : '#a4a39d');
      fill.intensity = on ? (night ? .23 : .42) : 0;
      spill.material.opacity = night ? 1 : .8;
      spill.visible = on;
    },
  };
}
