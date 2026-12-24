# PROMPTS

Prompts for a coding agent (Claude Code, Cursor, Codex) opened in this folder. They work in Hebrew
too. Ask it to read `AGENTS.md` and `docs/changing.md` first.

## Set up my copy

> Read docs/setup.md and take me through setting up my own copy with a database, one step at a time.
> Tell me what to click and wait for me after each step. Never ask me to paste a key or a password
> into this chat.

## Put my logo on the quote

> Add my logo to the top of the quote, on the page and in the PDF. Change components/sheet.tsx and
> lib/draw.ts together. Keep the file under 100 KB, run the tests, and show me both.

## Change the messages

> Change the WhatsApp messages so they sound like me. Show me the texts first, in Hebrew, and wait for
> my OK. Then change lib/message.ts and its tests.

## Add my own statuses

> Add a status "work done" after "won", with a filter for it. It must not count as waiting. Follow
> "Add a table or a column" in docs/changing.md: a new migration, backup and restore, and tests.

## Know which quotes I win

> Add a page that shows, for each month, how many quotes I sent, how many were won, and how long an
> answer took. Write the calculation as a pure function with a test first.

## Update my copy

> Read docs/updating.md. Bring my copy up to the newest version of
> https://github.com/skills-il/price-quote-tracker without losing what I changed. First tell me in
> Hebrew what is new and what clashes with my changes. Run every test, and wait for my OK before you push.

## The VAT rate changed

> Find the new Israeli VAT rate on the Tax Authority's site or in Reshumot. In rules.json, end the old
> rate the day before and add the new one with its dates and a link. Run every test and the validator.

## Build something similar from the template

> Using the Skills IL App template, build a Hebrew price quote App for a small business. Write a quote
> with lines from a price list, VAT and a discount, save it as a PDF that reads right to left, and open
> WhatsApp with the message written. The main page says who to call today, by days without an answer
> and by expiry. Keep the data in Supabase behind a sign-in, or in the browser when no database is
> connected, with backup and restore. The VAT rate comes from rules.json, with its source.
