# Hotel Guest Booking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give hotel guests their own page that explains the service and turns a form into a complete WhatsApp message, with homepage prices and FAQ that agree with it.

**Architecture:** A second static page at `/hotel-guests`. Booking rules and message text live in `booking.js`, which has no page code and runs in both the browser and Node. `hotel-guests.js` connects those rules to the form, WhatsApp and analytics.

**Tech Stack:** Vanilla HTML, CSS and JavaScript; Node's built-in test runner; Cloudflare Workers static assets.

**Spec:** `docs/superpowers/specs/2026-12-31-hotel-guest-booking-design.md`

**Approved look and wording:** `docs/superpowers/mockups/2026-12-31-hotel-guests/`. Copy markup, wording and styles from it. Its JavaScript is throwaway; do not copy it.

## Global Constraints

- No frameworks, dependencies or build step. No `package.json`.
- Only `public/` is deployed. Tests and docs stay outside it.
- WhatsApp number: `60164759137`.
- Pickup and delivery: Mon-Sat 8am-7pm, none on Sunday, always Penang time (UTC+8).
- Pickup by 3pm for Express, by 11am for Same day.
- Minimum: 1kg walk-in, 2kg with pickup and delivery.
- Delivery: RM5 each way Batu Ferringhi to Gurney; RM10 each way Georgetown.
- Payment choices: TnG, Grab, Wise, DuitNow (including Alipay), Cash.
- New tracking is Umami only. Leave existing GA4 code untouched; no GA4 on the hotel page.
- No form answer may reach Umami.
- Work on branch `hotel-guest-booking`. Deploying needs the owner's explicit OK.

## Review Focus

1. Page left open until the chosen pickup time has passed: pressing the button refreshes the times and asks again, rather than sending a past time. (Task 2)
2. Phone set to another country's time zone: days, times and cut-offs still follow Penang. (Task 1)
3. `&`, `#`, emoji or line breaks in a name or note: the message arrives whole. (Task 1)
4. WhatsApp doesn't open because the browser blocks new tabs: the next-steps panel has a working link. (Task 2)
5. JavaScript fails or is off: the form can't submit and put personal details in the page address; a plain WhatsApp link shows instead. (Task 2)

---

### Task 1: Booking rules and message

**Files:**
- Create: `public/js/booking.js`
- Test: `tests/booking.test.js`

**Interfaces:**
- Produces: global `HotelBooking` in the browser, `module.exports` in Node, with:
  - `SPEEDS`: `{ express, same, next, two }`, each `{ label, hours, fold, iron }`
  - `penangNow(epochMs: number): Date` (Penang wall-clock time held in the UTC fields; every `Date` below uses this form)
  - `pickupDays(now: Date): Date[]` (midnights in the next 14 calendar days, no Sundays, today only if a time is left)
  - `pickupHours(day: Date, now: Date): number[]` (whole hours 8-19, later than `now`)
  - `cutoffHour(speedId: string): number | null` (19 minus hours if under 24, else null)
  - `isAvailable(speedId: string, hour: number): boolean`
  - `priceText(speedId: string, service: 'fold' | 'iron'): string`
  - `returnText(pickup: Date, speedId: string): string`
  - `formatDay(d: Date): string` (`Mon 4 Jan`), `formatHour(h: number): string` (`10am`)
  - `makeRef(random?: () => number): string` (`H-` and four digits, 1000-9999)
  - `buildMessage(b): string`, where `b` is `{ ref, name, room, hotel, area: 'north' | 'georgetown', service, speed, hangers: boolean, pickup: Date, payment, pocket, notes }`
  - `whatsappUrl(message: string): string`

- [ ] **Step 1: Write the failing tests**

```js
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
```

- [ ] **Step 2: Run and see it fail.** Run: `node --test tests/*.test.js`. Expected: FAIL, cannot find `booking.js`.
- [ ] **Step 3: Implement `public/js/booking.js`** to the interface above. No DOM access. Read dates only through UTC methods.
- [ ] **Step 4: Run in two time zones.** Run: `TZ=America/New_York node --test tests/*.test.js && TZ=Asia/Tokyo node --test tests/*.test.js`. Expected: all pass in both.
- [ ] **Step 5: Commit** `feat: add hotel booking rules and WhatsApp message`

### Task 2: Hotel guest page

**Files:**
- Create: `public/hotel-guests.html`, `public/css/hotel-guests.css`, `public/js/hotel-guests.js`
- Modify: `public/sitemap.xml`
- Test: `tests/site.test.js`

**Interfaces:**
- Consumes: `HotelBooking` from Task 1.
- Produces: the page at `/hotel-guests`; form `#bookForm`; next-steps panel `#done`.

- [ ] **Step 1: Write failing tests in `tests/site.test.js`** that read the HTML as text and assert:
  - `hotel page prices match booking.js`: every `priceText` value appears in the price table.
  - `hotel page facts`: contains `2kg minimum`, `RM5 each way`, `RM10 each way`, `Monday to Saturday, 8am-7pm`, `DuitNow (including Alipay)`.
  - `payment comes before prices`: the `How to pay` heading, with the cash pocket instructions, appears before the price table.
  - `form is safe without JavaScript`: the submit button has `disabled` in the HTML, and a `<noscript>` contains `https://wa.me/60164759137`.
  - `hotel page can be found`: canonical is `https://26hillsidelaundry.com.my/hotel-guests`, and that address is in `sitemap.xml`.
- [ ] **Step 2: Run and see it fail.** Run: `node --test tests/*.test.js`. Expected: the five new tests FAIL.
- [ ] **Step 3: Build the page and styles** from the mockup's `hotel-guests.html` and the parts of `hotel.css` that page uses. Differences from the mockup:
  - Include the Umami script exactly as in `public/index.html` (no Google tag), plus a unique title, description, canonical and Open Graph tags.
  - Radio values are `north`/`georgetown` and `fold`/`iron`; each radio set is a `fieldset` with a `legend`.
  - `maxlength`: 80 on text fields, 300 on notes.
  - Remove the "Mockup only" note. In `#done`, add a link `#waLink`, "WhatsApp didn't open? Tap here".
  - Load `booking.js`, then `hotel-guests.js`, both with `?v=20261231`; the same for stylesheets.
- [ ] **Step 4: Implement `public/js/hotel-guests.js`** with this behaviour:
  - Fill days and times; keep the chosen time when the day changes if it still exists.
  - Disable speeds that miss their cut-off with "Needs pickup by 3pm on this day"; if the chosen one is disabled, switch to `next`.
  - Show hangers only for Wash & Ironing, and the pocket question only for Cash (required then).
  - On submit: show errors beside empty required fields, linked with `aria-describedby` and `aria-invalid`, and focus the first.
  - On submit: recheck the time against the current Penang time. If it has passed, refresh the lists, show "That pickup time has passed. Please choose another." by the time field, and don't open WhatsApp.
  - When valid: set `#waLink`, call `window.open(url, '_blank')` directly in the submit handler, then show and focus `#done`. "Change my details" returns to the form with answers kept, and the same Ref is reused.
  - Enable the submit button only after setup succeeds.
- [ ] **Step 5: Run the tests.** Expected: all pass.
- [ ] **Step 6: Check in a browser** with `npx wrangler dev`, at 360px, 390px and 1300px wide:
  - `/hotel-guests` loads without `.html`, nothing scrolls sideways.
  - Empty submit shows four errors (name, hotel, room, payment).
  - 4pm greys out Express and Same day. Saturday with Next day says Monday.
  - Replace `window.open` with a recorder: the URL decodes to the message on screen. Make it return `null`: `#waLink` holds the same URL.
  - Move `Date.now` past the chosen time: submit shows the time message and `window.open` isn't called.
  - The whole form can be completed by keyboard.
  - Never send a real message to the shop.
- [ ] **Step 7: Commit** `feat: add hotel guest booking page`

### Task 3: Step tracking

**Files:**
- Modify: `public/js/hotel-guests.js`
- Create: `public/js/track.js` (loaded before `hotel-guests.js`)
- Test: `tests/track.test.js`

**Interfaces:**
- Produces: `createTracker(target): (name: string) => void`, exported like `booking.js`; global `createTracker` in the browser. `target` is `window`.

- [ ] **Step 1: Write failing tests**
  - `sends each event once, to Umami only`: calling `track('hotel_form_start')` twice calls `umami.track('hotel_form_start')` once with no other arguments, and never calls a fake `gtag`.
  - `blocked analytics never breaks the form`: no throw when `umami` is missing, or when it throws.
- [ ] **Step 2: Run and see it fail.** Run: `node --test tests/*.test.js`.
- [ ] **Step 3: Implement `createTracker`** and call it from the page:

| Event | When |
|---|---|
| `hotel_form_view` | `#bookForm` first enters the screen (`IntersectionObserver`) |
| `hotel_form_start` | first `input` or `change` made by the guest |
| `hotel_form_complete` | all required fields filled, checked on `input` and `change` |
| `hotel_form_whatsapp` | valid submit, just before WhatsApp opens |

- [ ] **Step 4: Run the tests.** Expected: all pass.
- [ ] **Step 5: Check in a browser** with a recorder in place of `umami`: one full booking gives the four events in table order, once each, carrying no form answers. Autofilled answers still give `start` before `complete`.
- [ ] **Step 6: Commit** `feat: track hotel form steps`

### Task 4: Homepage

**Files:**
- Modify: `public/index.html`, `public/css/styles.css`, `CLAUDE.md`
- Test: `tests/site.test.js`

**Interfaces:**
- Consumes: the page at `/hotel-guests`.

- [ ] **Step 1: Add failing tests**
  - `no old prices or rating`: none of `RM5+`, `per order`, `additional RM10`, `24-48`, `aggregateRating`, `for regular clients` appear.
  - `structured data is valid`: every JSON-LD block parses.
  - `FAQ matches its structured data`: the visible questions and answers, with tags and `&amp;` decoded, equal the FAQPage block; there are four.
  - `homepage prices match booking.js`: every `fold` price appears in the pricing section, and every `iron` price without `/item`.
  - `hotel links`: at least three links to `/hotel-guests` (bar, nav, card).
- [ ] **Step 2: Run and see it fail.** Expected: `FAQ matches` may already pass or fail on count; the prices and links tests FAIL.
- [ ] **Step 3: Edit `index.html`** from the mockup's `index.html`: yellow bar, nav link, Hotel Guests card, hero sentence removed, four price cards, delivery box, four FAQ items, FAQ structured data, descriptions. Keep the existing analytics scripts and `onclick` handlers, which the mockup stripped. Links use `/hotel-guests`.
- [ ] **Step 4: Track the bar, nav link and card** as `hotel_guest_click`, using only `data-umami-event` and `data-umami-event-label`, with labels `Hero Bar`, `Nav`, `Card`.
- [ ] **Step 5: Move the homepage rules** from the mockup's `hotel.css` into `styles.css`: bar, card grids, price lists, delivery box, FAQ height and icon. Between 769px and 992px set `.nav-links` gap to 18px. Add `?v=20261231` to the CSS and JS links.
- [ ] **Step 6: Update `CLAUDE.md`**: the new files, `node --test tests/*.test.js`, where prices live (`booking.js`, both pages, structured data), and to change `?v=` when CSS or JS changes.
- [ ] **Step 7: Run the tests, then check in a browser** at 375px, 800px and 1300px: five customer cards and four price cards each in one row on desktop, all FAQ answers fully visible, the bar opens the hotel page, existing WhatsApp and Call buttons unchanged.
- [ ] **Step 8: Commit** `feat: add hotel guest links and correct homepage prices`

### Task 5: Release (only after the owner's explicit OK)

- [ ] **Step 1:** Owner tries the finished site locally and approves it.
- [ ] **Step 2:** Merge to `main` and run `npx wrangler deploy`.
- [ ] **Step 3:** On `https://26hillsidelaundry.com.my/hotel-guests`, check the page loads and the owner sends one real test booking from a phone.
- [ ] **Step 4:** Confirm that booking's events appear in Umami.
