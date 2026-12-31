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
test('cut-offs limit the times offered', () => {
  const monday = at(2027, 1, 4);
  const early = at(2027, 1, 4, 7);
  assert.deepEqual(B.pickupHours(monday, early, 'express'), [8, 9, 10, 11, 12, 13, 14, 15]);
  assert.equal(B.pickupHours(monday, early, 'next').at(-1), 19);
});
test('a speed closes for today once its cut-off has passed', () => {
  const monday = at(2027, 1, 4);
  assert.ok(B.isAvailable('same', monday, at(2027, 1, 4, 11, 59)));
  assert.ok(!B.isAvailable('same', monday, at(2027, 1, 4, 12)));
  assert.ok(B.isAvailable('express', monday, at(2027, 1, 4, 14, 59)));
  assert.ok(!B.isAvailable('express', monday, at(2027, 1, 4, 15)));
  assert.ok(B.isAvailable('next', monday, at(2027, 1, 4, 18, 59)));
  assert.ok(B.isAvailable('same', at(2027, 1, 5), at(2027, 1, 4, 18)));
});
test('return time, with Sunday moving to Monday', () => {
  assert.equal(B.returnText(at(2027, 1, 4, 10), 'express'), 'Back at your hotel before 2pm, Mon 4 Jan.');
  const monday = "We don't deliver on Sundays, so this comes back on Mon 4 Jan.";
  assert.equal(B.returnText(at(2027, 1, 2, 10), 'next'), monday);
  assert.equal(B.returnText(at(2027, 1, 1, 10), 'two'), monday);
});
test('same day is always before 12pm and back by 8pm', () => {
  for (const hour of [8, 12]) {
    assert.equal(B.returnText(at(2027, 1, 2, hour), 'same'),
      'Leave your bag at reception or concierge before 12pm. Back at your hotel by 8pm, Sat 2 Jan.');
  }
  const m = B.buildMessage({ ...base, speed: 'same' });
  assert.match(m, /^- Same day: leave your bag at reception or concierge before 12pm\. It comes back by 8pm\.$/m);
  assert.match(m, /^Pickup: Mon 4 Jan, before 12pm$/m);
  assert.doesNotMatch(B.buildMessage(base), /Same day:/);
});
test('prices', () => {
  const all = s => ['express', 'same', 'next', 'two'].map(k => B.priceText(k, s));
  assert.deepEqual(all('fold'), ['RM15/kg', 'RM10/kg', 'RM7.50/kg', 'RM5/kg']);
  assert.deepEqual(all('iron'), ['from RM10/item', 'from RM8/item', 'from RM6/item', 'from RM4/item']);
});
const base = { ref: 'H-4821', name: 'Anna', room: '1208', hotel: 'Example Hotel', area: 'georgetown',
  service: 'fold', speed: 'next', hangers: true, pickup: at(2027, 1, 4, 10), payment: 'Cash',
  notes: '' };
test('message has one detail per line; hangers ignored for Wash & Fold', () => {
  assert.equal(B.buildMessage(base), [
    "Hi! I'd like a laundry pick up. (Ref H-4821)",
    'Name: Anna',
    'Hotel: Example Hotel',
    'Room Number: 1208',
    'Service: Wash & Fold, next day (RM7.50/kg)',
    'Pickup: Mon 4 Jan, 10am',
    'Delivery: RM10 each way (Georgetown)',
    'Payment: Cash',
    '',
    'Note to guest:',
    '- When you drop off your bag, take a photo of it and send it here.',
    '- Paying cash: put the money in a shorts or trouser pocket, take a photo of it and send it here. Your change comes back in the same pocket.'].join('\n'));
});
test('ironing message adds hangers, and notes come last', () => {
  assert.equal(B.buildMessage({ ...base, area: 'north', service: 'iron', payment: 'Wise', notes: 'Call first' }), [
    "Hi! I'd like a laundry pick up. (Ref H-4821)",
    'Name: Anna',
    'Hotel: Example Hotel',
    'Room Number: 1208',
    'Service: Wash & Ironing, next day (from RM6/item)',
    'Hangers: Yes please (RM1 each)',
    'Pickup: Mon 4 Jan, 10am',
    'Delivery: RM5 each way (Batu Ferringhi to Gurney)',
    'Payment: Wise',
    'Notes: Call first',
    '',
    'Note to guest:',
    '- When you drop off your bag, take a photo of it and send it here.'].join('\n'));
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
