import {
  CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace,
  DirectionalLight, HemisphereLight, OrbitControls, PerspectiveCamera,
  Scene, Spherical, Vector3, WebGLRenderer,
} from './assets/vendor/three-awning-0.183.2.min.js';

export const viewerLabels = {
  jump: ['Посмотреть в 3D', '3D форматында көру', 'View in 3D'],
  eyebrow: ['Конструкция в деталях', 'Құрылымның бөлшектері', 'Construction details'],
  controls: ['Перетащите, чтобы повернуть', 'Бұру үшін сүйреңіз', 'Drag to rotate'],
  screen: ['3D-модель. Стрелки поворачивают модель, плюс и минус меняют масштаб.', '3D модель. Көрсеткілер модельді бұрады, плюс пен минус масштабты өзгертеді.', '3D model. Use the arrow keys to rotate, plus and minus to zoom.'],
  reset: ['Вернуть исходный ракурс', 'Бастапқы көрініске оралу', 'Reset view'],
  zoomIn: ['Приблизить', 'Жақындату', 'Zoom in'],
  zoomOut: ['Отдалить', 'Алыстату', 'Zoom out'],
  frameFinish: ['Цвет профиля', 'Профиль түсі', 'Frame colour'],
  ral: ['На заказ — покраска профиля в любой цвет по палитре RAL.', 'Тапсырыс бойынша профильді RAL палитрасындағы кез келген түске бояймыз.', 'Custom frame colours are available in any RAL shade.'],
};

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
  models, labels, makeModel, view, finishes, shadow,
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
  const mobileActions = section.querySelector('.awning-mobile-actions');
  const tabs = [...section.querySelectorAll('.awning-model-tab')];
  const info = section.querySelector('.awning-model-panel');
  const modelPrice = info.querySelector('.awning-model-price');
  const pickers = finishes.map(({ selector, forModel }) => ({
    element: section.querySelector(selector), forModel,
  }));
  const selections = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stackedViewer = matchMedia('(max-width: 900px)');
  let index = 0;
  let requestedIndex = 0;
  let slide;
  let renderer;
  let activeModel;
  let progress = initialProgress;
  let target = initialTarget;
  let lightsOn = false;
  let transition;
  let frame;
  let controls;
  let fittedScale = 1;

  document.querySelectorAll('[data-awning-label]').forEach(element => {
    element.textContent = t(labels[element.dataset.awningLabel]);
  });
  const viewButtons = [...stage.querySelectorAll('[data-view-action]')];
  viewButtons.forEach(button => {
    button.title = t(labels[button.dataset.viewAction]);
    button.setAttribute('aria-label', button.title);
  });
  canvas.setAttribute('aria-label', t(labels.screen));
  section.querySelector('.awning-model-tabs').setAttribute('aria-label', t(labels.modelList));

  const scene = new Scene();
  scene.add(new HemisphereLight(0xfffaf0, 0x66665b, 2.3));
  const key = new DirectionalLight(0xfff4de, 3.15);
  key.position.set(3, 7, 4);
  const fill = new DirectionalLight(0xe4eeff, 1.65);
  fill.position.set(-4, 1.5, -4);
  const rim = new DirectionalLight(0xffffff, 0.8);
  rim.position.set(-1, -2, 5);
  scene.add(key, fill, rim);
  const camera = new PerspectiveCamera(37, 1, 0.1, 50);
  const cache = new Map();

  function updateDescription() {
    const selected = models[index];
    tabs.forEach((tab, i) => {
      tab.textContent = t(models[i].name);
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    info.setAttribute('aria-labelledby', tabs[index].id);
    info.querySelector('h3').textContent = t(selected.title);
    info.querySelector('.awning-model-copy').textContent = t(selected.description);
    info.querySelector('.awning-model-use').textContent = t(selected.use);
    info.querySelector('.awning-model-detail').textContent = t(selected.detail);
    if (modelPrice) modelPrice.textContent = t(selected.price);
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
    choicesElement.replaceChildren();
    if (!finish) return;
    const { groups, profile, title, value, showCode = true } = finish;
    element.querySelector('.awning-finish-label').textContent = t(title);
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
    picker.element.addEventListener('change', event => {
      if (!renderer || picker.element.hidden || !event.target.matches('input[type=radio]')) return;
      selections.set(selectedFinish(picker).key, event.target.value);
      applyFinish(picker);
    });
  }

  function requestRender() {
    if (renderer && !frame) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = null;
    if (transition) {
      const elapsed = Math.min(1, (now - transition.start) / transition.duration);
      const eased = elapsed * elapsed * (3 - 2 * elapsed);
      progress = transition.from + (target - transition.from) * eased;
      activeModel.update(progress);
      if (elapsed === 1) transition = null;
      else requestRender();
    }
    controls.update();
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    camera.aspect = width / height;
    const { minAspect = 1.19 } = view(models[index].kind);
    const scale = Math.max(1, minAspect / camera.aspect);
    camera.position.sub(controls.target).multiplyScalar(scale / fittedScale).add(controls.target);
    fittedScale = scale;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function resetView() {
    const { center, offset, minAspect = 1.19 } = view(models[index].kind);
    controls.target.set(...center);
    fittedScale = Math.max(1, minAspect / camera.aspect);
    camera.position.copy(controls.target).add(new Vector3(...offset).multiplyScalar(fittedScale));
    controls.update();
    requestRender();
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
    if (!cache.has(kind)) cache.set(kind, makeModel(kind));
    activeModel = cache.get(kind);
    scene.add(activeModel.group);
    activeModel.update(progress);
    if (lightAction) updateLighting();
    pickers.forEach(prepareFinishPicker);
    action.textContent = t(target ? labels.close : labels.open);
    resetView();
  }

  function select(next) {
    requestedIndex = (next + models.length) % models.length;
    if (!renderer || reducedMotion.matches || typeof canvas.animate !== 'function') {
      slide?.cancel();
      slide = null;
      if (index !== requestedIndex) showModel(requestedIndex);
      return;
    }
    if (slide || index === requestedIndex) return;

    const direction = Math.sign(requestedIndex - index);
    slide = canvas.animate([
      { transform: 'translateX(0)', opacity: 1 },
      { transform: `translateX(${-direction * 18}%)`, opacity: 0 }
    ], { duration: 125, easing: 'cubic-bezier(.55, 0, .9, .55)', fill: 'forwards' });
    slide.onfinish = () => {
      const entryDirection = Math.sign(requestedIndex - index) || -direction;
      if (index !== requestedIndex) {
        showModel(requestedIndex);
        renderer.render(scene, camera);
      }
      slide.cancel();
      slide = canvas.animate([
        { transform: `translateX(${entryDirection * 18}%)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 }
      ], { duration: 210, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      slide.onfinish = () => {
        slide = null;
        select(requestedIndex);
      };
    };
  }

  function updateLighting() {
    activeModel.setLighting(lightsOn);
    lightAction.textContent = t(lightsOn ? labels.lightOff : labels.lightOn);
    lightAction.setAttribute('aria-pressed', String(lightsOn));
    requestRender();
  }

  function toggleModel() {
    target = 1 - target;
    action.textContent = t(target ? labels.close : labels.open);
    if (reducedMotion.matches) {
      transition = null;
      progress = target;
      activeModel.update(progress);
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
  section.querySelector('.awning-model-tabs').addEventListener('keydown', event => {
    const next = { ArrowLeft: requestedIndex - 1, ArrowRight: requestedIndex + 1, Home: 0, End: models.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    tabs[requestedIndex].focus();
  });
  updateDescription();

  function showFallback() {
    canvas.hidden = true;
    fallback.hidden = false;
    modelActions.hidden = true;
    viewActions.hidden = true;
    hint.hidden = true;
    for (const { element } of pickers) element.hidden = true;
  }

  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    showFallback();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !reducedMotion.matches;
  controls.dampingFactor = 0.085;
  controls.enablePan = false;
  controls.minDistance = 3.4;
  controls.maxDistance = 16;
  controls.zoomSpeed = 0.65;
  controls.addEventListener('change', requestRender);
  reducedMotion.addEventListener('change', () => {
    controls.enableDamping = !reducedMotion.matches;
    if (!reducedMotion.matches || !renderer) return;
    if (slide) select(requestedIndex);
    if (transition) {
      transition = null;
      progress = target;
      activeModel.update(progress);
      requestRender();
    }
  });
  scene.add(makeShadow(shadow));

  canvas.addEventListener('keydown', event => {
    const operation = { '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', Home: 'reset' }[event.key]
      || (event.key.startsWith('Arrow') ? event.key : '');
    if (!operation) return;
    event.preventDefault();
    moveView(operation);
  });
  viewButtons.forEach(button => button.addEventListener('click', () => moveView(button.dataset.viewAction)));
  action.addEventListener('click', toggleModel);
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
  new ResizeObserver(() => { if (renderer) resize(); }).observe(stage);
  function placeControls() {
    if (!renderer) return;
    const finishAnchor = info.querySelector(stackedViewer.matches ? '.awning-model-text' : '.awning-ral-note');
    const focusedElement = document.activeElement;
    for (const { element } of pickers) info.insertBefore(element, finishAnchor);
    if (pickers.some(({ element }) => element.contains(focusedElement))) {
      focusedElement.focus({ preventScroll: true });
    }
    const destination = stackedViewer.matches ? (mobileActions ?? viewActions) : info;
    if (modelActions.parentElement !== destination) {
      const focused = modelActions.contains(focusedElement);
      if (stackedViewer.matches) destination.prepend(modelActions);
      else destination.append(modelActions);
      if (focused) focusedElement.focus({ preventScroll: true });
    }
    hint.hidden = stackedViewer.matches;
  }
  stackedViewer.addEventListener('change', placeControls);
  placeControls();
  canvas.hidden = false;
  modelActions.hidden = false;
  viewActions.hidden = false;
  resize();
  showModel(0);
  section.dataset.ready = 'true';
}
