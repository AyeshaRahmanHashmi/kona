# Kona frontend

React 18 + Vite + React Router. Talks to the Kona backend at `/api` (proxied to `http://localhost:4000` in development).

```bash
npm install
npm run dev        # http://localhost:5173  (start the backend too)
npm run build      # production build into dist/
```

## Where things live

```
src/
├── assets/images/     logo.png, hero.jpg, gallery-1..6.jpg, card-front/back.png, band.png  (placeholders: replace with real photos)
├── components/
│   ├── ui/            Field, Modal, DataTable, Pager, SubNav, PageHead, PageLoader
│   ├── layout/        Layout, Header, Footer, ThemeToggle
│   └── effects/       RippleDistortion, ChromaGrid, Lanyard, PaperCrumple, BookSlider, Reveal
├── features/          code that belongs to one area (auth, booking, menu, events, blog, rewards, admin)
├── pages/             public / auth / member / admin screens (thin, they assemble features)
├── routes/            AppRoutes (all routes, lazy-loaded) and ProtectedRoute
├── context/           Auth, Theme (light/dark), Toast
├── hooks/             useFetch, useReveal
├── lib/               api.js (tokens + silent refresh), format.js, constants.js
└── styles/            tokens.css (colours, fonts), global, components, pages, animations
```

`@` means `src`, so `import Field from '@/components/ui/Field'` works anywhere.

## Which effect is on which page

| Page | Effect | File |
|---|---|---|
| Home (landing hero) | Ripple distortion over the hero photo | `pages/public/Home.jsx` |
| Gallery | Chroma grid (colour follows the cursor) | `pages/public/Gallery.jsx` |
| About | 3D lanyard member card | `pages/public/About.jsx` |
| After printing a bill | Paper crumple of the receipt | `features/booking/Receipt.jsx`, `CrumpleStage.jsx` |
| Home and Blog | 3D book slider | `components/effects/BookSlider.jsx` |

The four WebGL components are used exactly as supplied. All their settings are props on the page that uses them.

## Replacing the placeholder images

Keep the same file names in `src/assets/images/` and nothing else needs to change.
- `hero.jpg`: wide photo, at least 1920 px. It is shown in grayscale with a teal tint where the ripples pass.
- `gallery-1..6.jpg`: 3:2 photos.
- `card-front.png` / `card-back.png`: 800 x 1125 (portrait card).
- `band.png`: a long strip, about 1536 x 192. Its text runs along the lanyard strap.
- `logo.png`: square.

## Good to know

- Admin screens are generic: `features/admin/ResourceManager.jsx` gives list, create, edit and delete for any backend resource from a list of fields.
- The receipt is turned into an image in the browser (`receiptImage.js`) so PaperCrumple can crumple it.
- Opening hours and the free-hour points in `lib/constants.js` must match the backend `.env`.
- The floor plan (windows, tables) is the `LAYOUT` constant at the top of `features/booking/SeatMap.jsx`. Seat positions come from the database.
