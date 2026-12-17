# FIFO — fridge & expiry tracker

**First in, first out.** FIFO shows you what in your fridge to use first, so less food gets thrown out. Snap a photo of a grocery receipt and a vision model turns it into inventory, with estimated expiry dates you can review before anything is saved.

**Live demo:** [your-app.vercel.app](https://your-app.vercel.app) · Demo login: `demo@example.com` / `ask-me`

<!-- Add 2–3 screenshots here: home page on desktop, receipt review screen on a phone -->
<!-- ![FIFO home page](docs/home.png) -->

Used day to day on phones in the kitchen by my household and an outside tester, whose feedback shapes the roadmap.

---

## Features

- **Receipt scanning.** Take a photo with your phone camera (or drop one in on desktop). A vision model reads the receipt, cleans up names like `GV WHL MLK 2%` into `2% milk`, sorts items into categories, and skips non-food lines like bags and taxes.
- **Review before saving.** Every scanned item appears on an editable review screen. Nothing reaches the database until you confirm.
- **Expiry at a glance.** Colour-coded weekday "day-dots", borrowed from restaurant kitchens: red for expired, amber for use soon, green for fresh, grey for no date. A dashed outline means the date was estimated rather than entered.
- **"Needs you" panel.** Expired items to toss or check, and items to use first, in a layout that adapts to how many there are.
- **Estimated expiry dates.** A shelf-life lookup fills in dates for receipt items and for anything added without a date.
- **Waste record.** Four weeks of eaten vs tossed, plus a shopping list built from what you're about to use up.
- **Fast on a phone.** Quick actions update the screen instantly with optimistic UI while the server saves in the background.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | Next.js 16 (App Router, Partial Prerendering), React 19, TypeScript, Tailwind CSS v4 |
| Backend | Next.js Server Components and Server Actions, deployed on Vercel |
| Database and auth | Supabase (Postgres, Row Level Security, cookie-based auth via `@supabase/ssr`) |
| AI | OpenAI vision model with Structured Outputs |
| Validation | zod v4 at every boundary: forms, server actions, and model output |
| Testing | Vitest |

## Architecture

A 3-tier layered client-server design. The browser only renders and submits forms; all logic, and every secret, stays on the server.

```mermaid
flowchart TB
    B["Browser<br/>(phone or desktop)"]
    subgraph V["Next.js on Vercel"]
        P["Proxy<br/>refreshes session,<br/>redirects logged-out users"]
        S["Server Components<br/>read data"]
        A["Server Actions<br/>write data, call the model"]
    end
    subgraph SB["Supabase"]
        AU["Auth"]
        DB[("Postgres<br/>items table + RLS")]
    end
    O["OpenAI API"]

    B --> P --> S
    B --> A
    S --> DB
    A --> DB
    P --> AU
    A --> O
```

- **Row Level Security** means every query is limited to the signed-in user's own rows inside the database itself, not just in app code.
- **Server Actions check login themselves**, because they are public endpoints.
- **Request-time data streams in inside `<Suspense>`**, so the page shell loads instantly.

## How the receipt reader works

```
phone/browser                    server                               OpenAI
take or pick a photo
 -> resize & compress
    (≤2048px JPEG, fixes rotation)
 -> scanReceipt -------------->  login + file checks
                                 send image + prompt + JSON schema --> vision model
                                 <------------------------ structured JSON
                                 validate & clean with zod
 <- extracted items -----------
review screen (edit, untick)
 -> saveReceiptItems --------->  login check, zod, one insert
 <- back to the fridge
```

A few design decisions worth calling out:

- **Structured Outputs plus zod validation.** The model is constrained to a strict JSON schema, and the reply is validated again with zod before use. A wrong *shape* fails the scan with a clear error; an odd *value* (an impossible date, a quantity of 0, a blank name) is dropped instead of saved.
- **Human in the loop.** Receipt lines are often vague, so the review screen is a required step, not an optional one.
- **Knowing when not to use AI.** Expiry dates come from a deterministic shelf-life lookup, not the model. It's free, instant and testable, and receipts don't print expiry dates anyway.
- **The API key never reaches the browser.** It's read in a single `server-only` module, and the build fails if client code ever imports it.
- **Cost control.** Images are compressed in the browser before upload, and the account has a monthly spending cap.
- **Versioned prompt.** The model instructions live in their own file with a version number, so changes can be compared over time.

## Testing

```bash
npx vitest run          # unit tests
npx tsc --noEmit        # type check
npx eslint app lib types
npm run build
```

Unit tests cover the date and expiry logic, shelf-life estimates, name suggestions, the home page panel layout, and the receipt schema (valid and invalid model output). Date functions take "today" as a parameter, so they test cleanly without mocking the clock.

The `test-receipts/` folder holds a made-up store's receipt, in a clean and a rough version, built to include hard cases, plus an answer key. On real Metro and Costco receipts, the model found every product and skipped every non-product line.

## Running it locally

**Requirements:** Node.js 22+, a Supabase project, and an OpenAI API key.

```bash
git clone https://github.com/owenmacey/fridge-app.git
cd fridge-app
npm ci
```

Create `.env.local` in the project root:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
OPENAI_API_KEY=your-openai-key
```

Set up the database by running `supabase/schema.sql`, then the files in `supabase/migrations/` in order, in the Supabase SQL Editor. Then:

```bash
npm run dev
```

and open http://localhost:3000.

## Roadmap

- [ ] Category-first shelf-life matching, and a few hundred more common groceries
- [ ] Scan logging, to measure extraction accuracy across real receipts
- [ ] Undo, and a history page with "put back"
- [ ] Partially used items ("some left")
- [ ] Several photos of one long receipt
- [ ] Recipe suggestions that use what's expiring first
- [ ] Per-user daily scan limit

## Known limitations

- Shelf-life matching currently goes by the last food word in a name, so "Kraft mac and cheese" gets cheese timing. Category-first matching is next on the roadmap.
- Some vague receipt lines get vague names. The review screen is where you fix them.
- HEIC photos only open in Safari, and photos over 5 MB are rejected.

---

Built by **Owen Macey**, Computer Science (AI specialization) at Queen's University.
[LinkedIn](https://linkedin.com/in/your-profile) · [GitHub](https://github.com/owenmacey)
