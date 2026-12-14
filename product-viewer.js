import {
  CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
  DirectionalLight, HemisphereLight, OrbitControls, PerspectiveCamera,
  Scene, Spherical, Vector3, WebGLRenderer,
} from './assets/vendor/three-awning-0.183.2.min.js';

import { installedView, locationPicker, makeLocation, prepareBackdrop } from './viewer-locations.js?v=awning-weather-20261214';

export const viewerLabels = {
  lightOn: ['Включить свет', 'Жарықты қосу', 'Turn lights on'],
  lightOff: ['Выключить свет', 'Жарықты өшіру', 'Turn lights off'],
  jump: ['Посмотреть в 3D', '3D форматында көру', 'View in 3D'],
  eyebrow: ['Конструкция в деталях', 'Құрылымның бөлшектері', 'Construction details'],
  controls: ['Перетащите, чтобы повернуть', 'Бұру үшін сүйреңіз', 'Drag to rotate'],
  screen: ['3D-модель. Стрелки поворачивают модель, плюс и минус меняют масштаб.', '3D модель. Көрсеткілер модельді бұрады, плюс пен минус масштабты өзгертеді.', '3D model. Use the arrow keys to rotate, plus and minus to zoom.'],
  expand: ['Развернуть на весь экран', 'Толық экранға шығару', 'Expand view'],
  collapse: ['Свернуть', 'Кішірейту', 'Exit full screen'],
  reset: ['Вернуть исходный ракурс', 'Бастапқы көрініске оралу', 'Reset view'],
  zoomIn: ['Приблизить', 'Жақындату', 'Zoom in'],
  zoomOut: ['Отдалить', 'Алыстату', 'Zoom out'],
  frameFinish: ['Цвет профиля', 'Профиль түсі', 'Frame colour'],
  ral: ['На заказ — покраска профиля в любой цвет по палитре RAL.', 'Тапсырыс бойынша профильді RAL палитрасындағы кез келген түске бояймыз.', 'Custom frame colours are available in any RAL shade.'],
};

// A small neutral studio environment provides soft specular reflections on
// metal and glass in every location, without downloading an external HDRI.
function reflectionMap() {
  const strip = document.createElement('canvas');
  strip.width = 512;
  strip.height = 256;
  const ctx = strip.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  const stops = [[0, '#a5c7e1'], [.42, '#edf5f9'], [.5, '#fffbeb'],
    [.53, '#6b7876'], [.67, '#ad9c87'], [1, '#504b44']];
  for (const [stop, color] of stops) gradient.addColorStop(stop, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 3 ? '#29313977' : '#fffceec0';
    ctx.fillRect(i * 49, 88 + (i % 4) * 8, 23 + (i % 2) * 11, 49);
  }
  const texture = new CanvasTexture(strip);
  texture.colorSpace = SRGBColorSpace;
  texture.mapping = 303; // EquirectangularReflectionMapping in the bundled Three build.
  return texture;
}

function makeShadow({ width = 7.5, depth = 4.8, y = -1.44, z = 1 } = {}) {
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
  const shadow = new Mesh(new PlaneGeometry(width, depth),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, y, z);
  return shadow;
}

let language = 'ru';
try { language = localStorage.getItem('igsLanguage') || language; } catch {}
const translation = Math.max(0, ['ru', 'kz', 'en'].indexOf(language));
const t = translations => translations[translation];

function swatchBackground(bands, { paintMotif } = {}) {
  if (paintMotif) {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 64;
    paintMotif(canvas.getContext('2d'), canvas.width, canvas.height);
    return `center / cover url(${canvas.toDataURL()})`;
  }
  if (bands.length === 1) return bands[0][0];
  const total = bands.reduce((sum, [, weight]) => sum + weight, 0);
  let cursor = 0;
  const stops = bands.map(([color, weight]) => {
    const start = cursor;
    cursor += weight / total * 100;
    return `${color} ${start}% ${cursor}%`;
  });
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

export function initViewer(section, {
  models, labels, makeModel, view, finishes, shadow, locationView = installedView,
  minDistance = 3.4, installedDistance = 4.25, installedLimit = 15,
  initialProgress = 1, initialTarget = 1, preserveMotion = false,
}) {
  const stage = section.querySelector('.awning-stage');
  const canvas = stage.querySelector('canvas');
  const viewActions = stage.querySelector('.awning-view-actions');
  const fallback = section.querySelector('.awning-viewer-fallback');
  const hint = stage.querySelector('.awning-viewer-hint');
  const action = section.querySelector('.awning-motion-button');
  const modelActions = action.closest('.awning-model-actions') ?? action;
  const lightAction = modelActions.querySelector('[data-viewer-light]');
  const zipAction = modelActions.querySelector('[data-viewer-zip]');
  const tabs = [...section.querySelectorAll('.awning-model-tab')];
  const info = section.querySelector('.awning-model-panel');
  const modelPrice = info.querySelector('.awning-model-price');
  const pickers = finishes.map(({ selector, forModel }) => ({
    element: section.querySelector(selector), forModel,
  }));
  const selections = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep gallery decoders and downloads out of the 3D view. An explicit
  // pause by the visitor survives scrolling away and returning.
  for (const clip of document.querySelectorAll('video[data-auto-loop]')) {
    if (reducedMotion.matches) continue;
    clip.controls = clip.dataset.autoLoop === 'controls';
    let resume = true;
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !clip.paused) {
        clip.pause();
        resume = true;
      } else if (entry.isIntersecting && resume) {
        resume = false;
        clip.play().catch(error => {
          if (error.name !== 'AbortError') clip.controls = true;
        });
      }
    }).observe(clip);
  }
  const stackedViewer = matchMedia('(max-width: 900px)');
  let index = 0;
  let requestedIndex = 0;
  let departure;
  let arrival;
  let prepareFrame;
  let renderer;
  let activeModel;
  let progress = initialProgress;
  let target = initialTarget;
  let lightsOn = false;
  let zipAmount = 0;
  let zipTarget = 0;
  let zipMotion;
  let transition;
  let frame;
  let controls;
  let fittedScale = 1;
  let scenery;
  let locationId;
  let weatherId;
  let sceneTime = 0;
  let lastTick = 0;
  let shadowTime = 0;
  let wakeup;
  let warmup;
  let inView = false;
  let explored = false;
  let picker;
  let dissolve;
  let pixelRatio = 1;
  let motionRatio = 1;
  let previousFrame = 0;
  let slowFrames = 0;
  const studioShadow = makeShadow(shadow);
  const productView = () => (scenery ? locationView : view)(models[index].kind, locationId);

  document.querySelectorAll('[data-awning-label]').forEach(element => {
    element.textContent = t(labels[element.dataset.awningLabel]);
  });
  function icon(path, size = 18) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const stroke = document.createElementNS(svg.namespaceURI, 'path');
    for (const [attribute, value] of Object.entries({
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true,
    })) svg.setAttribute(attribute, value);
    stroke.setAttribute('d', path);
    svg.append(stroke);
    return svg;
  }
  const symbols = {
    zoomIn: 'M4 12h16M12 4v16',
    zoomOut: 'M4 12h16',
    reset: 'M4 10a8 8 0 1 1 1.6 7M4 4v6h6',
  };
  lightAction?.replaceChildren(icon('M9 17c0-3-4-3.8-4-8a7 7 0 1 1 14 0c0 4.2-4 5-4 8ZM10 21h4'), document.createElement('span'));
  // Opposite paths share the same 12,12 centre; no transform origin or
  // font-dependent arrow glyph can shift the symbol between states.
  const zipArrow = icon('M12 3V21M3 12L12 21L21 12', 12);
  zipArrow.setAttribute('stroke-width', 2.25);
  zipAction?.replaceChildren(document.createElement('span'), zipArrow);
  const viewButtons = [...stage.querySelectorAll('[data-view-action]')];
  viewButtons.forEach(button => {
    button.replaceChildren(icon(symbols[button.dataset.viewAction]));
    button.title = t(labels[button.dataset.viewAction]);
    button.setAttribute('aria-label', button.title);
  });
  canvas.setAttribute('aria-label', t(labels.screen));
  section.querySelector('.awning-model-tabs')?.setAttribute('aria-label', t(labels.modelList));

  // The same canvas moves into a native modal so orbit, zoom and the motor
  // survive expansion on mobile browsers without the Fullscreen API.
  const expand = document.createElement('button');
  expand.type = 'button';
  expand.className = 'viewer-expand';
  const immersive = document.createElement('dialog');
  immersive.className = 'viewer-immersive';
  immersive.setAttribute('aria-label', t(labels.heading));
  const grid = stage.parentNode;
  function describeExpansion() {
    expand.replaceChildren(icon(immersive.open
      ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6'
      : 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5'));
    expand.title = t(immersive.open ? labels.collapse : labels.expand);
    expand.setAttribute('aria-label', expand.title);
  }
  describeExpansion();
  if (typeof immersive.showModal === 'function') {
    section.append(immersive);
    stage.append(expand);
    expand.onclick = () => {
      if (immersive.open) return immersive.close();
      immersive.append(stage);
      immersive.showModal();
      describeExpansion();
      expand.focus({ preventScroll: true });
    };
    immersive.onclose = () => {
      grid.prepend(stage);
      describeExpansion();
      expand.focus({ preventScroll: true });
    };
  }

  const scene = new Scene();
  const skyLight = new HemisphereLight(0xfffaf2, 0x93928b, 1.55);
  scene.add(skyLight);
  const key = new DirectionalLight(0xfff4de, 3.15);
  key.position.set(4.5, 7, 4.8);
  key.castShadow = true;
  const smallGpu = matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4;
  key.shadow.mapSize.setScalar(smallGpu ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -5, right: 5, bottom: -4.4, top: 4.4, near: .2, far: 21 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = .006;
  key.shadow.bias = -.00016;
  key.shadow.radius = 2;
  const fill = new DirectionalLight(0xe4eeff, 1.22);
  fill.position.set(-4, 1.5, -4);
  const rim = new DirectionalLight(0xffffff, .51);
  rim.position.set(-1, -2, 5);
  scene.add(key, fill, rim);
  const camera = new PerspectiveCamera(37, 1, 0.1, 50);
  const cache = new Map();
  const locations = new Map();
  // Count the displayed environment against the budget. The studio has
  // no scenery, and never needs to evict a terrace to make room for itself.
  const locationLimit = smallGpu ? 2 : 3;

  function updateDescription() {
    const selected = models[index];
    section.dataset.kind = selected.kind;
    tabs.forEach((tab, i) => {
      tab.textContent = t(models[i].name);
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    if (tabs[index]) info.setAttribute('aria-labelledby', tabs[index].id);
    info.querySelector('h3').textContent = t(selected.title);
    info.querySelector('.awning-model-copy').textContent = t(selected.description);
    info.querySelector('.awning-model-use').textContent = t(selected.use);
    info.querySelector('.awning-model-detail').textContent = t(selected.detail);
    if (modelPrice) modelPrice.textContent = t(selected.price);
  }

  function actionLabel() {
    const captions = models[index].actions || labels;
    return t(target ? captions.close : captions.open);
  }

  function selectedFinish(picker) {
    const { kind } = models[index];
    const finish = picker.forModel(kind, index);
    return finish && { ...finish, value: selections.get(finish.key) ?? finish.initial };
  }

  function formatFinish(code, name, profile, showCode) {
    const text = Array.isArray(name) ? t(name) : name;
    if (!showCode) return text;
    return [profile ? `RAL ${code}` : text, profile ? text : code].filter(Boolean).join(' · ');
  }

  function applyFinish(picker) {
    const { groups, profile, value, showCode = true } = selectedFinish(picker);
    const [code, name, colors, pattern] = groups.flatMap(([, choices]) => choices).find(([code]) => code === value);
    const bands = profile ? [[colors[0], 1]] : colors;
    picker.element.querySelector('.awning-finish-current').textContent = formatFinish(code, name, profile, showCode);
    picker.element.querySelector('.awning-finish-sample').style.background = swatchBackground(bands, pattern);
    if (profile) activeModel.setFinish(colors);
    else activeModel.setFabric(bands, pattern);
    requestRender();
  }

  function prepareFinishPicker(picker, index) {
    const { element } = picker;
    const choicesElement = element.querySelector('.awning-finish-choices');
    const finish = selectedFinish(picker);
    element.open = false;
    element.hidden = !finish;
    if (!finish) return;
    const { groups, profile, title, value, showCode = true } = finish;
    element.querySelector('.awning-finish-label').textContent = t(title);
    // The awnings have independent selections but share the same large
    // fabric catalogue. Reuse its swatches and radio inputs on tab changes.
    if (picker.groups?.length === groups.length
      && groups.every(([, choices], i) => choices === picker.groups[i][1])) {
      picker.radios.get(value).checked = true;
      applyFinish(picker);
      return;
    }
    picker.groups = groups;
    picker.radios = new Map();
    choicesElement.replaceChildren();
    for (const [legendText, choices] of groups) {
      const fieldset = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = t(legendText);
      fieldset.append(legend);
      for (const [code, name, colors, pattern] of choices) {
        const label = document.createElement('label');
        const radio = document.createElement('input');
        const sample = document.createElement('span');
        const caption = document.createElement('span');
        radio.type = 'radio';
        radio.name = `${section.id}-finish-${index}`;
        radio.value = code;
        radio.checked = value === code;
        picker.radios.set(code, radio);
        radio.setAttribute('aria-label', formatFinish(code, name, profile, showCode));
        label.title = radio.getAttribute('aria-label');
        sample.className = 'awning-finish-swatch';
        sample.style.background = swatchBackground(profile ? [[colors[0], 1]] : colors, pattern);
        caption.textContent = showCode ? code : t(name);
        label.append(radio, sample, caption);
        fieldset.append(label);
      }
      choicesElement.append(fieldset);
    }
    applyFinish(picker);
  }

  for (const picker of pickers) {
    // On phones the controls sit below the stage. Keep the open palette
    // and product in view together, rather than making users scroll back.
    picker.element.addEventListener('toggle', () => {
      if (!picker.element.open) return;
      for (const other of pickers) if (other !== picker) other.element.open = false;
      if (!stackedViewer.matches) {
        const container = info.parentElement;
        const delta = picker.element.getBoundingClientRect().bottom - container.getBoundingClientRect().bottom;
        if (delta > 0) container.scrollTop += delta + 10;
        return;
      }
      const lower = picker.element.getBoundingClientRect().bottom - innerHeight + 12;
      const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-header-height')) || 82;
      const upper = stage.getBoundingClientRect().top - header;
      const top = Math.min(Math.max(0, lower), Math.max(0, upper));
      if (Math.abs(top) > 1) window.scrollBy({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    });
    picker.element.addEventListener('change', event => {
      if (!renderer || picker.element.hidden || !event.target.matches('input[type=radio]')) return;
      selections.set(selectedFinish(picker).key, event.target.value);
      applyFinish(picker);
    });
  }

  function requestRender() {
    if (renderer && !frame) frame = requestAnimationFrame(render);
  }

  function pose() {
    activeModel.update(progress);
    renderer.shadowMap.needsUpdate = true;
  }

  function ambient(now) {
    clearTimeout(wakeup);
    if (!scenery || document.hidden || !inView || departure) {
      lastTick = 0;
      return;
    }
    if (lastTick) sceneTime += Math.min(.16, (now - lastTick) / 1000);
    lastTick = now;
    const time = reducedMotion.matches ? 5 : sceneTime;
    scenery.animate(time, camera, progress, zipAmount);
    // Walkers need moving shadows. Slow gestures need a cheaper cadence
    // than the motor, whose pose() already refreshes shadows every frame.
    const phase = time % 16;
    const walking = (weatherId === 'rain' && time < 3.35)
      || (scenery.house && (time < 3.35 || (phase > 7.3 && phase < 10.15) || (phase > 12.05 && phase < 14.9)));
    if (Math.abs(time - shadowTime) > (walking ? .085 : .28)) {
      renderer.shadowMap.needsUpdate = true;
      shadowTime = time;
    }
    if (!reducedMotion.matches && !frame) {
      // Motor motion and orbit run on full animation frames. Between
      // interactions, pace the quieter background activity separately.
      wakeup = setTimeout(requestRender, smallGpu ? 30 : 19);
    }
  }

  function render(now) {
    frame = null;
    if (zipMotion) {
      const elapsed = Math.max(0, Math.min(1, (now - zipMotion.start) / zipMotion.duration));
      zipAmount = zipMotion.from + (zipTarget - zipMotion.from) * (.5 - .5 * Math.cos(Math.PI * elapsed));
      activeModel.updateScreen(zipAmount);
      renderer.shadowMap.needsUpdate = true;
      if (elapsed === 1) zipMotion = null;
      else requestRender();
    }
    if (transition) {
      const elapsed = Math.max(0, Math.min(1, (now - transition.start) / transition.duration));
      // Ease into a steady motor speed with continuous velocity and acceleration.
      const eased = elapsed - Math.sin(2 * Math.PI * elapsed) / (2 * Math.PI);
      progress = transition.from + (target - transition.from) * eased;
      pose();
      if (elapsed === 1) transition = null;
      else requestRender();
    }
    controls.update();
    ambient(now);
    // Back off just during sustained slow animation or orbit, then return
    // to the full supersampled frame once the viewer is at rest.
    if (frame && previousFrame && now - previousFrame > 26) slowFrames++;
    else slowFrames = 0;
    previousFrame = frame ? now : 0;
    if (!frame || slowFrames === 3) {
      const next = frame ? Math.min(pixelRatio, Math.max(1, pixelRatio * .72)) : pixelRatio;
      if (next !== motionRatio) {
        motionRatio = next;
        renderer.setDrawingBufferSize(stage.clientWidth, stage.clientHeight, motionRatio);
      }
    }
    renderer.render(scene, camera);
    if (arrival?.playState === 'paused') arrival.play();
  }

  // Keep the product framed on a portrait screen without backing the
  // camera through the environment or beyond the orbit distance limit.
  function fitView() {
    const { minAspect = 1.19 } = productView();
    const scale = Math.max(1, minAspect / Math.max(.86, camera.aspect));
    camera.zoom = Math.min(1, camera.aspect / .86);
    camera.updateProjectionMatrix();
    return scale;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    camera.aspect = width / height;
    const scale = fitView();
    camera.position.sub(controls.target).multiplyScalar(scale / fittedScale).add(controls.target);
    fittedScale = scale;
    // Supersample low-DPI displays too, without an unbounded 4K allocation.
    const pixelBudget = smallGpu ? 1350000 : 2550000;
    pixelRatio = Math.min(Math.max(1.35, devicePixelRatio), 2.5, Math.sqrt(pixelBudget / (width * height)));
    motionRatio = pixelRatio;
    renderer.setDrawingBufferSize(width, height, pixelRatio);
    requestRender();
  }

  function resetView() {
    const { center, offset } = productView();
    // Flush orbit inertia before resetting or switching mounting modes.
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = !reducedMotion.matches;
    controls.target.set(...center);
    fittedScale = fitView();
    camera.position.copy(controls.target).add(new Vector3(...offset).multiplyScalar(fittedScale));
    controls.update();
    requestRender();
  }

  function getLocation(id, prepare = false) {
    const { kind } = models[index];
    const key = [kind, id, picker.weather].join('/');
    let entry = locations.get(key);
    if (entry) locations.delete(key);
    else {
      // Never release the visible scene while the next one is being
      // prepared. Evicted meshes and texture maps leave the GPU as well.
      if (locations.size >= locationLimit) {
        for (const [name, candidate] of locations) {
          if (candidate === scenery) continue;
          locations.delete(name);
          candidate.dispose();
          break;
        }
      }
      entry = makeLocation(kind, id, requestRender, picker.weather, activeModel);
      // Start parallel shader linking during the exit animation. Only
      // compile newly built scenes, and never wait for a GPU readback.
      if (prepare && renderer.extensions.has('KHR_parallel_shader_compile')) {
        renderer.compile(entry.group, camera, scene);
      }
    }
    locations.set(key, entry);
    return entry;
  }

  function installLocation(id) {
    scenery?.group.removeFromParent();
    scenery = null;
    locationId = id;
    weatherId = picker.weather;
    shadowTime = lastTick = sceneTime = 0;
    clearTimeout(wakeup);
    const installed = id !== 'studio';
    if (installed) {
      scenery = getLocation(id);
      scenery.animate(reducedMotion.matches ? 5 : 0, camera, progress, zipAmount);
      scene.add(scenery.group);
    }
    studioShadow.visible = !installed;
    activeModel.setInstalled?.(installed, scenery?.house);
    if (zipAction) {
      zipAction.hidden = !scenery?.house;
      modelActions.classList.toggle('has-zip', !zipAction.hidden);
      activeModel.updateScreen(zipAmount);
      describeScreen();
    }
    if (lightAction) updateLighting();
    stage.classList.toggle('is-installed', installed);
    stage.classList.toggle('is-dusk', weatherId === 'night');
    const night = weatherId === 'night';
    const overcast = weatherId === 'rain' || weatherId === 'snow';
    skyLight.color.set(night ? '#99b7ef' : overcast ? '#d8e2f3' : '#fffaf2');
    key.color.set(night ? '#a0bbff' : overcast ? '#e8effc' : '#fff4de');
    rim.color.set(night ? '#ffb66a' : '#ffffff');
    skyLight.intensity = night ? .48 : installed ? 1.16 : 1.55;
    key.intensity = night ? .68 : overcast ? 1.64 : installed ? 3.38 : 3.15;
    key.shadow.intensity = overcast ? .35 : 1;
    fill.intensity = night ? .31 : installed ? .79 : 1.22;
    rim.intensity = night ? .63 : installed ? .25 : .51;
    scene.environmentIntensity = night ? .15 : .48;
    // Keep the camera on the usable side of solid walls, and above the
    // floor. Freestanding scenes still orbit fully; studio is unrestricted.
    const limit = scenery?.wall ? Math.PI * .416 : Infinity;
    controls.minAzimuthAngle = scenery?.house ? .025 : -limit;
    controls.maxAzimuthAngle = scenery?.house ? Math.PI - .025 : limit;
    controls.update();
    controls.maxPolarAngle = installed ? Math.PI / 2 : Math.PI;
    controls.minPolarAngle = installed ? .33 : 0;
    controls.maxDistance = installed ? installedLimit : 16;
    controls.minDistance = installed ? installedDistance : minDistance;
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }

  // One temporary frame only: the live model retains its camera and pose.
  function captureStill() {
    dissolve?.cancel();
    if (reducedMotion.matches || !canvas.animate || departure || arrival) return;
    renderer.render(scene, camera);
    const still = document.createElement('canvas');
    still.width = canvas.width;
    still.height = canvas.height;
    still.className = 'viewer-dissolve';
    still.setAttribute('aria-hidden', 'true');
    still.getContext('2d').drawImage(canvas, 0, 0);
    canvas.after(still);
    return still;
  }

  function applySelection() {
    stage.classList.toggle('is-dusk', picker?.weather === 'night');
    if (index !== requestedIndex) {
      // sync() keeps a compatible location, or picks the first one that
      // can accommodate the new mounting type.
      showModel(requestedIndex);
    } else if (renderer && (picker.id !== locationId || picker.weather !== weatherId)) {
      const reframe = activeModel.reframeLocation && picker.id !== locationId;
      const wasInstalled = Boolean(scenery);
      installLocation(picker.id);
      if (reframe || wasInstalled !== Boolean(scenery)) resetView();
    }
    requestRender();
  }

  // Pull the old assembly back, then settle into the new view. The browser
  // animates the existing canvas while JS builds the next environment. No
  // synchronous WebGL readback, extra screenshot canvas or duplicate render.
  function changeLocation() {
    if (!renderer || reducedMotion.matches || !canvas.animate) {
      cancelAnimationFrame(prepareFrame);
      departure?.cancel();
      arrival?.cancel();
      departure = arrival = null;
      applySelection();
      return;
    }
    if (departure || (index === requestedIndex && picker.id === locationId && weatherId === picker.weather)) return;
    dissolve?.cancel();
    const from = getComputedStyle(canvas);
    // A dark backing avoids a bright flash between two night views.
    stage.classList.toggle('is-dusk', weatherId === 'night' || picker.weather === 'night');
    const outgoing = canvas.animate([
      { transform: from.transform, opacity: from.opacity },
      { transform: 'translateY(2%) scale(.86)', opacity: .2 },
    ], { duration: 155, easing: 'cubic-bezier(.42,0,.8,.55)', fill: 'forwards' });
    arrival?.cancel();
    arrival = null;
    departure = outgoing;
    clearTimeout(wakeup);
    // Let the compositor start first. Rapid changes use the latest picker
    // values both here and at handoff, never a queue of outdated requests.
    prepareFrame = requestAnimationFrame(() => {
      prepareFrame = requestAnimationFrame(() => {
        if (index === requestedIndex && picker.id !== 'studio') getLocation(picker.id, true);
      });
    });
    outgoing.onfinish = () => {
      if (departure !== outgoing) return;
      cancelAnimationFrame(prepareFrame);
      outgoing.cancel();
      departure = null;
      applySelection();
      const incoming = canvas.animate([
        { transform: 'scale(1.12) translateY(-1.5%)', opacity: .25 },
        { transform: 'scale(1)', opacity: 1 },
      ], { duration: 295, easing: 'cubic-bezier(.16,.8,.25,1)' });
      // Start on the first frame containing the new location, even if
      // geometry creation or shader compilation took longer than expected.
      incoming.pause();
      arrival = incoming;
      incoming.onfinish = () => { if (arrival === incoming) arrival = null; };
    };
  }

  function showModel(next) {
    index = next;
    updateDescription();
    if (!renderer) return;
    if (!preserveMotion) {
      transition = null;
      progress = initialProgress;
      target = initialTarget;
    }
    activeModel?.group.removeFromParent();
    const { kind } = models[index];
    if (!cache.has(kind)) {
      const model = makeModel(kind);
      model.group.traverse(object => {
        if (!object.isMesh || object.material.isMeshBasicMaterial) return;
        object.castShadow = !object.material.userData.noShadow;
        object.receiveShadow = true;
      });
      cache.set(kind, model);
    }
    activeModel = cache.get(kind);
    scene.add(activeModel.group);
    installLocation(picker.sync(kind));
    pose();
    pickers.forEach(prepareFinishPicker);
    action.textContent = actionLabel();
    resetView();
  }

  function select(next) {
    requestedIndex = (next + models.length) % models.length;
    changeLocation();
  }

  function updateLighting() {
    activeModel.setLighting(lightsOn, weatherId === 'night');
    scenery?.setLighting?.(lightsOn);
    const caption = t(lightsOn ? labels.lightOff : labels.lightOn);
    lightAction.querySelector('span').textContent = lightAction.title = caption;
    lightAction.setAttribute('aria-label', caption);
    lightAction.setAttribute('aria-pressed', String(lightsOn));
    requestRender();
  }

  function describeScreen() {
    const label = t(zipTarget ? labels.zipUp : labels.zipDown);
    zipAction.title = label.replace('\n', ' ');
    zipAction.querySelector('span').textContent = 'ZIP';
    zipArrow.firstElementChild.setAttribute('d', zipTarget
      ? 'M12 21V3M3 12L12 3L21 12' : 'M12 3V21M3 12L12 21L21 12');
    zipAction.setAttribute('aria-label', zipAction.title);
    zipAction.setAttribute('aria-pressed', String(Boolean(zipTarget)));
  }

  function settleScreen() {
    zipMotion = null;
    zipAmount = zipTarget;
    activeModel.updateScreen(zipAmount);
    renderer.shadowMap.needsUpdate = true;
    requestRender();
  }

  function toggleModel() {
    target = 1 - target;
    action.textContent = actionLabel();
    if (reducedMotion.matches) {
      transition = null;
      progress = target;
      pose();
    } else {
      transition = { start: performance.now(), from: progress, duration: 1850 * Math.abs(target - progress) + 100 };
    }
    requestRender();
  }

  function moveView(operation) {
    if (operation === 'reset') {
      resetView();
      return;
    }
    const offset = new Vector3().subVectors(camera.position, controls.target);
    const spherical = new Spherical().setFromVector3(offset);
    if (operation === 'zoomIn') spherical.radius *= 0.84;
    if (operation === 'zoomOut') spherical.radius /= 0.84;
    if (operation === 'ArrowLeft') spherical.theta -= 0.19;
    if (operation === 'ArrowRight') spherical.theta += 0.19;
    if (operation === 'ArrowUp') spherical.phi -= 0.16;
    if (operation === 'ArrowDown') spherical.phi += 0.16;
    spherical.makeSafe();
    camera.position.copy(controls.target).add(offset.setFromSpherical(spherical));
    controls.update();
    requestRender();
  }

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));
  section.querySelector('.awning-model-tabs')?.addEventListener('keydown', event => {
    const next = { ArrowLeft: requestedIndex - 1, ArrowRight: requestedIndex + 1, Home: 0, End: models.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    tabs[requestedIndex].focus();
  });
  updateDescription();

  function showFallback() {
    dissolve?.cancel();
    clearTimeout(wakeup);
    if (immersive.open) immersive.close();
    expand.hidden = true;
    picker?.hide();
    canvas.hidden = true;
    delete section.dataset.ready;
    fallback.hidden = false;
    modelActions.hidden = true;
    viewActions.hidden = true;
    hint.hidden = true;
    for (const { element } of pickers) element.hidden = true;
  }

  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' });
  } catch {
    showFallback();
    return;
  }
  scene.environment = reflectionMap();
  scene.environmentIntensity = .48;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  picker = locationPicker(stage, t, changeLocation);
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !reducedMotion.matches;
  controls.dampingFactor = 0.085;
  controls.enablePan = false;
  controls.minDistance = 3.4;
  controls.maxDistance = 16;
  controls.zoomSpeed = 0.65;
  controls.addEventListener('change', requestRender);
  controls.addEventListener('start', () => {
    explored = true;
    hint.hidden = true;
  });
  reducedMotion.addEventListener('change', () => {
    controls.enableDamping = !reducedMotion.matches;
    requestRender();
    if (!reducedMotion.matches || !renderer) return;
    dissolve?.cancel();
    if (zipMotion) settleScreen();
    if (departure || arrival) changeLocation();
    if (transition) {
      transition = null;
      progress = target;
      pose();
      requestRender();
    }
  });
  scene.add(studioShadow);

  canvas.addEventListener('keydown', event => {
    const operation = { '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', Home: 'reset' }[event.key]
      || (event.key.startsWith('Arrow') ? event.key : '');
    if (!operation) return;
    event.preventDefault();
    moveView(operation);
  });
  viewButtons.forEach(button => button.addEventListener('click', () => moveView(button.dataset.viewAction)));
  action.addEventListener('click', toggleModel);
  zipAction?.addEventListener('click', () => {
    zipTarget = 1 - zipTarget;
    describeScreen();
    if (reducedMotion.matches) settleScreen();
    else {
      zipMotion = { start: performance.now(), from: zipAmount, duration: 1750 * Math.abs(zipTarget - zipAmount) + 120 };
      requestRender();
    }
  });
  lightAction?.addEventListener('click', () => {
    lightsOn = !lightsOn;
    updateLighting();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    if (frame) cancelAnimationFrame(frame);
    select(requestedIndex);
    showFallback();
  });
  // Spend an idle slot on the first suggested scene only if the visitor
  // pauses in the studio. Never enqueue all locations or block first paint.
  function warmFirstLocation() {
    if (!window.requestIdleCallback || locations.size || navigator.connection?.saveData) return;
    window.requestIdleCallback(deadline => {
      if (deadline.timeRemaining() < 30 || !inView || !renderer || document.hidden
        || frame || departure || arrival || transition || locations.size || picker.id !== 'studio') return;
      getLocation(picker.first, true);
    });
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    clearTimeout(warmup);
    if (inView) {
      prepareBackdrop();
      warmup = setTimeout(warmFirstLocation, 850);
      requestRender();
    }
    else { clearTimeout(wakeup); lastTick = 0; }
  }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    clearTimeout(wakeup);
    lastTick = 0;
    if (!document.hidden) requestRender();
  });
  new ResizeObserver(() => { if (renderer) resize(); }).observe(stage);
  function placeControls() {
    if (!renderer) return;
    if (zipAction) describeScreen();
    const finishAnchor = info.querySelector(stackedViewer.matches ? '.awning-model-text' : '.awning-ral-note');
    const focusedElement = document.activeElement;
    for (const { element } of pickers) info.insertBefore(element, finishAnchor);
    if (pickers.some(({ element }) => element.contains(focusedElement))) {
      focusedElement.focus({ preventScroll: true });
    }
    if (modelActions.parentElement !== viewActions) viewActions.prepend(modelActions);
    hint.hidden = stackedViewer.matches || explored;
  }
  stackedViewer.addEventListener('change', placeControls);
  placeControls();
  canvas.hidden = false;
  modelActions.hidden = false;
  viewActions.hidden = false;
  resize();
  showModel(0);
  section.dataset.ready = 'true';
  // Reconfigure an installed assembly without rebuilding its surroundings
  // or discarding the user's camera, chosen finish or current motor position.
  return {
    refreshVariant(toRight) {
      if (!renderer) return;
      // A directional wipe keeps two sets of transparent panels from
      // ghosting through one another. Never cover a moving motor.
      const still = transition ? null : captureStill();
      updateDescription();
      pose();
      requestRender();
      if (!still) return;
      renderer.render(scene, camera);
      dissolve = still.animate([
        { clipPath: 'inset(0 0 0 0)' },
        { clipPath: toRight ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' },
      ], { duration: 310, easing: 'cubic-bezier(.22,.76,.18,1)' });
      dissolve.onfinish = dissolve.oncancel = () => still.remove();
    },
  };
}
