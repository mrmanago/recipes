// Run with: node test.js
const assert = require('node:assert/strict');
const { parseAmount, formatAmount, countLabel } = require('./assets/site.js');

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
assert.equal(formatAmount(0.05), '0.05');

assert.equal(countLabel(1, 'pie'), '1 pie');
assert.equal(countLabel(2, 'pie'), '2 pies');
assert.equal(countLabel(1, 'cookies'), '1 cookie');
assert.equal(countLabel(32, 'cookies'), '32 cookies');
assert.equal(countLabel(1, 'sandwiches'), '1 sandwich');

console.log('ok');
