const test = require('node:test');
const assert = require('node:assert/strict');
const { createTracker } = require('../public/js/track.js');

test('sends each event once, to Umami only', () => {
  const sent = [];
  const gtagCalls = [];
  const track = createTracker({
    umami: { track: (...args) => sent.push(args) },
    gtag: (...args) => gtagCalls.push(args)
  });
  track('hotel_form_start');
  track('hotel_form_start');
  track('hotel_form_complete');
  assert.deepEqual(sent, [['hotel_form_start'], ['hotel_form_complete']]);
  assert.deepEqual(gtagCalls, []);
});

test('blocked analytics never breaks the form', () => {
  assert.doesNotThrow(() => createTracker({})('hotel_form_start'));
  const broken = { umami: { track() { throw new Error('blocked'); } } };
  assert.doesNotThrow(() => createTracker(broken)('hotel_form_start'));
});

test('an event sent before Umami has loaded is kept until it has', () => {
  const sent = [];
  const target = {};
  const track = createTracker(target);
  track('hotel_form_view');
  target.umami = { track: name => sent.push(name) };
  track('hotel_form_start');
  assert.deepEqual(sent, ['hotel_form_view', 'hotel_form_start']);
});

test('sends the ref with an event, even if Umami loads later', () => {
  const sent = [];
  const target = {};
  const track = createTracker(target);
  track('hotel_form_whatsapp', { ref: 'H-4821' });
  target.umami = { track: (...args) => sent.push(args) };
  track('hotel_form_view');
  assert.deepEqual(sent, [['hotel_form_whatsapp', { ref: 'H-4821' }], ['hotel_form_view']]);
});
