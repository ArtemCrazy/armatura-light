// Сортировка таблицы типоразмеров. По ТЗ нужна по диаметру и по цене:
// снабженец приходит либо с диаметром, либо с бюджетом.
const body = document.getElementById('sizes-body');
const heads = document.querySelectorAll('.sizes__head--sort');

if (body && heads.length) {
  let active = '';
  let descending = false;

  const sort = (key) => {
    descending = key === active ? !descending : false;
    active = key;

    const rows = [...body.querySelectorAll('.sizes__row')];
    rows.sort((a, b) => {
      const left = Number(a.dataset[key]);
      const right = Number(b.dataset[key]);
      return descending ? right - left : left - right;
    });

    rows.forEach((row) => body.append(row));

    heads.forEach((head) => {
      const current = head.dataset.sort === key;
      head.classList.toggle('sizes__head--active', current);
      head.classList.toggle('sizes__head--desc', current && descending);
    });
  };

  heads.forEach((head) => {
    head.tabIndex = 0;
    head.addEventListener('click', () => sort(head.dataset.sort));
    head.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        sort(head.dataset.sort);
      }
    });
  });
}

// Выбор диаметра в карточке: меняет цену и подставляет типоразмер
// в письмо. Отдельных страниц под каждый размер у нас нет — размер
// живёт состоянием этой карточки.
const card = document.querySelector('[data-card]');

if (card) {
  const chips = card.querySelectorAll('[data-sizes] .pick-dn');
  // Признак у ценника свой: у плашек диаметра тоже есть data-price,
  // и по нему первой находилась плашка, а не сумма.
  const sum = card.querySelector('[data-sum]');
  const order = card.querySelector('[data-order]');
  const name = document.querySelector('.lead__title').textContent.trim();

  const money = (value) => value
    ? new Intl.NumberFormat('ru-RU').format(value).replace(/\u00a0/g, '\u00a0') + '\u00a0₽'
    : 'по запросу';

  const pick = (chip) => {
    chips.forEach((one) => {
      const on = one === chip;
      one.classList.toggle('pick-dn--on', on);
      one.setAttribute('aria-pressed', String(on));
    });

    sum.textContent = money(Number(chip.dataset.price));

    const full = `${name} Ду ${chip.dataset.dn}${chip.dataset.pn ? ' Ру ' + chip.dataset.pn : ''}`;
    const body = `Здравствуйте!\n\nНужна позиция: ${full}.\nКоличество: \n\nПрошу выставить счёт.`;
    order.href = 'mailto:armcompany@mail.ru?subject=' + encodeURIComponent('Запрос: ' + full) +
      '&body=' + encodeURIComponent(body);
  };

  chips.forEach((chip) => chip.addEventListener('click', () => pick(chip)));
  if (chips.length) pick(chips[0]);

  const printBtn = card.querySelector('[data-print]');
  if (printBtn) printBtn.addEventListener('click', () => window.print());
}
