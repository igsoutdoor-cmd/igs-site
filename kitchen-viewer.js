import { initViewer, viewerLabels } from './product-viewer.js?v=atelier-20261212';
import { makeKitchen } from './kitchen-model.js?v=atelier-20261212';

const section = document.querySelector('.kitchen-viewer');
if (section) initViewer(section, {
  models: [{
    kind: 'kitchen',
    title: ['Кухня IGS', 'IGS асүйі', 'IGS kitchen'],
    description: [
      'Слева — мойка с гибким смесителем и холодильник. В центре — гриль с вертелом. Справа — рабочая поверхность.',
      'Сол жақта иілгіш шүмегі бар жуғыш пен тоңазытқыш, ортасында істігі бар гриль, оң жақта ас дайындайтын орын бар.',
      'The sink with a flexible tap and the fridge are on the left. The grill and spit are in the centre, with a prep counter on the right.',
    ],
    use: ['Прямая компоновка', 'Бір қатарлы асүй', 'Straight layout'],
    detail: ['Цена за полный комплект', 'Толық жиынтықтың бағасы', 'Price for the complete set'],
    price: ['2 500 000 ₸', '2 500 000 ₸', '2,500,000 ₸'],
  }],
  labels: {
    ...viewerLabels,
    heading: ['Уличная кухня в 3D', 'Аула асүйі 3D форматында', 'Outdoor kitchen in 3D'],
    open: ['Открыть гриль', 'Грильді ашу', 'Open grill'],
    close: ['Закрыть гриль', 'Грильді жабу', 'Close grill'],
    fallback: [
      '3D недоступно в этом браузере. Фотографии и видео кухни есть ниже.',
      'Бұл браузерде 3D қолжетімсіз. Асүйдің фотолары мен бейнесін төменнен көріңіз.',
      '3D is unavailable in this browser. See the kitchen photos and video below.',
    ],
  },
  makeModel: makeKitchen,
  view: () => ({ center: [0, .72, 0], offset: [-1.42, 1.22, 3.04], minAspect: 1.43 }),
  locationView: (_, id) => ({
    center: [.04, .79, .04], minAspect: 1.27,
    offset: { cafe: [-1.8, 1.14, 3.94], garden: [-1.32, 1.29, 4.03], pool: [-2.73, 1.66, 3.37] }[id],
  }),
  shadow: { width: 4.7, depth: 1.84, y: -.008, z: 0 },
  initialProgress: 0, initialTarget: 0, minDistance: 1.94, installedDistance: 2.71, installedLimit: 7.5,
  finishes: [],
});
