import { CylinderGeometry, MeshBasicMaterial, PlaneGeometry } from './assets/vendor/three-awning-0.183.2.min.js';

// Cache two small source images per season. Each location owns its GPU textures
// and can dispose them independently. Painting never consumes the layout seed.
const foliageTiles = new Map();
function foliage(texture, snow) {
  let seed = 8927;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const tile = (key, size, draw, repeat = 1) => texture(size, size, (ctx, w, h) => {
    const name = key + (snow ? '-snow' : '');
    if (foliageTiles.has(name)) {
      ctx.drawImage(foliageTiles.get(name), 0, 0);
      return;
    }
    draw(ctx, w, h);
    foliageTiles.set(name, ctx.canvas);
  }, repeat, repeat);
  const turf = tile('grass', 256, (ctx, w, h) => {
    ctx.fillStyle = snow ? '#edf2f7' : '#788e5b';
    ctx.fillRect(0, 0, w, h);
    const colours = snow ? ['#fff7ed40', '#b1c9d620', '#ffffff56', '#e7ecef45']
      : ['#37502f5a', '#60734272', '#f9eaac59', '#b9c57b66'];
    for (let i = 0; i < 3800; i++) {
      ctx.fillStyle = colours[i % colours.length];
      ctx.fillRect(rand() * w, rand() * h, .5 + rand(), .6 + rand() * 3.8);
    }
  }, 19);
  // Small sprays of leaves, denser at the core. Alpha testing keeps the
  // gaps in the silhouette without adding transparent draw calls per tree.
  const crown = tile('crown', 256, ctx => {
    const tones = snow ? ['#5a6d59', '#98a898', '#c6d6d1', '#e6eef2', '#f7fbff']
      : ['#30472c', '#455c36', '#637d42', '#8c9e51', '#a6ae6a'];
    for (let i = 0; i < 120; i++) {
      const angle = i * 2.4;
      const radius = Math.sqrt(rand()) * 100;
      const x = 128 + Math.sin(angle) * radius;
      const y = 128 + Math.cos(angle) * radius;
      const tone = Math.floor((235 - y) / 100 + rand());
      for (let j = 0; j < 19; j++) {
        const t = rand() * Math.PI * 2;
        const spread = rand() * 18;
        ctx.fillStyle = tones[tone + (j % 2)];
        ctx.beginPath();
        ctx.ellipse(x + Math.sin(t) * spread, y + Math.cos(t) * spread,
          2 + rand() * 2, 4 + rand() * 4, -t, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  return { turf, crown };
}

// Installed views use metres in deck space. The podium, paving and rails all
// share the same footprint, including on the three elevated sites.
export function footprint(id, portal, awning) {
  const [width, back, front] = ({
    balcony: [14.4, -6.6, 4.75],
    loggia: [12.4, -7.25, 1.98],
    roof: [14.4, -3.22, 6.38],
    parking: [8.6, -3.8, 8.8],
    garden: awning ? [14.4, -6.6, 4.3] : [10.8, -3.6, 3.6],
    cafe: [15, -6.6, portal ? 4.2 : 5.4],
    veranda: [15, -6.6, portal ? 3.7 : 5.3],
    window: [14.4, -6.6, 1.2],
    boutique: [16, -6.6, 4.1],
    kiosk: [6.1, -2.6, 3.3],
    pool: [18, awning ? -6.6 : -3.7, awning ? 12.4 : 9.2],
  })[id];
  return { width, back, front, depth: front - back, center: (front + back) / 2 };
}

// Everything here is static. The caller batches shared materials once before
// adding actors, wet-weather effects and animated product assemblies.
export function buildSurroundings({
  root, id, kind, portal, awning, rooftop, house, integrated, snow, night, rain,
  site, at, block, round, add, sphere, blade, stone, texture, random,
  oak, dark, trim, plaster, ivory, bronze, glass, leaves, soil, upholstery, accent,
}) {
  const { width, back, front, depth, center } = site;
  const half = width / 2;
  const side = [-1, 1];
  const turn = Math.PI / 2;
  const street = rooftop ? -9.8 : -.095;
  const urban = id === 'boutique' || id === 'cafe';
  const lodge = id === 'parking' && kind === 'tent';
  const timber = lodge || id === 'window' || id === 'veranda' || (house && id === 'garden' && kind === 'tent');
  const roadway = stone(snow ? '#ced4dc' : rain ? '#424f56' : '#788184', { roughness: rain ? .49 : .86 });
  const tiles = foliage(texture, snow);
  const turf = stone('#ffffff', { map: tiles.turf });
  const canopy = stone('#ffffff', { map: tiles.crown, side: 2, alphaTest: .38 });
  // A single ground stamp gives the distant plantings and houses contact
  // shadows outside the limited shadow camera. No separate tree shadow pass.
  let shade;
  if (!rooftop) {
    const map = texture(512, 512, (ctx, w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.scale(w / 56, h / 56);
      shade = (parent, x, z, rx, rz, opacity) => {
        const angle = parent.rotation.y;
        ctx.save();
        ctx.translate(parent.position.x, parent.position.z);
        ctx.rotate(-angle);
        ctx.translate(x, z);
        ctx.scale(rx, rz);
        const ramp = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        ramp.addColorStop(0, '#172217');
        ramp.addColorStop(.52, '#17221785');
        ramp.addColorStop(1, '#17221700');
        ctx.globalAlpha = opacity;
        ctx.fillStyle = ramp;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      };
    });
    const shadow = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    add(root, new PlaneGeometry(56, 56), shadow, 0, street + .008, 0, false).rotation.x = -turn;
  }
  const blossom = stone(snow ? '#eef3f7' : id === 'garden' ? '#9583af' : '#c26857');
  const lamp = stone('#fff4cd', { emissive: night ? '#ffd297' : '#332111' });

  // Low-relief stone courses and staggered joints break up larger blank walls.
  const masonry = stone(id === 'cafe' ? '#c89171' : timber ? '#b5a494' : '#d4cec1', {
    map: texture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#bcafa5';
      ctx.fillRect(0, 0, w, h);
      for (let row = 0; row < 12; row++) {
        for (let i = -1; i < 4; i++) {
          const value = Math.floor(random() * 30) + 225;
          ctx.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')';
          ctx.fillRect((i + .5 * (row % 2)) * 128, row * h / 12, 126.5, h / 12 - 2);
        }
      }
    }, 2, 1),
  });

  // Outside the camera's orbit, detail comes from broad planes and silhouettes.
  // Keep those out of the product shadow pass.
  function distant(parent, mat, ...dimensions) {
    const part = block(parent, mat, ...dimensions);
    part.castShadow = part.receiveShadow = false;
    return part;
  }
  function oval(parent, mat, x, y, z, w, h, d) {
    const part = add(parent, sphere, mat, x, y, z, false);
    part.scale.set(w, h, d);
    return part;
  }
  // Fold two intersecting sprays around the branch and tilt a third for
  // overhead views. All crowns batch into one mesh, including the hedges.
  const spray = new PlaneGeometry(2, 2, 2, 2);
  const points = spray.attributes.position;
  for (let i = 0; i < points.count; i++) {
    points.setZ(i, .29 * (1 - points.getX(i) ** 2 - points.getY(i) ** 2));
  }
  spray.computeVertexNormals();
  const branchShape = new CylinderGeometry(.32, 1, 1, 6, 1, true);
  function cluster(parent, x, y, z, radius, height, angle) {
    for (let i = 0; i < 3; i++) {
      const part = add(parent, spray, canopy, x, y, z, false);
      part.rotation.set(i === 2 ? -1.22 : -.24, angle + i * 1.59, 0, 'YXZ');
      part.scale.set(radius, i === 2 ? radius : height, Math.min(radius, height));
    }
  }
  function tree(parent, x, z, size, base = street, slim = false) {
    size *= .71 + random() * .36;
    const span = size * (slim ? .112 : .232);
    shade?.(parent, x, z, span * 2.24, span * 1.84, .46);
    shade?.(parent, x, z, .52, .52, .65);
    const trunk = add(parent, branchShape, trim, x, base + size * .36, z, false);
    trunk.scale.set(size * .024, size * .73, size * .024);
    trunk.rotation.z = random() * .105 - .056;
    for (let i = 0; i < 9; i++) {
      const t = i * 2.4 + random() * .39;
      const cos = Math.cos(t);
      const sin = Math.sin(t);
      const reach = span * (.69 + random() * .34) * (1 - i * .078);
      const rise = size * (.48 + .061 * i);
      const spread = span * (.5 + random() * .37);
      if (i < 4) {
        const branch = add(parent, branchShape, trim, x + sin * reach * .47, base + rise * .77, z + cos * reach * .47, false);
        branch.scale.set(size * .015, Math.hypot(rise * .494, reach), size * .015);
        branch.rotation.order = 'YXZ';
        branch.rotation.y = t;
        branch.rotation.x = Math.atan2(reach, rise * .494);
      }
      cluster(parent, x + sin * reach, base + rise, z + cos * reach,
        spread * 1.31, size * (slim ? .225 : .156) * (.81 + random() * .54), t);
    }
  }
  function border(x, z, length, angle = 0, height = .42) {
    const trough = at(x, z, angle);
    block(trough, rooftop ? dark : masonry, 0, height / 2, 0, length, height, .46);
    block(trough, snow ? plaster : soil, 0, height, 0, length - .06, .03, .4);
    const count = Math.ceil(length / .064);
    for (let i = 0; i < count; i++) {
      const cx = ((i + .5) / count - .5) * (length - .12);
      const h = .14 + random() * .23;
      const cz = random() * .27 - .135;
      for (const s of side) {
        const leaf = add(trough, blade, leaves[i % 3], cx + s * .058, height + h * .435, cz, false);
        leaf.rotation.set(random() - .5, random() * Math.PI, s * (.21 + random() * .59));
        leaf.scale.set(1.28, h / .31, 1);
      }
      if (i % 3 === 2) {
        const y = height + h + .017;
        distant(trough, leaves[0], cx, height + h / 2, cz, .008, h, .008);
        for (let j = 0; j < 3; j++) oval(trough, blossom,
          cx + .028 * Math.sin(j * 2.1), y + j * .015, cz + .028 * Math.cos(j * 2.1), .026, .046, .026);
      }
    }
  }
  function panes(parent, x, y, z, w, h, n, frame = dark) {
    block(parent, glass, x, y, z, w, h, .042);
    for (let i = 0; i <= n; i++) block(parent, frame, x + w * (i / n - .5), y, z + .034, .055, h, .068);
    for (const sign of side) block(parent, frame, x, y + sign * h / 2, z + .034, w + .055, .075, .068);
  }
  function fins(parent, x, y, z, w, h, count, mat = oak) {
    for (let i = 0; i < count; i++) block(parent, mat, x + w * ((i + .5) / count - .5), y, z, .54 * w / count, h, .118);
  }
  function fence(x, z, w, rotation = 0, metal = false, clear = false) {
    const rail = at(x, z, rotation);
    const n = Math.ceil(w / 1.4);
    if (metal) {
      for (let i = 0; i < n * 9; i++) {
        block(rail, dark, w * ((i + .5) / (n * 9) - .5), .52, 0, .019, .86, .027);
      }
    } else {
      block(rail, balustrade, 0, .51, 0, w, .9, .016);
    }
    block(rail, dark, 0, .06, 0, w, .12, .085);
    // Frameless safety glazing keeps low front and side sightlines clear.
    if (clear) {
      block(rail, balustrade, 0, .97, 0, w, .014, .026);
      return;
    }
    block(rail, metal ? oak : dark, 0, .97, 0, w, .05, .061);
    for (let i = 0; i <= n; i++) block(rail, dark, w * (i / n - .5), .5, 0, .034, .92, .045);
  }
  const balustrade = rooftop && stone('#83a3ad', { transparent: true, opacity: .15, depthWrite: false, roughness: .19 });

  // Join the entire top slab to three actual residential storeys, not a skirt
  // or a horizon image. Both side elevations continue down to street level.
  function podium() {
    const pickets = id === 'balcony';
    const n = id === 'roof' ? 4 : 5;
    const w = width - .6;
    const d = depth - .55;
    distant(root, masonry, 0, (street - .24) / 2, center, w, -street - .24, d);
    for (let floor = 0; floor < 3; floor++) {
      const y = -3.2 * floor;
      distant(root, plaster, 0, y - .125, center, width, .24, depth);
      distant(root, dark, 0, y - .284, center, width - .11, .082, depth - .11);
      distant(root, ivory, 0, y - 3.1, center, w + .13, .18, d + .13);
      for (const sign of side) {
        const face = at(0, center + sign * (d / 2 + .022), sign < 0 ? Math.PI : 0);
        const flank = at(sign * (w / 2 + .022), center, sign * turn);
        for (const [wall, length, count] of [[face, w, n], [flank, d, 3]]) {
          const bay = length / count;
          for (let i = 0; i < count; i++) {
            const x = (i + .5 - count / 2) * bay;
            distant(wall, glass, x, y - 1.62, 0, bay - .4, 2.32, .061);
            distant(wall, dark, x, y - 1.62, .06, .063, 2.32, .084);
            distant(wall, plaster, x, y - 2.83, .067, bay - .22, .132, .19);
            if (i > 0) distant(wall, pickets ? oak : ivory, x - bay / 2, y - 1.67, .064, .24, 2.7, .176);
          }
          if (wall === face && !pickets) {
            distant(wall, dark, 0, y - 2.07, .18, w, .05, .06);
            for (let j = 0; j <= count * 2; j++) {
              distant(wall, dark, (j / (2 * count) - .5) * w, y - 2.47, .18, .042, .85, .042);
            }
          }
        }
      }
    }
    distant(root, dark, 0, -9.62, center, w + .17, .41, d + .17);
    fence(0, front - .09, width - .18, 0, false, true);
    const z = id === 'roof' ? back + .12 : id === 'loggia' ? 1.52 : -.16;
    if (id === 'roof') fence(0, z, width - .18);
    for (const s of side) fence(s * (half - .09), (front - .09 + z) / 2, front - .09 - z, turn, pickets, !pickets);
    if (id === 'roof') {
      border(4.74, -2.55, 3.7);
      border(6.63, 2.01, 5.12, turn);
      border(-5.24, 5.74, 2.79);
    } else if (pickets) {
      for (const s of side) border(s * 5.52, 3.94, 2.12);
    }
  }
  function road(x, z, angle, length) {
    const road = at(x, z, angle);
    distant(road, roadway, 0, street + .012, 0, length, .018, 6);
    for (const sign of side) {
      distant(road, plaster, 0, street + .062, sign * 3.1, length, .21, .21);
      distant(road, masonry, 0, street + .054, sign * 3.88, length, .153, 1.38);
    }
    for (let i = -length / 2 + 1; i < length / 2; i += 3) distant(road, ivory, i, street + .025, 0, 1.4, .008, .1);
    for (let i = -3; i <= 3; i++) distant(road, ivory, length * .19, street + .029, i * .82, 1.87, .01, .37);
  }
  function cityBlock() {
    const avenue = front + 6.64;
    road(0, avenue, 0, 32);
    road(-13.5, -3, turn, 15);
    road(13.5, -2, turn, 17);
    road(0, back - 9.29, 0, 18);
    for (let i = -6; i <= 6; i++) {
      distant(root, masonry, 0, street + .044, back - 2.59 + i * .381, 1.75, .114, .353);
    }
    for (const s of side) {
      distant(root, turf, s * (half + 1.1), street + .039, center, 1.8, .111, depth + 1.8);
      for (let j = 0; j < 4; j++) tree(root, s * (half + 1.16), back + j * depth / 3, 4 + random() * 2, street, true);
      for (let j = 0; j < 3; j++) tree(root, s * (2.1 + 3.8 * j), avenue + 4.97, 3.5 + random() * 2);
      distant(root, turf, s * 5.1, street + .048, back - 3.2, 7.8, .114, 4.6);
      for (const x of [3, 6]) tree(root, s * x, back - 2.7, 4.5 + random() * 2);
    }
    const windscreen = new CylinderGeometry(.51, .74, .49, 4, 1, true, Math.PI / 4);
    const wheel = new CylinderGeometry(.31, .31, .185, 12);
    for (const [x, lane, paint] of [[-7, -1.55, ivory], [-2.2, 1.65, trim], [9.3, -1.4, plaster]]) {
      const vehicle = at(x, avenue + lane, lane > 0 ? Math.PI : 0);
      distant(vehicle, paint, 0, street + .56, 0, 4.1, .68, 1.8, .19);
      add(vehicle, windscreen, glass, -.13, street + 1.11, 0, false).scale.set(2.74, 1, 1.58);
      distant(vehicle, paint, -.13, street + 1.349, 0, 2.08, .104, 1.19, .052);
      for (const sz of side) {
        distant(vehicle, lamp, 2.034, street + .653, sz * .537, .049, .099, .354);
        distant(vehicle, dark, -.24, street + 1.101, sz * .71, .06, .521, .038).rotation.x = -sz * .49;
        for (const sign of side) {
          const x = sign * 1.29;
          add(vehicle, wheel, dark, x, street + .332, sz * .85, false).rotation.x = turn;
          oval(vehicle, plaster, x, street + .332, sz * .94, .175, .175, .027);
        }
      }
    }
  }
  // Separate façade assemblies sit behind the existing mounting plane; its
  // glazing, fastening points, clear door opening and adjacent posts stay put.
  function gable(x, base, z, w, d, rise) {
    const loft = at(x, z);
    const rake = Math.atan2(rise, w / 2);
    const length = Math.hypot(w / 2, rise) + .38;
    for (const s of side) {
      const triangle = new PlaneGeometry(w, rise);
      const corners = triangle.attributes.position;
      corners.setX(0, 0);
      corners.setX(1, 0);
      triangle.attributes.uv.setX(0, .5);
      triangle.attributes.uv.setX(1, .5);
      triangle.setIndex([2, 3, 0]);
      const panel = add(loft, triangle, masonry, 0, base + rise / 2, s * d / 2);
      panel.rotation.y = s < 0 ? Math.PI : 0;
      block(loft, snow ? plaster : dark, s * w / 4, base + rise / 2, 0, length, .156, d + .46).rotation.z = -s * rake;
      block(loft, oak, s * w / 4, base + rise / 2 - .064, d / 2 + .218, length, .177, .105).rotation.z = -s * rake;
      for (let j = 1; j < 5; j++) {
        const t = j / 5;
        block(loft, oak, s * w / 2 * t, base + rise * (1 - t) / 2, d / 2 + .046, .075, rise * (1 - t), .108);
      }
    }
    block(loft, trim, 0, base + .02, d / 2 + .026, w, .094, .144);
    block(loft, trim, 0, base + rise / 2, d / 2 + .088, .126, rise, .117);
    block(loft, dark, 0, base + rise + .075, 0, .137, .065, d + .46);
    block(loft, masonry, -w * .3, base + rise * .5, -.51, .76, rise * 1.7, .82);
    block(loft, dark, -w * .3, base + rise * 1.35, -.51, .88, .133, .95);
  }

  function skylight(x, y, z, w, d) {
    block(root, trim, x, y + .097, z, w + .11, .194, d + .11);
    block(root, glass, x, y + .193, z, w, .045, d);
    for (let i = -2; i <= 2; i++) block(root, dark, x + w * i / 4, y + .224, z, .049, .06, d + .08);
  }
  function overstorey(x, y, z, w, d, height, bays, mat) {
    const volume = at(x, z - d / 2);
    block(volume, mat, 0, y + height / 2, 0, w, height, d);
    block(volume, dark, 0, y + height + .012, 0, w + .22, .13, d + .22);
    block(volume, snow ? plaster : ivory, 0, y + height + .11, 0, w + .34, .11, d + .34);
    for (let i = 0; i < bays; i++) {
      const cx = w * ((i + .5) / bays - .5);
      const span = w / bays - .67;
      panes(volume, cx, y + height * .51, d / 2 + .022, span, height * .7, 2);
      block(volume, plaster, cx, y + height * .15, d / 2 + .1, span + .19, .094, .25);
    }
    for (const s of side) {
      const flank = at(x + s * (w / 2 + .026), z - d / 2, s * turn);
      panes(flank, 0, y + height * .51, 0, d * .64, height * .67, 3);
    }
  }
  function awningBuilding() {
    if (id === 'kiosk') {
      // A freestanding pavilion on a park path, including service sides and a
      // projecting metal canopy rather than the typical house extension.
      for (const s of side) {
        const flank = at(2.15 * s, -1.43, s * turn);
        fins(flank, 0, 1.51, .035, 1.68, 3.01, 16, oak);
        block(flank, trim, 0, 1.62, .13, 1.39, .8, .086);
        for (let i = 0; i < 4; i++) block(flank, ivory, -.08, 1.83 - i * .134, .185, .9 - i * .082, .027, .022);
      }
      block(root, bronze, 0, 3.34, -1.21, 4.56, .08, 2.78);
      skylight(0, 3.38, -1.32, 2.38, .81);
      const signboard = at(2.8, 1.11, -.33);
      for (const s of side) block(signboard, oak, 0, .51, s * .15, .62, 1.06, .045).rotation.x = -s * .28;
      block(signboard, trim, 0, .56, .17, .53, .79, .04).rotation.x = -.28;
      for (let i = 0; i < 5; i++) block(signboard, ivory, 0, .75 - i * .1, .144 + i * .029, .31, .021, .019);
      border(-2.64, -.66, 2.34, turn);
      return;
    }
    block(root, masonry, 0, 1.593, -3.476, 14, 3.205, 5.8);
    block(root, snow ? plaster : ivory, 0, 3.25, -3.58, 14.12, .17, 5.68);
    for (const s of side) {
      const flank = at(s * 7.021, -3.45, s * turn);
      panes(flank, 0, 1.57, 0, 4.47, 2.35, 4);
    }
    if (id === 'balcony') {
      // Recessed penthouse behind the south-facing apartment.
      overstorey(-1.85, 3.335, -2.09, 8.17, 3.83, 2.71, 3, plaster);
      fins(root, 2.76, 3.99, -2.42, 1.1, 1.31, 10);
      skylight(4.76, 3.335, -3.92, 2.94, 1.5);
      block(root, dark, -1.85, 5.94, -1.82, 8.55, .128, .72);
      for (const s of side) {
        block(root, masonry, s * 6.78, 1.55, .56, .45, 3.1, 1.6);
        block(root, dark, s * 6.78, 3.126, .56, .55, .119, 1.69);
      }
    } else if (timber) {
      const home = id === 'window';
      gable(0, 3.335, -3.12, 14.1, 6.41, home ? 1.93 : 2.64);
      for (const s of side) {
        if (home) {
          block(root, trim, s * 1.784, 1.62, -.138, .422, 1.84, .064);
          for (let i = 0; i < 16; i++) block(root, oak, s * 1.784, .83 + .106 * i, -.075, .38, .069, .089).rotation.x = -.24;
        } else {
          block(root, masonry, s * 2.64, 1.594, -.119, .3, 3.18, .25);
          block(root, oak, s * 4.13, 1.55, .63, .166, 3.1, .18);
          block(root, oak, s * 4.13, 3.09, .28, .166, .19, 1.25);
          block(root, oak, s * 4.13, 2.75, .364, .132, .115, .815).rotation.x = .76;
        }
      }
      if (home) border(0, .108, 3.28, 0, .39);
    } else if (id === 'boutique' || (id === 'cafe' && kind === 'cassette')) {
      const boutique = id === 'boutique';
      overstorey(0, 3.335, -.43, 13.96, 5.9, 2.86, boutique ? 5 : 4, boutique ? ivory : masonry);
      const edge = boutique ? bronze : trim;
      for (const level of [3.41, 6.03]) block(root, edge, 0, level, -.137, 14.24, .095, .69);
      for (const s of side) {
        block(root, masonry, s * 3.21, 1.58, -.049, .39, 3.14, .26);
        block(root, edge, s * 3.21, .18, 0, .62, .36, .36);
        block(root, edge, s * 3.21, 3.012, 0, .57, .21, .35);
      }
      if (boutique) {
        for (const s of side) {
          const display = at(s * 2.37, .029);
          block(display, bronze, 0, .39, 0, .61, .78, .47);
          block(display, plaster, 0, .79, 0, .68, .051, .52);
          oval(display, trim, 0, 1.064, 0, .22, .32, .21);
          round(display, bronze, 0, 1.36, 0, .11, .16);
        }
      } else {
        block(root, dark, 0, 4.57, -.042, 13.82, .065, .07);
        for (let i = -37; i <= 37; i++) block(root, dark, i * .185, 4.13, -.045, .025, .9, .025);
      }
    } else if (id === 'cafe') {
      // Workshop converted into a café: clerestory, projecting wood soffit.
      overstorey(0, 3.335, -.79, 13.4, 5.2, 1.21, 3, trim);
      for (let i = -20; i <= 20; i++) block(root, oak, .337 * i, 3.412, -.372, .104, .161, 1.19);
      for (const x of [-5.35, 5.35]) border(x, .39, 2.24);
    } else if (id === 'garden') {
      overstorey(2.47, 3.335, -.97, 8.3, 5.14, 2.56, 3, plaster);
      fins(root, -2.46, 4.59, -1.28, 1.6, 2.51, 14);
      block(root, dark, -2.45, 5.846, -2.17, 1.73, .135, 2.16);
      skylight(-4.73, 3.335, -2.78, 2.44, 2.13);
    } else {
      // Pool house: deep white eaves and louvred rooftop sunshade.
      for (let i = 0; i < 24; i++) block(root, ivory, -5.75 + i * .5, 3.57, -2.89, .19, .32, 4.8).rotation.z = .48;
      for (const z of [-.87, -4.91]) block(root, dark, 0, 3.39, z, 12, .11, .15);
      for (const s of side) fins(root, 4.25 * s, 1.52, -.017, .75, 3.04, 6, plaster);
    }
  }

  function loggiaAndPorches() {
    const loggia = id === 'loggia';
    const cafe = id === 'cafe';
    const w = loggia ? 12 : 14;
    const z = loggia ? 1.5 : cafe ? 1.23 : -.66;
    const left = (w - 7.22) / 2;
    const finish = cafe ? masonry : loggia ? plaster : oak;
    block(root, masonry, 0, 1.54, (back - 2) / 2, w, 3.1, -back - 2.34);
    if (loggia) panes(root, 0, 1.32, -2.137, 5.94, 2.51, 5);
    block(root, finish, 0, 2.98, -.304, 7.22, .39, 3.55);
    for (const s of side) {
      const x = s * (3.61 + left / 2);
      block(root, finish, x, 1.54, (z - 2.2) / 2, left, 3.1, z + 2.2);
      panes(root, x, 1.54, z + .023, left - .46, 2.39, 2);
      if (!loggia) border(x, z + .47, left - .35);
      if (cafe) block(root, dark, x, 2.98, z + .22, left, .186, .94);
    }
    block(root, plaster, 0, 3.127, (z + back + .14) / 2, w + .17, .09, z - back - .14);
    if (loggia) {
      overstorey(0, 3.17, .52, 12.02, 7.49, 2.68, 4, masonry);
      block(root, plaster, 0, 3.203, 1.126, 12.3, .169, 1.49);
      for (const s of side) {
        block(root, dark, s * 3.81, 4.38, .846, .185, 2.37, .83);
        fins(root, s * 5.71, 4.4, .667, .7, 2.49, 6);
      }
    } else if (cafe) {
      overstorey(0, 3.17, -.52, 13.57, 5.88, 2.62, 4, trim);
      for (let i = -10; i <= 10; i++) block(root, oak, .61 * i, 3.299, .62, .089, .159, 2.25);
      for (const x of [-2.8, 0, 2.8]) {
        round(root, dark, x, 2.34, -.27, .018, .61);
        round(root, bronze, x, 2.044, -.27, .196, .133);
        oval(root, lamp, x, 1.996, -.27, .126, .085, .126);
      }
    } else {
      gable(0, 3.174, -3.51, 14.25, 5.82, 1.99);
      for (const s of side) block(root, masonry, s * 3.71, 1.42, 1.31, .33, 2.84, .65);
      for (let i = -8; i <= 8; i++) block(root, trim, .409 * i, 3.229, .41, .106, .129, 2.78);
    }
  }
  function residenceWing() {
    // Continue behind the existing furnished room. Keep the passage from
    // the sliding door at z=.765 all the way out to the deck unobstructed.
    const face = integrated ? -1.968 : -2.063;
    const outside = face - 2.955;
    const extension = id === 'roof' ? 1.81 : 4;
    const x = outside - extension / 2;
    block(root, masonry, x, 1.541, 0, extension, 3.1, 5.77);
    block(root, plaster, x, 3.099, 0, extension + .08, .109, 5.92);
    for (const s of side) {
      const wall = at((face + outside - extension) / 2, 2.917 * s, s < 0 ? Math.PI : 0);
      panes(wall, 0, 1.48, 0, extension + 1.53, 2.34, 4);
      block(wall, trim, 0, .284, .038, extension + 1.66, .084, .125);
    }
    if (id === 'roof') {
      if (integrated) {
        overstorey(x + .48, 3.154, .27, 2.38, 2.65, 1.34, 1, plaster);
        fins(root, x + 1.69, 3.828, .15, .37, 1.299, 4);
      } else if (kind === 'tent') {
        for (let i = 0; i < 6; i++) block(root, glass, x + 1, 3.361, -2.12 + i * .835, 3.09, .124, .786).rotation.x = .282;
      } else {
        skylight(x + 1.37, 3.154, -1.14, 1.83, 2.58);
        for (let i = 0; i < 8; i++) block(root, trim, x + .51, 3.502, .65 + i * .233, 1.99, .684, .099);
      }
      // A wet bar against the side return, clear of the door and ZIP.
      block(root, dark, x + .67, .422, 3.341, 2.74, .841, .61);
      block(root, ivory, x + .67, .872, 3.341, 2.84, .064, .69);
      fins(root, x + .67, .414, 3.667, 2.63, .757, 24);
      for (let j = 0; j < 3; j++) round(root, bronze, x + j * .21, 1.017, 3.344, .075, .227);
    } else if (kind === 'tent') {
      gable(face - 3.49, 3.154, 0, 6.97, 5.9, 2.12);
    } else if (integrated) {
      skylight(x, 3.154, 0, 2.27, 4.1);
      for (const sz of side) fins(root, face - 1.67, 1.52, sz * 3.011, 1.83, 2.98, 14, trim);
    } else {
      overstorey(x - .13, 3.154, 2.17, 3.62, 4.85, 2.59, 1, plaster);
      block(root, dark, x + 1.91, 5.8, -.28, .69, .145, 5.05);
      border(-3.68, 3.29, 2.81);
    }
  }

  function neighbourhood() {
    // A continuous landscaped ground under the feature paving, plus true
    // 3D buildings/trees outside the maximum camera radius (15 metres).
    distant(root, turf, 0, street - .097, 0, 63, .194, 63);
    distant(root, masonry, 0, -.068, center, width, .111, depth);
    const offset = id === 'window' ? 1 : id === 'garden' ? 2 : id === 'pool' ? 3 : 0;
    for (let j = 0; j < 22; j++) {
      const angle = j * Math.PI / 11 + offset * .077;
      const r = 20.4 + random() * 3.7;
      // The two pool cabanas already occupy these plots.
      if (integrated && id === 'pool' && Math.cos(angle) < -.82) continue;
      if (lodge && Math.cos(angle) < -.37) continue;
      const plot = at(r * Math.sin(angle), r * Math.cos(angle), angle + Math.PI);
      if (j % 3 === offset % 3 || (urban && j % 2)) {
        const h = (urban ? 4.1 : 2.29) + random() * 1.65;
        const w = 4.55 + random() * 1.07;
        shade(plot, 0, 0, w * .92, 3.64, .51);
        distant(plot, j % 2 ? masonry : plaster, 0, h / 2 + street, 0, w, h, 3.6);
        const top = street + h;
        const roof = snow ? plaster : timber ? trim : dark;
        const floors = urban ? 2 : 1;
        const level = h / floors;
        // Overhanging eaves, staggered setbacks and raised sills give the
        // perimeter depth as the camera moves past the product.
        if (!urban && (timber || j % 2)) {
          const pitch = .35;
          const rise = Math.tan(pitch) * w / 2;
          const end = new PlaneGeometry(w, rise);
          end.attributes.position.setX(0, 0);
          end.attributes.uv.setX(0, .5);
          end.setIndex([2, 3, 0]);
          add(plot, end, masonry, 0, top + rise / 2, 1.8, false);
          for (const s of side) {
            distant(plot, roof, s * w / 4, top + rise / 2, 0,
              w / (2 * Math.cos(pitch)) + .33, .15, 4.18).rotation.z = -s * pitch;
          }
          distant(plot, masonry, -w * .31, top + .5, -.52, .45, 1.13, .58);
          distant(plot, dark, -w * .31, top + 1.08, -.52, .52, .074, .67);
        } else {
          distant(plot, roof, 0, top, 0, w + .39, .16, 4.12);
          distant(plot, ivory, 0, top + .091, 0, w + .42, .052, 4.15);
          if (urban && j % 3) {
            distant(plot, trim, w * .147, top + .59, -.29, w * .49, .96, 2.14);
            distant(plot, roof, w * .147, top + 1.1, -.29, w * .51, .103, 2.26);
          }
        }
        for (const sx of side) {
          const x = sx * w * .225;
          for (let k = 0; k < floors; k++) {
            const y = street + (k + .52) * level;
            distant(plot, dark, x, y, 1.826, w * .357, level * .64, .089);
            distant(plot, glass, x, y, 1.876, w * .33, level * .59, .024);
            distant(plot, dark, x + sx * .24, y, 1.9, .051, level * .6, .052);
            distant(plot, ivory, x, y - level * .32, 1.91, w * .38, .086, .28);
          }
        }
      } else {
        for (const sx of side) tree(plot, 1.22 * sx, random() * 3.24, 2.93 + random() * 2.64, street, timber);
      }
    }
    if (urban || id === 'parking' || id === 'kiosk') {
      road(0, front + 5.06, 0, 41);
      distant(root, masonry, 0, -.049, front + .59, 40.96, .12, 1.32);
      for (const s of side) {
        for (let j = 0; j < 4; j++) tree(root, s * (10 + j * 3.04), front + 11.28, 4.48 + random() * 1.2);
        if (id !== 'parking') {
          const kiosk = id === 'kiosk';
          border(s * (kiosk ? 2.37 : 4.4), front - .43, kiosk ? 1.17 : 4.36, 0, .32);
        }
      }
      if (id === 'kiosk') {
        for (const s of side) {
          distant(root, masonry, s * 10.5, -.055, 1.08, 14.9, .115, 3.48);
          tree(root, s * 6.51, -2.64, 4.5);
        }
      }
    } else {
      for (const s of side) {
        const x = id === 'pool' ? 8.3 : (awning || portal) ? 6.12 : 4.73;
        border(s * x, front - 1.97, 3.28, turn, .24);
      }
      const x = id === 'pool' ? -3.12 : id === 'garden' ? 1.01 : 0;
      for (let j = 0; j < 12; j++) {
        const cx = x + (id === 'window' ? 0 : Math.sin(j * .46) * .75);
        distant(root, snow ? plaster : masonry, cx, -.055, front + .448 + j * .86, 2.64, .1, .776);
      }
      if (id === 'garden') garden();
    }
  }

  function garden() {
    if (house) {
      // A planted perimeter and outdoor kitchen behind the seating. No high
      // obstacles in the camera's sweep or in the walk from the room.
      const kitchen = at(0, -3.03);
      block(kitchen, masonry, 0, .387, 0, 3.76, .775, .688);
      block(kitchen, dark, 0, .803, 0, 3.87, .075, .729);
      for (const x of [-1.455, -.733, 0, .733, 1.455]) {
        block(kitchen, oak, x, .392, .353, .698, .73, .052);
        block(kitchen, trim, x, .643, .38, .329, .022, .041);
      }
      for (const x of [-.455, -.325, -.195, -.065, .065, .195, .325, .455]) {
        block(kitchen, trim, x, .855, 0, .051, .039, .5);
      }
      for (const x of [-1.52, 1.47]) {
        round(kitchen, ivory, x, .933, 0, .133, .186);
        for (let j = -2; j <= 2; j++) {
          const herb = add(kitchen, blade, leaves[1], x + j * .025, 1.093, .034, false);
          herb.rotation.z = j * .374;
          herb.scale.y = .76;
        }
      }
      border(3.48, -3.015, 2.71, 0, .311);
      const wall = at(1.58, -4.47);
      distant(wall, masonry, 0, .196, 0, 11.86, .578, .239);
      for (let i = 0; i < 6; i++) distant(wall, trim, 0, .506 + i * .084, 0, 11.84, .067, .151);
      for (let j = -3; j <= 3; j++) distant(wall, dark, j * 1.96, .69, .084, .051, .557, .068);
      for (let j = 0; j < 5; j++) tree(root, -4.74 - j * .84, -5.82 - random() * 4.17, 4.54 + random() * 1.12);
    }
    const end = house ? -3.81 : 1.47;
    for (let i = 0; i < 9; i++) {
      const x = (house ? 6.39 : 7.99) + Math.sin(i * .53) * .45;
      cluster(root, x, .143, end + i * 1.14, .86, .32 + random() * .196, i * 2.4);
    }
    for (const s of side) {
      const bed = at(s * 5.54, 7.37, s * -.47);
      shade(bed, 0, 0, 4.6, 1.18, .64);
      distant(bed, soil, 0, .004, 0, 6.42, .12, .72);
      for (let i = 0; i < 19; i++) cluster(bed, i * .33 - 2.97, .304, 0, .52, .46 + .061 * Math.sin(i), i * 2.4);
    }
  }

  function carport() {
    for (const s of side) {
      block(root, ivory, s * 1.624, .001, 1.44, .092, .004, 7.75);
      block(root, dark, s * .84, .064, -2.39, .833, .128, .191);
      for (let j = -1; j <= 1; j++) block(root, ivory, s * .84 + j * .234, .129, -2.39, .108, .008, .18);
      border(s * 3.73, .49, 7.72, turn, .219);
    }
    if (lodge) {
      // Mountain lodge forecourt, rather than the urban charging bay.
      overstorey(-8.56, street, -16.69, 12.23, 5.76, 3.83, 4, masonry);
      gable(-8.56, 3.9, -19.57, 12.39, 5.85, 3.41);
      for (let i = 0; i < 19; i++) {
        const x = i * 1.84 - 18;
        if (x > -14 && x < -4) continue;
        tree(root, x, -16.84 - random() * 3.25, 4.56 + random() * 3.45, street, true);
      }
      for (let i = 0; i < 27; i++) {
        cluster(root, i * .64 - 8.4, .142, -3.32 - random() * .19, .67, .41 + random() * .46, i * 2.4);
      }
      for (let i = 0; i < 7; i++) block(root, ivory, 0, .004, 5.371 + i * .41, 3.24, .007, .219);
      for (const s of side) {
        round(root, dark, s * 2.49, .338, 3.869, .094, .676);
        round(root, lamp, s * 2.49, .681, 3.869, .095, .079);
      }
    } else {
      const post = at(-2.47, -.47);
      block(post, dark, 0, .647, 0, .382, 1.294, .267, .043);
      block(post, plaster, 0, .911, .023, .414, .741, .247, .047);
      block(post, glass, 0, 1.074, .154, .284, .239, .036);
      block(post, leaves[2], 0, .89, .154, .271, .028, .036);
      for (let i = 0; i < 15; i++) {
        const theta = i * Math.PI / 11;
        oval(post, dark, .169 * Math.sin(theta), .563 + Math.cos(theta) * .22, .167, .025, .046, .024);
      }
    }
  }

  function poolDeck() {
    for (let i = 0; i < 3; i++) {
      const lounger = at(awning ? -3.32 - 1.14 * i : -1.83 + 1.25 * i, awning ? 3.46 : 5.56, awning ? .36 : -.31);
      for (const sx of side) {
        for (const sz of side) block(lounger, trim, sx * .3, .126, sz * .77, .066, .249, .07);
      }
      block(lounger, oak, 0, .259, 0, .79, .1, 2, .028);
      block(lounger, upholstery, 0, .356, .39, .741, .107, 1.194, .044);
      block(lounger, upholstery, 0, .537, -.53, .745, .111, .787, .042).rotation.x = .514;
      block(lounger, accent, 0, .416, .443, .762, .023, .421);
      round(lounger, ivory, 0, .509, .538, .088, .625).rotation.z = turn;
    }
    for (const z of [3.41, 4.04]) {
      for (const x of [6.459, 6.911]) round(root, dark, x, .277, z, .031, .554);
      block(root, dark, 6.685, .549, z, .47, .063, .058, .026);
    }
    if (!awning) {
      for (const s of side) {
        // The forward eave projects 3.35 m: even its inner corner must
        // clear the entire 15 m orbit when looking back over the pool.
        const cabin = at(s * 5.16, -19.04);
        block(cabin, ivory, 0, 1.54, 0, 8.67, 3.19, 3.32);
        panes(cabin, 0, 1.53, 1.682, 7.78, 2.67, 7);
        block(cabin, oak, 0, 3.19, .61, 9.17, .27, 5.47);
      }
    }
  }

  if (rooftop) {
    podium();
    cityBlock();
  } else neighbourhood();
  if (awning) awningBuilding();
  if (portal) loggiaAndPorches();
  if (house) residenceWing();
  if (id === 'parking') carport();
  if (id === 'pool') poolDeck();
}
