import { buildSurroundings, footprint } from './viewer-architecture.js?v=vista-20261212';
import { installLightPool } from './viewer-lights.js?v=terrace-20261212';
import { addGuests } from './viewer-people.js?v=vista-20261212';
import {
  CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, RoundedBoxGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from './assets/vendor/three-awning-0.183.2.min.js';

const glazedOpenings = ['loggia', 'veranda', 'cafe'];
const isGlazing = kind => kind === 'sliding' || kind === 'folding' || kind === 'guillotine';
const locations = {
  sliding: glazedOpenings,
  // The projecting stack needs a terrace beyond the sill. A loggia
  // ends at the facade and is only suitable here for in-plane travel.
  folding: ['veranda', 'cafe'],
  guillotine: glazedOpenings,
  panorama: ['roof', 'garden', 'pool'],
  kitchen: ['pergola', 'veranda', 'pool'],
  cassette: ['balcony', 'garden', 'cafe'],
  open: ['veranda', 'cafe', 'pool'],
  window: ['window', 'boutique', 'kiosk'],
  standalone: ['loggia', 'veranda', 'cafe'],
  pergola: ['roof', 'garden', 'pool'],
  bioclimatic: ['roof', 'garden', 'parking'],
  tent: ['roof', 'garden', 'parking'],
};

const names = {
  studio: ['Студия', 'Студия', 'Studio'],
  balcony: ['Балкон', 'Балкон', 'Balcony'],
  garden: ['Двор дома', 'Үй ауласы', 'Backyard'],
  veranda: ['Веранда', 'Веранда', 'Veranda'],
  cafe: ['Летнее кафе', 'Жазғы кафе', 'Outdoor café'],
  pool: ['Бассейн', 'Бассейн', 'Poolside'],
  window: ['Окно дома', 'Үй терезесі', 'House window'],
  boutique: ['Витрина', 'Витрина', 'Shop window'],
  kiosk: ['Кофейня', 'Кофехана', 'Coffee kiosk'],
  roof: ['Крыша', 'Шатыр', 'Rooftop'],
  parking: ['Парковка', 'Тұрақ', 'Carport'],
  loggia: ['Лоджия', 'Лоджия', 'Loggia'],
};

const kitchenLocations = {
  pergola: ['В перголе', 'Перголада', 'In a pergola'],
  veranda: ['На веранде', 'Верандада', 'On a veranda'],
  pool: ['Бар у бассейна', 'Бассейн бары', 'Pool bar'],
};

// Native menu for touch / assistive technology and step buttons for quick comparisons.
export function locationPicker(stage, t, choose) {
  const panel = document.createElement('div');
  panel.className = 'viewer-locations';
  const previous = document.createElement('button');
  const next = document.createElement('button');
  const label = document.createElement('label');
  const caption = document.createElement('span');
  const select = document.createElement('select');
  select.dataset.viewerLocation = '';
  caption.textContent = t(['Локация', 'Орны', 'Location']);
  const conditions = document.createElement('label');
  conditions.className = 'viewer-conditions';
  const weather = document.createElement('select');
  weather.dataset.viewerWeather = '';
  const title = document.createElement('span');
  title.textContent = t(['Погода', 'Ауа райы', 'Weather']);
  const options = {
    day: ['День', 'Күндіз', 'Day'], night: ['Ночь', 'Түн', 'Night'],
    rain: ['Ливень', 'Нөсер', 'Heavy rain'], snow: ['Снег', 'Қар', 'Snow'],
  };
  const weatherIds = Object.keys(options);
  function setWeatherOptions(kind) {
    const isAwning = kind === 'cassette' || kind === 'open' || kind === 'window';
    const ids = kind === 'kitchen' ? ['day', 'night']
      : isAwning ? ['day', 'night', 'rain'] : weatherIds;
    if (weather.length === ids.length) return;
    const previous = weather.value;
    weather.replaceChildren(...ids.map(id => new Option(t(options[id]), id)));
    weather.value = ids.includes(previous) ? previous : 'day';
  }
  conditions.append(title, weather);
  function syncWeather() {
    conditions.hidden = select.value === 'studio';
    panel.classList.toggle('has-weather', !conditions.hidden);
  }
  function change() {
    syncWeather();
    choose(select.value);
  }
  weather.onchange = change;
  previous.type = next.type = 'button';
  previous.setAttribute('aria-label', t(['Предыдущая локация', 'Алдыңғы орын', 'Previous location']));
  next.setAttribute('aria-label', t(['Следующая локация', 'Келесі орын', 'Next location']));
  previous.onclick = () => step(-1);
  next.onclick = () => step(1);
  function step(delta) {
    select.selectedIndex = (select.selectedIndex + delta + select.length) % select.length;
    change();
  }
  select.onchange = change;
  label.append(caption, select);
  panel.append(previous, label, next, conditions);
  stage.append(panel);
  return {
    hide() { panel.hidden = true; },
    get id() { return select.value; },
    get first() { return select.options[1].value; },
    get weather() { return conditions.hidden ? 'day' : weather.value; },
    sync(kind) {
      setWeatherOptions(kind);
      const options = ['studio', ...locations[kind]];
      const selected = options.includes(select.value) ? select.value
        : select.value ? options[1] : 'studio';
      const choices = kind === 'kitchen' ? kitchenLocations : names;
      select.replaceChildren(...options.map(id => new Option(t(choices[id] || names[id]), id)));
      select.value = selected;
      syncWeather();
      return selected;
    },
  };
}

export function installedView(kind) {
  if (kind === 'window') return { center: [0, .405, .48], offset: [2.9, .985, 5.95], minAspect: 1.12 };
  if (kind === 'cassette' || kind === 'open') {
    return { center: [0, .27, 1.25], offset: [3.85, 1.59, 7.25], minAspect: 1.22 };
  }
  if (kind === 'standalone') return { center: [0, 1.23, 1.42], offset: [2.95, 1.35, 6.7], minAspect: 1.12 };
  return { center: [0, 1.35, 0], offset: [4.85, 2.06, 7.3], minAspect: 1.23 };
}

function texture(w, h, draw, rx = 1, ry = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 4;
  map.repeat.set(rx, ry);
  return map;
}

function wash(ctx, width, height, colors) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  colors.forEach(([position, color]) => gradient.addColorStop(position, color));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

// SRTM data courtesy of the U.S. Geological Survey (NASA/NGA), via Mapzen
// Terrain Tiles / Skadi, N42–43 E076–077: https://registry.opendata.aws/terrain-tiles/
// Derived rendering: project visible terrain from 43.2383 N, 76.9452 E + 26 m,
// bearings 103–257°, using gradient-based lighting and stylised snow/colour.
// Height and view angle are art-directed for the scene, not a surveyed view.
let alatau;
export function prepareBackdrop() {
  if (alatau) return;
  alatau = new Image();
  alatau.decoding = 'async';
  alatau.src = new URL('./assets/ile-alatau.webp', import.meta.url).href;
}

// Neighbouring locations often use the very same 4K sky. Keep one GPU
// texture per visible/cached horizon, released with its last environment.
const skies = new Map();
function acquireSky(city, weather, crest, invalidate) {
  prepareBackdrop();
  const key = [city, weather, crest].join('/');
  let sky = skies.get(key);
  if (!sky) {
    function paint(ctx, w, h) {
      let seed = 37945;
      const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      skyline(ctx, w, h, city, random, weather, crest);
    }
    const map = texture(4096, 1024, paint);
    function refresh() {
      const image = map.image;
      paint(image.getContext('2d'), image.width, image.height);
      map.needsUpdate = true;
      invalidate();
    }
    if (!alatau.complete) alatau.addEventListener('load', refresh, { once: true });
    sky = { map, refresh, users: 0 };
    skies.set(key, sky);
  }
  sky.users++;
  return {
    map: sky.map,
    release() {
      if (--sky.users) return;
      alatau.removeEventListener('load', sky.refresh);
      sky.map.dispose();
      skies.delete(key);
    },
  };
}

// A continuous panorama on a distant drum. Nearby features are true geometry.
function skyline(ctx, w, h, city, random, weather, crest) {
  wash(ctx, w, h, [[0, '#5393c5'], [.33, '#b0d4ec'], [.46, '#e3edf0'], [1, '#e0d5b8']]);
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#bacbd1', '#a1b6bb', '#819fa2'][layer];
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= w; i++) {
      const a = i / w * 2 * Math.PI;
      const ridge = Math.cos(7 * a + layer) * .025 + Math.cos(28 * a) * .008 + Math.cos(53 * a) * .005;
      ctx.lineTo(i, h * (.423 + layer * .034 + ridge + random() * .001));
    }
    ctx.lineTo(w, h);
    ctx.fill();
  }
  if (alatau.naturalWidth) {
    // Looking south, the higher eastern massif is on the left. The inside
    // of the cylinder reverses the horizontal UV direction.
    // Feather the ends of the measured sector into the surrounding foothills.
    // Otherwise a hard vertical edge is visible at oblique orbit angles.
    const ridges = document.createElement('canvas');
    ridges.width = Math.ceil(.406 * w);
    ridges.height = Math.ceil(.237 * h);
    const layer = ridges.getContext('2d');
    layer.drawImage(alatau, 0, 0, ridges.width, ridges.height);
    layer.globalCompositeOperation = 'destination-in';
    const fade = layer.createLinearGradient(0, 0, ridges.width, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(.07, '#fff');
    fade.addColorStop(.93, '#fff');
    fade.addColorStop(1, 'transparent');
    layer.fillStyle = fade;
    layer.fillRect(0, 0, ridges.width, ridges.height);
    ctx.save();
    ctx.translate(.745 * w, crest * h);
    ctx.scale(-1, 1);
    ctx.drawImage(ridges, 0, 0);
    ctx.restore();
  }
  if (city) {
    for (let i = 0; i < 140; i++) {
      const x = random() * w;
      const y = h * (.453 + random() * .157);
      const width = 12 + random() * 38;
      const tone = ['#a7b3ba', '#e0d9ca', '#c0cbce', '#c8c7bb'][i % 4];
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, width, h);
      ctx.fillStyle = '#576d7955';
      ctx.fillRect(x, y, width * .28, h);
      for (let j = y + 4; j < h * .72; j += 6) {
        ctx.fillStyle = random() < .15 ? '#fff8e88c' : '#455f6c55';
        ctx.fillRect(x + 1, j, width - 2, 3);
      }
    }
  } else {
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = ['#637966', '#91a17c', '#9da77b', '#536d5b'][i % 4];
      ctx.beginPath();
      ctx.arc(random() * w, h * (.53 + random() * .086), random() * .045 * h, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  // Diffuse the edges of the backdrop where the far foothills meet town.
  const haze = ctx.createLinearGradient(0, .34 * h, 0, .63 * h);
  haze.addColorStop(0, '#fffbef00');
  haze.addColorStop(.52, '#fffbef66');
  haze.addColorStop(1, '#d9e6ed00');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);
  if (weather === 'night') {
    ctx.fillStyle = '#061326cc';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1250; i++) {
      ctx.fillStyle = i % 4 ? '#fbf8e395' : '#fbf8e3cc';
      const size = .5 + random() * 1.8;
      ctx.fillRect(random() * w, random() * h * .34, size, size);
    }
  } else if (weather !== 'day') {
    ctx.fillStyle = weather === 'rain' ? '#40536680' : '#d8e2eca1';
    ctx.fillRect(0, 0, w, h);
  }
}

// Share the painted tile, with independent UV transforms per deck and
// sheltered area. Clone only the texture descriptor, not the 768px image.
const floorTiles = new Map();
function flooring(wood, rx, ry) {
  if (!floorTiles.has(wood)) {
    floorTiles.set(wood, texture(768, 768, (ctx, w, h) => surface(ctx, w, h, wood)));
  }
  const tile = floorTiles.get(wood).clone();
  tile.repeat.set(rx, ry);
  return tile;
}

function surface(ctx, w, h, wood) {
  let seed = 56847;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  ctx.fillStyle = wood ? '#b79473' : '#d4ccbe';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 13500; i++) {
    ctx.fillStyle = i % 2 ? '#3a30230e' : '#ffffff1c';
    ctx.fillRect(random() * w, random() * h, random() * 3, random() * (wood ? 58 : 4));
  }
  for (let i = 0; i < (wood ? 12 : 3); i++) {
    const step = w / (wood ? 12 : 3);
    ctx.fillStyle = '#54453566';
    ctx.fillRect(i * step, 0, wood ? 2 : 1.5, h);
    if (wood) {
      ctx.fillStyle = i % 2 ? '#6339180e' : '#f8dcb31e';
      ctx.fillRect(i * step, 0, step, h);
      // Fine, gently wandering fibres and staggered end joints. Match
      // the two ends of the tile so long terraces repeat without a seam.
      for (let j = 0; j < 34; j++) {
        const x = (i + .08 + .84 * random()) * step;
        ctx.strokeStyle = j % 3 ? '#592d120f' : '#ffecce31';
        ctx.beginPath();
        for (let row = 0; row <= 32; row++) {
          const t = Math.PI * row / 16;
          ctx.lineTo(x + Math.sin(t + i) * 2.25 + Math.sin(3 * t + x * .17), h * row / 32);
        }
        ctx.stroke();
      }
      ctx.fillStyle = '#4a2d1f45';
      ctx.fillRect(i * step, h * ((i * .382) % 1), step, 1.6);
    } else {
      ctx.fillRect(0, i * step, w, 1.5);
      ctx.fillStyle = '#fff7e7a0';
      ctx.fillRect(i * step + 1.5, 0, 1, h);
      ctx.fillRect(0, i * step + 1.5, w, 1);
    }
  }
}

// One batched set of camera-facing quads in world space. Clip precipitation
// at the actual moving canopy instead of laying a filter over the product.
function precipitation(root, weather, kind, random, house) {
  const snow = weather === 'snow';
  const count = snow ? 510 : 860;
  const narrow = kind === 'window';
  const awning = narrow || kind === 'open' || kind === 'cassette';
  const geometry = new PlaneGeometry(1, 1, 1, count * 2 - 1);
  const uv = geometry.attributes.uv;
  const positions = geometry.attributes.position;
  const indices = [];
  const drops = [];
  for (let i = 0; i < count; i++) {
    const j = 4 * i;
    indices.push(j, j + 2, j + 1, j + 2, j + 3, j + 1);
    uv.setXY(j, 0, 1); uv.setXY(j + 1, 1, 1); uv.setXY(j + 2, 0, 0); uv.setXY(j + 3, 1, 0);
    drops.push({ x: (random() - .5) * 11, z: (random() - .5) * 10 + (awning ? 2 : 0),
      y: 6 * random(), size: .6 + .7 * random() });
  }
  geometry.setIndex(indices);
  const map = texture(32, 32, ctx => {
    const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 16);
    g.addColorStop(0, '#fff'); g.addColorStop(.54, '#ffffffce'); g.addColorStop(1, '#ffffff00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  });
  const mat = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: 2,
    opacity: snow ? .86 : .52, color: snow ? '#ffffff' : '#cbebff' });
  mat.forceSinglePass = true;
  const particles = new Mesh(geometry, mat);
  particles.frustumCulled = false;
  particles.renderOrder = 3;
  root.add(particles);

  function covered(x, y, z, amount, screen) {
    if (kind === 'kitchen') return false;
    if (house && x < -2.04 && Math.abs(z) < 2.8 && y < 3.03) return true;
    if (awning) {
      if (z < 0) return true;
      const extent = narrow ? 1.62 * Math.sin(.04 + amount * 1.19) : 3.06 * amount;
      return Math.abs(x) < (narrow ? 1.68 : 2.4) && z < extent && y < 2.82 - z * (narrow ? .69 : .19);
    }
    if (kind === 'standalone') return z < 1.6 && y < 2.8;
    if (y > 2.65 || Math.abs(x) > 2 || Math.abs(z) > 1.64) return false;
    if (house && kind !== 'pergola' && x > 1.95 - .13 * (1 - screen)) return false;
    if (kind === 'tent') return z < 1.53 - amount * 2.44;
    if (kind === 'bioclimatic') return Math.abs(Math.sin(z * 19.54)) >= 1 - Math.cos(amount * Math.PI * .4);
    return z < 1.5 && z > -1.35;
  }

  return (time, camera, progress, screen) => {
    const r = camera.matrixWorld.elements;
    for (let i = 0; i < count; i++) {
      const d = drops[i];
      const x = d.x + (snow ? .16 * Math.sin(time * 1.4 + d.y) : 0);
      const y = 6 - (d.y + time * (snow ? .73 : 6.7) * d.size) % 6;
      const h = d.size * (snow ? .022 : .129);
      const w = covered(x, y, d.z, progress, screen) ? 0 : d.size * (snow ? .022 : .007);
      const wind = snow ? 0 : .019;
      for (let k = 0; k < 4; k++) {
        const sx = k % 2 ? w : -w;
        const sy = k < 2 ? 1 : -1;
        positions.setXYZ(i * 4 + k, x + sx * r[0] + wind * sy + (snow ? h * sy * r[4] : 0),
          y + sy * h * (snow ? r[5] : 1), d.z + sx * r[2] + (snow ? h * sy * r[6] : 0));
      }
    }
    positions.needsUpdate = true;
  };
}

// Scene transforms are affine. Bake the vertex attributes in one tight
// pass, with the inverse transpose for normals on non-uniformly scaled
// pieces. This loop also handles the large first batch before JIT warmup.
function bakeVertices(part, target, start) {
  const source = part.geometry.attributes;
  const positions = source.position.array, normals = source.normal.array;
  const out = target.position.array, directions = target.normal.array;
  const m = part.matrixWorld.elements;
  const n = part.normalMatrix.getNormalMatrix(part.matrixWorld).elements;
  target.uv.array.set(source.uv.array, start * 2);
  for (let i = 0, j = start * 3; i < positions.length; i += 3, j += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    out[j]     = m[0] * x + m[4] * y + m[8]  * z + m[12];
    out[j + 1] = m[1] * x + m[5] * y + m[9]  * z + m[13];
    out[j + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    const a = normals[i], b = normals[i + 1], c = normals[i + 2];
    const nx = n[0] * a + n[3] * b + n[6] * c;
    const ny = n[1] * a + n[4] * b + n[7] * c;
    const nz = n[2] * a + n[5] * b + n[8] * c;
    const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    directions[j] = nx * scale;
    directions[j + 1] = ny * scale;
    directions[j + 2] = nz * scale;
  }
}

// Static scenery is merged by material so a tree, for instance, costs only
// a handful of draws, rather than one draw per leaf. Use the bundled types.
export function batch(root) {
  const batches = new Map();
  root.updateMatrixWorld();
  root.traverse(part => {
    if (!part.isMesh || part.material.transparent) return;
    const key = part.material.id * 4 + Number(part.castShadow) * 2 + Number(part.receiveShadow);
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(part);
  });
  for (const parts of batches.values()) {
    if (parts.length === 1) continue;
    const count = parts.reduce((n, p) => n + p.geometry.attributes.position.count, 0);
    const result = new PlaneGeometry();
    // The bundled build exposes BufferAttribute through its typed subclasses.
    // Use the base class so the index buffer keeps its 16/32-bit type and
    // we don't copy the newly allocated arrays again in the constructor.
    const Attribute = Object.getPrototypeOf(result.index.constructor);
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      result.setAttribute(name, new Attribute(new Float32Array(count * size), size));
    }
    const size = parts.reduce((n, { geometry }) => n + (geometry.index?.count ?? geometry.attributes.position.count), 0);
    const IndexArray = count > 65535 ? Uint32Array : Uint16Array;
    const indices = new IndexArray(size);
    let cursor = 0;
    let start = 0;
    for (const part of parts) {
      // Transform straight into the final buffer. Cloning thousands of
      // identical grass and leaf geometries would stall the transition.
      const { geometry } = part;
      const { position } = geometry.attributes;
      bakeVertices(part, result.attributes, start);
      if (geometry.index) {
        const source = geometry.index.array;
        for (let i = 0; i < source.length; i++) indices[cursor++] = start + source[i];
      } else {
        for (let i = 0; i < position.count; i++) indices[cursor++] = start + i;
      }
      start += geometry.attributes.position.count;
      part.removeFromParent();
    }
    result.setIndex(new Attribute(indices, 1));
    const mesh = new Mesh(result, parts[0].material);
    mesh.castShadow = parts[0].castShadow;
    mesh.receiveShadow = parts[0].receiveShadow;
    root.add(mesh);
  }
}

export function makeLocation(kind, id, invalidate, weather, product) {
  const kitchen = kind === 'kitchen';
  const pavilion = kind === 'panorama';
  // The freestanding pergola uses a broad timber terrace as its site.
  const siteId = kitchen && id === 'pergola' ? 'veranda' : id;
  const night = weather === 'night';
  const rain = weather === 'rain';
  const snow = weather === 'snow';
  const group = new Group();
  const root = new Group();
  group.add(root);
  const windowUnit = kind === 'window';
  const awning = windowUnit || kind === 'cassette' || kind === 'open';
  const portal = kind === 'standalone' || isGlazing(kind);
  const rooftop = id === 'loggia' || id === 'roof' || id === 'balcony';
  const site = footprint(siteId, portal, awning);
  const city = ['balcony', 'roof', 'loggia', 'boutique', 'kiosk', 'cafe'].includes(id);
  const courtyard = !awning && !portal;
  const house = courtyard && !pavilion && !kitchen && (id === 'roof' || id === 'garden');
  const integrated = kind === 'pergola' || pavilion;
  const wood = ['balcony', 'roof', 'veranda', 'loggia'].includes(siteId);
  const floor = awning ? -1.45 : 0;
  const z0 = awning ? 1.4 : 0;
  let seed = 497;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const stone = (color, extra) => new MeshStandardMaterial({ color, roughness: .82, ...extra });
  const dark = stone('#384041', { roughness: .34, metalness: .45 });
  const bronze = stone('#ac7941', { roughness: .32, metalness: .48 });
  const grain = texture(128, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f8f6f1';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 640; i++) {
      ctx.fillStyle = i % 2 ? '#7a563613' : '#572e1a15';
      ctx.fillRect(random() * w, random() * h, random() * 2, 20 + random() * 170);
    }
  });
  const linen = texture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#54412f1d';
    for (let i = 0; i < w; i += 2) {
      ctx.fillRect(i, 0, 1, h);
      ctx.fillRect(0, i, w, 1);
    }
  }, 3, 3);
  const oak = stone('#a8754b', { map: grain });
  const soil = stone('#594536');
  const upholstery = stone('#fff4e0', { map: linen, bumpMap: linen, bumpScale: .0006 });
  const thread = stone('#af956f');
  const plaster = stone('#e7ded0');
  const ivory = stone('#e9deca');
  const accent = stone(id === 'pool' ? '#497e81' : id === 'roof' ? '#62726e' : '#a66d46', { map: linen });
  const trim = stone(id === 'kiosk' ? '#2f504c' : '#5e4c42');
  const glass = stone('#bdcfd4', {
    metalness: .39, roughness: .25, map: texture(512, 512, (ctx, w, h) => {
      wash(ctx, w, h, [[0, '#d3e6ec'], [.4, '#899ba0'], [.48, '#617478'], [1, '#253138']]);
      for (let i = 0; i < 88; i++) {
        ctx.fillStyle = i % 2 ? '#cddad40a' : '#1b293009';
        ctx.fillRect(random() * w, 0, random() * 8, h);
      }
    }),
  });
  const sky = acquireSky(city, weather, courtyard ? .354 : portal ? .327 : .317, invalidate);
  const canvas = new MeshBasicMaterial({ side: 1, map: sky.map });
  const groundMap = flooring(wood, site.width / 2.4, site.depth / 2.4);
  const ground = stone(rain ? '#7c878c' : id === 'parking' && !snow ? '#737c83' : '#ffffff', {
    map: snow ? null : groundMap, bumpMap: groundMap, bumpScale: .002,
    roughness: rain ? .53 : .81, metalness: rain ? .04 : 0,
  });
  if (night) glass.emissive.set('#735436');
  const cube = new RoundedBoxGeometry(1, 1, 1, 0, 0);
  const sphere = new SphereGeometry(1, 10, 6);
  const cylinder = new CylinderGeometry(1, 1, 1, 24);
  function add(parent, geometry, mat, x, y, z, shadow = true) {
    const mesh = new Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }
  const profiles = new Map();
  function block(parent, mat, x, y, z, w, h, d, radius = 0) {
    let geometry = cube;
    if (radius) {
      const key = [w, h, d, radius].join('/');
      if (!profiles.has(key)) profiles.set(key, new RoundedBoxGeometry(w, h, d, 1, radius));
      geometry = profiles.get(key);
    }
    const part = add(parent, geometry, mat, x, y, z);
    if (!radius) part.scale.set(w, h, d);
    return part;
  }
  function round(parent, mat, x, y, z, r, h) {
    const part = add(parent, cylinder, mat, x, y, z);
    part.scale.set(r, h, r);
    return part;
  }
  function at(x, z, angle = 0) {
    const node = new Group();
    root.add(node);
    node.position.set(x, 0, z);
    node.rotation.y = angle;
    return node;
  }

  // At maximum radius the top of the original 32 m sky cylinder was
  // visible. Extend only its outer rows, preserving the mountains' elevation.
  const dome = new CylinderGeometry(30, 30, 56, 80, 7, true);
  const { position, uv } = dome.attributes;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    if (Math.abs(y) === 20) position.setY(i, 16 * Math.sign(y));
    uv.setY(i, Math.max(.001, Math.min(.999, .5 + position.getY(i) / 32)));
  }
  add(root, dome, canvas, 0, 0, 0, false);
  const deck = add(root, new PlaneGeometry(site.width, site.depth), ground, 0, -.001, site.center, false);
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;

  // Contact occlusion keeps small feet, pots and low furniture grounded
  // even where their cast shadows fall inside the roof's shadow.
  const contactMap = texture(128, 128, (ctx, w, h) => {
    const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    shade.addColorStop(0, '#1e1108b0');
    shade.addColorStop(.6, '#3822154a');
    shade.addColorStop(1, '#533e2b00');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  });
  const contactMat = new MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false });
  function contact(parent, w, d, x = 0, z = 0) {
    const stamp = add(parent, new PlaneGeometry(w, d), contactMat, x, .0004, z, false);
    stamp.rotation.x = -Math.PI / 2;
  }
  if (courtyard && !kitchen) {
    const [x, z] = integrated ? [1.86, 1.35] : [1.95, 1.6];
    for (const sx of [-x, x]) for (const sz of [-z, z]) contact(root, .57, .53, sx, sz);
  }
  const leaves = ['#486142', '#658052', '#94a16a'].map(color => stone(color, { side: 2 }));
  const blade = new PlaneGeometry(.065, .31, 1, 5);
  const points = blade.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const t = Math.floor(i / 2) / 5;
    points.setX(i, points.getX(i) * Math.sin(t * Math.PI));
    points.setZ(i, Math.sin(t * Math.PI) * .029);
  }
  blade.computeVertexNormals();
  function olive(x, z, size = 1) {
    const tree = at(x, z);
    tree.scale.setScalar(size);
    add(tree, new CylinderGeometry(.28, .21, .53, 32), plaster, 0, .265, 0);
    contact(tree, .85, .84);
    round(tree, soil, 0, .526, 0, .26, .013);
    round(tree, ivory, 0, .512, 0, .286, .023);
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4;
      const pebble = add(tree, sphere, i % 2 ? ivory : thread, Math.sin(angle) * .16, .54, Math.cos(angle) * .16);
      pebble.scale.set(.055, .021, .038);
    }
    round(tree, oak, 0, 1, 0, .028, 1);
    for (let b = 0; b < 7; b++) {
      const a = b * 2.4;
      const y = 1.1 + random() * .45;
      const branch = round(tree, oak, Math.sin(a) * .14, y, Math.cos(a) * .14, .013, .58);
      branch.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(Math.sin(a) * .56, .83, Math.cos(a) * .56).normalize());
      for (let i = 0; i < 32; i++) {
        const leaf = add(tree, blade, leaves[i % 3],
          Math.sin(a) * .29 + (random() - .5) * .5, y + random() * .5, Math.cos(a) * .29 + (random() - .5) * .5);
        leaf.rotation.set(random() * 3, random() * 6, random() * 3);
      }
    }
  }

  function bench(x, z, w, angle = 0) {
    const seat = at(x, z, angle);
    contact(seat, w * 1.45, 1.39);
    block(seat, oak, 0, .2, 0, w, .115, .83, .025);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) block(seat, dark, sx * (w / 2 - .12), .08, sz * .32, .052, .16, .052);
      block(seat, oak, sx * (w / 2 - .034), .41, 0, .068, .4, .82, .018);
      block(seat, upholstery, sx * (w / 4 - .02), .345, .045, w / 2 - .09, .18, .74, .06);
      block(seat, upholstery, sx * (w / 4 - .02), .63, -.29, w / 2 - .09, .57, .2, .075).rotation.x = -.16;
      block(seat, thread, sx * (w / 4 - .02), .375, .414, w / 2 - .21, .005, .006);
      for (let j = 0; j < 6; j++) {
        block(seat, oak, sx * (w / 2 - .034), .418, j * .125 - .315, .079, .373, .092, .009);
      }
      if (w < 1.23) continue;
      const pillow = block(seat, accent, sx * (w / 2 - .35), .615, -.052, .4, .41, .16, .07);
      pillow.rotation.set(-.23, .08 * sx, .23 * sx);
    }
  }

  function table(x, z, cafe = false) {
    const unit = at(x, z);
    contact(unit, .96, .96);
    const height = cafe ? .72 : .35;
    const low = id === 'garden' || id === 'veranda' || (id === 'roof' && kind === 'tent');
    const square = cafe && (kind === 'open' || portal);
    if (low || square) {
      const w = low ? 1.22 : .78;
      const d = low ? .63 : .71;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        block(unit, dark, sx * (w / 2 - .08), height / 2, sz * (d / 2 - .08), .041, height, .041);
      }
      block(unit, square ? plaster : oak, 0, height, 0, w, .052, d, .018);
      if (low) {
        for (let j = -2; j <= 2; j++) block(unit, oak, 0, .137, j * .103, w - .141, .025, .079);
      }
    } else {
      round(unit, dark, 0, .018, 0, .23, .036);
      round(unit, cafe ? dark : oak, 0, height / 2, 0, cafe ? .036 : .24, height);
      round(unit, cafe ? oak : plaster, 0, height, 0, cafe ? .43 : .49, .052);
    }
    if (cafe || id === 'garden') {
      round(unit, trim, 0, height + .102, -.156, .055, .157);
      for (let i = -2; i <= 2; i++) {
        const sprig = add(unit, blade, leaves[(i + 2) % 3], i * .02, height + .209, -.156, false);
        sprig.rotation.z = .391 * i;
        sprig.scale.y = .547;
      }
    }
    for (const side of [-1, 1]) {
      round(unit, ivory, side * .19, height + .038, 0, .087, .014);
      round(unit, ivory, side * .19, height + .085, 0, .05, .087);
      round(unit, ivory, side * .19, height + .128, 0, .052, .008);
      round(unit, soil, side * .19, height + .133, 0, .042, .002);
      if (!cafe) continue;
      const chair = at(x + side * .71, z, side * -.26);
      contact(chair, .83, .8);
      for (const dx of [-.18, .18]) {
        for (const dz of [-.18, .18]) round(chair, dark, dx, .22, dz, .018, .44);
      }
      block(chair, square ? accent : oak, 0, .45, 0, .45, .048, .45, .02);
      block(chair, square ? trim : oak, side * .205, .645, 0, .044, .38, .44, .02).rotation.z = -side * .13;
    }
  }

  function glazing(width, height, sill, z, panes) {
    block(root, glass, 0, sill + height / 2, z, width, height, .035);
    for (let i = 0; i <= panes; i++) {
      block(root, dark, width * (i / panes - .5), sill + height / 2, z + .045, .058, height, .08);
    }
    for (const y of [sill, sill + height]) block(root, dark, 0, y, z + .044, width + .058, .062, .082);
  }

  function facade() {
    const kiosk = id === 'kiosk';
    const shop = id === 'boutique';
    const width = kiosk ? 4.3 : 14;
    const sill = kiosk ? 1.05 : shop ? .16 : windowUnit ? .74 : .04;
    const opening = windowUnit ? 2.94 : 4.27;
    const height = kiosk ? 3.12 : 3.24;
    const finish = kiosk ? trim : id === 'cafe' ? stone(kind === 'cassette' ? '#bb8061' : '#47746c') : plaster;
    // Local ground is 1.45 below the awning origin. The mounting plates
    // terminate flush with this wall; the articulated arms stay in front.
    block(root, finish, 0, height / 2, -.405, width, height, .345);
    glazing(opening, 2.49 - sill, sill, -.207, kiosk ? 2 : windowUnit ? 3 : 4);
    block(root, shop ? bronze : dark, 0, sill - .014, -.13, opening + .25, .084, kiosk ? .69 : .22);
    if (windowUnit) {
      for (const sign of [-1, 1]) block(root, dark, sign * 1.565, 1.1, -.174, .1, .17, .117);
    }
    for (const sign of [-1, 1]) {
      const x = sign * (windowUnit ? 1.98 : 2.9);
      if (!kiosk) {
        for (let i = 0; i < 12; i++) {
          block(root, shop ? bronze : oak, x + sign * i * .092, 1.61, -.183, .06, 3.22, .096);
        }
        glazingSide(sign * (windowUnit ? 4.5 : 5.55));
      }
      if (kiosk || shop) block(root, bronze, x, 1.53, -.188, .067, 3.06, .11);
    }
    if (kiosk) {
      block(root, trim, 0, 1.59, -1.465, width, 3.18, 1.78);
      block(root, trim, 0, 3.12, -.4, width, .11, .335);
      block(root, trim, 0, 3.25, -1.65, width + .12, .17, 1.82);
      block(root, plaster, 0, .38, -4, 18, .76, .3);
      for (const x of [-4.7, -3.2, 3.2, 4.7]) olive(x, -3.5, 1.21);
    }
    block(root, kiosk ? trim : plaster, 0, 3.25, -.33, width + .12, .17, .82);
    block(root, kiosk || shop ? bronze : dark, 0, 3.16, .034, width + .1, .027, .094);
    if (kiosk) {
      for (let i = -15; i <= 15; i++) block(root, oak, i * .097, .495, -.196, .076, .99, .08);
      for (let i = 0; i < 3; i++) round(root, ivory, .66 + i * .18, 1.145, .019, .053, .12);
    }
    function glazingSide(x) {
      block(root, glass, x, 1.32, -.21, 2, 2.59, .04);
      for (const dx of [-1, 0, 1]) block(root, dark, x + dx, 1.32, -.157, .065, 2.59, .073);
    }
  }

  function zipOpening() {
    const finish = id === 'loggia' ? plaster : id === 'cafe' ? trim : oak;
    for (const sign of [-1, 1]) {
      block(root, finish, sign * 1.945, 1.254, 1.43, .31, 2.508, .34);
      block(root, dark, sign * 2.12, 1.25, 1.43, .04, 2.5, .3);
      for (let i = 0; i < 14; i++) {
        block(root, finish, sign * (2.22 + .095 * i), 1.254, 1.43, .052, 2.508, .15);
      }
    }
    block(root, finish, 0, 2.648, 1.43, 7.22, .28, .42);
    block(root, dark, 0, 2.807, 1.43, 7.24, .038, .46);
    block(root, finish, 0, 2.739, -.47, 7.21, .095, 3.36);
    if (id !== 'loggia') {
      block(root, plaster, 0, 1.55, -2.13, 7.5, 3.1, .26);
      glazing(5.76, 2.43, .035, -1.96, 5);
    }
  }

  let ripples;
  // The actual opening faces +X. The sliding leaf parks behind its
  // neighbouring fixed glass pane, leaving a clear route onto the deck.
  function residence() {
    const face = integrated ? -1.968 : -2.063;
    const wall = at(face, 0, Math.PI / 2);
    const tint = stone(id === 'roof' ? '#ccc3b1' : '#e8d9bf');
    const interior = stone('#bb8d67', { emissive: night ? '#895a30' : '#26170d' });
    const glow = new MeshBasicMaterial({ color: night ? '#ffe1a9' : '#f9f1dc' });
    const edge = id === 'roof' ? dark : oak;
    // Local X maps to -Z. The doorway spans local X -1.344 to -.246.
    block(wall, tint, -2.128, 1.51, -.13, 1.49, 3.02, .26);
    block(wall, tint, 2.366, 1.51, -.13, 1.02, 3.02, .26);
    block(wall, tint, .226, 2.735, -.13, 3.265, .57, .26);
    block(wall, edge, 0, 3.052, -1.39, 5.91, .1, 2.96);
    block(wall, stone('#383b39'), 0, 3.125, -1.39, 5.94, .058, 3);
    for (const x of [-2.755, 2.765]) block(wall, tint, x, 1.51, -1.56, .2, 3.02, 2.78);
    for (let i = 0; i < 11; i++) {
      block(wall, oak, -2.78 + i * .123, 1.497, .02, .071, 2.974, .048);
    }
    for (const x of [-1.379, -.209, .807, 1.828]) block(wall, dark, x, 1.22, -.049, .069, 2.44, .106);
    block(wall, glass, .812, 1.195, -.104, 2.044, 2.386, .036);
    for (const y of [.02, 2.414]) block(wall, dark, .225, y, -.049, 3.26, .052, .119);
    block(wall, bronze, -.148, 1.081, .021, .024, .402, .049, .007);
    for (const x of [-1.565, 1.604]) {
      // Small stand-off connectors span the gap between post and structure.
      block(wall, dark, x * (integrated ? .847 : 1), 2.482, .021, .104, .11, .044);
    }
    // A recessed, furnished entrance, not a painted door texture.
    block(wall, interior, 0, 1.484, -2.882, 5.53, 2.968, .16);
    block(wall, oak, 0, .003, -1.435, 5.45, .015, 2.79);
    block(wall, trim, -1.092, .481, -2.477, 1.739, .894, .437);
    block(wall, plaster, -1.092, .952, -2.47, 1.783, .057, .483);
    block(wall, dark, -1.05, 1.77, -2.772, 1.29, .9, .087);
    block(wall, ivory, -1.05, 1.77, -2.711, 1.159, .783, .044);
    block(wall, accent, -.985, 1.744, -2.68, .492, .5, .036).rotation.z = -.44;
    round(wall, glow, -.8, 2.947, -1.19, .251, .067);
    for (const x of [-2.121, 2.37]) {
      block(wall, dark, x, 1.921, .078, .148, .46, .118, .012);
      block(wall, glow, x, 1.921, .14, .106, .35, .03);
    }
  }

  function pool() {
    const waves = texture(256, 256, (ctx, w, h) => {
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const v = y / h * Math.PI * 2;
        for (let x = 0; x < w; x++) {
          const u = x / w * Math.PI * 2;
          const a = Math.sin(4 * u + 2 * v + 1.6 * Math.sin(3 * v - u));
          const b = Math.cos(5 * v - u + 1.7 * Math.cos(3 * u + v));
          const ripple = .5 + .25 * (a + b);
          const glint = 1 / (1 + 42 * (a - b) ** 2);
          const n = 4 * (y * w + x);
          image.data[n] = 48 + ripple * 27 + glint * 68;
          image.data[n + 1] = 147 + ripple * 31 + glint * 43;
          image.data[n + 2] = 158 + ripple * 34 + glint * 39;
          image.data[n + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    }, 2, 5);
    const surface = waves.clone();
    surface.repeat.set(3.17, 8.65);
    const water = stone('#e0f5ff', {
      roughness: rain ? .31 : .16, metalness: .18, envMapIntensity: 1.5,
      map: waves, bumpMap: surface, bumpScale: .011,
    });
    ripples = time => {
      waves.offset.set(time * .018, .025 * Math.sin(time * .89));
      surface.offset.set(-time * .032, time * .023);
    };
    const basin = at(4.56, awning ? 5.71 : 2.49);
    block(basin, plaster, 0, .014, 0, 4.47, .03, 11.42);
    const plane = add(basin, new PlaneGeometry(4.03, 11), water, 0, .032, 0, false);
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    for (const sx of [-1, 1]) block(basin, plaster, sx * 2.121, .04, 0, .21, .03, 11.42);
  }

  function car() {
    const unit = at(0, -.12, kind === 'tent' ? .069 : -.085);
    const paint = stone(kind === 'tent' ? '#496461' : '#aebac2', { roughness: .26, metalness: .43 });
    const windshield = stone('#394d5b', { roughness: .17, metalness: .38 });
    const rubber = stone('#25282a');
    const lamp = stone('#fffae4', { emissive: '#88765e' });
    // Loft the body through cross sections, tapering both overhangs and
    // sweeping the windshield into the roof instead of stacking box meshes.
    function loft(material, sections) {
      const ring = [
        [-1, .04], [-1, .54], [-.985, .76], [-.93, .91], [-.8, .98],
        [-.5, 1], [0, 1.01], [.5, 1], [.8, .98], [.93, .91], [.985, .76],
        [1, .54], [1, .04], [.9, 0], [-.9, 0], [-1, .04],
      ];
      const geometry = new PlaneGeometry(1, 1, ring.length - 1, sections.length - 1);
      sections.forEach(([z, w, y, top, inset = 0], row) => {
        ring.forEach(([x, h], col) => geometry.attributes.position.setXYZ(
          row * ring.length + col, x * (w - h * inset), y + h * (top - y), z,
        ));
      });
      geometry.computeVertexNormals();
      add(unit, geometry, material, 0, 0, 0);
    }
    contact(unit, 3.1, 5.6);
    loft(paint, [
      [-2.04, .02, .582, .585], [-2.015, .72, .3, .8], [-1.94, .84, .255, .91],
      [-1.73, .913, .225, .99], [-1.35, .936, .22, 1.012], [-.55, .931, .215, 1.009],
      [.31, .93, .215, .969], [1.23, .935, .209, .897], [1.65, .91, .22, .828],
      [1.88, .824, .255, .738], [1.975, .719, .29, .64], [1.981, .013, .48, .49],
    ]);
    loft(windshield, [
      [-1.72, .763, .88, .94], [-1.43, .855, .89, 1.24, .14], [-1.02, .853, .89, 1.399, .147],
      [-.66, .854, .89, 1.457, .154], [-.24, .85, .88, 1.468, .155],
      [.15, .846, .86, 1.406, .146], [.78, .825, .82, 1.048, .046], [1.05, .795, .82, .89],
    ]);
    loft(paint, [
      [-1.41, .644, 1.236, 1.26], [-1.04, .686, 1.345, 1.421], [-.65, .684, 1.416, 1.487],
      [-.24, .675, 1.427, 1.493], [.166, .635, 1.39, 1.422],
    ]);
    block(unit, rubber, 0, .43, 1.976, 1.48, .192, .035, .017);
    block(unit, dark, 0, .284, 1.955, 1.48, .053, .065, .022);
    for (let i = -3; i <= 3; i++) block(unit, dark, 0, .427 + i * .023, 1.996, 1.4, .009, .012);
    for (const side of [-1, 1]) {
      const pillar = block(unit, dark, side * .778, 1.165, -.282, .038, .542, .087, .01);
      pillar.rotation.z = side * .268;
      const headlight = block(unit, lamp, side * .592, .659, 1.925, .417, .05, .068, .018);
      headlight.rotation.y = side * .218;
      block(unit, dark, side * .693, .608, 1.913, .204, .048, .059, .018).rotation.y = side * .26;
      block(unit, paint, side * .94, 1.013, .591, .209, .089, .155, .042);
      block(unit, rubber, side * .93, .243, 0, .023, .052, 1.83, .009);
      for (const z of [-.89, .09]) block(unit, dark, side * .922, .762, z, .013, .021, .149, .006);
      for (const z of [-1.234, 1.234]) {
        round(unit, rubber, side * .871, .34, z, .34, .195).rotation.z = Math.PI / 2;
        round(unit, paint, side * .97, .34, z, .224, .019).rotation.z = Math.PI / 2;
        round(unit, dark, side * .984, .34, z, .171, .014).rotation.z = Math.PI / 2;
        for (let i = 0; i < 5; i++) {
          block(unit, paint, side * .992, .34, z, .014, .035, .36).rotation.x = i * Math.PI / 5;
        }
      }
    }
    for (const sign of [-1, 1]) block(root, ivory, sign * 1.49, .002, 0, .064, .006, 5);
  }

  function cityscape() {
    // The terrace ends at the balustrade. Real tower volumes create parallax,
    // with a lower plinth to close the view from steep camera angles.
    const street = add(root, new PlaneGeometry(65, 65), stone('#879399'), 0, -9.8, 0, false);
    street.rotation.x = -Math.PI / 2;
    const towers = ['#b5c9d3', '#d9d2c6', '#c2cdd1'].map((color, style) => {
      const facade = texture(256, 512, (ctx, w, h) => {
        wash(ctx, w, h, [[0, '#f6fafb'], [.55, '#bdcbd4'], [1, '#91a2ad']]);
        const pitch = h / (7 + style);
        const bay = w / (4 + style);
        for (let y = 0; y < h - 1; y += pitch) {
          ctx.fillStyle = '#1b324166';
          ctx.fillRect(0, y, w, 7);
          ctx.fillStyle = '#ffffffdb';
          ctx.fillRect(0, y, w, 3);
          for (let x = 0; x < w - 1; x += bay) {
            const light = night && random() < .24;
            const pad = style === 1 ? 7 : 2;
            const pane = ctx.createLinearGradient(0, y + 7, 0, y + pitch - 9);
            pane.addColorStop(0, light ? '#e3aa6b' : '#7590a7');
            pane.addColorStop(1, light ? '#ffdda2' : random() < .5 ? '#41566b' : '#506877');
            ctx.fillStyle = pane;
            ctx.fillRect(x + pad, y + 7, bay - 2 * pad, pitch - 16);
            ctx.fillStyle = '#fff5d638';
            ctx.fillRect(x + pad, y + 7, bay - 2 * pad, random() * .47 * pitch);
            ctx.fillStyle = '#35495bae';
            ctx.fillRect(x + bay * .46, y + 7, 1.7, pitch - 16);
          }
        }
      });
      return stone(color, {
        map: facade, roughness: .47, metalness: .13,
        ...(night && { emissiveMap: facade, emissive: '#ab7847' }),
      });
    });
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12;
      const radius = 20 + random() * 4;
      const h = 7.2 + random() * 4.1;
      const w = 3.15 + random() * 1.55;
      const d = w * (.67 + .35 * random());
      const x = Math.sin(angle) * radius, z = Math.cos(angle) * radius;
      const top = h - 9.8;
      const volume = (mat, y, width, height, depth, dx = 0) =>
        add(root, cube, mat, x + dx, y, z, false).scale.set(width, height, depth);
      volume(towers[i % 3], top - h / 2, w, h, d);
      volume(plaster, top, w + .12, .105, d + .12);
      volume(dark, top + .22, w * .32, .43, d * .41, w * .17);
      if (i % 3 === 0) {
        for (let n = 1; n < 7; n++) volume(ivory, top - h * n / 7, w + .17, .063, d + .17);
      } else if (i % 3 === 1) {
        volume(towers[2], top - h * .58, w * .38, h * .84, d * .82, -w * .64);
        volume(plaster, top - h * .16, w * .42, .1, d * .86, -w * .64);
      }
    }
  }

  function planting() {
    // Narrow garden beds along the boundary, with separate grass blades
    // rather than large faceted green approximations for the hedge.
    const bed = at(0, -4.15);
    // Leave clearance even for the near plane on a low rear orbit.
    bed.scale.y = .55;
    const grass = stone(snow ? '#e2e8ec' : '#7e9367', { map: grain });
    block(bed, grass, 0, -.059, .22, 19, .2, 1.3);
    block(bed, plaster, 0, .51, 0, 19, 1.02, .19);
    for (let i = 0; i < 11; i++) block(bed, oak, 0, 1.06 + i * .074, 0, 19, .055, .081);
    for (let i = -5; i <= 5; i++) block(bed, dark, i * 1.83, 1.41, .058, .05, .81, .052);
    block(bed, plaster, 0, .225, .455, 19, .45, .74);
    block(bed, soil, 0, .452, .46, 18.9, .016, .61);
    for (let i = 0; i < 480; i++) {
      const h = random() * .65 + .38;
      const leaf = add(bed, blade, leaves[i % 3], random() * 18 - 9, .4 + h * .37, .23 + random() * .49);
      leaf.scale.set(1.27, h / .32, 1);
      leaf.rotation.set(random() - .5, random() * 6, random() * 1.5 - .75);
    }
  }

  if (awning) facade();
  if (portal) zipOpening();
  if (house) residence();
  if (rooftop) cityscape();
  if (id === 'pool' && courtyard || id === 'parking' && kind !== 'tent') planting();
  buildSurroundings({
    root, id: siteId, kind, portal, awning, rooftop, house, integrated, snow, night, rain,
    site, at, block, round, add, sphere, blade, stone, texture, random,
    oak, dark, trim, plaster, ivory, bronze, glass, leaves, soil, upholstery, accent,
  });
  if (id === 'pool') pool();
  if (kitchen) {
    product.dress({
      id, weather, root, block, round, at, olive, table, bench, contact, stone,
      oak, dark, ivory, trim, bronze, plaster, glass, accent,
    });
  } else if (id === 'parking') car();
  else if (id === 'cafe') {
    for (const x of [-1.19, 1.19]) table(x, z0, true);
  } else if (!windowUnit) {
    if (id === 'balcony' || id === 'loggia' || id === 'pool') {
      for (const sign of [-1, 1]) bench(sign * .53, z0 - .68, 1, -sign * .069);
    } else bench(0, z0 - .68, 2.14);
    table(0, z0 + .38);
    if (id === 'veranda' && !portal) bench(1.62, z0 + .74, 1.28, -Math.PI / 2);
    if (id === 'roof' && kind === 'tent') {
      bench(3.74, -1.7, 2.54);
      table(3.74, -.66);
    }
  }
  if (id !== 'parking' && !kitchen) {
    if (!house && !(id === 'pool' && !awning)) olive(windowUnit ? -1.98 : pavilion ? -3.16 : -2.42, z0 + .11, windowUnit ? .66 : .9);
    olive(windowUnit ? 1.95 : id === 'pool' ? (awning ? 1.97 : pavilion ? -3.05 : -2.39) : 2.58, z0 - .74, windowUnit ? .54 : .73);
  }
  // Assemble at the origin before translating, so mounted products and
  // their surroundings keep the same floor level at every orbit angle.
  if (night && !kitchen) {
    const lantern = new MeshBasicMaterial({ color: '#ffddb1' });
    for (const sx of [-1, 1]) {
      if (house && sx < 0) continue;
      const x = sx * (awning ? (windowUnit ? 1.74 : 2.63) : portal ? 1.96 : 2.31);
      const z = awning ? -.075 : portal ? 1.63 : -1.94;
      const y = awning || portal ? 1.95 : .59;
      if (courtyard) round(root, dark, x, y / 2, z, .069, y);
      block(root, dark, x, y, z, .119, .34, .122);
      block(root, lantern, x, y, z + .06, .084, .245, .039);
    }
  }
  batch(root);
  profiles.clear();
  const guests = kitchen ? product.guests(root, id, weather)
    : addGuests(root, portal ? 'standalone' : kind, id, weather, z0, house);
  const falling = rain || snow ? precipitation(root, weather, portal ? 'standalone' : kind, random, house) : null;
  // Keep the finish visible in the protected footprint. Match exposure to
  // the roof edge / slat tilt; a lowered side screen cuts the windy margin.
  let cover;
  if (falling && !kitchen && (courtyard || portal)) {
    const boards = flooring(true, 1.6, 1.1);
    const dry = stone('#ebd8c0', { map: boards, roughness: .84, transparent: true, depthWrite: false });
    const patch = add(root, new PlaneGeometry(1, 1), dry, 0, -.0003, 0, false);
    patch.rotation.x = -Math.PI / 2;
    patch.renderOrder = -1;
    patch.receiveShadow = true;
    cover = (amount, screen) => {
      const left = integrated ? -1.91 : portal ? -3.4 : -2.003;
      const right = integrated ? 1.91 : portal ? 3.4 : house ? 1.82 + .13 * screen : 2.003;
      const back = integrated ? -1.29 : portal ? -2.08 : -1.63;
      const front = kind === 'tent' ? 1.53 - amount * 2.44
        : kind === 'bioclimatic' ? 1.63 : 1.1 + .33 * amount;
      dry.opacity = kind === 'bioclimatic' ? 1 - Math.sin(amount * Math.PI / 2) ** 2 : 1;
      patch.position.set((left + right) / 2, -.0003, (front + back) / 2);
      patch.scale.set(right - left, front - back, 1);
      boards.repeat.set((right - left) * .45, (front - back) * .39);
    };
  }
  const setLighting = integrated || portal || kitchen ? undefined : installLightPool(root, kind, floor, night);
  group.position.y = floor;
  return {
    group, house, setLighting, wall: awning || portal || (kitchen && id === 'veranda'),
    animate(time, camera, progress, screen = 0) {
      guests(time, progress);
      ripples?.(time);
      falling?.(time, camera, progress, screen);
      cover?.(progress, screen);
    },
    dispose() {
      sky.release();
      group.removeFromParent();
      const resources = new Set();
      root.traverse(part => {
        if (!part.isMesh) return;
        resources.add(part.geometry);
        resources.add(part.material);
        if (part.material.map && part.material.map !== sky.map) resources.add(part.material.map);
        if (part.material.bumpMap) resources.add(part.material.bumpMap);
      });
      for (const resource of resources) resource.dispose();
    },
  };
}
