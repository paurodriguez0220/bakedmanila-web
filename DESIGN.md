# DESIGN.md — Warm Signature

The visual system for the BakedManila storefront: a warm, editorial, bakery-first aesthetic. Every screen should feel like a page from a small-batch bakery's lookbook — generous cream space, one confident gold accent, and photography that does the selling.

---

## 1. Color Tokens

Defined in `src/index.css` under `@theme`. Six tokens, no exceptions — don't introduce ad-hoc hex values in components.

| Token | Value | Usage |
| --- | --- | --- |
| `cream` | `#faf5ec` | Page background. The default canvas everything sits on. |
| `surface` | `#fffdf8` | Cards, modals, and any panel that needs to lift slightly off the cream background. |
| `ink` | `#141210` | Primary text color, headings, and pill-button backgrounds. |
| `gold` | `#b08d42` | Eyebrow labels, links, borders, secondary accents. The muted, everyday gold. |
| `gold-bright` | `#d9b65c` | Hover states, active accents, italic emphasis in display type. The louder gold — use sparingly. |
| `taupe` | `#7a6a55` | Secondary/muted text — captions, metadata, timestamps. Never body copy. |

Use Tailwind utility classes (`bg-cream`, `text-ink`, `text-gold`, etc.) — never inline hex values in components.

---

## 2. Typography

Two typefaces, each with one job.

- **Fraunces (`font-display`)** — for anything that carries brand voice: page headlines, product names, section titles. Fraunces Variable is imported via `@fontsource-variable/fraunces`, which enables the full optical-size/weight axis rather than a fixed static cut.
  - Italic + `text-gold-bright` is the emphasis pattern for a single word or phrase inside a headline (e.g. "*fresh* every morning") — never bold the display face for emphasis, lean on italic + color instead.
- **Inter (`font-sans`)** — for everything functional: navigation, buttons, form labels, body copy, prices. Weights 400/500/600 are imported explicitly (`@fontsource/inter/{400,500,600}.css`); don't pull in weights that aren't used.

Rules:
- Never mix the two faces within a single text run — a heading is Fraunces, its supporting copy directly below is Inter.
- Body copy sits at a comfortable reading size (16px+) with relaxed line-height; don't compress paragraphs for density.
- Product names in listings/cards always use `font-display`, even at small sizes — it's what signals "this is a product," not a label.

---

## 3. Shape & Elevation

- **Cards**: `rounded-2xl` (≈16px radius). This is the one radius used across the app — no mixing 8px/12px/24px variants.
- **Shadows**: soft and barely-there — `shadow-[0_2px_10px_rgba(20,18,16,0.07)]`. Shadows suggest a card is physically resting on the page, not floating dramatically above it. Never use default Tailwind shadow scale (`shadow-md`, `shadow-lg`) — they read too heavy for this system.
- **Buttons**: pill-shaped (`rounded-full`), ink background with cream text for primary actions. Secondary/ghost buttons use a `gold` border on a transparent or `surface` background with `ink` text. No square or slightly-rounded buttons anywhere.

---

## 4. Eyebrow Labels

The small label that sits above a headline or section title ("OUR PROCESS", "NOW BAKING") follows one fixed pattern:

- Small caps / uppercase text
- `tracking-widest` letter spacing
- `text-gold` color
- `font-sans` at a small size (12–13px), `font-semibold` or `font-medium`

This is the system's signature "editorial tag" — use it to introduce sections, not as a generic label for arbitrary UI chrome (form field labels are not eyebrows).

---

## 5. Photography

Product and lifestyle photography carries the emotional weight of the storefront — layout should get out of its way.

- Photos always sit directly on `cream` or `surface` — never on `ink` or `gold` backgrounds, and never behind a color overlay or gradient.
- No decorative elements (icons, patterns, borders-with-personality) compete with a photo in the same viewport. If a photo is present, surrounding chrome goes quiet: plain text, the standard card shadow, nothing else.
```
Good:  [cream bg] → product photo → font-display name → price
Bad:   [gold bg] → product photo with icon badge overlay → decorative divider
```
- Crop generously — don't crowd the product. Bakery photography should feel like there's room to breathe, matching the cream space around it.

---

## 6. Mobile & Touch

BakedManila is ordered from a phone in-hand more often than a desktop. Every interactive element must work one-thumbed.

- Minimum touch target: **44×44px** (Apple HIG) on every tappable element — buttons, cart controls, nav items. In Tailwind: `min-h-11 min-w-11`.
- Respect safe areas: any fixed bottom element (cart bar, bottom nav) must clear the home indicator with `pb-[env(safe-area-inset-bottom)]`.
- Set `viewport-fit=cover` on the viewport meta tag so content can extend under notches/Dynamic Island while safe-area padding keeps interactive content clear of them.
- No hover-only affordances — every `hover:` state has a matching `active:` state for tap feedback, since touch devices don't hover.

---

*Maintained by paurodriguez0220 · Last updated: 2026-07-05*
*Standards: https://github.com/paurodriguez0220/standards-docs*
