# SPEC

## Purpose

Price quotes for a small Israeli business: write one, send it, and see who has not answered. The
main page answers one question, who to call today.

## Users

Tradespeople and small businesses who send quotes and lose work because nobody followed up. Each
person runs their own copy, on their own accounts.

## Behaviour

- **Quote**: a number, a client, lines (name, quantity up to three decimals, price before VAT), a
  discount, VAT or not, days it is valid, a note. Numbers start at 1001 and can be changed; two
  quotes with one number are pointed out. An edited quote keeps its status.
- **Amounts** are whole agorot. The discount comes off before VAT, and VAT is rounded once, on the
  sum. The rate is that of the day the quote was sent, or today's for a draft.
- **States**: draft, sent (waiting), won, lost. Every change of state can be taken back.
- **Who to call**: a waiting quote that expires within three days or has expired, or that passed its
  reminder day. The reminder is a number of days after sending, 7 unless changed in the settings. A
  WhatsApp message moves it on by the same number; "remind me in 3 days" moves it by three.
- **The waiting list**: every waiting quote appears once, with the days it has waited. The ones that need
  a call today come first, in yellow, with what to do. The rest say on which day the reminder comes.
- **PDF**: the page is drawn in the browser with its own Hebrew and saved as a picture inside a PDF,
  because PDF libraries often get right to left wrong. So the text in it can not be selected.
- **WhatsApp**: opens WhatsApp with the message written, through a `wa.me` link. The user sends it.
  Opening it marks a draft as sent, which can be undone. On phones the PDF can be shared directly.
- **Clients and price list**: a client is kept when a quote is saved for them. Changing or deleting
  a client or an item never changes a quote that was already written.

## Rules

The VAT rate comes from `rules.json`, with its dates and source. A day before
the first rate in the file gets that first rate. When a rate ends, the next one is added with it.

## Data

Client names, phone numbers and addresses, the quotes, and the owner's business details. For a sole
trader the business number is their ID number. It is stored in one of two places:

- **With Supabase connected**: in the owner's own Postgres database, behind an email and password.
  Whoever has the setup code creates the owner's account; after that nobody can sign up. Others can
  be added by the owner, each with separate quotes. A change shows at once and is sent right after;
  if it could not be saved the page says so, keeps it and tries again. When the same quote is edited
  on two devices, the later save wins.
- **Without a database**: in `localStorage` under `price-quote-tracker`, in that browser only. Data
  that cannot be read is shown and never overwritten.

APP.md declares the first, which is what the Deploy button sets up. The Data label on the page says
which one that copy uses. Nothing is sent to Skills IL in either case. A message opened in WhatsApp
goes to WhatsApp. The user can download a backup, restore it and delete everything. There is no
password reset by email: a new Supabase project can not send email to everyone.

## Demo mode

`NEXT_PUBLIC_DEMO_MODE=1` opens on an invented carpentry business, always on 24 December 2026, and
stores nothing. WhatsApp messages are shown on the page instead of opened.

## Out of scope

Invoices, receipts, allocation numbers, payments, signatures by the client, sending anything
without the user, knowing whether the client opened the quote.
