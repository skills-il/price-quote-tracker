# AGENTS.md

Instructions for any coding agent working on an App built from the Skills IL App template. Read
this before changing anything. An App that breaks one of the MUST rules is rejected by the
automated checks before a person ever looks at it.

## The files the site reads

| File | What it is | Rule |
|---|---|---|
| `APP.md` | The manifest: YAML frontmatter, then a short description | MUST match the schema below |
| `SPEC.md` | What the App does, its data and what is out of scope | MUST stay true to the code |
| `PROMPTS.md` | Prompts that build or change the App | Shown on the listing |
| `AGENTS.md` | This file | Keep it; add App-specific notes at the end |
| `rules.json` | Figures that change over time, with sources | Required when `rules: file` |
| `docs/app-manifest.schema.json` | The APP.md schema, for your editor | Do not edit |

## APP.md frontmatter

- `name`: lowercase words joined by hyphens. Becomes the listing's address.
- `description`: 10 to 300 characters. Shown on the card.
- `name_en`, `description_en`: the App's name (up to 80 characters) and description (10 to 2000
  characters) in English. The submission form fills them in for you. Optional, but the check warns
  when either is missing. In a regulated domain both descriptions must open with the domain's exact
  legal sentence; the submission form shows it and will not send without it. For `tax`:
  `אינו ייעוץ מס ואינו דוח שהוגש.` and `Not tax advice and not a filed return.`
- `license`: `MIT`. Apps are listed only under MIT.
- `template`: `skills-il/app-template@1`. Keep it; it tells the checks which rules apply.
- `stack`: `nextjs`.
- `demo.url`: the production address of your Vercel deployment, `https://<name>.vercel.app`. One
  label before `.vercel.app`, no path. `demo.mode`: `sample-data`, or `canned-ai` when the App
  calls an AI model and the demo uses recorded answers.
- `rules`: `none`, or `file` when the App uses `rules.json`. MUST be `file` for any App whose
  `legal_domain` is not `general`.
- `legal_domain`: `general`, or one of the regulated domains listed under `legal_domain` in
  `docs/app-manifest.schema.json`. Choose honestly: a `general` App whose code or text reads like
  a regulated domain is flagged for review.
- `data.personal`: the personal data the App asks for, as lowercase words (`name`, `email`,
  `id_number`). `data.stored_in`: `none`, `browser` or `user-database`.
- `egress`: every host the App's code contacts, for example `api.example.com`. Any `https://`
  address written anywhere in the code counts, except `href` on a link. An address built at run
  time from variables is rejected, because nobody can review where it goes. That includes a
  substitution right before a colon, as in `${label}: ${value}`: the checks can not rule out
  that it spells an address. Write `${label} (${value})`, or put the colon in the JSX instead.
- Optional: `deploy.env` (environment variables the App needs, with a description each),
  `deploy.integrations` (`supabase`, `neon`, `upstash`), `agents`.

## MUST

1. **Hebrew, right to left.** `app/layout.tsx` renders `<html lang="he" dir="rtl">`. Use logical
   CSS properties (`margin-inline-start`, `padding-inline`, `inset-inline-end`), never left/right.
2. **Demo mode.** Keep `NEXT_PUBLIC_DEMO_MODE` (see `lib/demo.ts`). With it set to `1` the App opens
   on invented Israeli sample data, shows `<DemoBanner />`, stores nothing and calls no paid
   service. The Live demo on agentskills.co.il runs this way.
3. **Legal notice.** When `legal_domain` is not `general`, the main page renders
   `<LegalNotice>` ABOVE the result, never after it, and never smaller than the component sets it.
4. **Rules come from `rules.json`.** A rate, ceiling, fee or date that changes by law or by year
   lives in `rules.json` with its `source_url` and `effective_from`, and the code reads it with
   `getRule()` from `lib/rules.ts`. A figure written straight into code next to such a term is
   flagged. Start from `rules.example.json`, rename it, and set `rules: file`.
5. **Data label.** `<DataLabel>` on the main page says exactly what `data` in APP.md says.
6. **Accessibility.** Every field has a label, everything works from the keyboard, touch targets
   are at least 44px, and `app/accessibility/page.tsx` names a real contact.
7. **No secrets in the repository.** Configuration goes in environment variables, declared in
   `deploy.env`. The checks scan every file.
8. **One lockfile, no install scripts you rely on.** Commit `package-lock.json` (or
   `pnpm-lock.yaml`). The checks install with install scripts turned off and list any that your
   packages declare.
9. **Nothing built or vendored.** Do not commit `node_modules`, `.next` or `.vercel`. No symbolic
   links. No file over 512 KB.

## Before you submit

1. Run the validator from a clone of `skills-il/app-checks`:
   `node <path-to-app-checks>/tools/app-validator.cjs . --local`. Exit 0 means it passed.
2. `npm test`, then `NEXT_PUBLIC_DEMO_MODE=1 npm run build` and `npm run test:e2e`, then
   `npm run build` and `npm run test:own`, then the database build and `npm run test:db`.
3. Deploy to Vercel with `NEXT_PUBLIC_DEMO_MODE=1` and put the production address in `demo.url`.
4. Submit the repository at agentskills.co.il/apps/submit.

## Notes for this App

- `lib/book.ts` (amounts and the stored shape), `lib/follow.ts` (who to call) and `lib/track.ts` (the tape)
  hold every calculation, as pure functions with tests next to them. Change the test first. Amounts
  are whole agorot and quantities whole thousandths; never add shekels as decimals.
- The VAT rate is read from `rules.json` through `lib/vat.ts`, by the day the quote was sent. When the
  rate changes, end the old one and add the new one. Never edit a past rate: old quotes use it.
- The quote is drawn twice, in `components/sheet.tsx` for the page and `lib/draw.ts` for the PDF. Change
  both together, and look at a PDF with 1 line and with 30.
- A quote is not an invoice. Do not add wording or numbering that makes it look like one.
- Never send a message without the user. WhatsApp links only open it with the text written.
- The quotes may be the user's only copy. Never write over stored data that could not be read, and
  change the stored shape only with a new `version` and a migration.
- `docs/changing.md` is the map: where things are, how the quotes are kept, how to add a table. Keep it
  true when you change the code, and `docs/setup.md` too: people without a technical background
  follow it.
- Every table has row level security, a `user_id` and a policy that also checks `members`. A signed-in
  account alone proves nothing, because Supabase lets anyone sign up. Never use `SUPABASE_SECRET_KEY`
  outside `app/actions.ts` and `scripts/`.
- Never edit a migration that was released. Add a new one.
- Never print or ask for a key, a password or a database address.
- Three builds, three test suites: see "Tests" in `docs/changing.md`. Run all of them.
