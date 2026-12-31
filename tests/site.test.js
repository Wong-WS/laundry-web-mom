const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const B = require('../public/js/booking.js');

const read = file => fs.readFileSync(path.join(__dirname, '../public', file), 'utf8');
const readPage = file => (fs.existsSync(path.join(__dirname, '../public', file)) ? read(file) : '');
const SPEED_IDS = ['express', 'same', 'next', 'two'];

test('hotel page prices match booking.js', () => {
  const table = readPage('hotel-guests.html').match(/<table[\s\S]*?<\/table>/)?.[0] ?? '';
  const cells = [...table.matchAll(/<td>(.*?)<\/td>/g)].map(m => m[1]);
  assert.deepEqual(cells, SPEED_IDS.flatMap(id => [B.priceText(id, 'fold'), B.priceText(id, 'iron')]));
});

test('hotel page facts', () => {
  const html = readPage('hotel-guests.html');
  for (const fact of ['2kg minimum', 'RM5 each way', 'RM10 each way', 'Monday to Saturday, 8am-7pm',
    'DuitNow (including Alipay)']) {
    assert.ok(html.includes(fact), fact);
  }
});

test('payment comes before prices', () => {
  const beforePrices = readPage('hotel-guests.html').split('<table')[0];
  assert.match(beforePrices, /How to pay[\s\S]*pocket of a pair of shorts or trousers/);
});

test('form is safe without JavaScript', () => {
  const html = readPage('hotel-guests.html');
  assert.match(html, /<button[^>]*type="submit"[^>]*\sdisabled/);
  assert.match(html, /<noscript>[\s\S]*?https:\/\/wa\.me\/60164759137[\s\S]*?<\/noscript>/);
});

test('hotel page can be found', () => {
  const url = 'https://26hillsidelaundry.com.my/hotel-guests';
  assert.ok(readPage('hotel-guests.html').includes(`<link rel="canonical" href="${url}"`));
  assert.ok(read('sitemap.xml').includes(`<loc>${url}</loc>`));
});

test('hotel page has Umami but no Google Analytics', () => {
  const html = readPage('hotel-guests.html');
  assert.ok(html.includes('https://cloud.umami.is/script.js'));
  assert.doesNotMatch(html, /gtag|googletagmanager/);
});
