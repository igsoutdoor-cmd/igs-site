import { initViewer, viewerLabels } from './product-viewer.js?v=vista-20261212';
import { makeGlazing } from './glazing-models.js?v=vista-20261212';

const framedPrice = ['250 000 ₸/м²', '250 000 ₸/м²', '250,000 ₸/m²'];
const framelessPrice = ['150 000 ₸/м²', '150 000 ₸/м²', '150,000 ₸/m²'];
const framedName = ['Рамное', 'Жақтаулы', 'Framed'];
const framelessName = ['Безрамное', 'Жақтаусыз', 'Frameless'];
const choices = { framed: false, split: false };
const models = [
  {
    kind: 'sliding',
    name: ['Раздвижное', 'Жылжымалы', 'Sliding'],
    get price() { return choices.framed ? framedPrice : framelessPrice; },
    get title() {
      return choices.framed
        ? ['Рамное остекление', 'Жақтаулы әйнектеу', 'Framed sliding glass']
        : ['Безрамное остекление', 'Жақтаусыз әйнектеу', 'Frameless sliding glass'];
    },
    get description() {
      return choices.split
        ? ['Центральные створки расходятся к краям. Проход остаётся посередине.',
          'Ортадағы екі жақтау екі шетке жылжып, ортасында өтетін жол ашылады.',
          'The two centre panels slide apart, leaving a clear passage in the middle.']
        : ['Створки поочерёдно сдвигаются к одной стойке, освобождая проход с другой стороны.',
          'Әйнектер бірінен соң бірі бір тірекке қарай жылжып, екінші жақтан жол ашады.',
          'The panels slide in sequence towards one post, opening a passage on the other side.'];
    },
    get use() {
      return choices.framed
        ? ['У каждой створки есть рама', 'Әр әйнектің өз жақтауы бар', 'Each panel has its own frame']
        : ['Без вертикальных рам между стёклами', 'Әйнектер арасында тік жақтау жоқ', 'No vertical frames between panes'];
    },
    detail: ['Параллельные направляющие', 'Параллель бағыттауыштар', 'Parallel tracks'],
  },
  {
    kind: 'folding', price: framedPrice,
    name: ['Гармошка', 'Жиналмалы', 'Bi-fold'],
    title: ['Стеклянная гармошка', 'Жиналмалы әйнек', 'Bi-fold glazing'],
    description: ['Створки соединены петлями. При открывании они складываются попарно у боковой стойки.',
      'Топсалармен жалғанған әйнектер ашылғанда бүйір тіректің жанына жұп-жұбымен жиналады.',
      'Hinged panels fold in pairs and stack together beside one post.'],
    use: ['Широкий проход', 'Кең өткел', 'Wide opening'],
    detail: ['Нужно место для поворота створок', 'Әйнектерді бұруға орын қажет', 'Allow space for the panels to swing'],
  },
  {
    kind: 'guillotine', price: framedPrice,
    name: ['Гильотина', 'Гильотина', 'Guillotine'],
    title: ['Вертикальный подъём', 'Тік көтеру жүйесі', 'Vertical sliding glass'],
    description: ['Верхние секции опускаются вдоль боковых направляющих. В открытом положении они стоят за нижним стеклом.',
      'Үстіңгі әйнектер бүйірдегі бағыттауыштармен төмен түсіп, төменгі әйнектің артына жиналады.',
      'The upper panes travel down side guides and stack beside the fixed bottom pane.'],
    use: ['Нижняя секция неподвижна', 'Төменгі бөлік қозғалмайды', 'Fixed lower pane'],
    detail: ['Без распахивания створок', 'Әйнектер сыртқа ашылмайды', 'No swing clearance needed'],
  },
  {
    kind: 'panorama',
    name: ['В перголе', 'Перголада', 'In a pergola'],
    title: ['Четыре стороны перголы', 'Перголаның төрт жағы', 'Four sides of a pergola'],
    description: ['Спереди — безрамные створки, сзади — рамные. Слева — гармошка, справа — гильотина. Откройте все стороны одной кнопкой.',
      'Алдында жақтаусыз, артында жақтаулы әйнек. Сол жақта жиналмалы жүйе, оң жақта гильотина. Барлығын бір батырмамен ашыңыз.',
      'Frameless at the front, framed at the back. Bi-fold on the left, guillotine on the right. Open all four with one button.'],
    use: ['Безрамное — 150 000 ₸/м²', 'Жақтаусыз — 150 000 ₸/м²', 'Frameless · 150,000 ₸/m²'],
    detail: ['Остальные системы — 250 000 ₸/м²', 'Қалған жүйелер — 250 000 ₸/м²', 'Other systems · 250,000 ₸/m²'],
    price: ['', '', ''],
    actions: {
      open: ['Открыть все', 'Барлығын ашу', 'Open all'],
      close: ['Закрыть все', 'Барлығын жабу', 'Close all'],
    },
  },
];
const frames = [
  ['white', ['Белый', 'Ақ', 'White'], ['#e8e9e7', '#cfd2d0']],
  ['anthracite', ['Антрацит', 'Антрацит', 'Anthracite'], ['#383d43', '#2d3238']],
];

const section = document.querySelector('.glazing-viewer');
if (section) {
  const viewer = initViewer(section, {
    models,
    labels: {
      ...viewerLabels,
      heading: ['Остекление в 3D', 'Әйнектеу 3D форматында', 'Glazing in 3D'],
      modelList: ['Вид остекления', 'Әйнектеу түрі', 'Glazing type'],
      framedName, framelessName,
      oneWay: ['В одну сторону', 'Бір жаққа', 'To one side'],
      twoWays: ['В обе стороны', 'Екі жаққа', 'To both sides'],
      open: ['Открыть', 'Ашу', 'Open'],
      close: ['Закрыть', 'Жабу', 'Close'],
      fallback: [
        '3D недоступно в этом браузере. Фотографии и видео остекления есть ниже.',
        'Бұл браузерде 3D қолжетімсіз. Әйнектеудің фотолары мен бейнесін төменнен көріңіз.',
        '3D is unavailable in this browser. See the glazing photos and video below.',
      ],
    },
    makeModel: kind => makeGlazing(kind, choices),
    view: kind => kind === 'panorama'
      ? { center: [0, 1.29, .08], offset: [3.98, 2.44, 6.82], minAspect: 1.15 }
      : { center: [.12, 1.18, 1.43], offset: [2.16, 1.16, 5.36], minAspect: 1.15 },
    locationView: kind => kind === 'panorama'
      ? { center: [0, 1.3, .08], offset: [4.52, 2.09, 7.2], minAspect: 1.18 }
      : { center: [.12, 1.18, 1.43], offset: [2.29, 1.18, 5.97], minAspect: 1.13 },
    shadow: { width: 6.2, depth: 4.9, y: -.021, z: .58 },
    initialProgress: 0, initialTarget: 0,
    finishes: [{
      selector: '.glazing-profile',
      forModel: () => ({
        key: 'profile', initial: 'anthracite', title: viewerLabels.frameFinish,
        groups: [[viewerLabels.frameFinish, frames]], profile: true, showCode: false,
      }),
    }],
  });
  for (const button of section.querySelectorAll('[data-glazing]')) {
    button.addEventListener('click', () => {
      const key = button.dataset.glazing;
      if (button.getAttribute('aria-pressed') === 'true') return;
      choices[key] = button.value === 'true';
      for (const option of button.parentElement.children) option.setAttribute('aria-pressed', String(option === button));
      viewer?.refreshVariant(choices[key]);
    });
  }
}
