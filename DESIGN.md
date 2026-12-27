---
name: Pisto
description: The store's notebook, up to date and readable at arm's length.
colors:
  ink-navy: "oklch(0.28 0.075 258)"
  on-navy: "oklch(0.98 0.008 250)"
  ledger-blue: "oklch(0.48 0.11 255)"
  mint: "oklch(0.62 0.12 163)"
  money-in: "oklch(0.5 0.11 163)"
  money-out: "oklch(0.52 0.18 25)"
  house-amber: "oklch(0.62 0.14 75)"
  on-amber: "oklch(0.22 0.04 75)"
  paper: "oklch(0.973 0.009 95)"
  sheet: "oklch(0.994 0.004 95)"
  ink: "oklch(0.23 0.045 258)"
  pencil: "oklch(0.45 0.025 258)"
  shade: "oklch(0.943 0.013 95)"
  rule-line: "oklch(0.885 0.015 95)"
typography:
  headline:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.025em"
  figure:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.75rem"
    lineHeight: 1
    fontFeature: "tnum"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  note:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
rounded:
  lg: "0.375rem"
  xl: "0.525rem"
  2xl: "0.675rem"
  full: "9999px"
spacing:
  tight: "0.5rem"
  row: "0.75rem"
  gutter: "1rem"
  section: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ink-navy}"
    textColor: "{colors.on-navy}"
    rounded: "{rounded.lg}"
    height: "3rem"
  button-outline:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "2.75rem"
  product-tile:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0.75rem"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "2.75rem"
---

# Design System: Pisto

## Overview

**Creative North Star: "The Counter Notebook"**

Pisto should feel like the notebook that already sits beside the cash box: plain paper, dark ink, one thing per line, the total easy to find. It is better than the notebook because it adds up by itself and never gets lost.

The screen is read at arm's length, in bright light, in a few seconds, by someone holding change in the other hand. Contrast and size do the work that decoration does elsewhere. Color is scarce, so when it appears it means something: money in, money out, or attention.

It is not a SaaS dashboard. No grids of metric cards, no dense tables on a phone, no decorative gradients, no charts where a sentence would do.

**Key Characteristics:**
- Dark ink on warm paper, with navy reserved for the main action
- The most important amount is the largest thing on the screen
- Big targets in the lower half, within reach of the thumb
- An instant, calm answer to every tap
- Flat surfaces separated by thin lines

## Colors

Warm paper and navy ink, with green, red and amber kept for meaning. `app/globals.css` is the source of truth. Contrast figures below are for the light theme.

The dark theme is navy-black ink, not dark brown paper, and that is deliberate: it is the same ink with the lights off. There, `--success` and `--accent` share one lighter green, and body text stays above 6:1.

### Primary
- **Ink Navy** (`--primary`): the one main action on a screen, and the selected item. 14.1:1 with its label.

### Secondary
- **Ledger Blue** (`--secondary`): links and focus rings. Never a filled button next to the navy one.

### Tertiary
- **Mint** (`--accent`): the logo dot, active-tab mark and charts. At 3.4:1 on a card it is too light for text.
- **Money In** (`--success`): amounts received, profit, saved messages. 5.6:1 on a card, 5.2:1 on paper.
- **Money Out** (`--destructive`): losses, overdue debt, cancel and delete. 5.9:1 on a card.
- **House Amber** (`--warning`): "Para la casa" and warnings, used as a fill or border with **On Amber** text. At 3.7:1 it is too light for text on paper.

### Neutral
- **Paper** (`--background`) behind, **Sheet** (`--card`) for tiles, panels and fields.
- **Ink** (`--foreground`): all primary text and amounts. 15.6:1.
- **Pencil** (`--muted-foreground`): secondary text, and the lightest text color allowed. 6.3:1 at worst, on Shade.
- **Shade** (`--muted`): control tracks and quiet fills.
- **Pencil Bar** (`--pencil-bar`) and **Ink Fill** (`--ink-fill`): the two tones of a loading line.
- **Rule Line** (`--border`): separators. At about 1.3:1 it disappears in sunlight.

### Named Rules

**The Sunlight Rule.** Anything needed to finish a sale is Ink on Paper or white on Ink Navy. Never lower text opacity to make it "secondary"; use Pencil.

**The Two Signals Rule.** Color never speaks alone. Money out also has a minus sign or a word; a selected tile also has a count and a thicker border.

**The One Navy Rule.** One filled navy action per view. If two buttons look equally important, one of them is not.

## Typography

**Font:** Inter with system fallbacks for everything. JetBrains Mono exists for codes only.

### Hierarchy
- **Headline** (600, 30px, tight tracking): the page name, once.
- **Figure** (28px or larger, tabular): the amount the screen is about.
- **Title** (500, 18px): sheet and section titles.
- **Body** (400, 16px): main action labels, prices, and every input. Smaller inputs make iPhones zoom.
- **Label** (500, 14px): product names, field labels, row text.
- **Note** (400, 12px): support text only, such as "$0.20 cada uno".

### Named Rules

**The Arm's Length Rule.** If the owner must read it to act, it is at least 14px. 12px is the floor for support text. Bottom-navigation labels (11.2px) are the only exception, because an icon carries them.

**The Straight Column Rule.** Every amount and quantity uses tabular figures. Amounts align right and always show the currency sign and two decimals.

## Layout

Design at 390px wide first, then check 320px. Use one column, except product tiles (2 columns, 3 from 640px, 5 from 1024px). Page gutters are 16px, and 24px from 640px. The sidebar replaces the bottom bar at 768px.

- **Thumb zone:** the main action sits in a bar fixed above the bottom navigation. Search and filters may stay at the top.
- **Order on screen:** answer, then main action, then list, then detail.
- **Lists, not tables, on phones:** name and amount on the first line, one line of support below. Tables are for wide screens.
- **Short screens:** with the keyboard open, a list must still show at least two rows. The panel scrolls rather than crushing it.
- Respect safe areas, and pad the page so fixed bars never cover the last row.

### Named Rules

**The Thumb Rule.** Touch targets are at least 44×44px, and the main action is 48px tall. Neighbouring targets with opposite effects (add and remove, charge and cancel) must be clearly separated or able to be undone.

## Views

Every screen is one of these six. Pick the template before designing.

| View | For | Order on screen |
|---|---|---|
| **Answer** | Resumen, "Cómo van", "Cuánto dejan" | One sentence or amount, actions, short lists, detail |
| **Quick action** | Vender | Search, things to tap, bar with the total and the action |
| **List** | Ventas, Productos, Gastos | Title, search and filters, rows, action bar |
| **Detail** | One sale, one contact | Amount and state, main action, lines, correct or remove |
| **Form** | Anotar compra | What is needed today, "Más datos (...)" folded, save with the amount |
| **Pick one** | Elegir producto | Search on top, rows, "create new" at the end |

Shared pieces: `list-page`, `rows`, `answer`, `detail`, `sheet-form`, `document-form-page`, `data-table` (wide screens only). Use them before writing a new one.

Every view also answers five situations:

- **Loading:** a skeleton with the shape of what is coming.
- **Empty:** what goes here and the button that adds the first one.
- **No results:** what was searched and a way to clear it.
- **Offline:** an amber strip under the top bar. What was already loaded stays readable.
- **One part failed:** that part says so and offers "Volver a cargar". The rest keeps working. Never show $0.00 for an amount that did not load.

## Loading

The coin and the pencil line are the only loading images. A generic spinner is not used.

| Wait | What is shown |
|---|---|
| Under 0.2 s | Nothing |
| From 0.2 s | Skeleton, for at least 0.3 s so it does not blink |
| Over 4 s | "Está tardando más de lo normal" |
| Over 12 s | "Volver a cargar" |

- Only lines of text get written with ink. Fields and cards are plain blocks (`<Skeleton still>`).
- Data already on screen stays while it refreshes; a 3px mint line at the top says so.
- A button that is saving keeps its color, shows the coin and names the wait: "Cobrando $1.65", "Preparando tu Excel".
- Use `LoadState` with a skeleton from `components/skeletons.tsx`.

## Error pages

Say what happened, what is safe and one way out, in that order. No codes, no "oops", no blame.

- **Page not found:** back to Vender or Resumen.
- **A screen broke:** "Volver a intentar". The menu stays usable.
- **The whole app broke:** `global-error` works without styles, texts or data from the app.
- **Session closed:** says so and returns to the login.

## Avisos

Every message goes through `useAppToast`. A toast answers something the person just did; problems with a field stay beside the field.

| Kind | Stays | Example |
|---|---|---|
| Saved | 4 s | "Venta guardada: $1.65" |
| With undo | 7 s | "Gasto quitado: $4.50", Deshacer |
| Attention | 5 s | "Solo quedan 3 de Churritos" |
| Money problem | Until closed | "Sin conexión. No se guardó." |

- **Offline before saving:** nothing was sent, so say "No se guardó" and keep what was typed.
- **Cut off while saving:** nobody knows. Say "No sabemos si se guardó", offer "Revisar", and never offer to repeat, because that is how a sale gets charged twice.
- **Undo or ask?** Removing a product, contact or expense happens at once with undo. Removing a sale or purchase moves stock and debt, so it asks first, and its button names the action.

## Words

Plain Salvadoran Spanish, "tú", as in PRODUCT.md. Buttons are a verb and, with money, the amount. Say "Se acabó", "Te deben", "Quitar", "Corregir". Count correctly: "1 producto", "2 productos". Every text exists in both `messages/es.json` and `messages/en.json`.

## Elevation & Depth

Flat. Paper, Sheet and a Rule Line create the layers. Shadow is only for things that really float: the selected segment (small) and menus, sheets and toasts (large). Resting cards have none.

## Shapes

Small, slightly softened corners, like a card or a receipt: 6px for controls, 8px for tiles and cards, 11px for the top of a bottom sheet. Fully round is only for counts, the tile's minus button and the "Vender" icon. Borders are 1px; selection adds a second pixel in the state color.

## Components

### Buttons
Solid and obvious. The main action is filled Ink Navy, 48px tall, with a verb and, when money moves, the amount: "Cobrar $2.35". Others are outlined or plain at 44px. Cancel is plain red text, never filled. While saving, it ignores taps, keeps its color and names the wait. In a sheet, the secondary button keeps its size and the main one fills the rest.

### Product Tiles
The signature component. The whole tile adds one unit. Name at the top, price and what is left at the bottom. Once picked it gains a colored border, a count at the top right and a minus button at the bottom right with a 48px target. Sold-out tiles turn Shade with Pencil text and say "Se acabó"; the text is never made transparent.

### Cart Bar and Detail Sheet
The bar shows what is in the sale, Cancelar and the main action in one row. The detail opens from the bottom with quantity steppers, unit price and total. It always has a visible way out.

### Segmented Choice
Two or three options side by side, 44px tall. The selected one is raised. "Para la casa" turns amber so it cannot be mistaken for a sale.

### Inputs
44px tall, 16px text, visible label above. Use the numeric or decimal keypad for amounts. Errors sit by the field and say how to fix it.

### Navigation
Five items at the bottom, with "Vender" in the center on navy. Every item has an icon and a word.

### Feedback
A short toast above the action bar says what was saved, with the amount. See Avisos. Scanning also answers with a sound.

### Motion
Motion only explains a change. Press feedback is immediate and lasts up to 150ms; sheets take 200ms, easing out. Actions repeated all day (adding a product, changing a quantity, switching tabs) do not animate content. No bounce, no count-up numbers, no staggered entrances. The skeleton lines and the coin are the only looping motion, and only while something is really loading. With reduced motion they stay still.

## Do's and Don'ts

### Do:
- **Do** put the answer first, as a sentence or one large amount.
- **Do** keep the main action at the bottom, 48px tall, with its verb and amount.
- **Do** use `--success` for green text and `--accent` only for marks and charts.
- **Do** answer every tap at once, and offer undo instead of a confirmation, except where stock or debt moves.
- **Do** write empty states that say what to do next.
- **Do** test at 390px and 320px, with a long product name, a large amount and the keyboard open.

### Don't:
- **Don't** use accounting words. The word list is in PRODUCT.md.
- **Don't** build walls of metric cards, or show a table on a phone.
- **Don't** use decorative gradients, glass or glow. A dark fade behind text over the camera image is allowed.
- **Don't** use text under 12px, faded text, or mint and amber as text colors.
- **Don't** put essential actions behind hover, long press, a swipe or an unlabeled icon.
- **Don't** rely on a hairline border alone to show that something can be tapped or is selected.
- **Don't** animate things that happen dozens of times a day.
