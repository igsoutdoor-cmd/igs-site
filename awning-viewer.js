import {
  DirectionalLight, HemisphereLight, OrbitControls, PerspectiveCamera,
  Scene, Spherical, Vector3, WebGLRenderer,
} from './assets/vendor/three-awning-0.183.2.min.js';
import { makeAwning, makeShadow } from './awning-models.js';
import { solidFabrics, stripedFabrics } from './awning-fabrics.js';

const frames = [
  ['9005', ['Чёрный', 'Қара', 'Black'], ['#15171a', '#25272b']],
  ['9016', ['Белый', 'Ақ', 'White'], ['#f1f0ea', '#d8d8d3']],
  ['7024', ['Антрацит', 'Антрацит', 'Anthracite'], ['#474a50', '#393d44']],
];
const fabrics = [...solidFabrics, ...stripedFabrics];

const models = [
  {
    kind: 'cassette',
    name: ['Кассетная', 'Кассеталы', 'Cassette'],
    title: ['Кассетная маркиза', 'Кассеталы маркиза', 'Cassette awning'],
    description: [
      'При закрытии передняя планка примыкает к алюминиевому коробу. Полотно и складные рычаги уходят внутрь, где они защищены от осадков и пыли.',
      'Жабылғанда алдыңғы планка алюминий қорапқа тіреледі. Мата мен жиналмалы иіндер қораптың ішінде жауын-шашын мен шаңнан қорғалады.',
      'When closed, the front rail meets the aluminium cassette. The fabric and folding arms retract inside, where they are sheltered from precipitation and dust.',
    ],
    use: ['Террасы и летние площадки', 'Террасалар мен жазғы алаңдар', 'Terraces and outdoor seating'],
    detail: ['Короб 155 × 247 мм', 'Қорап 155 × 247 мм', '155 × 247 mm cassette'],
  },
  {
    kind: 'open',
    name: ['Открытая', 'Ашық', 'Open'],
    title: ['Маркиза открытого типа', 'Ашық үлгідегі маркиза', 'Open awning'],
    description: [
      'При раскрытии два складных рычага выдвигают полотно. При складывании ткань наматывается на вал, а рычаги остаются видны. По переднему краю расположен волан.',
      'Ашылғанда екі жиналмалы иін матаны алға созады. Жабылғанда мата білікке оралады, ал иіндер көрініп тұрады. Алдыңғы шетінде салбыраған мата жиегі бар.',
      'Two folding arms extend the fabric. When it retracts, the fabric rolls onto the tube and the arms remain visible. A valance hangs from the front edge.',
    ],
    use: ['Веранды кафе, террасы и зоны у бассейна', 'Кафе верандалары, террасалар және бассейн маңы', 'Café terraces, patios and poolsides'],
    detail: ['Открытый вал и волан', 'Ашық білік пен мата жиегі', 'Exposed roller and valance'],
  },
  {
    kind: 'window',
    name: ['Витражная', 'Витриналық', 'Window'],
    title: ['Витражная маркиза', 'Витриналық маркиза', 'Window awning'],
    description: [
      'Затеняет отдельное окно или витрину. Ширину, вылет и положение над остеклением подбирают по размерам проёма и особенностям фасада.',
      'Жеке терезеге немесе витринаға көлеңке түсіреді. Ені, шығыңқы ұзындығы және әйнек үстіндегі орны ойық өлшемдері мен қасбетке сай таңдалады.',
      'Shades an individual window or storefront. Width, projection and position above the glazing are chosen to suit the opening and façade.',
    ],
    use: ['Окна и витрины', 'Терезелер мен витриналар', 'Windows and storefronts'],
    detail: ['Локальная тень над проёмом', 'Ойық үстіне көлеңке түсіреді', 'Shade above a single opening'],
  },
];

const labels = {
  jump: ['Посмотреть в 3D', '3D форматында көру', 'View in 3D'],
  eyebrow: ['Конструкция в деталях', 'Құрылымның бөлшектері', 'Construction details'],
  heading: ['Маркизы в 3D', '3D форматындағы маркизалар', 'Awnings in 3D'],
  modelList: ['Тип маркизы', 'Маркиза түрі', 'Awning type'],
  controls: ['Перетащите, чтобы повернуть', 'Бұру үшін сүйреңіз', 'Drag to rotate'],
  screen: ['3D-модель. Стрелки поворачивают модель, плюс и минус меняют масштаб.', '3D модель. Көрсеткілер модельді бұрады, плюс пен минус масштабты өзгертеді.', '3D model. Use the arrow keys to rotate, plus and minus to zoom.'],
  open: ['Раскрыть маркизу', 'Маркизаны ашу', 'Extend awning'],
  close: ['Сложить маркизу', 'Маркизаны жинау', 'Retract awning'],
  reset: ['Вернуть исходный ракурс', 'Бастапқы көрініске оралу', 'Reset view'],
  zoomIn: ['Приблизить', 'Жақындату', 'Zoom in'],
  zoomOut: ['Отдалить', 'Алыстату', 'Zoom out'],
  frameFinish: ['Цвет профиля', 'Профиль түсі', 'Frame colour'],
  fabricFinish: ['Ткань Sauleda', 'Sauleda матасы', 'Sauleda fabric'],
  solid: ['Однотонные', 'Бір түсті', 'Solid'],
  striped: ['Полосатые', 'Жолақты', 'Striped'],
  fallback: ['3D недоступно в этом браузере. Ниже есть фото и видео маркиз.', 'Бұл браузерде 3D қолжетімсіз. Маркизалардың фотолары мен бейнесін төменнен көріңіз.', '3D is unavailable in this browser. See awning photos and video below.'],
};

let language = 'ru';
try { language = localStorage.getItem('igsLanguage') || language; } catch {}
const translation = Math.max(0, ['ru', 'kz', 'en'].indexOf(language));
const t = translations => translations[translation];

function swatchBackground(bands) {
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

function initViewer(section) {
  const stage = section.querySelector('.awning-stage');
  const canvas = stage.querySelector('canvas');
  const viewActions = stage.querySelector('.awning-view-actions');
  const fallback = section.querySelector('.awning-viewer-fallback');
  const hint = stage.querySelector('.awning-viewer-hint');
  const action = section.querySelector('.awning-motion-button');
  const tabs = [...section.querySelectorAll('.awning-model-tab')];
  const info = section.querySelector('#awning-model-description');
  const finishPicker = section.querySelector('.awning-finishes');
  const finishChoices = finishPicker.querySelector('.awning-finish-choices');
  const finishSelections = ['7024', '1476', '2165'];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stackedViewer = matchMedia('(max-width: 900px)');
  let index = 0;
  let requestedIndex = 0;
  let slide;
  let renderer;
  let activeModel;
  let progress = 1;
  let target = 1;
  let transition;
  let frame;
  let controls;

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
  }

  function applyFinish() {
    const frame = models[index].kind === 'cassette';
    const choice = (frame ? frames : fabrics).find(([code]) => code === finishSelections[index]);
    const bands = frame ? [[choice[2][0], 1]] : choice[2];
    const name = frame ? `RAL ${choice[0]} · ${t(choice[1])}`
      : [choice[1], choice[0]].filter(Boolean).join(' · ');
    finishPicker.querySelector('.awning-finish-current').textContent = name;
    finishPicker.querySelector('.awning-finish-sample').style.background = swatchBackground(bands);
    if (frame) activeModel.setFinish(choice[2]);
    else activeModel.setFabric(bands);
    requestRender();
  }

  function prepareFinishPicker() {
    const frame = models[index].kind === 'cassette';
    finishPicker.open = false;
    finishPicker.hidden = false;
    finishPicker.querySelector('.awning-finish-label').textContent = t(frame ? labels.frameFinish : labels.fabricFinish);
    finishChoices.replaceChildren();
    const groups = frame ? [[labels.frameFinish, frames]] : [[labels.solid, solidFabrics], [labels.striped, stripedFabrics]];
    for (const [legendText, choices] of groups) {
      const fieldset = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = t(legendText);
      fieldset.append(legend);
      for (const [code, name, colors] of choices) {
        const label = document.createElement('label');
        const radio = document.createElement('input');
        const sample = document.createElement('span');
        const caption = document.createElement('span');
        const optionName = frame ? t(name) : name;
        radio.type = 'radio';
        radio.name = 'awning-finish';
        radio.value = code;
        radio.checked = finishSelections[index] === code;
        radio.setAttribute('aria-label', [frame ? `RAL ${code}` : code, optionName].filter(Boolean).join(' · '));
        label.title = radio.getAttribute('aria-label');
        sample.className = 'awning-finish-swatch';
        sample.style.background = swatchBackground(frame ? [[colors[0], 1]] : colors);
        caption.textContent = code;
        label.append(radio, sample, caption);
        fieldset.append(label);
      }
      finishChoices.append(fieldset);
    }
    applyFinish();
  }

  finishChoices.addEventListener('change', event => {
    if (!renderer || !event.target.matches('input[type=radio]')) return;
    finishSelections[index] = event.target.value;
    applyFinish();
  });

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
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function resetView() {
    const windowAwning = models[index].kind === 'window';
    controls.target.set(0, windowAwning ? 0.02 : 0.59, windowAwning ? 0.60 : 1.33);
    const mobileScale = Math.max(1, 1.19 / camera.aspect);
    const offset = windowAwning ? new Vector3(4.15, 1.05, 5.45) : new Vector3(5.15, -3.4, 5.5);
    camera.position.copy(controls.target).add(offset.multiplyScalar(mobileScale));
    controls.update();
    requestRender();
  }

  function showModel(next) {
    index = next;
    updateDescription();
    if (!renderer) return;
    transition = null;
    progress = target = 1;
    activeModel?.group.removeFromParent();
    const { kind } = models[index];
    if (!cache.has(kind)) cache.set(kind, makeAwning(kind));
    activeModel = cache.get(kind);
    scene.add(activeModel.group);
    activeModel.update(progress);
    prepareFinishPicker();
    action.textContent = t(labels.close);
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

  function toggleAwning() {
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
    action.hidden = true;
    viewActions.hidden = true;
    hint.hidden = true;
    finishPicker.hidden = true;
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
    if (reducedMotion.matches && slide) select(requestedIndex);
  });
  scene.add(makeShadow());

  canvas.addEventListener('keydown', event => {
    const operation = { '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut', Home: 'reset' }[event.key]
      || (event.key.startsWith('Arrow') ? event.key : '');
    if (!operation) return;
    event.preventDefault();
    moveView(operation);
  });
  viewButtons.forEach(button => button.addEventListener('click', () => moveView(button.dataset.viewAction)));
  action.addEventListener('click', toggleAwning);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    if (frame) cancelAnimationFrame(frame);
    select(requestedIndex);
    showFallback();
  });
  new ResizeObserver(() => { if (renderer) resize(); }).observe(stage);
  function placeMotionButton() {
    if (!renderer) return;
    const destination = stackedViewer.matches ? viewActions : info;
    if (action.parentElement !== destination) {
      const focused = document.activeElement === action;
      if (stackedViewer.matches) destination.prepend(action);
      else destination.append(action);
      if (focused) action.focus({ preventScroll: true });
    }
    hint.hidden = stackedViewer.matches;
  }
  stackedViewer.addEventListener('change', placeMotionButton);
  placeMotionButton();
  canvas.hidden = false;
  action.hidden = false;
  viewActions.hidden = false;
  resize();
  showModel(0);
  section.dataset.ready = 'true';
}

const section = document.querySelector('.awning-viewer');
if (section) initViewer(section);
