/* Отбор позиций в разделе каталога.
   Всё считается на странице: типоразмеров в разделе несколько сотен,
   сервер для этого не нужен, зато результат появляется сразу. */
(function () {
  var root = document.querySelector('[data-listing]');
  if (!root) return;

  var KEYS = ['mark', 'sub', 'dn', 'pn', 'wall', 'body', 'drive', 'price'];
  var PAGE = 100;

  var goods = [].slice.call(root.querySelectorAll('.good'));
  var list = root.querySelector('.goods');
  var countBox = root.querySelector('[data-count]');
  var blank = root.querySelector('.blank');
  var moreBtn = root.querySelector('.more');
  var resetBtn = root.querySelector('.facets__reset');
  var sortBox = root.querySelector('.bar__select');
  var promo = root.querySelector('[data-promo]');
  var shown = PAGE;

  var picked = {};
  KEYS.forEach(function (k) { picked[k] = []; });

  var items = goods.map(function (el, i) {
    return {
      el: el,
      order: i,
      mark: el.dataset.mark || '',
      dn: el.dataset.dn || '',
      pn: el.dataset.pn || '',
      body: el.dataset.body || '',
      drive: el.dataset.drive || '',
      wall: el.dataset.wall || '',
      sub: el.dataset.sub || '',
      price: Number(el.dataset.price) || 0,
      name: el.dataset.name || ''
    };
  });

  /* Подходит ли позиция под отбор. Ключ можно пропустить — так считаются
     остатки для самого этого ключа: сколько найдётся, если его снять. */
  function fits(item, skip) {
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      if (k === skip || !picked[k].length) continue;
      var value = k === 'price' ? (item.price ? 'has' : 'ask') : item[k];
      if (picked[k].indexOf(value) < 0) return false;
    }
    return true;
  }

  function pluralGoods(n) {
    var t = n % 10, h = n % 100;
    if (t === 1 && h !== 11) return 'позиция';
    if (t >= 2 && t <= 4 && (h < 12 || h > 14)) return 'позиции';
    return 'позиций';
  }

  function apply() {
    var live = items.filter(function (it) { return fits(it, null); });

    live.forEach(function (it, i) { it.el.hidden = i >= shown; });
    items.forEach(function (it) { if (live.indexOf(it) < 0) it.el.hidden = true; });

    countBox.innerHTML = '<b>' + live.length + '</b> ' + pluralGoods(live.length);
    blank.hidden = live.length > 0;
    list.hidden = live.length === 0;
    moreBtn.hidden = live.length <= shown;
    if (!moreBtn.hidden) {
      moreBtn.textContent = 'Показать ещё ' + Math.min(PAGE, live.length - shown);
    }

    // Врезка живёт внутри списка, поэтому после каждой пересборки её
    // ставим заново — после шестой видимой позиции, а если их меньше,
    // в конец.
    if (promo) {
      var after = live[Math.min(6, live.length) - 1];
      if (after) after.el.after(promo); else list.appendChild(promo);
      promo.hidden = live.length === 0;
    }

    var any = KEYS.some(function (k) { return picked[k].length; });
    resetBtn.hidden = !any;

    // остатки у каждого варианта: сколько позиций даст его включение
    KEYS.forEach(function (k) {
      var base = items.filter(function (it) { return fits(it, k); });
      root.querySelectorAll('[data-facet="' + k + '"]').forEach(function (ctrl) {
        var value = ctrl.dataset.value;
        var n = base.filter(function (it) {
          return (k === 'price' ? (it.price ? 'has' : 'ask') : it[k]) === value;
        }).length;
        var slot = ctrl.querySelector('[data-facet-count]');
        if (slot) slot.textContent = n;
        var off = n === 0 && picked[k].indexOf(value) < 0;
        ctrl.classList.toggle('is-empty', off);
        var box = ctrl.querySelector('input');
        if (box) box.disabled = off;
        if (ctrl.tagName === 'BUTTON') ctrl.disabled = off;
      });
    });
  }

  function toggle(key, value, on) {
    var at = picked[key].indexOf(value);
    if (on && at < 0) picked[key].push(value);
    if (!on && at >= 0) picked[key].splice(at, 1);
    shown = PAGE;
    sync();
    apply();
  }

  /* Один и тот же отбор живёт в двух местах — плашками наверху и списком
     слева. Держим их в согласии, чтобы человек видел одно состояние. */
  function sync() {
    root.querySelectorAll('[data-facet]').forEach(function (ctrl) {
      var on = picked[ctrl.dataset.facet].indexOf(ctrl.dataset.value) >= 0;
      var box = ctrl.querySelector('input');
      if (box) box.checked = on;
      ctrl.classList.toggle('is-on', on);
      if (ctrl.tagName === 'BUTTON') ctrl.setAttribute('aria-pressed', String(on));
    });
  }

  root.querySelectorAll('[data-facet]').forEach(function (ctrl) {
    var box = ctrl.querySelector('input');
    if (box) {
      box.addEventListener('change', function () {
        toggle(ctrl.dataset.facet, ctrl.dataset.value, box.checked);
      });
    } else {
      ctrl.addEventListener('click', function () {
        toggle(ctrl.dataset.facet, ctrl.dataset.value,
               ctrl.getAttribute('aria-pressed') !== 'true');
      });
    }
  });

  resetBtn.addEventListener('click', function () {
    KEYS.forEach(function (k) { picked[k] = []; });
    shown = PAGE;
    sync();
    apply();
  });

  moreBtn.addEventListener('click', function () {
    shown += PAGE;
    apply();
  });

  var SORTS = {
    default: function (a, b) { return a.order - b.order; },
    dn: function (a, b) { return (Number(a.dn) || 0) - (Number(b.dn) || 0) || a.order - b.order; },
    // без цены — в конец: список должен начинаться с того, что можно купить сразу
    price: function (a, b) {
      if (!a.price !== !b.price) return a.price ? -1 : 1;
      return a.price - b.price || a.order - b.order;
    },
    priceDown: function (a, b) {
      if (!a.price !== !b.price) return a.price ? -1 : 1;
      return b.price - a.price || a.order - b.order;
    },
    name: function (a, b) { return a.name.localeCompare(b.name, 'ru') || a.order - b.order; }
  };

  sortBox.addEventListener('change', function () {
    var by = SORTS[sortBox.value] || SORTS.default;
    items.slice().sort(by).forEach(function (it) { list.appendChild(it.el); });
    shown = PAGE;
    apply();
  });

  /* Поиск по марке прячет неподходящие строки, не трогая сам отбор:
     набранное слово — способ добраться до галочки, а не условие. */
  root.querySelectorAll('[data-find]').forEach(function (box) {
    var key = box.dataset.find.replace('f-', '');
    var none = box.parentNode.querySelector('[data-none]');
    box.addEventListener('input', function () {
      var q = box.value.trim().toLowerCase();
      var shown = 0;
      root.querySelectorAll('[data-facet="' + key + '"]').forEach(function (o) {
        var off = q && o.dataset.value.toLowerCase().indexOf(q) < 0;
        o.hidden = off;
        if (!off) shown++;
      });
      none.hidden = shown > 0;
    });
  });

  /* Блоки фильтра сворачиваются — на телефоне колонка иначе занимает экран. */
  root.querySelectorAll('.facet__head').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
    });
  });

  /* Список или плитка. Выбор держим в пределах страницы: это способ
     посмотреть, а не настройка, которую человек ждёт при возврате. */
  root.querySelectorAll('[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      root.querySelectorAll('[data-view]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      list.classList.toggle('goods--grid', btn.dataset.view === 'grid');
    });
  });

  var printBtn = root.querySelector('[data-print]');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });

  /* Фильтр на узком экране свёрнут. Класс вешаем на секцию, а не на сам
     фильтр: на ПК он открыт всегда, и состояние кнопки туда не относится. */
  var facetsBtn = root.querySelector('[data-facets]');
  var stock = root.querySelector('.stock');
  if (facetsBtn && stock) {
    facetsBtn.addEventListener('click', function () {
      var open = !stock.classList.contains('stock--facets');
      stock.classList.toggle('stock--facets', open);
      facetsBtn.setAttribute('aria-expanded', String(open));
    });
  }

  /* Письмо собираем в момент клика: держать триста готовых mailto в разметке
     дороже, чем построить один. */
  list.addEventListener('click', function (e) {
    var link = e.target.closest('.good__order');
    if (!link) return;
    var name = link.closest('.good').dataset.name;
    var text = 'Здравствуйте!\n\nНужна позиция: ' + name + '.\nКоличество: \n\nПрошу выставить счёт.';
    link.href = 'mailto:armcompany@mail.ru?subject=' + encodeURIComponent('Запрос: ' + name) +
      '&body=' + encodeURIComponent(text);
  });

  apply();
})();
