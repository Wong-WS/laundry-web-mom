const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../public/js/booking.js');
const at = (y, m, d, h = 0, min = 0) => new Date(Date.UTC(y, m - 1, d, h, min));

test('Penang time does not depend on the device', () => {
  assert.equal(B.penangNow(Date.UTC(2026, 11, 31, 20)).toISOString(), '2027-01-01T04:00:00.000Z');
});
test('days skip Sundays, and today once it is over', () => {
  const days = B.pickupDays(at(2026, 12, 31, 19, 1));
  assert.equal(B.formatDay(days[0]), 'Fri 1 Jan');
  assert.ok(days.every(d => d.getUTCDay() !== 0));
  assert.equal(B.formatDay(B.pickupDays(at(2026, 12, 31, 18, 59))[0]), 'Thu 31 Dec');
});
test('hours run 8am-7pm, Saturday too, and drop past times', () => {
  const now = at(2027, 1, 2, 10, 30);
  assert.deepEqual(B.pickupHours(at(2027, 1, 2), now), [11, 12, 13, 14, 15, 16, 17, 18, 19]);
  assert.equal(B.pickupHours(at(2027, 1, 4), now)[0], 8);
});
test('cut-offs', () => {
  assert.equal(B.cutoffHour('express'), 15);
  assert.equal(B.cutoffHour('same'), 11);
  assert.equal(B.cutoffHour('next'), null);
  assert.ok(B.isAvailable('express', 15) && !B.isAvailable('express', 16));
  assert.ok(B.isAvailable('same', 11) && !B.isAvailable('same', 12));
  assert.ok(B.isAvailable('next', 19) && B.isAvailable('two', 19));
});
test('return time, with Sunday moving to Monday', () => {
  assert.equal(B.returnText(at(2027, 1, 4, 10), 'express'), 'Back at your hotel before 2pm, Mon 4 Jan.');
  const monday = "We don't deliver on Sundays, so this comes back on Mon 4 Jan.";
  assert.equal(B.returnText(at(2027, 1, 2, 10), 'next'), monday);
  assert.equal(B.returnText(at(2027, 1, 1, 10), 'two'), monday);
});
test('prices', () => {
  const all = s => ['express', 'same', 'next', 'two'].map(k => B.priceText(k, s));
  assert.deepEqual(all('fold'), ['RM15/kg', 'RM10/kg', 'RM7.50/kg', 'RM5/kg']);
  assert.deepEqual(all('iron'), ['from RM10/item', 'from RM8/item', 'from RM6/item', 'from RM4/item']);
});
const base = { ref: 'H-4821', name: 'Anna', room: '1208', hotel: 'Example Hotel', area: 'georgetown',
  service: 'fold', speed: 'next', hangers: true, pickup: at(2027, 1, 4, 10), payment: 'Cash',
  pocket: 'blue denim shorts', notes: '' };
test('cash message; hangers ignored for Wash & Fold', () => {
  assert.equal(B.buildMessage(base), [
    "Hi! I'd like a laundry pickup. (Ref H-4821)", 'Name: Anna, Room 1208',
    'Hotel: Example Hotel, Georgetown', 'Service: Wash & Fold, next day (RM7.50/kg)',
    'Pickup: Mon 4 Jan, 10am', 'Delivery: RM10 each way', 'Payment: Cash, in the blue denim shorts',
    "I'll send a photo once the bag is at reception."].join('\n'));
});
test('ironing message has hangers and notes, and no pocket unless cash', () => {
  const m = B.buildMessage({ ...base, area: 'north', service: 'iron', payment: 'Wise', notes: 'Call first' });
  assert.match(m, /^Hotel: Example Hotel, Batu Ferringhi to Gurney$/m);
  assert.match(m, /^Hangers: Yes please \(RM1 each\)$/m);
  assert.match(m, /^Delivery: RM5 each way$/m);
  assert.match(m, /^Payment: Wise$/m);
  assert.match(m, /^Notes: Call first$/m);
});
test('special characters survive the link', () => {
  const m = B.buildMessage({ ...base, name: 'A&B #1 😀', notes: 'line one\nline two' });
  const url = new URL(B.whatsappUrl(m));
  assert.equal(url.origin + url.pathname, 'https://wa.me/60164759137');
  assert.equal(url.searchParams.get('text'), m);
});
test('ref range', () => {
  assert.equal(B.makeRef(() => 0), 'H-1000');
  assert.equal(B.makeRef(() => 0.99999), 'H-9999');
});
test('pocket reads naturally when the guest types "my" or "the"', () => {
  for (const pocket of ['my blue shorts', 'The blue shorts', 'blue shorts']) {
    assert.match(B.buildMessage({ ...base, pocket }), /^Payment: Cash, in the blue shorts$/m);
  }
});
