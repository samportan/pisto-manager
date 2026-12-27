<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Dependencies & Vercel deploys

This project uses **npm only**. Before changing `package.json`, read `.agents/skills/vercel-npm-lockfile/SKILL.md`.

## Product and design

Read `PRODUCT.md` (who it is for, word list) and `DESIGN.md` (colors, sizes, views, loading, error pages, Avisos) before changing a screen. Test with sample data; the live database holds a real store's records.

## Programming rules

1. **Money is calculated in one place.** Use the shared helpers in `lib/`; never add up or round amounts inside a component.
2. **A sale saves completely or not at all.** The sale, its lines, payment and stock change go in one database function.
3. **Every money or stock calculation has a test** in `lib/*.test.mjs`.
4. **Screens never talk to the database.** Component → hook → `lib/db`.
5. **Each store sees only its own data.** Every new table has row level security tied to the organization.
6. **The database changes only through a migration** in `supabase/migrations`. Never edit one that already ran.
7. **Colors and sizes come from the tokens** in `app/globals.css`. No loose hex values in components.
8. **Tests, types, lint and build pass before publishing:** `node --test lib/*.test.mjs`, `npx tsc --noEmit`, `npm run lint`, `npm run build`. Lint has older errors; do not add new ones.
