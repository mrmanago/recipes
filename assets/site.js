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
  if (whole + frac === 0) return value > 0 ? '<⅛' : '0';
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

const UNITS = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000], tsp: ['tsp', 1], tbsp: ['tsp', 3] };
const FILLER = new Set(['large', 'small', 'medium', 'fresh', 'ripe', 'cold', 'whole', 'finely', 'grated', 'shredded', 'chopped', 'sliced', 'minced', 'cooked', 'dried', 'low-sodium', 'low-salt', 'extra', 'virgin', 'toasted', 'roasted', 'kosher', 'plain', 'light']);

// One ingredient line: "{amount}[-{amount}] [unit] name[, note][ (note)]". Lines without a leading amount are a name only.
function parseIngredient(raw, factor = 1) {
  const text = raw.trim();
  const m = /^(?:[Aa]bout )?\{([^{}]+)\}(?:-\{([^{}]+)\})?\s+(?:(g|kg|ml|l|tsp|tbsp)\s+)?(.*)$/.exec(text);
  const low = m ? parseAmount(m[1]) : NaN, counted = !Number.isNaN(low);
  const rest = (counted ? m[4] : text).replace(/\{([^{}]+)\}/g, '$1');
  const words = rest.split(/,| \(| or \d| plus /)[0].trim().split(/\s+/);
  const kept = words.filter(word => !FILLER.has(word.toLowerCase()));
  const name = (kept.length ? kept : words).join(' ');
  const key = name.toLowerCase().split(' ').map(word => word.replace(/leaves$/, 'leaf').replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1')).join(' ');
  if (!counted) return { key, name };
  const [unit, size] = UNITS[m[3]] ?? ['', 1];
  const high = m[2] === undefined ? low : parseAmount(m[2]);
  return { key, name, unit, low: low * size * factor, high: (Number.isNaN(high) ? low : high) * size * factor };
}

// Adds up parsed ingredients that share a name; different units of one ingredient are listed side by side.
function mergeIngredients(items) {
  const merged = new Map();
  for (const item of items) {
    const entry = merged.get(item.key) ?? { names: [], amounts: new Map() };
    entry.names.push([item.name, item.unit === undefined]);
    if (item.unit !== undefined) {
      const [low, high] = entry.amounts.get(item.unit) ?? [0, 0];
      entry.amounts.set(item.unit, [low + item.low, high + item.high]);
    }
    merged.set(item.key, entry);
  }
  return [...merged.values()].map(({ names, amounts }) => {
    const several = (amounts.get('')?.[1] ?? 0) > 1;
    // Prefer a name from a line with an amount (not capitalised as a line start), then the plural or singular spelling that fits the count.
    const [[written]] = names.sort((a, b) => a[1] - b[1] || (several ? b[0].length - a[0].length : a[0].length - b[0].length));
    // ponytail: naive plural for counts above one: the counted word is the container if there is one ("bunches cilantro"), else the last word; words ending in "a", "i", "u" or "y" are left alone.
    const words = written.split(' '), at = /^(bunch|packet|package|piece|slice|ear|sprig|stalk)(e?s)?$/i.test(words[0]) ? 0 : words.length - 1;
    if (several && !/s$/i.test(words[at])) words[at] += /(ch|sh|x|tomato|potato)$/i.test(words[at]) ? 'es' : /[b-df-hj-np-rtv-xzeo]$/i.test(words[at]) ? 's' : '';
    const name = words.join(' ');
    const parts = [...amounts].map(([unit, [low, high]]) => {
      const big = { tsp: [3, 'tbsp', formatAmount], g: [1000, 'kg', String], ml: [1000, 'l', String] }[unit];
      const [scale, label, show] = big && high >= big[0] ? big : [1, unit, formatAmount];
      const shown = value => show(scale === 1000 ? +(value / scale).toFixed(2) : value / scale);
      const range = low === high ? shown(low) : `${shown(low)}-${shown(high)}`;
      return label ? `${range} ${label}` : range;
    });
    return [name, parts.length ? `${parts.join(' + ')} ${name}` : name];
  }).sort((a, b) => a[0].localeCompare(b[0])).map(([, text]) => text);
}

function ingredientLines(doc) {
  const lines = [];
  for (const heading of doc.querySelectorAll('.content h2')) {
    if (!/ingredient/i.test(heading.textContent)) continue;
    for (let el = heading.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) {
      if (el.tagName !== 'UL') continue;
      // "(from above)" marks a line that reuses something made earlier in the same recipe, so it is not shopped for.
      for (const li of el.children) if (!li.textContent.includes('(from above)')) lines.push({ text: li.textContent, link: li.querySelector('a')?.getAttribute('href') });
    }
  }
  return lines;
}

function initPicker(cards) {
  const byId = id => document.getElementById(id);
  const pick = byId('pick'), bar = byId('picker'), picked = byId('picked'), go = byId('pick-go');
  const dialog = byId('list'), body = byId('list-body'), copy = byId('list-copy');
  const selected = new Set();
  let selecting = false;

  const refresh = () => {
    for (const card of cards) {
      card.classList.toggle('selected', selected.has(card));
      if (selecting) card.setAttribute('aria-checked', String(selected.has(card)));
    }
    picked.textContent = selected.size === 1 ? '1 recipe selected' : `${selected.size} recipes selected`;
    go.disabled = !selected.size;
  };
  const setMode = on => {
    selecting = on;
    if (!on) selected.clear();
    document.body.classList.toggle('selecting', on);
    pick.setAttribute('aria-pressed', String(on));
    bar.hidden = !on;
    for (const card of cards) {
      if (on) card.setAttribute('role', 'checkbox');
      else ['role', 'aria-checked'].forEach(name => card.removeAttribute(name));
    }
    refresh();
  };

  pick.addEventListener('click', () => setMode(!selecting));
  byId('pick-cancel').addEventListener('click', () => setMode(false));
  for (const card of cards) {
    card.addEventListener('click', event => {
      if (!selecting) return;
      event.preventDefault();
      if (!selected.delete(card)) selected.add(card);
      refresh();
    });
    card.addEventListener('keydown', event => {
      if (selecting && event.key === ' ') { event.preventDefault(); card.click(); }
    });
  }

  go.addEventListener('click', async () => {
    go.disabled = true;
    const chosen = cards.filter(card => selected.has(card)), missing = new Set();
    const titles = new Map(cards.map(card => [card.href, card.querySelector('.card-title').textContent]));
    const load = async url => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(response.status);
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        return { lines: ingredientLines(doc), servings: parseFloat(doc.querySelector('.recipe')?.dataset.servings) || 0 };
      } catch {
        missing.add(titles.get(url));
        return { lines: [], servings: 0 };
      }
    };
    // An ingredient that links to another recipe is replaced by that recipe's ingredients, unless that recipe is selected too.
    const items = (await Promise.all(chosen.map(async card => Promise.all((await load(card.href)).lines.map(async ({ text, link }) => {
      const url = link && new URL(link, card.href).href, own = parseIngredient(text);
      if (!titles.has(url)) return [own];
      if (chosen.some(other => other.href === url)) return [];
      const sub = await load(url), batches = own.unit === undefined ? 1 : own.high / (sub.servings || 1);
      return sub.lines.map(line => parseIngredient(line.text, batches));
    }))))).flat(2);
    const list = Object.assign(document.createElement('ul'), { className: 'checklist' });
    for (const text of mergeIngredients(items)) {
      const li = document.createElement('li'), label = document.createElement('label');
      label.append(Object.assign(document.createElement('input'), { type: 'checkbox' }), text);
      li.append(label);
      list.append(li);
    }
    const note = (className, textContent) => Object.assign(document.createElement('p'), { className, textContent });
    body.replaceChildren(note('hint', `For: ${chosen.map(card => card.querySelector('.card-title').textContent).join(', ')}`), list);
    if (missing.size) body.prepend(note('warn', `Could not load: ${[...missing].join(', ')}`));
    copy.textContent = 'Copy list';
    go.disabled = false;
    dialog.showModal();
    body.scrollTop = 0;
  });

  byId('list-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  copy.addEventListener('click', async () => {
    const items = [...body.querySelectorAll('li')].filter(li => !li.querySelector('input').checked).map(li => `- ${li.textContent}`);
    try {
      await navigator.clipboard.writeText(items.join('\n'));
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Copy failed';
    }
  });
}

function initHome(search) {
  const cards = [...document.querySelectorAll('.card')];
  const byId = id => document.getElementById(id);
  const chips = byId('tags'), empty = byId('empty'), count = byId('count'), clear = byId('clear'), sort = byId('sort');
  const tagsOf = card => card.dataset.tags.split(',').map(t => t.trim()).filter(Boolean);
  const params = new URLSearchParams(location.search);
  const active = new Set(params.getAll('tag'));
  search.value = params.get('q') ?? '';
  if (params.get('sort') === 'time') sort.value = 'time';

  const apply = () => {
    const query = search.value.trim().toLowerCase();
    for (const card of cards) card.hidden = !(card.dataset.search.replace(/[{}]/g, '').includes(query) && [...active].every(tag => tagsOf(card).includes(tag)));
    for (const section of document.querySelectorAll('.category')) section.hidden = !section.querySelector('.card:not([hidden])');
    const shown = cards.filter(card => !card.hidden).length;
    empty.hidden = shown > 0;
    count.textContent = shown === cards.length ? `${shown} recipes` : `${shown} of ${cards.length} recipes`;
    clear.hidden = !query && !active.size;
    for (const chip of chips.querySelectorAll('.tag')) chip.setAttribute('aria-pressed', String(active.has(chip.textContent)));

    const next = new URLSearchParams([...active].map(tag => ['tag', tag]));
    if (query) next.set('q', search.value.trim());
    if (sort.value === 'time') next.set('sort', 'time');
    const qs = next.toString();
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  };

  const used = new Set(cards.flatMap(tagsOf));
  const groups = JSON.parse(chips.dataset.groups || 'null') || [];
  const grouped = new Set(groups.flatMap(group => group.tags));
  const rest = [...used].filter(tag => !grouped.has(tag)).sort((a, b) => a.localeCompare(b));
  [...groups, { name: 'Other', tags: rest }].forEach((group, i) => {
    const tags = group.tags.filter(tag => used.has(tag));
    if (!tags.length) return;
    const row = document.createElement('div'), label = document.createElement('span');
    row.className = 'tag-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', group.name);
    label.className = 'tag-label';
    label.textContent = group.name;
    row.append(label);
    for (const tag of tags) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `tag g${i < groups.length ? i + 1 : 0}`;
      chip.textContent = tag;
      chip.addEventListener('click', () => {
        if (!active.delete(tag)) active.add(tag);
        apply();
      });
      row.append(chip);
    }
    chips.append(row);
  });

  const title = card => card.querySelector('.card-title').textContent;
  const minutes = card => Number(card.dataset.minutes) || Infinity;
  const order = () => {
    for (const group of document.querySelectorAll('.cards')) {
      group.append(...[...group.children].sort((a, b) =>
        (sort.value === 'time' && minutes(a) !== minutes(b) ? minutes(a) - minutes(b) : 0) || title(a).localeCompare(title(b))));
    }
  };

  search.addEventListener('input', apply);
  sort.addEventListener('change', () => { order(); apply(); });
  clear.addEventListener('click', () => {
    active.clear();
    search.value = '';
    apply();
  });
  order();
  apply();
  initPicker(cards);
}

if (typeof document !== 'undefined') {
  const recipe = document.querySelector('.recipe');
  if (recipe) initRecipe(recipe);
  const search = document.getElementById('search');
  if (search) initHome(search);
}
if (typeof module !== 'undefined') module.exports = { parseAmount, formatAmount, countLabel, parseIngredient, mergeIngredients };
