const FRACTIONS = [[0, ''], [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];

function parseAmount(text) {
  let total = 0;
  for (const part of text.trim().split(/\s+/)) {
    const m = /^(\d+(?:[.,]\d+)?)(?:\/(\d+))?$/.exec(part);
    if (!m || Number(m[2]) === 0) return NaN;
    total += parseFloat(m[1].replace(',', '.')) / (m[2] || 1);
  }
  return total;
}

function formatAmount(value) {
  if (value >= 10) return String(Math.round(value));
  const whole = Math.floor(value), rest = value - whole;
  const [frac, glyph] = FRACTIONS.reduce((best, f) => (Math.abs(f[0] - rest) < Math.abs(best[0] - rest) ? f : best));
  if (frac === 1) return String(whole + 1);
  if (whole + frac === 0) return String(+value.toPrecision(2));
  return (whole || '') + glyph;
}

function countLabel(count, unit) {
  const singular = /(ch|sh|x)es$/.test(unit) ? unit.slice(0, -2) : unit.replace(/s$/, '');
  return `${count} ${count === 1 ? singular : unit.endsWith('s') ? unit : unit + 's'}`;
}

function initRecipe(recipe) {
  const body = recipe.querySelector('.content');

  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  const amounts = [];
  for (const node of textNodes) {
    const text = node.nodeValue, parts = [];
    let last = 0;
    for (const m of text.matchAll(/\{([^{}]+)\}/g)) {
      const base = parseAmount(m[1]);
      if (Number.isNaN(base)) continue;
      const span = document.createElement('span');
      span.className = 'amount';
      amounts.push([span, base]);
      parts.push(text.slice(last, m.index), span);
      last = m.index + m[0].length;
    }
    if (parts.length) node.replaceWith(...parts, text.slice(last));
  }

  const servings = parseFloat(recipe.dataset.servings) || 0, unit = recipe.dataset.servings.replace(/^[\d.\s]+/, '');
  const slider = document.getElementById('scale-input'), label = document.getElementById('scale-label');
  Object.assign(slider, servings ? { min: 1, max: Math.max(servings * 4, 12), step: 1 } : { min: 0.5, max: 4, step: 0.5 });
  slider.value = servings || 1;
  const update = () => {
    const value = Number(slider.value), factor = servings ? value / servings : value;
    label.textContent = !servings ? `Scale: ${formatAmount(value)}×` : unit ? countLabel(value, unit) : `Servings: ${value}`;
    for (const [span, base] of amounts) span.textContent = formatAmount(base * factor);
  };
  slider.addEventListener('input', update);
  update();
  document.getElementById('scale').hidden = !amounts.length;

  for (const heading of body.querySelectorAll('h2')) {
    if (!/ingredient/i.test(heading.textContent)) continue;
    for (let el = heading.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) {
      if (el.tagName !== 'UL') continue;
      el.classList.add('checklist');
      for (const li of el.children) {
        const itemLabel = document.createElement('label'), box = document.createElement('input');
        box.type = 'checkbox';
        itemLabel.append(box, ...li.childNodes);
        li.append(itemLabel);
      }
    }
  }

  const wake = document.getElementById('wake');
  if ('wakeLock' in navigator) {
    let lock = null;
    const acquire = async () => {
      try { lock = await navigator.wakeLock.request('screen'); } catch { lock = null; }
      wake.setAttribute('aria-pressed', String(!!lock));
    };
    wake.hidden = false;
    wake.addEventListener('click', () => {
      if (!lock) return acquire();
      lock.release();
      lock = null;
      wake.setAttribute('aria-pressed', 'false');
    });
    document.addEventListener('visibilitychange', () => {
      if (lock && document.visibilityState === 'visible') acquire();
    });
  }
}

function initHome(search) {
  const cards = [...document.querySelectorAll('.card')];
  const chips = document.getElementById('tags'), empty = document.getElementById('empty');
  const tagsOf = card => card.dataset.tags.split(',').map(t => t.trim()).filter(Boolean);
  const active = new Set(new URLSearchParams(location.search).getAll('tag'));

  const apply = () => {
    const query = search.value.trim().toLowerCase();
    for (const card of cards) card.hidden = !(card.dataset.search.replace(/[{}]/g, '').includes(query) && [...active].every(tag => tagsOf(card).includes(tag)));
    for (const section of document.querySelectorAll('.category')) section.hidden = !section.querySelector('.card:not([hidden])');
    empty.hidden = cards.some(card => !card.hidden);
    for (const chip of chips.children) chip.setAttribute('aria-pressed', String(active.has(chip.textContent)));
  };

  for (const tag of [...new Set(cards.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b))) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'tag';
    chip.textContent = tag;
    chip.addEventListener('click', () => {
      if (!active.delete(tag)) active.add(tag);
      apply();
    });
    chips.append(chip);
  }
  search.addEventListener('input', apply);
  apply();
}

if (typeof document !== 'undefined') {
  const recipe = document.querySelector('.recipe');
  if (recipe) initRecipe(recipe);
  const search = document.getElementById('search');
  if (search) initHome(search);
}
if (typeof module !== 'undefined') module.exports = { parseAmount, formatAmount, countLabel };
