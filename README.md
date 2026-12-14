# Dar Wajd website

The customer storefront for Dar Wajd, an Arabic-first (RTL) online bookstore for printed books in Kuwait. Prices are KWD with 3 decimals. Served at https://www.darwajd.com and talks to the API at https://back.darwajd.com (`/api/store`).

- Vite + React 19 + React Router 7 + TanStack Query, plain CSS design tokens in `src/styles.css` (same tokens as the admin panel)
- Fonts: Markazi Text (headings, book titles) and Readex Pro (UI), from Google Fonts
- Responsive from 360 px phones to 1440 px desktop

## Run it locally

Start the API first (see darwajd-api README, branch `feat/storefront-api`), then:

```bash
npm install
npm run dev        # http://localhost:5174, /api is proxied to localhost:4000
npm test           # unit tests (cart, formatting)
npm run build      # production build in dist/, uses VITE_API_URL from .env.production
```

In the API `.env`, set `WEB_URL=http://localhost:5174` and add it to `CORS_ORIGINS`.

## Pages

| Path | Page |
| --- | --- |
| `/` | Home: hero, shelves (aisles), bestsellers, new arrivals, offers, a row per shelf |
| `/shelves/:slug`, `/bestsellers`, `/new`, `/offers`, `/search?q=` | Book lists with author filter (shelves), in-stock filter, sort and pages |
| `/books/:slug` | Book page: price, stock, quantity, add to cart, favourite, notify-me when out of stock, reviews, related books |
| `/authors`, `/authors/:slug` | Authors and author page with follow (email for guests) |
| `/cart` + mini-cart drawer | Cart priced by the API (stock, coupon, delivery, free-shipping progress) |
| `/checkout` | One-page checkout: contact, Kuwait address (or saved address), payment method (K-Net, card, Apple Pay, Google Pay) |
| `/checkout/result`, `/checkout/retry` | UPayments return page: paid (invoice), verifying, failed or cancelled with retry |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Customer accounts (guest checkout also works) |
| `/account/...` | Profile, orders (current / completed / cancelled) with invoice and cancel, addresses, favourites, followed authors, my reviews, password |
| `/contact` | Contact: request a book, publish your book, other |
| `/pages/about`, `shipping`, `returns`, `terms`, `privacy` | Footer pages (draft wording, to be replaced with approved text) |

## How checkout works

1. The cart lives in `localStorage`; prices shown there are only hints. `POST /api/store/cart/quote` prices it from the database.
2. `POST /api/store/checkout` creates the order (stock is reserved), starts the UPayments charge and returns `payment_url`. The browser keeps the order's guest `access_token`.
3. UPayments sends the customer back to `/checkout/result?order=W-1xxxx&track_id=...`. The API re-checks that payment with UPayments before showing it as paid.
4. A failed or cancelled payment can be retried from the result page or from the payment-failed email. Orders not paid within 60 minutes release their stock.
