# How to use Irys Blackboard in this project

## What it is

Irys Blackboard is a shared notebook for AI tools. It stores facts, where each fact came from, and how facts connect. It is free, runs on your computer and needs no API key.

| Blackboard word | In Said vs Sold |
|---|---|
| Document | The seller's messages, and the signed papers |
| Observation | One promise, or one clause |
| Contradicts | The clause conflicts with the promise |
| Supports | The clause agrees with the promise |
| Gap | A promise that is missing from the papers |
| Signal | A question to ask the seller |

It is already installed by `npm install`. The code is in `src/lib/irys.ts` and `scripts/irys-evidence.ts`.

## Step 1: Load the sample cases

```
npm run irys
```

This puts three cases into Blackboard and saves an interactive map for each.

## Step 2: See the maps

1. Run `npm start` and open the "like an FD" example.
2. Choose **Evidence**, then **Open the Irys map**.
3. Press **Got it**. Click any dot to see its quote and source.

Take a screenshot here for your submission.

## Step 3: Load your own case

1. Run a check in the app. Choose **Evidence**, then **Download**.
2. Move `irys-evidence.json` into the project folder.
3. Run:
   ```
   npm run irys -- irys-evidence.json
   ```
4. Open `evidence/my-case.html` in your browser.

Phone, email and ID numbers are hidden in this file, but names are not. Use made-up or redacted papers for anything you share.

## Step 4: Let an AI work on the Blackboard

This is what Blackboard is made for: a second AI picks up the case and checks it. You need Claude Code, which needs its own paid plan or API credit.

1. In the project folder, run `claude`.
2. When it asks to use the **blackboard** server, approve it. The setup is already in `.mcp.json`.
3. Type `/mcp` to confirm that blackboard is connected.
4. Paste this:

   > List the blackboards in this project. Open the one called "[Sample] Insurance sold as a deposit". Read both documents yourself. Check every link marked as a contradiction and tell me whether you agree. Add anything we missed as a new entry with its exact quote and source. Then check convergence and export an updated map to evidence/reviewed.html.

5. Open `evidence/reviewed.html` and compare it with the first map. Write down what the AI added or disagreed with.

Using Codex instead? Add this to `~/.codex/config.toml`, then start Codex in the project folder:

```
[mcp_servers.blackboard]
command = "npx"
args = ["-y", "@iqidis/blackboard-mcp"]
```

## Step 5: Compare Irys with other AI tools

The hackathon asks people to test Irys and share findings.

1. Get access to Irys on the web from the hackathon after you register.
2. For each sample case, copy the two texts from `irys-tasks/<case>/source_documents/`.
3. Give Irys both texts and the question from the app (**Evidence**, then **Copy question**).
4. Ask one or two other AI tools exactly the same thing.
5. Fill in the table in `README.md`. Record real results, including where Irys did worse.

## What to say in your submission

> Said vs Sold uses Irys Blackboard as its evidence layer. Each promise and clause is stored as a sourced observation. Conflicts are stored as contradictions, and missing clauses as gaps. Any AI tool that supports MCP can open the same case, check the reasoning and add to it.

Be ready to explain two things honestly:

- The app finds mismatches with its own rules. Blackboard stores and connects the evidence. It does not find the mismatches.
- The map's welcome text says "An AI analyzed". That is Irys's standard wording. In the sample maps, our rules made the findings.

## Is Blackboard live on the website?

No. It runs on your computer. The website shows the maps it made for the sample cases. Users' papers never leave their device, so their cases are not sent to it automatically.
