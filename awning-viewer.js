import { initViewer, viewerLabels } from './product-viewer.js?v=awning-weather-20261214';
import { makeAwning } from './awning-models.js?v=vista-20261212';
import { dicksonMotifs, dicksonSolids, dicksonStripes } from './awning-dickson-fabrics.js';
import { solidFabrics, stripedFabrics } from './awning-fabrics.js';

const frames = [
  ['9005', ['Чёрный', 'Қара', 'Black'], ['#15171a', '#25272b']],
  ['9016', ['Белый', 'Ақ', 'White'], ['#f1f0ea', '#d8d8d3']],
  ['7024', ['Антрацит', 'Антрацит', 'Anthracite'], ['#474a50', '#393d44']],
];

const terraceDimensions = ['Ширина 7 м · Вылет 4 м', 'Ені 7 м · Шығыңқы ұзындығы 4 м', 'Width 7 m · Projection 4 m'];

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
    detail: terraceDimensions,
    price: ['100 000 ₸/м²', '100 000 ₸/м²', '100,000 ₸/m²'],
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
    detail: terraceDimensions,
    price: ['85 000 ₸/м²', '85 000 ₸/м²', '85,000 ₸/m²'],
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
    detail: ['Ширина 2 м · Вылет 1,5 м', 'Ені 2 м · Шығыңқы ұзындығы 1,5 м', 'Width 2 m · Projection 1.5 m'],
    price: ['85 000 ₸/м²', '85 000 ₸/м²', '85,000 ₸/m²'],
  },
];

const labels = {
  heading: ['Маркизы в 3D', '3D форматындағы маркизалар', 'Awnings in 3D'],
  modelList: ['Тип маркизы', 'Маркиза түрі', 'Awning type'],
  open: ['Раскрыть\nмаркизу', 'Маркизаны ашу', 'Extend awning'],
  close: ['Сложить\nмаркизу', 'Маркизаны жинау', 'Retract awning'],
  fabricFinish: ['Ткань', 'Мата', 'Fabric'],
  windLoad: ['Ветровая нагрузка до 25 м/с', 'Жел жүктемесі 25 м/с дейін', 'Wind load up to 25 m/s'],
  productionTime: ['Срок изготовления от 10 до 30 рабочих дней', 'Дайындау мерзімі 10–30 жұмыс күні', 'Production time of 10–30 working days'],
  solid: ['Sauleda · Однотонные', 'Sauleda · Бір түсті', 'Sauleda · Solid'],
  striped: ['Sauleda · Полосатые', 'Sauleda · Жолақты', 'Sauleda · Striped'],
  dicksonSolid: ['Dickson · Однотонные', 'Dickson · Бір түсті', 'Dickson · Solid'],
  dicksonStripe: ['Dickson · Полосатые', 'Dickson · Жолақты', 'Dickson · Striped'],
  dicksonOpera: ['Dickson · Opera', 'Dickson · Opera', 'Dickson · Opera'],
  fallback: ['3D недоступно в этом браузере. Ниже есть фото и видео маркиз.', 'Бұл браузерде 3D қолжетімсіз. Маркизалардың фотолары мен бейнесін төменнен көріңіз.', '3D is unavailable in this browser. See awning photos and video below.'],
};

const section = document.querySelector('.awning-viewer');
if (section) initViewer(section, {
  models,
  labels: { ...viewerLabels, ...labels },
  makeModel: makeAwning,
  view: kind => kind === 'window'
    ? { center: [0, 0.02, 0.60], offset: [4.15, 1.05, 5.45] }
    : { center: [0, 0.59, 1.33], offset: [3.92, 2.15, 5.85], minAspect: 1.33 },
  finishes: [
    {
      selector: '.awning-profile-finish',
      forModel: kind => ({
        key: `${kind}-profile`, initial: kind === 'cassette' ? '7024' : '9016', title: viewerLabels.frameFinish,
        groups: [[viewerLabels.frameFinish, frames]], profile: true,
      }),
    },
    {
      selector: '.awning-fabric-finish',
      forModel: kind => ({
        key: kind, initial: { cassette: '8488', open: '1476', window: '2165' }[kind], title: labels.fabricFinish,
        groups: [[labels.solid, solidFabrics], [labels.striped, stripedFabrics],
          [labels.dicksonSolid, dicksonSolids], [labels.dicksonStripe, dicksonStripes], [labels.dicksonOpera, dicksonMotifs]],
      }),
    },
  ],
});
