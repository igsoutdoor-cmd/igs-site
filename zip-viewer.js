import { initViewer, viewerLabels } from './product-viewer.js?v=mobile-finishes-20261210';
import { makeZip } from './zip-models.js?v=privacy-20261210';

const price = ['85 000 ₸/м²', '85 000 ₸/м²', '85,000 ₸/m²'];

const models = [
  {
    kind: 'standalone',
    price,
    name: ['Отдельно', 'Жеке', 'Standalone'],
    title: ['ZIP-система с направляющими', 'Бағыттауыштары бар ZIP жүйесі', 'ZIP screen with side guides'],
    description: [
      'Полотно наматывается на вал внутри верхнего короба. Боковые направляющие удерживают края ткани, а нижняя планка движется вместе с полотном.',
      'Мата үстіңгі қораптың ішіндегі білікке оралады. Бүйірлік бағыттауыштар матаның шеттерін ұстап тұрады, ал төменгі планка матамен бірге қозғалады.',
      'The fabric rolls onto a tube inside the top cassette. The side guides hold the fabric edges while the bottom rail travels with the screen.',
    ],
    use: ['Для существующих проёмов', 'Дайын ойықтарға арналған', 'For existing openings'],
    detail: ['Компактный короб 108 × 108 мм', 'Ықшам қорап 108 × 108 мм', '108 × 108 mm compact cassette'],
  },
  {
    kind: 'pergola',
    price,
    name: ['В перголе', 'Пергола ішінде', 'In a pergola'],
    title: ['ZIP-система в перголе', 'Перголаға кіріктірілген ZIP жүйесі', 'ZIP screen built into a pergola'],
    description: [
      'Короб размещён под балкой, а направляющие примыкают к стойкам. Поднимите полотно, чтобы увидеть открытый проём.',
      'Қорап арқалық астына орналасады, ал бағыттауыштар тіреулерге жанасады. Ойықтың қалай ашылатынын көру үшін пердені көтеріңіз.',
      'The cassette sits below the beam and the side guides meet the posts. Raise the screen to see the opening unobstructed.',
    ],
    use: ['Для боковых проёмов перголы', 'Перголаның бүйірлік ойықтарына арналған', 'For side openings in a pergola'],
    detail: ['Единый цвет профиля', 'Профильдер бір түсте', 'Matching profile colours'],
  },
];

const frames = [
  ['white', ['Белый', 'Ақ', 'White'], ['#e8e9e7', '#cfd2d0']],
  ['anthracite', ['Антрацит', 'Антрацит', 'Anthracite'], ['#383d43', '#2d3238']],
];
const fabrics = [
  ['P4201', ['Белый', 'Ақ', 'White'], [['#d7d3d0', 1]]],
  ['P4202', ['Кремовый', 'Крем түсті', 'Cream'], [['#c5b7ab', 1]]],
  ['P4205', ['Светло-серый', 'Ашық сұр', 'Light grey'], [['#959492', 1]]],
  ['P4106', ['Тёмно-серый', 'Қою сұр', 'Dark grey'], [['#1c1f1d', 1]]],
];
const fabricTitle = ['Ткань Screen 3%', 'Screen 3% матасы', 'Screen 3% fabric'];

const section = document.querySelector('.zip-viewer');
if (section) initViewer(section, {
  models,
  labels: {
    ...viewerLabels,
    heading: ['ZIP-системы в 3D', 'ZIP жүйелері 3D форматында', 'ZIP screens in 3D'],
    modelList: ['Вариант установки', 'Орнату нұсқасы', 'Installation option'],
    open: ['Опустить штору', 'Пердені түсіру', 'Lower screen'],
    close: ['Поднять штору', 'Пердені көтеру', 'Raise screen'],
    zipPrivacy: [
      'Днём, когда снаружи светлее, опущенная ZIP-штора скрывает пространство от взглядов с улицы и сохраняет обзор изнутри. Вечером при включённом свете внутри видимость с улицы может усилиться.',
      'Күндіз сыртта жарық көбірек болғанда, түсірілген ZIP пердесі ішкі кеңістікті сырт көзден қалқалайды әрі іштен сыртты көруге мүмкіндік береді. Кешке іште жарық қосылса, сырттан ішкі кеңістік анығырақ көрінуі мүмкін.',
      'In daylight, when it is brighter outside, the lowered ZIP screen shields the space from outside view and preserves the view out. At night, interior lighting can make it easier to see in from outside.',
    ],
    fallback: [
      '3D недоступно в этом браузере. Фото и видео ZIP-систем есть ниже.',
      'Бұл браузерде 3D қолжетімсіз. ZIP жүйелерінің фотолары мен бейнесін төменнен көріңіз.',
      '3D is unavailable in this browser. See ZIP screen photos and video below.',
    ],
  },
  makeModel: makeZip,
  view: kind => kind === 'pergola'
    ? { center: [0, 1.29, 0.08], offset: [3.86, 2.7, 6.89], minAspect: 1.16 }
    : { center: [0, 1.24, 1.43], offset: [2.15, 1.28, 5.25], minAspect: 1.16 },
  shadow: { width: 6.2, depth: 4.9, y: -0.021, z: 0.58 },
  initialProgress: 0.76,
  preserveMotion: true,
  finishes: [
    {
      selector: '.zip-profile',
      forModel: () => ({
        key: 'profile', initial: 'anthracite', title: viewerLabels.frameFinish,
        groups: [[viewerLabels.frameFinish, frames]], profile: true, showCode: false,
      }),
    },
    {
      selector: '.zip-fabric',
      forModel: () => ({ key: 'fabric', initial: 'P4202', title: fabricTitle, groups: [[fabricTitle, fabrics]] }),
    },
  ],
});
