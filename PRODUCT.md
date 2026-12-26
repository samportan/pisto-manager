# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small retail and store owners who track money today on paper, in notebooks or in spreadsheets, and have little or no experience with digital accounting software. They run the counter themselves.

They use Pisto one-handed, on a phone, standing inside a physical store. The light is often bright. They have a few seconds between customers and get interrupted mid-task.

Their job: sell quickly, know what is left on the shelf, know who owes them, and know whether the store is making money.

The first store using it is the owner's own, in El Salvador. Employees and other stores are planned, not served yet.

## Product Purpose

Pisto replaces the notebook. It records sales, purchases, expenses, credit and stock, and answers three questions in plain words: how much came in today, how much should be in the cash box, and how much the store really earned.

Success means the owner records things at the moment they happen, because it is as fast as not recording them.

## Positioning

Speed at the counter comes first and accounting is a by-product. The owner taps what was sold; the app works out cost, profit, cash and stock.

It also records what the owner takes home ("Para la casa"), so household use lowers stock without counting as a sale. This is a real cause of missing stock in family stores.

## Operating Context

- **At the counter:** quick sale, repeated many times a day, mostly late afternoon and evening. Best sellers first, one tap adds one unit.
- **Receiving goods:** purchases from suppliers, often by box or carton.
- **End of day:** check the cash and the day's sales.
- **Now and then:** collect credit, pay suppliers, correct stock, see what sells.
- Many products have barcodes, which are scanned with the phone camera or a hardware reader. Others, such as eggs, do not.
- Replaces or sits beside: a paper notebook, a calculator, a spreadsheet.

## Capabilities and Constraints

**Works today:** quick sale, full sale form (credit, card, custom price, date), "Para la casa", purchases, expenses, products and stock, contacts, customer and supplier debt, cash count, profit overview, Excel export, Spanish and English, light and dark themes.

**Constraints**
- Next.js web app opened in the phone's browser. It needs a connection; offline use does not exist.
- The live database holds a real store's records. Test design work with sample data.
- Money is in US dollars, with cents that matter (an egg can cost $0.20).
- Some products are sold by weight, so quantities can be decimals.
- Spanish is the main language. Every string also exists in English.

**Undecided:** pricing and subscription, what employees may see, how one owner manages several stores.

### Plain words, not accounting words

Use what a shopkeeper would say out loud. The right column is the direction for new and revised text; parts of the app still use the left column.

| Avoid | Say |
| --- | --- |
| Margen, rentabilidad, utilidad | Ganancia, lo que ganaste |
| Stock resultante, existencias | Hay 12, quedan 3 |
| Ajuste de inventario | Corregir cantidad |
| Movimientos | Lo que entró y salió |
| Cuentas por cobrar, saldo de cliente | Te deben |
| Cuentas por pagar | Debes |
| Línea de venta | Producto |
| Flujo de efectivo | Dinero en caja |
| Documento, transacción | Venta, compra, gasto |

"Fiado", "abono" and "caja" are everyday words here. Keep them.

## Brand Commitments

- Name: **Pisto**, everyday Central American slang for money.
- Existing mark: a "P" on a navy tile with a mint dot (`components/pisto-logo.tsx`).
- Existing line: "El libro del negocio, al día."
- Voice: calm, direct, on the owner's side. Short sentences, "tú". Say what happened and what to do next. Never blame, never celebrate.

## Evidence on Hand

One real store uses the app daily. There are no testimonials, case studies, customer counts or press. Do not invent any.

## Product Principles

1. **Faster than the notebook.** If recording something is slower than writing it down, it will not get recorded.
2. **One question per screen.** Lead with the answer the owner came for; detail is one tap away.
3. **Say it like a shopkeeper.** If a word needs an accountant, change the word.
4. **Always answer.** Every entry gets an immediate, visible result. Prefer undo over "are you sure?".
5. **Never lose or invent money.** Show estimates as estimates. An error says what was and was not saved.

## Accessibility & Inclusion

- Readable in bright light and by people who do not see small text well: WCAG AA contrast as the minimum.
- Usable with one thumb. No action depends on hover, a double tap or a hidden gesture.
- Color never carries meaning alone; pair it with a word, a sign or an icon.
- Respect the phone's reduced-motion and text-size settings.
