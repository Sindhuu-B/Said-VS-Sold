# Said vs Sold

**Check what you were told against what you signed.**

People in India are often sold insurance as "just like an FD", or told that insurance is compulsory for a loan. The papers say something else. Said vs Sold puts each promise beside the exact clause, shows the days left to act, and drafts a letter.

Built for IRYS Presents Prove & Build, Challenge 02.

## What it does

1. **Guided check.** Choose insurance or loan, add what you were told, then add your papers. Accepts pasted text, PDFs, photos, scans and chat screenshots.
2. **Clear result.** Each promise is marked **Different**, **Not in the papers**, **Depends** or **Matches**, with both exact quotes.
3. **Your papers, highlighted.** Choose a promise to see its clause in the document.
4. **Loan add-ons.** Lists insurance, memberships and other extras with the total cost.
5. **What to do.** Shows the last date, the steps and a calendar reminder.
6. **Letter.** Cancel, complain or ask questions. Edit it, copy it, print it or save it as a PDF.
7. **My cases.** Save a case in this browser, track its progress and keep notes.
8. **Evidence map.** Shows how promises and clauses connect, in the structure used by Irys.

Three made-up cases are built in. One is an honest sale, to show that the tool does not raise a false alarm.

## Built with

| Part | Technology |
|---|---|
| Language | TypeScript, on both the browser and server side |
| Screens | React and CSS, built with Vite |
| Server | One Node.js function for Vercel, used only by the optional AI check |
| PDF reading | PDF.js |
| Photo and scan reading | Tesseract.js, hosted with the app |
| Evidence | Irys Blackboard MCP |
| Tests | Vitest |

## Where things are

- `src/lib` has the checking rules, dates, letters and saved cases
- `src/ui` has the screens
- `api/analyze.ts` is the server
- `scripts` has the Irys tools
- `tests` has the automated tests

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm start        # opens the app in your browser
npm test         # 25 tests
```

New to this? `START-HERE.md` explains every step, including how to put the app online.

## How Irys is used

| Irys tool | Use here | Status |
|---|---|---|
| Blackboard MCP | `npm run irys` loads each case into Irys. Promises and clauses become sourced entries, joined by "supports" or "contradicts". The interactive maps open from the Evidence tab. `.mcp.json` lets Claude Code open the same cases. | Working |
| Stateful Swarms | `npm run irys:swarm` writes case folders to `irys-tasks/` in the format its command line reads. | Folders ready, not yet run |
| Irys on the web | Second opinion on the same cases, using the fixed question in the app. | To be recorded below |

Step-by-step instructions are in `IRYS-GUIDE.md`.

To run a Swarms case, install [irys-stateful-swarms](https://github.com/dl1683/irys-stateful-swarms), then from its folder:

```bash
python -m src.cli run <path>/irys-tasks/fd-policy --output-dir results/
```

## Comparison results

Use the same two documents and the same question for every tool. The right answers for the sample cases are in `tests/engine.test.ts`.

| Case | Tool | Correct labels | Missed | Invented quotes | Notes |
|---|---|---|---|---|---|
| Like an FD (7 promises) | Irys | | | | |
| Like an FD (7 promises) | Tool 2 | | | | |
| Loan (6 promises) | Irys | | | | |
| Loan (6 promises) | Tool 2 | | | | |
| Honest sale (3 promises) | Irys | | | | |
| Honest sale (3 promises) | Tool 2 | | | | |

## How it decides

The built-in check uses written rules, not AI, so the same input always gives the same answer. The optional AI check can add points, but each one is dropped unless both of its quotes are found word for word in the user's text.

## Security

- Papers are read in the browser and are not uploaded. Nothing is stored unless the user saves a case.
- Saved cases stay in the browser without encryption, so anyone using that device can read them. They can be deleted at any time.
- Photo reading uses files hosted with the app, so photos are not sent anywhere.
- The AI key stays on the server.
- PAN, Aadhaar, phone, email and long account numbers are hidden before any text is sent. Names are not.
- The server checks the origin, type and size of each request, and limits each visitor to 8 checks in 10 minutes. The limit is per server instance, so it slows abuse but does not fully stop it.
- A strict Content Security Policy blocks outside scripts.
- Text inside documents is treated as data. The AI is told to ignore instructions found there.

This is a basic level of protection. It has not had an outside security review.

## Limits

- Photo and scan reading is English only and depends on a clear image. Scanned PDFs can have up to 10 pages.
- Saved cases do not move between devices, because there are no accounts.
- It works best in English.
- The rules cover common promises. It will miss unusual ones.
- It compares text. It does not decide who is right, and it is not legal or financial advice.

## Rules it relies on

- IRDAI (Protection of Policyholders' Interests) Regulations, 2024: 30-day free-look period.
- RBI (Commercial Banks - Responsible Business Conduct) Second Amendment Directions, 2026: in force from 1 January 2027.

## Licence

MIT
