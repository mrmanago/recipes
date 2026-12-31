// Run with: node tests/site.js
const assert = require('node:assert/strict');
const { parseAmount, formatAmount, countLabel, parseIngredient, mergeIngredients } = require('../assets/site.js');

assert.equal(parseAmount('3'), 3);
assert.equal(parseAmount('1 1/2'), 1.5);
assert.equal(parseAmount('1/2'), 0.5);
assert.equal(parseAmount('2,5'), 2.5);
assert.ok(Number.isNaN(parseAmount('a pinch')));
assert.ok(Number.isNaN(parseAmount('1/0')));
assert.ok(Number.isNaN(parseAmount('')));

assert.equal(formatAmount(3), '3');
assert.equal(formatAmount(1.5), '1½');
assert.equal(formatAmount(0.75), '¾');
assert.equal(formatAmount(1 / 3), '⅓');
assert.equal(formatAmount(1 / 8), '⅛');
assert.equal(formatAmount(2.9), '3');
assert.equal(formatAmount(93.75), '94');
assert.equal(formatAmount(0.05), '<⅛');
assert.equal(formatAmount(0), '0');

assert.equal(countLabel(1, 'pie'), '1 pie');
assert.equal(countLabel(2, 'pie'), '2 pies');
assert.equal(countLabel(1, 'cookies'), '1 cookie');
assert.equal(countLabel(32, 'cookies'), '32 cookies');
assert.equal(countLabel(1, 'sandwiches'), '1 sandwich');

const merged = lines => mergeIngredients(lines.map(line => parseIngredient(line)));
assert.deepEqual(parseIngredient('{2} garlic cloves, minced'), { key: 'garlic clove', name: 'garlic cloves', unit: '', low: 2, high: 2 });
assert.deepEqual(parseIngredient('Salt and pepper'), { key: 'salt and pepper', name: 'Salt and pepper' });
assert.deepEqual(merged(['{2} garlic cloves, minced', '{1} garlic clove', '{1} large onion, diced', '{1/2} onion']), ['3 garlic cloves', '1½ onions']);
assert.deepEqual(merged(['{50} g butter', '{2} tbsp butter', '{1} tsp butter, for the bacon']), ['50 g + 2⅓ tbsp butter']);
assert.deepEqual(merged(['{2}-{3} tbsp lime juice', '{1} tbsp lime juice (optional)']), ['3-4 tbsp lime juice']);
assert.deepEqual(merged(['{50} g finely grated parmesan', '{20} g Parmesan', 'Parmesan, to serve']), ['70 g parmesan']);
assert.deepEqual(merged(['{4} ears corn (or {750} g frozen corn)', 'Rice', 'rice, to serve']), ['4 ears corn', 'Rice']);
assert.deepEqual(merged(['{1/2} tsp salt', '{1} tsp salt', '{1} tsp large flakes']), ['1 tsp flakes', '1½ tsp salt']);
assert.deepEqual(merged(['{2} tbsp soy sauce', '{1} tbsp light soy sauce', '{1} tsp dark soy sauce']), ['1 tsp dark soy sauce', '3 tbsp soy sauce']);
assert.deepEqual(merged(['{1} green onion', '{1/2} green onion', '{1} egg', '{2} zucchini', '{600} g flour', '{500} g flour', '{1} garlic clove']), ['1 egg', '1.1 kg flour', '1 garlic clove', '1½ green onions', '2 zucchini']);
assert.deepEqual(mergeIngredients([parseIngredient('{360} g flour, divided', 1 / 2), parseIngredient('{60}-{90} ml ice water', 1 / 2)]), ['180 g flour', '30-45 ml ice water']);
assert.deepEqual(merged(['Salt', '{1} tsp salt', '{50} g butter', '{1} tsp butter', '{1} bay leaf', '{4} bay leaves', '{2} red bell pepper', '{1} small bunch cilantro', '{2} small bunch cilantro', 'Jam, to serve']), ['5 bay leaves', '3 bunches cilantro', '50 g + 1 tsp butter', 'Jam', '2 red bell peppers', '1 tsp salt']);
assert.deepEqual(merged(['{1} tomato, sliced', '{1} tomato', '{1} avocado', '{1} avocado, sliced']), ['2 avocados', '2 tomatoes']);

console.log('ok');
