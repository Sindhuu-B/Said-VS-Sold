# Said vs Sold

**Check what you were told against what you signed.**

"It's just like an FD. Pay for only 5 years." Then the policy arrives, and it says 12.

Said vs Sold helps people in India who were sold insurance or a loan. It puts each promise beside the exact clause, shows how many days are left to act, and drafts the letter.

**Live app:** coming soon | **Demo video:** coming soon

![Said vs Sold result page: four promises do not match the policy](docs/result.png)

Built for **IRYS Presents Prove & Build**, Challenge 02: Open-Source Engineering & Building.

## Contents

[Problem](#the-problem) · [Past cases](#it-keeps-happening-past-cases) · [Solution](#the-solution) · [Worked examples](#worked-examples) · [Irys](#how-irys-is-used) · [Engineering](#engineering) · [Go-to-market](#go-to-market) · [Run it](#run-it) · [Limits](#limits)

## For judges

| What you look for | Where to find it |
|---|---|
| **Product sense** | [The problem](#the-problem), [past cases](#it-keeps-happening-past-cases), [the solution](#the-solution) |
| **Engineering** | [How it works](#engineering), [how Irys is used](#how-irys-is-used), [tests](#tests) |
| **Go-to-market** | [Users, message, launch plan and current status](#go-to-market) |

**See it in one minute:** open the app, choose **See an example**, then **Evidence**, then **Open the Irys map**.

## The problem

The promise is made in a chat or a conversation. The truth is in a long PDF. Most buyers never put the two side by side, and by the time they do, the time to cancel may be over.

| Fact | Figure |
|---|---|
| Complaints about unfair selling of life insurance, 2024-25 | **26,667**, up from 23,335 the year before [1] |
| Share of all complaints against life insurers | **22.14%**, or more than 1 in 5 [1] |
| Those complaints decided against the buyer | **More than 15,000** [1] |
| Share of private life insurers' individual new premium that came through banks | **More than 49%** [1] |
| Time to cancel a new life policy | **30 days** from receiving the document [2] |

**Our reading:** complaining is not enough. Many buyers lose. We think clear evidence, in time, gives them a better chance. That is the gap we chose.

**Why now:** new RBI rules on mis-selling by commercial banks start on **1 January 2027**. Where mis-selling is established, the bank must refund the full amount paid. Banks also cannot force customers to buy another company's product along with their own. [3]

## It keeps happening: past cases

These are real consumer commission cases reported in the press. Said vs Sold had no part in them. They show the pattern it is built for.

| Case | What the buyer was told | What was sold | Outcome | Related check in the app |
|---|---|---|---|---|
| **Hyderabad**, reported September 2026 [4] | A ₹10 lakh one-time investment, according to the buyer, a 73-year-old retired professor | A policy that needed payments every year | ₹10 lakh refund, plus ₹60,000 in compensation and costs | One-time payment |
| **Kerala**, reported August 2026 [5] | A high-interest, single-payment fixed deposit | Regular-premium insurance policies | ₹1.10 lakh refund with 9% interest, plus ₹40,000 | Same as a fixed deposit, One-time payment |
| **Jharkhand**, reported December 2025 [6] | A fixed deposit | An insurance policy | ₹4 lakh refund, plus ₹50,000 | Same as a fixed deposit |
| **Mumbai**, reported September 2026 [7] | A home loan of ₹7.33 lakh was approved, but ₹4.99 lakh was paid out | Insurance priced on the higher amount and deducted from the loan | ₹17,777 refund with interest, plus ₹60,000 | Loan add-ons, Full loan amount |

**What we learned from them**

1. The same few promises repeat, so they can be checked with clear rules.
2. In the Hyderabad case, a signature alone did not prove that the buyer understood the policy. What was explained matters.
3. These buyers had to go to a consumer commission. Catching the difference within 30 days could avoid that.

## The solution

| Step | What the user does | What they get |
|---|---|---|
| **1. Add both sides** | Paste a chat or add a screenshot. Add the policy or loan papers as a PDF, photo, scan or text | Everything is read on their own device |
| **2. See every difference** | Look through the results | Each promise beside its clause, with a clear label |
| **3. Act in time** | Choose cancel, complain or ask questions | The last date, the steps, a reminder and a ready letter |

Every promise gets one of four labels:

| Label | Meaning |
|---|---|
| **Different** | The papers conflict with the promise |
| **Not in the papers** | The promise is not written anywhere we could find |
| **Depends** | It is true only under certain conditions |
| **Matches** | The papers agree with the promise |

**What is different about it**

- It starts from **what the seller said**, not only from the policy. We found tools that explain policies or help with rejected claims. We did not find one that checks the sales promise, though our search was not exhaustive.
- It always shows **both exact quotes**, so nobody has to trust a score.
- It is **fair to sellers**. If the sale was honest, it says so.
- It **ends in action**, with a date and a letter.

## Worked examples

Three made-up cases are built into the app. All names, banks and insurers in them are fictional.

### 1. The "like an FD" policy

| Promise | Papers say | Label |
|---|---|---|
| "This plan is just like an FD, only better." | "This is not a bank deposit." | **Different** |
| "You get guaranteed 9% returns every year." | "Bonuses are not guaranteed…" | **Different** |
| "Pay for only 5 years." | "Premium paying term: 12 years" | **Different** |
| "…withdraw your money anytime." | "No surrender value is payable if fewer than two full years of premiums are paid." | **Different** |
| "…the maturity amount is fully tax free." | "Tax benefits are subject to conditions…" | **Depends** |
| "Rs. 1,00,000 per year." | "Annual premium: Rs. 1,00,000" | **Matches** |
| "…life cover of 10 lakh…" | "Sum assured on death: Rs. 10,00,000" | **Matches** |

### 2. The loan with extra cover

The buyer is told that insurance is compulsory, there is no processing fee, and the full ₹5 lakh will be paid. The agreement says the insurance is optional, charges a ₹9,999 fee and pays out ₹4,60,702. The app finds **4 differences** and **₹27,499 in add-ons**, including a ₹2,999 membership that was never mentioned.

![Loan example showing 27,499 rupees in add-ons](docs/loan.png)

### 3. The honest sale

All 3 promises match, and the app raises no false alarm.

## How Irys is used

**Our rules find the mismatch. Irys Blackboard keeps the evidence.**

[Irys Blackboard](https://github.com/dl1683/irys-stateful-swarms) is an open-source shared notebook for AI tools. It stores facts, their sources, and how they connect. We use it so that any finding can be opened, questioned and extended by another person or AI tool.

```mermaid
flowchart LR
  A["Told: Pay for only 5 years"] <-. contradicts .-> B["Clause 3: Premium paying term 12 years"]
  C["Conclusion: told 5 years, papers say 12"] -- supported by --> B
  A -- raises --> D["Question for the seller"]
```

| In Said vs Sold | In Irys Blackboard |
|---|---|
| A promise or a clause | **Observation**, with its exact quote and source |
| Papers conflict with the promise | **Contradicts** link |
| Papers agree with the promise | **Supports** link |
| Promise missing from the papers | **Gap** |
| Our explanation | **Analysis**, linked to the clause |
| A question for the seller | **Signal** |

| Sample case | Findings in Irys | Links |
|---|---|---|
| Like an FD | 21 | 13 |
| Loan with extra cover | 20 | 12 |
| Honest sale | 9 | 6 |

![Irys map showing the conflict between 5 years and 12 years](docs/irys-map.png)

**How to read the map**

- Press **Skeptic** to make the conflicts stand out.
- Choose a fact to see its exact quote, its source and what it contradicts.
- Open **Insights**. The FD case shows "Not ready", because the seller still has questions to answer.

**Try it yourself**

```bash
npm run irys                          # load the three samples and rebuild their maps
npm run irys -- irys-evidence.json    # load a case downloaded from the app
```

`.mcp.json` connects the same cases to Claude Code, so an AI can review them. `IRYS-GUIDE.md` explains each step.

**What is done and what is not**

| Irys tool | Status |
|---|---|
| Blackboard | Working. The maps open from the Evidence tab |
| Stateful Swarms | Case folders are ready in `irys-tasks/`. Not yet run |
| Irys on the web, compared with other AI tools | In progress. Results will be added here |

Blackboard runs on a computer, not on the live website. The site shows the maps it made for the three samples.

## Engineering

```mermaid
flowchart TD
  A["Chat, screenshot or notes"] --> C["Read on the user's device<br/>PDF.js and Tesseract.js"]
  B["Policy or loan papers"] --> C
  C --> D["Rules engine<br/>10 insurance checks, 6 loan checks"]
  D --> E["Findings with both exact quotes"]
  E --> F["Last date and steps"]
  E --> G["Letter"]
  E --> H["Irys evidence file"]
  H --> I["Irys Blackboard map"]
  E -. only if the user agrees .-> J["Optional AI check on the server"]
  J -. kept only if both quotes are real .-> E
```

**Main decisions**

| Decision | Why |
|---|---|
| Clear rules for the main check | The same papers always give the same answer, and anyone can read why |
| AI is optional and must show proof | An AI finding is dropped unless both of its quotes are found word for word in the user's text |
| Everything is read in the browser | These are private financial papers |
| No accounts | There is no database of people's policies to leak |

**Built with:** TypeScript, React, Vite, Node.js, PDF.js, Tesseract.js, Irys Blackboard MCP and Vitest.

```
src/lib    rules, dates, letters, saved cases, Irys format
src/ui     screens
api        the one server function, used only by the optional AI check
scripts    Irys tools
tests      automated tests
```

### Tests

25 automated tests cover:

- all three sample cases, and policies and loans written in different words
- questions, honest warnings and the buyer's own messages, which must not count as promises
- dates across months, years and leap days
- hiding of personal details, blocked requests and invented AI quotes

We wrote these tests ourselves. They show that the rules work as designed, not how accurate the app is on every real policy.

### Security

- Papers are not uploaded. Nothing is saved unless the user chooses **Save case**.
- Saved cases stay in that browser. They are not encrypted, and can be deleted at any time.
- Before the optional AI check, PAN, Aadhaar, phone, email and long account numbers are hidden. Names are not.
- The AI key stays on the server, with checks on each request and a usage limit.
- A strict Content Security Policy blocks outside scripts.

This is basic protection. It has not had an outside security review.

## Go-to-market

**First users:** people who received a policy or loan papers in the last 30 days, and the sons and daughters helping older parents.

**Message:** *"Your bank said one thing. Your policy says another. You have 30 days."*

| Step | Channel | What we share |
|---|---|---|
| 1. Launch | LinkedIn and personal finance communities | The demo, and one promise compared with one clause |
| 2. Timely hook | Posts around 1 January 2027 | What the new RBI rules mean for buyers |
| 3. Spread | Family WhatsApp groups | A link that works on a phone, with no login |
| 4. Partners | Consumer groups and fee-only advisers | A free tool to use with the people they help |

**What we will measure:** checks completed, letters copied, and cases where the user acted within 30 days. The app has no tracking today, so we will ask users directly first.

**Status:** just launched. We have no user numbers to report yet, and will add real feedback here.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm start        # opens the app in your browser
npm test         # 25 tests
npm run build    # production build
```

New to this? `START-HERE.md` explains every step, including how to put the app online. The optional AI check needs a Gemini key. The app works fully without it.

## Limits

- It works best in English. Photo reading is English only and needs a clear image.
- Scanned PDFs can have up to 10 pages.
- The rules cover common promises and will miss unusual ones.
- It cannot prove what was said on a phone call.
- It lists an insurance premium but does not check how the premium was calculated.
- It compares text. It does not decide who is right, and it is **not legal or financial advice**.

## What comes next

1. Test with real, redacted policies and publish how often the app is right.
2. Add Hindi, then other Indian languages.
3. Finish the comparison of Irys with other AI tools.
4. Add more loan and health insurance checks.

## Sources

1. IRDAI Annual Report 2024-25, as reported by [Insurance Business](https://www.insurancebusinessmag.com/asia/news/breaking-news/irdai-sees-misselling-complaints-rise-amid-stable-grievances-561149.aspx)
2. IRDAI policyholder protection regulations, 2024, as explained by [Shardul Amarchand Mangaldas](https://www.amsshardul.com/?p=15782). Applies to life policies with a term of one year or more
3. RBI (Commercial Banks - Responsible Business Conduct) Second Amendment Directions, 2026: [RBI document](https://rbidocs.rbi.org.in/rdocs/notification/PDFs/1NOTI1159FE64C67CBFC4483828513EE93480433.PDF) and [Upstox summary](https://upstox.com/news/personal-finance/financial-regulations/new-rbi-rules-to-stop-mis-selling-and-compulsory-bundling-by-banks-from-january-2027-4-key-points/article-195376/)
4. Hyderabad case: [Dhanam](https://english.dhanamonline.com/personal-finance/insurance-mis-selling-signatures-alone-dont-prove-informed-consent-says-consumer-court-9003801)
5. Kerala case: [Law Trend](https://lawtrend.in/consumer-commission-orders-refund-after-insurer-misleads-senior-citizen-with-fake-fixed-deposit/)
6. Jharkhand case: [Udaipur Kiran](https://udaipurkiran.com/consumer-panel-orders-sbi-life-to-refund-%E2%82%B94-lakh-in-fd-mis-selling-case/)
7. Mumbai case: [Free Press Journal](https://www.freepressjournal.in/mumbai/mumbai-consumer-commission-orders-icici-entities-to-pay-77777-over-excess-home-loan-insurance-premium)

## Licence

[MIT](LICENSE)