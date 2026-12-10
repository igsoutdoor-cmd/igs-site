// Screen colours reconstructed from the photographed Dickson catalogue.
const solid = (code, name, color) => [code, name, [[color, 1]]];
const stripe = (code, name, repeatCm, bands) => [code, name, bands, { repeatCm }];
const halo = (base, thread) => [[base, 23], [thread, 1], [base, 23], [thread, 1],
  [base, 3], [thread, 1], [base, 23], [thread, 1], [base, 24]];

export const dicksonSolids = [
  solid('7133', 'Naturel', '#f0eddd'),
  solid('7548', 'Ivoire', '#d9cba9'),
  solid('0681', 'Dune', '#b4a181'),
  solid('U404', 'Citron Chiné', '#c8ba96'),
  solid('8904', 'Lin Chiné', '#b4a99a'),
  solid('U810', 'Craie Link', '#c4b6a0'),
  solid('U811', 'Hêtre Link', '#98846d'),
  solid('0613', 'Marron', '#795035'),
  solid('U224', 'Brownie', '#49342a'),
  solid('6088', 'Gris', '#a3a2a0'),
  solid('U785', 'Cèpe Link', '#797468'),
  solid('8203', 'Ardoise', '#5a5c59'),
  solid('U104', 'Flanelle Chiné', '#666c6c'),
  solid('U786', 'Etain Link', '#5f6465'),
  solid('U787', 'Jais Link', '#373837'),
  solid('6028', 'Noir', '#191a1a'),
  solid('U808', 'Magma Link', '#d94e28'),
  solid('8777', 'Safran', '#c92c25'),
  solid('0020', 'Vermillon', '#c36d30'),
  solid('U170', 'Pink', '#bd3367'),
  solid('3914', 'Rouge', '#b91e36'),
  solid('8206', 'Bordeaux', '#782b3b'),
  solid('8204', 'Bleuet', '#4d7597'),
  solid('U795', 'Céleste Link', '#455e7e'),
  solid('0017', 'Bleu', '#0959a4'),
  solid('6687', 'Forêt', '#173d32'),
  solid('U789', 'Pin Link', '#403f2c'),
];

export const dicksonStripes = [
  stripe('8931', 'Sienne Gris Foncé', 30, [['#777875', 49], ['#282a2d', 3], ['#c6c3b7', 45], ['#282a2d', 3]]),
  stripe('D534', 'Harmonie Gris', 30, [['#555757', 50], ['#93918b', 50]]),
  stripe('D325', 'Craft Dark Grey', 30, [['#66645c', 48], ['#b1a68f', 1], ['#4f5050', 50], ['#ada692', 1]]),
  stripe('D537', 'Halo Noir', 20, halo('#262625', '#a69f89')),
  stripe('D555', 'Harmonie Brun', 30, [['#504438', 50], ['#766958', 50]]),
  stripe('8614', 'Hardelot Vert', 30, [['#a69f7a', 34], ['#d9cdae', 35], ['#667345', 5], ['#8c9275', 26]]),
  stripe('D100', 'Sienne Beige', 30, [['#85745f', 49], ['#302827', 4], ['#d6c6b6', 43], ['#302827', 4]]),
  stripe('D303', 'Sienne Jaune', 30, [['#d1a33f', 51], ['#6b665b', 3], ['#8f8d86', 43], ['#6b665b', 3]]),
  stripe('D553', 'Horizon Blé', 7.5, [['#c78b4d', 44], ['#e6cfac', 2], ['#c78b4d', 4], ['#e6cfac', 2],
    ['#c78b4d', 4], ['#e6cfac', 2], ['#c78b4d', 42]]),
  stripe('D552', 'Archipel Or', 15, [['#dfd1b5', 24], ['#64818a', 2], ['#dfd1b5', 10], ['#3d616e', 2],
    ['#b97f47', 8], ['#5b7b89', 3], ['#e4d7bd', 3], ['#334e61', 2], ['#e4d7bd', 3], ['#8f433a', 2],
    ['#e4d7bd', 3], ['#334e61', 2], ['#e4d7bd', 3], ['#5b7b89', 3], ['#b97f47', 8], ['#3d616e', 2], ['#dfd1b5', 20]]),
  stripe('D302', 'Sienne Vert', 30, [['#85977f', 48], ['#d9d3bc', 4], ['#44664e', 44], ['#d9d3bc', 4]]),
  stripe('D321', 'Pencil Bleu', 30, [['#7097ac', 58], ['#537587', 2], ['#8dabb9', 9], ['#537587', 2],
    ['#8dabb9', 9], ['#537587', 2], ['#8dabb9', 9], ['#537587', 2], ['#8dabb9', 7]]),
  stripe('D540', 'Fjord Fougère', 2.6, [['#829778', 62], ['#283d33', 7], ['#829778', 6],
    ['#283d33', 7], ['#829778', 6], ['#283d33', 7], ['#829778', 5]]),
  stripe('D541', 'Halo Olive', 20, halo('#303c2c', '#aea58b')),
  stripe('D545', 'Halo Outremer', 20, halo('#252d43', '#b6a68a')),
  stripe('8211', 'Sienne Rouge', 30, [['#9c4448', 47], ['#58272f', 5], ['#dfcdb4', 43], ['#58272f', 5]]),
  stripe('D329', 'Craft Red', 30, [['#aa4c3e', 46], ['#c89380', 1], ['#713b38', 52], ['#ae8271', 1]]),
];

function ondee(paint, width, height) {
  paint.fillStyle = '#393f44';
  paint.fillRect(0, 0, width, height);
  paint.fillStyle = '#6c7378';
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 9; column++) {
      const x = (column + 0.5 + Math.sin(row * 1.6 + column) * 0.28) * width / 9;
      const y = (row + 0.5 + Math.cos(column * 1.1) * 0.22) * height / 5;
      if ((row * 3 + column) % 7 < 2) continue;
      paint.beginPath();
      paint.ellipse(x, y, (0.018 + (column % 3) * 0.008) * width, (0.04 + (row % 3) * 0.012) * height, 0.1, 0, Math.PI * 2);
      paint.fill();
    }
  }
}

function canopee(paint, width, height) {
  paint.save();
  paint.scale(width / 100, height / 100);
  paint.fillStyle = '#353e38';
  paint.fillRect(0, 0, 100, 100);
  paint.strokeStyle = '#788476';
  paint.lineWidth = 2.7;
  paint.beginPath();
  paint.moveTo(6, 100);
  paint.bezierCurveTo(44, 72, 11, 58, 47, 43);
  paint.bezierCurveTo(82, 28, 64, 15, 96, 0);
  paint.stroke();
  paint.fillStyle = '#505e50';
  for (const [x, y, angle] of [[25, 77, -0.3], [39, 66, 0.9], [42, 45, 0.5], [62, 40, -0.6], [77, 24, 0.7], [86, 12, -0.45]]) {
    paint.beginPath();
    paint.ellipse(x, y, 10, 4, angle, 0, Math.PI * 2);
    paint.fill();
  }
  paint.restore();
}

export const dicksonMotifs = [
  ['J431', 'Ondée Carbone', [['#393f44', 1]], { repeatCm: 120, repeatDepthCm: 63.5, paintMotif: ondee }],
  ['J434', 'Canopée Sauge', [['#353e38', 1]], { repeatCm: 120, repeatDepthCm: 129.6, paintMotif: canopee }],
];
