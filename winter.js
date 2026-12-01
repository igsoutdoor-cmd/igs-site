(() => {
  const preferenceKey = 'igsWinterDecorations';
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const labels = {
    ru: 'Новогодние эффекты',
    kz: 'Жаңа жылдық безендіру',
    en: 'Holiday effects',
  };

  let enabled = true;
  let language = 'ru';
  try {
    enabled = localStorage.getItem(preferenceKey) !== 'off';
    language = localStorage.getItem('igsLanguage');
  } catch {
    // The controls still work when storage is unavailable.
  }

  const snow = document.createElement('div');
  snow.className = 'winter-snow';
  snow.setAttribute('aria-hidden', 'true');

  const hat = document.createElement('span');
  hat.className = 'winter-hat';
  hat.setAttribute('aria-hidden', 'true');
  hat.append(document.createElement('span'));
  const header = document.querySelector('.site-header');
  header?.querySelector('.logo-brand .brand-crop')?.append(hat);

  const garland = document.createElement('div');
  garland.className = 'winter-garland';
  garland.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < 5; index += 1) {
    const strand = document.createElement('span');
    for (let light = 0; light < 5; light += 1) {
      strand.append(document.createElement('i'));
    }
    garland.append(strand);
  }
  header?.append(garland);

  const ornaments = document.createElement('div');
  ornaments.className = 'winter-ornaments';
  ornaments.setAttribute('aria-hidden', 'true');
  ornaments.append(...Array.from({length: 3}, () => document.createElement('span')));
  document.querySelector('.hero')?.append(ornaments);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'winter-toggle';
  toggle.textContent = '❄';
  const label = Object.hasOwn(labels, language) ? labels[language] : labels.ru;
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  document.body.append(snow, toggle);

  function updateDecorations() {
    toggle.setAttribute('aria-pressed', String(enabled));
    snow.hidden = !enabled || motion.matches;
    hat.hidden = !enabled;
    garland.hidden = !enabled;
    ornaments.hidden = !enabled;

    if (snow.hidden || snow.childElementCount) return;
    const count = window.matchMedia('(max-width: 560px)').matches ? 18 : 34;
    for (let index = 0; index < count; index += 1) {
      const flake = document.createElement('span');
      const duration = 24 + Math.random() * 16;
      flake.style.setProperty('--left', `${Math.random() * 100}%`);
      flake.style.setProperty('--size', `${2 + Math.random() * 4}px`);
      flake.style.setProperty('--duration', `${duration}s`);
      flake.style.setProperty('--delay', `${-Math.random() * duration}s`);
      flake.style.setProperty('--opacity', `${0.35 + Math.random() * 0.45}`);
      flake.style.setProperty('--sway', `${7 + Math.random() * 17}px`);
      flake.style.setProperty('--sway-duration', `${4 + Math.random() * 5}s`);
      snow.append(flake);
    }
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    try {
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch {
      // Keep the current page setting when storage is unavailable.
    }
    updateDecorations();
  });

  motion.addEventListener('change', updateDecorations);
  updateDecorations();
})();
