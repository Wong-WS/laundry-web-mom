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

test('both pages show the same-day times', () => {
  const label = `Same day<small>${B.timeText('same')}</small>`;
  assert.equal(readPage('hotel-guests.html').split(label).length - 1, 1);
  assert.equal(read('index.html').split(label).length - 1, 2);
  assert.doesNotMatch(read('index.html'), /\b8 hours/);
});

test('guests are told special requests are possible, in the prices and in the form', () => {
  const [info, form] = readPage('hotel-guests.html').split('id="book"');
  for (const part of [info, form]) {
    assert.match(plain(part), /Special requests are possible\. For example, same day with pickup at 8am and delivery by 4pm\./);
  }
});

test('payment comes before prices', () => {
  const beforePrices = readPage('hotel-guests.html').split('<table')[0];
  assert.match(beforePrices, /How to pay[\s\S]*pocket of a pair of shorts or trousers/);
});

test('cash guests are told to send a photo, not asked to describe the clothes', () => {
  const html = readPage('hotel-guests.html');
  assert.doesNotMatch(html, /id="pocket"|Which shorts or trousers/);
  const cashNote = html.match(/id="cashFields"[\s\S]*?<\/div>/)[0];
  assert.match(cashNote, /take\s+a\s+photo/i);
  assert.match(html, /<li id="cashStep" hidden>[\s\S]*?photo[\s\S]*?<\/li>/);
});

test('after booking, guests are told to message the owner about changes', () => {
  const done = readPage('hotel-guests.html').split('id="done"')[1];
  assert.match(done, /If any of your details change, please tell the owner in the\s+WhatsApp chat\./);
  assert.doesNotMatch(done, /<button/);
});

test('Wash & Fold guests are told to ask the owner about ironing some items', () => {
  const note = readPage('hotel-guests.html').match(/<p[^>]*id="someIroning"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
  assert.equal(plain(note), 'Only want some clothes ironed? Choose Wash & Fold, then tell the owner which ones in the WhatsApp chat. Ironing is priced per item.');
});

test('form is safe when JavaScript is off or fails', () => {
  const html = readPage('hotel-guests.html');
  assert.match(html, /<button[^>]*type="submit"[^>]*\sdisabled/);
  // Visible by default; hotel-guests.js hides it once the form works.
  assert.match(html, /<p class="note" id="formFallback">[\s\S]*?https:\/\/wa\.me\/60164759137[\s\S]*?<\/p>/);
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

const home = read('index.html');
const jsonLd = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
const plain = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

test('no old prices or rating', () => {
  for (const old of ['RM5+', 'RM6+', 'per order', 'additional RM10', '24-48', 'aggregateRating']) {
    assert.ok(!home.includes(old), old);
  }
  assert.doesNotMatch(home, /additional\s+RM10|for regular clients/);
});

test('structured data is valid', () => {
  assert.equal(jsonLd.length, 2);
  jsonLd.forEach(block => assert.doesNotThrow(() => JSON.parse(block)));
});

test('FAQ matches its structured data', () => {
  const section = home.slice(home.indexOf('class="faq-accordion"'), home.indexOf('id="contact"'));
  const questions = [...section.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map(m => plain(m[1]));
  const answers = [...section.matchAll(/class="faq-answer">([\s\S]*?)<\/div>/g)].map(m => plain(m[1]));
  const data = JSON.parse(jsonLd[1]).mainEntity;
  assert.equal(questions.length, 4);
  assert.deepEqual(questions, data.map(q => q.name));
  assert.deepEqual(answers, data.map(q => q.acceptedAnswer.text));
});

test('homepage prices match booking.js', () => {
  const pricing = home.slice(home.indexOf('id="pricing"'), home.indexOf('class="testimonials"'));
  const lists = [...pricing.matchAll(/<ul class="speeds">([\s\S]*?)<\/ul>/g)]
    .map(m => [...m[1].matchAll(/<strong>(.*?)<\/strong>/g)].map(x => x[1]));
  const slowestFirst = [...SPEED_IDS].reverse();
  assert.deepEqual(lists, [
    slowestFirst.map(id => B.priceText(id, 'fold')),
    slowestFirst.map(id => B.priceText(id, 'iron').replace('/item', ''))
  ]);
  for (const fact of ['1kg minimum walk-in', '2kg minimum with pickup', 'RM5 each way', 'RM10 each way']) {
    assert.ok(pricing.includes(fact), fact);
  }
});

test('hotel links are tracked in Umami only', () => {
  const links = home.match(/<a\b[^>]*href="\/hotel-guests"[^>]*>/g) ?? [];
  assert.deepEqual(links.map(a => a.match(/data-umami-event-label="(.*?)"/)?.[1]), ['Nav', 'Hero Bar', 'Card']);
  for (const link of links) {
    assert.match(link, /data-umami-event="hotel_guest_click"/);
    assert.doesNotMatch(link, /gtag/);
  }
});

test('existing Google Analytics is unchanged', () => {
  assert.ok(home.includes("gtag('config', 'G-K3F2ZE9MFP')"));
  assert.equal(home.match(/onclick="gtag\('event', 'contact_(call|whatsapp)'/g).length, 4);
});
