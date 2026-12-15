# FIFO: handoff for the next session

Read this first, then `AGENTS.md` (this Next.js version differs from your training data; check `node_modules/next/dist/docs/` before writing Next.js code) and `PRODUCT.md` (users, brand, principles).

## How to work with the owner

The owner is learning, and wants to be taught while you build:
- **Plan first.** Give a short plan, with an ASCII diagram for anything with a flow, before writing code.
- **One file at a time.** Explain what each file does and any non-obvious lines, then **wait for "next"** before starting the next file.
- **Work in stages.** Stop after each stage. At the end of every stage, run `npx tsc --noEmit`, `npx eslint app lib types`, `npx vitest run` and `npm run build`.
- **Explain in plain language.** No jargon without a one-line explanation.
- **Commit or push only when asked.** Work on a branch, then merge into `master` with `--no-ff` when the owner says so. Pushing `master` deploys to Vercel.
- **Never commit** `.env.local` or `.claude/settings.local.json`.

## The product

- **FIFO** ("first in, first out"): a fridge and expiry tracker. Always pair it with the descriptor "FIFO — fridge & expiry tracker".
- **Audience:** mainly a portfolio piece, but it's used for real by the owner's household and at least one outside tester, on phones in the kitchen.
- **The promise:** cut food waste by showing what to use first.
- **Live:** deployed on Vercel from `master`, with data in Supabase.

## Stack and conventions

- **Framework:** Next.js 16.4.6, App Router.
  - `cacheComponents` and Partial Prerendering are on. Request data must sit inside `<Suspense>`.
  - Call `await connection()` before reading the clock in a render.
  - `proxy.ts` (formerly `middleware.ts`) sends logged-out visitors to `/login`.
- **UI:** React 19, Tailwind v4.
  - Tokens are in `app/globals.css` under `@theme`.
  - Write complete class strings, never assembled ones.
  - Use `max-md:hidden` rather than `hidden md:inline-flex`.
- **Data:** Supabase (Postgres plus Row Level Security, via `@supabase/ssr`).
  - `user_id` defaults to `auth.uid()`, and RLS limits every query to the user's own rows.
  - Migrations live in `supabase/migrations/NNN_*.sql`. The owner pastes them into the SQL Editor by hand.
- **Validation:** zod v4 at every boundary: forms, model output, and server action input.
- **Tests:** Vitest, Node environment. It picks up `lib/**/*.test.ts` and `app/**/*.test.ts`, and the `@/` alias is configured.
- **Dates:** `"YYYY-MM-DD"` strings.
  - "Today" is `toDateInTimeZone(new Date())` (America/Toronto), computed on the server and passed into pure functions.
- **Server actions:** every one checks login itself, because server actions are public endpoints.

## What's built

### FIFO redesign (merged)
- **Identity:** "Kitchen day-dots".
  - Barlow Condensed for labels, Public Sans for body text.
  - Brushed-steel background, masking-tape name labels.
  - Coloured weekday "day-dots" for expiry: expired red, use-soon amber, fresh green, undated grey. A dashed outline (`.day-dot-estimated`) means the date was estimated.
- **Logo:** `Wordmark` in `app/components/ui.tsx`: "FIF" plus a yellow circle, sized `size-[1cap]` with `items-baseline`. Don't change that alignment.
- **Home page** (`app/page.tsx`, `app/fridge-view.tsx`):
  - **"Needs you" panel:**
    - **Toss or check:** expired items, with Toss and "Still good". Still good moves the item to Use first, due tomorrow.
    - **Use first:** with a Used button.
    - Its layout adapts to the counts (`choosePanelLayout`), and extra items go in "N more" collapsibles.
  - **"Everything else":** collapsible shelves, one per category.
  - **Right rail:** waste record (4 weeks of eaten vs tossed), a shopping list, and a recipes placeholder.
- **Speed:** quick actions are optimistic (`useOptimistic`) and don't redirect. Toss all asks for confirmation.
- **Add item:** a popup using a native `<dialog>`. Every Add button is an `AddItemButton` that sends a `fifo:open-add-item` event; without JavaScript it falls back to `/items/new`.
- **Names:**
  - The suggestions put the user's own past names first (`lib/suggest.ts`, `app/items/past-names.ts`).
  - Names are saved with `capitalizeFirst` (`lib/text.ts`).
- **Style rules from the owner:**
  - Clean, modern and professional; it must not look AI-generated.
  - No filler copy, and short labels.
  - Reuse the tokens, component classes and shared class strings in `ui.tsx`: `primaryButton`, `outlineButton`, `inputClass`, `compactInputClass` and so on.

### Receipt reader, stages 1 and 2 (merged)

```
phone/browser                server (Vercel)                      OpenAI
pick/take/drop photo
 -> prepareReceiptPhoto
    (canvas, <=2048px JPEG,
     <=3 MB, EXIF rotation)
 -> scanReceipt action -----> login check, file checks
                              readReceipt()  ------ image + prompt + schema --> gpt-6.1-terra
                                             <----- JSON (structured output) ---
                              parseReceipt() (zod: re-check and clean)
 <- items + today ----------
review screen (edit, tick)
 -> saveReceiptItems -------> login check, zod, one insert
                              source='receipt', added_at=purchase date,
                              expiry_estimated decided on the server
 <- redirect to /
```

| File | Role |
|---|---|
| `lib/receipt-schema.ts` | Two schemas. `receiptModelSchema` is strict (every field required, nullable for unknowns, no transforms) and is sent to OpenAI through `zodTextFormat`. `parseReceipt()` re-validates and cleans the answer: a wrong *shape* fails the scan; an odd *value* (impossible date, quantity 0, blank name) is dropped. |
| `lib/receipt-prompt.ts` | The instructions sent with each photo. `RECEIPT_PROMPT_VERSION` is currently 2; bump it whenever the wording changes. |
| `lib/openai.server.ts` | The only file that touches `OPENAI_API_KEY`. Has `import "server-only"`. Uses `responses.create` plus `zodTextFormat`, not `parse`, so the raw output can be logged. Handles refusals and cut-off replies. `RECEIPT_MODEL = "gpt-6.1-terra"`. |
| `lib/scan-limits.ts` | 5 MB per original photo, 3 MB per upload, the allowed image types. |
| `lib/receipt-review.ts` | Review rows (non-food starts unticked), `rowExpiry` (reuses `resolveExpiry`), `receiptSaveSchema`, `toItemInserts`. |
| `app/scan/*` | The page; `scan-form.tsx` (camera and file buttons, drag and drop on desktop, spinner with seconds counter); `review-list.tsx` (editable rows, name and unit autocomplete, live day-dot, "Bought" date, sticky "Add N items"); `actions.ts`; `compress-image.ts`. |
| `next.config.ts` | `experimental.serverActions.bodySizeLimit: "4mb"`. Vercel itself caps request bodies at 4.5 MB. |

- **Pantry category:** added to `CATEGORIES` for shelf-stable food. No database change was needed, because `items.category` is plain text.
- **Entry points:**
  - **Desktop:** an outline "Scan receipt" button in the header.
  - **Phones:** a round camera button next to the Add item pill, in `PhoneActions` in `app/page.tsx`.
- **Test receipts** (`test-receipts/`):
  - `northgate-clean.png` and `northgate-rough.png`: a made-up store, deliberately full of hard cases.
  - `northgate-expected.json`: the answer key.
  - On real Metro and Costco receipts, the model found every product and skipped every non-product line.

## Deployment state

- **Vercel environment variables:**
  - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: public by design.
  - `OPENAI_API_KEY`: marked Sensitive.
  - A "Scanning isn't set up yet" error means OpenAI rejected the key (401). Re-paste the key and redeploy.
- **Supabase:**
  - Migrations 001 and 002 have been run.
  - The Site URL should be the Vercel address, so confirmation emails don't point to localhost.
- **Free-plan limits:** Supabase pauses a project after about a week of inactivity. The data is kept; restore it from the dashboard.

## Roadmap, in the agreed order

1. **Stage 3: better shelf-life matching, plus more foods.**
   - **Matching:** `estimateExpiry` should look up shelf life by **category first**, falling back to the name match. Today it uses the last food word, so "Kraft mac and cheese" gets cheese timing, and Pantry or Condiments items get "No date".
   - **Tests:** update them, and add cases showing the old bug is fixed.
   - **Pantry:** needs a long default shelf life.
   - **More foods:** expand `NAME_SUGGESTIONS` to a few hundred common groceries, including varieties (white, red and yellow onion; romaine; iceberg…). A tester typed "white onion" and got no suggestion, because suggestions match the start of a word. Every suggestion must have a shelf-life entry; a test enforces this.
2. **Stage 4: scan logging for evaluation.**
   - **Table:** `scans`, with RLS, in a numbered migration file in the same style as the existing ones: `id`, `user_id`, `created_at`, `type` ('receipt'), `model`, `latency_ms`, `raw_model_output` (jsonb), `items_extracted`, `items_saved`.
   - **Suggested extra column:** `prompt_version`.
   - **What to log:** every scan, including failures. Set `items_saved` on save, by passing the scan id through the review screen.
   - **Never store the image.**
   - **Why it's urgent:** real users are scanning now, and those scans aren't recorded.
   - **Purpose:** later, compare raw output with what was saved to measure accuracy for the README. An accuracy script run against `test-receipts/` was offered.
3. **Undo and history** (tester request).
   - **Undo:** after Used or Toss, a bar like "Tossed Lettuce · Undo" for a few seconds.
   - **History page:** tapping the Waste record card lists eaten and tossed items by week, each with "Put back".
   - **No migration needed:** `status` and `finished_at` already hold this.
4. **Partially used** (tester request).
   - **The Used button offers:** "All used", or "Some left" (a stepper for counted items, "about half" for weighed ones).
   - **What happens:** the item stays, with a smaller `quantity`.
   - **Waste record:** keeps counting whole items, unless the owner wants detailed tracking, which would need an events table.
5. **Several photos per receipt** (tester request).
   - **What:** up to about 4 photos of *one long receipt*, sent in one model request with a prompt saying they're parts of one receipt. The model merges them and removes overlapping lines. One review screen.
   - **Open question:** "one receipt in parts" or "several receipts"? The recommendation was one receipt in parts.
6. **Recipes.** Suggestions from fridge and pantry contents, prioritising use-first items. The tester asked for this unprompted.

### Ideas for later
- **A product database:** Open Food Facts Canada, imported into Supabase, for brand-aware suggestions and category mapping.
  - Licence: ODbL, which requires visible credit, and share-alike if the database itself is published.
  - Rate limits: 10 searches and 100 product reads per minute.
- **Supabase CLI:** so migrations no longer have to be pasted by hand.
- **A per-user daily scan limit,** before any public launch. Use the `scans` table to count.

## Known limitations

- **Shelf-life matching:** name-based, using the last food word. Stage 3 fixes this.
- **Vague receipt lines:** some get vague names. "SUNSET HOTHOUSE" became "Sunset hothouse produce"; the review screen is where you fix it.
- **Large photos:** a photo over 5 MB is rejected rather than shrunk. HEIC files only open in Safari.

## Setting up on a new computer

1. **Install the tools:** Git, Node.js 22 or newer (this machine uses Node 24), and VS Code with Claude Code.
2. **Get the code:** `git clone https://github.com/owenmacey/fridge-app.git`, then `cd fridge-app` and `npm ci`. `npm ci` installs the exact versions in `package-lock.json`.
3. **Create `.env.local`** in the project folder. It's never committed:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...            (Supabase -> Project Settings -> API)
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=... (same page)
   OPENAI_API_KEY=...                      (platform.openai.com -> API keys)
   ```
   Copy the values from the dashboards, or from a password manager. Never send them by email or chat, and never commit them.
4. **Run it:** `npm run dev`, then open http://localhost:3000.
5. **Optional, for design work:** reinstall the Impeccable plugin with `claude plugin install impeccable@impeccable`.
6. **Every session:**
   - At the start, run `git pull`, then `npm ci` if `package-lock.json` changed.
   - At the end, commit and push, so the other computer can pull it.
