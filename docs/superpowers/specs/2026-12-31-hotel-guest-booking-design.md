# Hotel guest booking page: design

Status: approved 2026-12-31

## Why
Many hotel guests now message the owner on WhatsApp. Every day she repeats the
same steps by hand: send prices, ask which hotel, ask which service, explain
cash, explain drop-off and the photo. The site should do that, so her first
message from a guest is a complete booking she can accept or adjust.

## Goals
- A hotel guest notices their route as soon as they land on the homepage.
- They understand the service and prices without asking.
- The form opens WhatsApp with a complete, readable message.
- We can count how many guests get through each step.

## Non-goals
- Storing bookings, online payment, or automatic confirmation.
- A bag size question or a price estimate. The owner films the weigh-in.
- Knowing whether the guest pressed send in WhatsApp. A website can't see that.

## Must not happen
- Names, room numbers or other form answers reaching analytics.
- Families, salons and hosts feeling the site is no longer for them.
- The site showing prices that differ from the owner's price list.

## Approaches
1. **Separate page, existing analytics (chosen).** Own link for QR cards,
   nothing stored, no running cost. Ad blockers make counts slightly low.
2. Homepage section or popup. Less to build, harder to link to, buried among
   other content.
3. Separate page plus a database. Exact counts, but stores personal details
   and needs upkeep. Can be added later.

## Homepage changes
- Prominent "Staying at a hotel? Start here" button in the hero, linking to
  `/hotel-guests`. Also linked from the nav and a "Hotel Guests" card in
  Who We Serve. The existing card for hotel owners stays.
- Remove "Pickup and delivery available for regular clients" from the hero.
- Who We Serve has five cards: one row on computers; on tablets the hotel guest
  card spans the top with the other four in a 2x2; one column on phones.

**Homepage prices and FAQ** (visible text, structured data and descriptions all
agree):
- Minimum weight: 1kg walk-in, 2kg with pickup and delivery.
- Four price cards: Wash & Fold and Wash & Ironing with all four speeds, Dry
  Cleaning from RM6/item, Bedding from RM5/kg. One row on computers, 2x2 on
  tablets, one column on phones.
- Delivery fees, hours, and "free for regular business clients" below the cards.
- FAQ: areas (now including Georgetown for everyone), delivery cost, minimum
  weight (new), turnaround with prices.

**Structured data:** the false 4.9 / 127-review rating is removed and the map
coordinates match the Google Maps listing (both already done in
`public/index.html`).

## Hotel guest page (`public/hotel-guests.html`, served at `/hotel-guests`)
The top bar has only the logo, linking home; the one button to the form is in
the intro. In order: short intro with that button, how it works, prices, form.

**How it works:** 1) fill in the form and send the WhatsApp message;
2) once she confirms, leave the bag at reception or concierge and send a
photo of it in the chat; 3) she collects it and sends a video of the weigh-in,
so you see the exact weight; 4) clean laundry comes back to your hotel.

**How to pay**, a box right after How it works and before prices, so guests know
early: cashless (TnG, Grab, Wise, DuitNow including Alipay), or cash left in a
shorts or trouser pocket, with a photo sent on WhatsApp and change returned to
the same pocket. Payment isn't repeated under prices.

**Prices** (2kg minimum, as every hotel order uses pickup and delivery)

| Speed | Wash & Fold | Wash & Ironing |
|---|---|---|
| Express, 4 hours | RM15/kg | from RM10/item |
| Same day, leave it before 12pm, back by 8pm | RM10/kg | from RM8/item |
| Next day, 24 hours | RM7.50/kg | from RM6/item |
| 2 days, 48 hours | RM5/kg | from RM4/item |

Pickup and delivery: RM5 each way Batu Ferringhi to Gurney, RM10 each way
Georgetown. Hangers for ironed clothes: optional, RM1 each.

**Form fields** (required unless noted)
- Name; hotel name; room number
- Area: Batu Ferringhi to Gurney, or Georgetown
- Service: Wash & Fold (preselected) or Wash & Ironing
- If Wash & Fold: a note says guests who want only some clothes ironed should
  tell the owner which ones in the chat. The form doesn't ask for items
- If Wash & Ironing: return on hangers, RM1 each (optional checkbox). Adds
  "Hangers: Yes please (RM1 each)" to the message
- Pickup day, then speed, then pickup time (hidden for Same day). Below it: "Back at your hotel before 2pm,
  Mon 4 Jan" (pickup time plus the service hours)
- Payment method
- Notes (optional)

**Cash explanation, shown when cash is picked:** put your cash in the pocket
of a pair of shorts or trousers, take a photo of that pair with the money in the
pocket, and send it on WhatsApp. We'll put your change back in the same pocket.
A full hotel laundry bag is usually 4-5kg. Guests aren't asked to describe the
clothes. The next-steps panel repeats the photo step for cash guests.

## Pickup rules (Penang time, whatever the phone's time zone)

| | Pickup hours | Express pickup by | Same day pickup by |
|---|---|---|---|
| Mon-Sat | 8am-7pm | 3pm | 12pm |
| Sunday | none | - | - |

- Hours confirmed by the owner on 2026-12-31; they replace the Saturday 5pm
  finish on her older price list.
- Same day: guests leave the bag at reception or concierge before 12pm and it's
  back by 8pm (owner, 2026-12-31). No time to choose; the message says "before
  12pm". A note tells guests who need an exact return time to ask the owner.
- Speeds close for today once their cut-off passes; Express offers times up to
  3pm.
- The shop opens Sunday 8am-12pm, but there is no Sunday pickup or delivery.
  The page says so.
- Past times can't be chosen. Speeds that can't be met are disabled with the
  reason, and next day is suggested.
- Laundry due on a Sunday, or after that day's delivery hours, comes back the
  next delivery day. The form says so when it applies.
- Public holidays aren't detected; the owner handles those in chat.

## WhatsApp message
Sent to 60164759137 via `wa.me`, all values URL-encoded:

    Hi! I'd like a laundry pick up. (Ref H-4821)
    Name: Anna
    Hotel: Example Hotel
    Room Number: 1208
    Service: Wash & Fold, next day (RM7.50/kg)
    Pickup: Mon 4 Jan, 10am
    Delivery: RM10 each way (Georgetown)
    Payment: Cash

    Note to guest:
    - When you drop off your bag, take a photo of it and send it here.
    - Paying cash: put the money in a shorts or trouser pocket, take a photo of it and send it here. Your change comes back in the same pocket.

The last line is only for cash.

The Ref is random and marks chats that came from the form. After pressing
Schedule Pickup, the page shows: press send in WhatsApp, leave the bag, send
the photo. It also has a link to reopen WhatsApp if it didn't open, and asks
guests to tell the owner in the chat if any details change.

## Tracking
Umami only, once per page visit each. The existing GA4 setup is left alone and
the new page has no GA4:
page view (automatic), `hotel_form_view`, `hotel_form_start`,
`hotel_form_complete`, `hotel_form_whatsapp`. The homepage button sends
`hotel_guest_click`. No form answers are attached. `hotel_form_whatsapp`
carries the random Ref, so Refs in Umami can be matched with Refs in WhatsApp. If analytics is blocked,
the form still works.

## Constraints
- Vanilla HTML, CSS and JavaScript, no build step; phone first.
- CSS and JS are cached for 7 days, so changed files get a version in their
  links. Otherwise returning visitors see new pages with old styling.
- Real labels, keyboard use, and errors shown beside the field.
- New page gets its own title, description, canonical link and sitemap entry.

## Left to the builder
Exact layout within the existing blue style, wording polish, time slot size,
file split. Booking rules and message building should be separate from page
code so they can be tested with Node's built-in test runner.
