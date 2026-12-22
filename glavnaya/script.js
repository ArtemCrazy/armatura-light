const catalogButton = document.querySelector('.finder__catalog');
const drop = document.querySelector('.drop');
const burger = document.querySelector('.burger');
const mobile = document.querySelector('.mobile');

const closeDrop = () => {
  drop.hidden = true;
  catalogButton.setAttribute('aria-expanded', 'false');
};

const headerBar = document.querySelector('.header__bar');
const header = document.querySelector('.header');

// Меню должно падать прямо из-под строки поиска и накрывать нижний ряд ссылок.
const placeDrop = () => {
  if (!headerBar) return;
  drop.style.top = `${Math.round(headerBar.getBoundingClientRect().height)}px`;
};

// Первый экран на ПК подгоняется под высоту окна за вычетом реальной
// высоты шапки — она теперь переменная (телефон и почта под поиском).
const setHeaderHeight = () => {
  if (!header) return;
  document.documentElement.style.setProperty('--header-h', `${Math.round(header.getBoundingClientRect().height)}px`);
};

setHeaderHeight();
window.addEventListener('resize', setHeaderHeight);

catalogButton.addEventListener('click', (event) => {
  event.stopPropagation();
  const open = drop.hidden;
  if (open) placeDrop();
  drop.hidden = !open;
  catalogButton.setAttribute('aria-expanded', String(open));
});

window.addEventListener('resize', () => {
  if (!drop.hidden) placeDrop();
});

document.addEventListener('click', (event) => {
  if (!drop.hidden && !drop.contains(event.target)) closeDrop();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !drop.hidden) {
    closeDrop();
    catalogButton.focus();
  }
});

burger.addEventListener('click', () => {
  const open = mobile.hidden;
  mobile.hidden = !open;
  burger.classList.toggle('burger--open', open);
  burger.setAttribute('aria-expanded', String(open));
});

const bot = document.querySelector('.bot');
const botToggle = document.querySelector('.bot__toggle');
const botPanel = document.getElementById('bot-panel');
const botClose = document.querySelector('.bot__close');

// Раскрытая панель заменяет капсулу: иначе «Подобрать арматуру» висит дважды.
const setBot = (open) => {
  botPanel.hidden = !open;
  bot.classList.toggle('bot--open', open);
  botToggle.setAttribute('aria-expanded', String(open));
  if (open) botClose.focus();
};

botToggle.addEventListener('click', () => setBot(botPanel.hidden));

botClose.addEventListener('click', () => {
  setBot(false);
  botToggle.focus();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !botPanel.hidden) {
    setBot(false);
    botToggle.focus();
  }
});

document.addEventListener('click', (event) => {
  if (botPanel.hidden) return;
  if (event.target.closest('.bot')) return;
  setBot(false);
});

const still = window.matchMedia('(prefers-reduced-motion: reduce)');

if (!still.matches && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js-motion');

  const photos = [...document.querySelectorAll('.tile__photo')];
  const sectionHeads = [...document.querySelectorAll('.section-head')].map((el) => [el, 0]);
  const targets = [
    ...sectionHeads,
    [document.querySelector('.catalog__list'), 0.08],
    [document.querySelector('.faq__list'), 0.08],
    [document.querySelector('.terms__cards'), 0.08],
    [document.querySelector('.request__inner'), 0.08],
    ...photos.map((photo, index) => [photo, 0.2 + Math.min(index, 11) * 0.04]),
  ];

  const watcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('reveal--in');
      watcher.unobserve(entry.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

  targets.forEach(([node, delay]) => {
    if (!node) return;
    node.classList.add('reveal');
    node.style.setProperty('--delay', `${delay.toFixed(2)}s`);
    watcher.observe(node);
  });
}

const finderField = document.querySelector('.finder__field');

if (finderField) {
  // На узком экране полная подсказка не помещается в поле и обрезается
  // на середине фразы — печатать в неё пример бессмысленно, его не видно.
  const roomy = window.matchMedia('(min-width: 26rem)');
  const hint = () => (roomy.matches ? 'Марка, диаметр или тип: ' : 'Марка или Ду: ');
  const SAMPLES = ['30с41нж', 'задвижка', 'ду 200'];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let sample = 0;
  let length = 0;
  let erasing = false;
  let timer = 0;

  const draw = () => {
    finderField.placeholder = hint() + SAMPLES[sample].slice(0, length);
  };

  roomy.addEventListener('change', draw);

  const step = () => {
    const word = SAMPLES[sample];
    let wait = erasing ? 45 : 75;

    if (!erasing && length === word.length) {
      erasing = true;
      wait = 1600;
    } else if (erasing && length === 0) {
      erasing = false;
      sample = (sample + 1) % SAMPLES.length;
      wait = 350;
    } else {
      length += erasing ? -1 : 1;
      draw();
    }

    timer = setTimeout(step, wait);
  };

  const stop = () => {
    clearTimeout(timer);
    timer = 0;
  };

  const play = () => {
    if (timer || calm.matches || finderField === document.activeElement) return;
    timer = setTimeout(step, 600);
  };

  // Пока поле в работе, подсказку не трогаем: она всё равно спрятана.
  finderField.addEventListener('focus', stop);
  finderField.addEventListener('blur', play);

  if (calm.matches) {
    length = SAMPLES[0].length;
    draw();
  } else {
    draw();
    play();
  }
}

const catalogList = document.querySelector('.catalog__list');

if (catalogList) {
  const marker = document.createElement('span');
  marker.className = 'catalog__marker catalog__marker--jump';
  catalogList.append(marker);
  catalogList.classList.add('catalog__list--live');

  let shown = false;

  const placeMarker = (tile) => {
    const list = catalogList.getBoundingClientRect();
    const cell = tile.getBoundingClientRect();

    // Пока подсветки не видно, ставим её сразу на место: иначе она приезжает
    // из прошлой плитки через всю сетку.
    if (!shown) marker.classList.add('catalog__marker--jump');

    // Границы плиток стоят на дробных координатах: если повторить их точь-в-точь,
    // крайний ряд пикселей размывается и подсветка не доходит до низа.
    // Поэтому берём целые пиксели с перекрытием наружу.
    // Отсчёт идёт от внутреннего края сетки, у неё есть своя рамка в пиксель.
    const originX = list.left + catalogList.clientLeft;
    const originY = list.top + catalogList.clientTop;
    const x = Math.floor(cell.left - originX);
    const y = Math.floor(cell.top - originY);

    marker.style.width = `${Math.ceil(cell.right - originX) - x}px`;
    marker.style.height = `${Math.ceil(cell.bottom - originY) - y}px`;
    marker.style.transform = `translate(${x}px, ${y}px)`;
    catalogList.classList.add('catalog__list--marked');

    if (!shown) {
      shown = true;
      // Чтение размера заставляет браузер применить новую позицию сразу,
      // и только после этого включаем переход обратно.
      void marker.offsetWidth;
      marker.classList.remove('catalog__marker--jump');
    }
  };

  const hideMarker = () => {
    shown = false;
    catalogList.classList.remove('catalog__list--marked');
  };

  // Карточка — это <li>, а не .tile: у задвижек внутри него ещё и
  // подразделы, и подсветка должна накрывать их вместе, а не только тайл.
  catalogList.querySelectorAll(':scope > li').forEach((item) => {
    item.addEventListener('mouseenter', () => placeMarker(item));
    item.addEventListener('focusin', () => placeMarker(item));
  });

  catalogList.addEventListener('mouseleave', hideMarker);
  catalogList.addEventListener('focusout', (event) => {
    if (!catalogList.contains(event.relatedTarget)) hideMarker();
  });

  window.addEventListener('resize', hideMarker);
}

document.querySelectorAll('.copy').forEach((wrap) => {
  const btn = wrap.querySelector('.copy__btn');
  const link = wrap.querySelector('.copy__link');
  const value = wrap.dataset.copyValue;
  const original = btn.getAttribute('aria-label');
  let resetTimer = 0;

  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch (error) {
      // Тестовый сервер без HTTPS — Clipboard API недоступен, копируем через execCommand.
      const range = document.createRange();
      range.selectNodeContents(link);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { document.execCommand('copy'); } catch (fallbackError) { /* оставляем выделенным для ручного копирования */ }
      selection.removeAllRanges();
    }

    wrap.classList.add('copy--done');
    btn.setAttribute('aria-label', 'Адрес скопирован');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      wrap.classList.remove('copy--done');
      btn.setAttribute('aria-label', original);
    }, 1800);
  });
});

const hideLoader = () => {
  const loader = document.getElementById('loader');
  if (!loader) return;
  loader.classList.add('loader--done');
  document.body.classList.remove('is-loading');
  setTimeout(() => loader.remove(), 600);
};

// Обычно экран загрузки снимает сборка вьювера, когда модель готова.
// Там, где модели нет (телефон), ждать нечего — уходим по готовности страницы.
const viewerBlock = document.querySelector('.viewer');
if (!viewerBlock || getComputedStyle(viewerBlock).display === 'none') {
  if (document.readyState === 'complete') hideLoader();
  else window.addEventListener('load', hideLoader);
}

// Последняя страховка: если сборка вьювера вообще не загрузилась, экран загрузки уйдёт сам.
setTimeout(hideLoader, 25000);

// Форма заявки. Обработчика на сервере пока нет, а бросать отправку в пустоту
// нельзя: собираем письмо на том же адресе, через который и так идёт почти вся
// переписка. Появится бэкенд — этот обработчик снимаем, разметка не меняется.
document.querySelectorAll('[data-request]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const value = (name) => (form.elements[name]?.value || '').trim();
    const file = form.elements.attachment?.files?.[0];

    const lines = [
      'Здравствуйте!',
      '',
      `Имя: ${value('name') || '—'}`,
      `Контакт: ${value('contact') || '—'}`,
      '',
      value('message') || 'Нужна консультация по подбору.',
    ];
    if (file) lines.push('', `Файл заявки: ${file.name} — приложите его к письму.`);

    window.location.href = 'mailto:armcompany@mail.ru?subject=' +
      encodeURIComponent('Заявка с сайта') +
      '&body=' + encodeURIComponent(lines.join('\n'));
  });
});
