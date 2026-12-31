# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a static website for "26 Hillside Laundry", a pickup/delivery laundry service targeting families, salons, Airbnb hosts, small hotels/hostels and homestay owners. The site is a homepage and a hotel guest booking page, built with vanilla HTML, CSS, and JavaScript.

## Project Structure

```
/
├── public/             # Served directory - everything here is public
│   ├── index.html      # Homepage
│   ├── hotel-guests.html # Hotel guest info and booking form (/hotel-guests)
│   ├── css/
│   │   ├── styles.css  # Shared styles and homepage
│   │   └── hotel-guests.css # Hotel guest page only
│   ├── js/
│   │   ├── script.js   # Homepage: mobile navigation, testimonials, FAQ
│   │   ├── booking.js  # Prices, pickup rules, WhatsApp message (no page code)
│   │   ├── hotel-guests.js # Booking form behaviour
│   │   └── track.js    # Umami events for the form (names and random ref, never answers)
│   ├── images/         # Image assets (SVG logos, hero image, favicon)
│   ├── robots.txt      # SEO robots file
│   ├── sitemap.xml     # SEO sitemap
│   └── _headers        # Cloudflare cache-control rules
├── tests/              # Node tests, not deployed
├── wrangler.jsonc      # Cloudflare Workers deploy config
└── README.md           # Basic project documentation
```

**Important:** only files inside `public/` are deployed. Never move site
assets to the repo root - that would place `.git` inside the served
directory and publish the repository history.

## Development Commands

This is a static website project. No build tools or dependencies.

**Tests:** `node --test tests/*.test.js` (Node's built-in runner)

**Running the project:**
- Open `public/index.html` directly in a web browser
- Or run `npx wrangler dev` to serve it exactly as Cloudflare will

**Deploying:**
- `npx wrangler deploy` - deploys `public/` to the `laundry-web-mom` Worker
- Hosted on Cloudflare Workers (Static Assets), domain `26hillsidelaundry.com.my`
- Registrar is Shinjiru; DNS is Cloudflare

**Note:** `_redirects` matches paths only, not hostnames. The www -> apex
redirect is a zone-level Redirect Rule in Cloudflare, not a file in this repo.

**Dependencies:**
- Font Awesome (CDN) - for icons
- Google Fonts (CDN) - Poppins font family

## Architecture Notes

**Technology Stack:**
- Vanilla HTML5 with semantic structure
- CSS3 with CSS custom properties (CSS variables)
- Vanilla JavaScript (no frameworks)
- Mobile-first responsive design

**Key Features:**
- SEO optimized with structured data (JSON-LD)
- WhatsApp integration for contact
- Smooth scroll navigation
- Mobile hamburger menu
- Auto-rotating testimonial slider
- Responsive grid layouts

**CSS Architecture:**
- Uses CSS custom properties for consistent theming
- Blue color scheme (--primary-color: #1a73e8)
- Mobile-first responsive breakpoints (768px, 576px)
- Grid and flexbox layouts
- Hover animations and transitions

**JavaScript Functionality:**
- Mobile navigation toggle
- Smooth scroll for anchor links
- Fixed header on scroll
- Testimonial slider with auto-rotation (5s intervals)
- Click handlers for navigation and testimonial dots

**Contact Integration:**
- WhatsApp integration via wa.me links
- Phone links with tel: protocol
- Structured data for local business SEO

## Common Tasks

- **Add new sections**: Follow existing HTML structure with semantic tags and consistent CSS classes
- **Update styling**: Modify CSS custom properties in `:root` for theme changes
- **Add new JavaScript features**: Follow existing patterns in script.js with DOM ready event listeners
- **Update contact information**: Modify structured data in HTML head and contact section
- **Image optimization**: All images are SVG format for scalability

## Prices and booking rules

- Prices live in `SPEEDS` in `booking.js` and are repeated in the tables on both
  pages; the FAQ is repeated in its JSON-LD block. The tests fail if they differ.
- Minimum 1kg walk-in, 2kg with pickup and delivery. No Sunday pickup.
- Same day means in by 12pm, back by 8pm (`cutoff` and `backBy` in `SPEEDS`), not
  a number of hours. Faster is a special request agreed on WhatsApp.
- CSS and JS are cached for 7 days. When one changes, update its `?v=` in both
  HTML files.
- Hotel page tracking is Umami only; it has no GA4.

## Development Notes

- No build process required - direct file editing
- Test responsive design at mobile breakpoints
- Maintain SEO structured data when making changes
- Follow existing naming conventions for CSS classes
- Keep JavaScript vanilla (no framework dependencies)