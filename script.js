const header = document.querySelector('.site-header');
const nav = document.querySelector('.desktop-nav');

if (header && nav) {
  nav.innerHTML = `
    <div class="nav-group nav-products">
      <span class="nav-group-title">Продукция</span>
      <a href="pergolas.html">Перголы</a>
      <a href="awnings.html">Маркизы</a>
      <a href="zip.html">ZIP-системы</a>
      <a href="glazing.html">Остекление</a>
      <a href="kitchen.html">Outdoor-кухня</a>
      <a href="articles.html">Полезное</a>
      <a class="nav-stock-link" href="stock.html">В наличии</a>
    </div>
    <div class="nav-group nav-local">
      <span class="nav-group-title">По сайту</span>
      <a href="index.html#solutions">Для кого</a>
      <a href="index.html#projects">Проекты</a>
      <a href="index.html#process">Как работаем</a>
      <a href="about.html">О компании</a>
      <a href="faq.html">FAQ</a>
      <a href="articles.html">Полезное</a>
      <a href="contacts.html">Контакты</a>
    </div>`;

  let toggle = header.querySelector('.menu-toggle');
  if (!toggle) {
    toggle = document.createElement('button');
    toggle.className = 'menu-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Открыть меню');
    toggle.innerHTML = '<span></span><span></span>';
    header.append(toggle);
  }

  const phone = document.createElement('a');
  phone.className = 'header-phone';
  phone.href = 'tel:+77053333772';
  phone.textContent = '+7 705 333 37 72';
  header.insertBefore(phone, toggle);
  const headerSpace = document.createElement('div');
  headerSpace.className = 'header-space';
  header.after(headerSpace);
  const updateHeaderSpace = () => {
    if (!header.classList.contains('open')) headerSpace.style.height = `${header.offsetHeight}px`;
  };
  new ResizeObserver(updateHeaderSpace).observe(header);
  updateHeaderSpace();

  let closeTimer;

  const openMenu = () => {
    window.clearTimeout(closeTimer);
    header.classList.remove('closing');
    header.classList.add('open');
    document.body.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Закрыть меню');
  };

  const closeMenu = (afterClose) => {
    if (!header.classList.contains('open')) {
      if (afterClose) afterClose();
      return;
    }

    header.classList.add('closing');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Открыть меню');
    closeTimer = window.setTimeout(() => {
      header.classList.remove('open', 'closing');
      document.body.classList.remove('menu-open');
      if (afterClose) afterClose();
    }, 430);
  };

  toggle.addEventListener('click', () => {
    if (header.classList.contains('open') && !header.classList.contains('closing')) closeMenu();
    else openMenu();
  });

  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', event => {
    if (!header.classList.contains('open') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const destination = link.href;
    closeMenu(() => { window.location.href = destination; });
  }));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  if (document.querySelector('.hero')) {
    document.querySelector('.hero').insertAdjacentHTML('afterbegin', `
      <nav class="section-nav" aria-label="Разделы главной страницы">
        <a href="stock.html">В наличии</a>
        <a href="#solutions">Решения</a>
        <a href="#projects">Выполненные объекты</a>
        <a href="#process">Этапы работы</a>
        <a href="#request">Обсудить проект</a>
      </nav>`);
  }
}

let lastScrollY = window.scrollY;
let scrollDirection = 'down';
window.addEventListener('scroll', () => {
  const current = window.scrollY;
  if (Math.abs(current - lastScrollY) > 3) scrollDirection = current > lastScrollY ? 'down' : 'up';
  lastScrollY = current;
}, { passive: true });

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.remove('exit-up', 'exit-down');
      entry.target.classList.add('visible');
    } else {
      entry.target.classList.remove('visible');
      entry.target.classList.toggle('exit-up', scrollDirection === 'down');
      entry.target.classList.toggle('exit-down', scrollDirection === 'up');
    }
  });
}, { threshold: 0.13, rootMargin: '-5% 0px -7%' });

document.querySelectorAll('.reveal').forEach(element => observer.observe(element));

document.querySelectorAll('.faq-page details').forEach(details => {
  const summary = details.querySelector('summary');
  const answer = details.querySelector('.faq-answer');
  if (!summary || !answer) return;

  if (details.open) {
    answer.style.height = 'auto';
    answer.style.opacity = '1';
  }

  summary.addEventListener('click', event => {
    event.preventDefault();
    if (details.dataset.animating === 'true') return;
    details.dataset.animating = 'true';

    if (details.open) {
      answer.style.height = `${answer.scrollHeight}px`;
      requestAnimationFrame(() => {
        answer.style.height = '0px';
        answer.style.opacity = '0';
      });
      answer.addEventListener('transitionend', () => {
        details.open = false;
        details.dataset.animating = 'false';
      }, { once: true });
    } else {
      details.open = true;
      answer.style.height = '0px';
      answer.style.opacity = '0';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        answer.style.height = `${answer.scrollHeight}px`;
        answer.style.opacity = '1';
      }));
      answer.addEventListener('transitionend', () => {
        answer.style.height = 'auto';
        details.dataset.animating = 'false';
      }, { once: true });
    }
  });
});

const languageScript = document.createElement('script');
languageScript.src = 'i18n.js?v=desktop-restored-20261210';
document.head.append(languageScript);

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.floating-wa').forEach(link => {
  link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.52 3.48A11.87 11.87 0 0012.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.96L.06 24l6.29-1.65a11.87 11.87 0 005.7 1.45h.01c6.56 0 11.9-5.34 11.9-11.9a11.83 11.83 0 00-3.44-8.42zM12.06 21.8a9.85 9.85 0 01-5.03-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.87 9.87 0 01-1.52-5.28C2.18 6.45 6.61 2.02 12.07 2.02a9.8 9.8 0 017.02 2.91 9.8 9.8 0 012.9 7c0 5.45-4.45 9.88-9.93 9.88zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.64-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.27.49 1.7.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"/></svg>';
});
});
