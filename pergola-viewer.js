import { initViewer, viewerLabels } from './product-viewer.js?v=pergola-3d-20261211';
import { makePergola, paintPergolaFabric } from './pergola-models.js?v=20261211';

const models = [
  {
    kind: 'bioclimatic',
    name: ['Биоклиматическая', 'Биоклиматтық', 'Bioclimatic'],
    title: ['Поворотные ламели', 'Бұрылмалы ламельдер', 'Adjustable louvers'],
    description: [
      'Алюминиевые ламели поворачиваются синхронно. Тёплые световые линии встроены в ламели и раму.',
      'Алюминий ламельдер бірге бұрылады. Жылы түсті жарық жолақтары ламельдер мен жақтауға кіріктірілген.',
      'The aluminium louvers tilt together. Warm light strips are built into the louvers and frame.',
    ],
    use: ['Алюминиевая кровля', 'Алюминий шатыр', 'Aluminium roof'],
    detail: ['Поворот ламелей для регулировки тени', 'Көлеңкені ламельдерді бұру арқылы реттеу', 'Tilt the louvers to adjust the shade'],
  },
  {
    kind: 'tent',
    name: ['Тентовая', 'Тентті', 'Retractable fabric'],
    title: ['Складной тент', 'Жиналмалы тент', 'Folding fabric canopy'],
    description: [
      'Полотно движется по направляющим и собирается складками у задней балки. Тёплая подсветка встроена в поперечные профили.',
      'Мата бағыттауыштармен қозғалып, артқы арқалықтың жанына қатпарланып жиналады. Жылы түсті жарық көлденең профильдерге кіріктірілген.',
      'The canopy slides along the tracks and folds back to the rear beam. Warm light strips are built into the crossbars.',
    ],
    use: ['Складное ПВХ-полотно', 'Жиналмалы ПВХ мата', 'Folding PVC canopy'],
    detail: ['Три цвета ткани', 'Матаның үш түсі', 'Three fabric colours'],
  },
];

const profiles = [
  ['anthracite', ['Антрацит', 'Антрацит', 'Anthracite'], ['#363b40', '#40454a']],
  ['white', ['Белый', 'Ақ', 'White'], ['#ecece7', '#deded9']],
];

const fabricTitle = ['Цвет тентовой ткани', 'Тент матасының түсі', 'Canopy fabric colour'];
const fabrics = [
  ['FRS9850BL', ['Жемчужно-белый', 'Інжу ақ', 'Pearl white'], '#e3e0d8'],
  ['FRS8850BL', ['Слоновая кость', 'Піл сүйегі түстес', 'Ivory yellow'], '#c5b995'],
  ['FRS7850BL', ['Серый', 'Сұр', 'Grey'], '#65696c'],
].map(([code, name, color]) => [
  code, name, [[color, 1]],
  { paintMotif: (context, width, height) => paintPergolaFabric(context, width, height, color) },
]);

const section = document.querySelector('.pergola-viewer');
if (section) initViewer(section, {
  models,
  labels: {
    ...viewerLabels,
    heading: ['Перголы в 3D', 'Перголалар 3D форматында', 'Pergolas in 3D'],
    modelList: ['Тип перголы', 'Пергола түрі', 'Pergola type'],
    open: ['Открыть крышу', 'Шатырды ашу', 'Open roof'],
    close: ['Закрыть крышу', 'Шатырды жабу', 'Close roof'],
    lightOn: ['Включить свет', 'Жарықты қосу', 'Turn lights on'],
    lightOff: ['Выключить свет', 'Жарықты өшіру', 'Turn lights off'],
    fallback: [
      '3D недоступно в этом браузере. Фото и видео обеих пергол есть ниже.',
      'Бұл браузерде 3D қолжетімсіз. Екі перголаның фотосы мен бейнесі төменде.',
      '3D is unavailable in this browser. See photos and videos of both pergolas below.',
    ],
  },
  makeModel: makePergola,
  view: () => ({ center: [0, 1.26, 0], offset: [4.65, .16, 6.55], minAspect: 1.40 }),
  shadow: { width: 6.7, depth: 6.05, y: -.07, z: .02 },
  initialProgress: 0,
  initialTarget: 0,
  preserveMotion: true,
  finishes: [
    {
      selector: '.pergola-profile',
      forModel: () => ({
        key: 'profile', initial: 'anthracite', title: viewerLabels.frameFinish,
        groups: [[viewerLabels.frameFinish, profiles]], profile: true, showCode: false,
      }),
    },
    {
      selector: '.pergola-fabric',
      forModel: kind => kind === 'tent' && ({
        key: 'fabric', initial: 'FRS9850BL', title: fabricTitle, groups: [[fabricTitle, fabrics]],
      }),
    },
  ],
});
