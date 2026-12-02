# Calendari d’Advent · 24 Dies de Bons Plans

An interactive, mobile-friendly single-page Digital Advent Calendar (December 1 – December 24) built with vanilla HTML, CSS, and JavaScript in a warm Mediterranean winter palette (deep forest green, terracotta, warm linen cream, and antique gold).

## Features

- **24 interactive 3D hinged doors** arranged in a responsive grid (6×4 on desktop, 4×6 on tablet, 3×8 on mobile).
- **Date-based unlocking**: By default, doors unlock automatically according to the visitor's local date in December. Locked future doors give a gentle shake and a Catalan countdown toast.
- **Preview Mode (Unlock All)**: Subtle toggle in the footer to unlock all 24 days for testing before sharing, plus a two-step **Reiniciar progrés** reset button.
- **Persistent state (`localStorage`)**: Opened doors, redeemed/confirmed vouchers, snow toggle, and preview state stay saved across reloads.
- **Reveal modal & vouchers wallet**: Each unlocked door swings open with a warm confetti/sparkle burst and reveals a Catalan quote, a perforated voucher/mini-plan ticket, a redeem/confirm button, a **Copiar pla** WhatsApp-ready copy button, and previous/next day navigation. Opened items are also collected in **Els meus vals**.
- **Featured milestone dates**:
  - **Dec 5** — Wine night at Taberna de Azor (`"Avui toca copa de vi a la Taberna de Azor 🍷"`)
  - **Dec 6** — Sunny midday aperitif (`"Demà vermut al sol! ☀️🕶️"`)
  - **Dec 19** — La BRESH in L’Abarset, Andorra (`"Preparat per donar-ho tot a la BRESH a L’Abarset! 🏔️🎉"`)
  - **Dec 20** — Andorra weekend recovery & chill (`"Dia de recuperació i ruta tranqui per Andorra ❄️☕"`)

## Structure

- `index.html` — Semantic page structure, metadata/Open Graph tags, and modal shells.
- `styles.css` — Mediterranean winter design tokens, subtle linen grain, 3D door-hinge transitions, ticket cutouts, and responsive styles.
- `data.js` — All 24 Catalan entries (`ADVENT_DAYS`) and inline SVG icons (`ICONS`). Edit this file to customize any quote, plan, or date.
- `app.js` — Date-locking logic, `localStorage` persistence, modals, clipboard sharing, ambient snow/sparkle canvas, and door-open confetti burst.

## Preview Locally

No build step is required. Open `index.html` directly in a browser, or run a lightweight local server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000` and toggle **Preview Mode (Unlock All)** in the footer to inspect all 24 doors.

## Share via GitHub Pages

1. Push this repository to GitHub (`main` branch).
2. In the repository **Settings → Pages**, set **Source** to **Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Share the generated URL (`https://cpfister-coder.github.io/advent/`).
