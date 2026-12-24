# Income Certificate Review Desk (Thane)

A Marathi/English demo for officers reviewing income-certificate applications. The workflow follows the clerk, Awwal Karkun and Nayab Tahsildar stages described in the [Maharashtra procedure](https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%20Checklist_Income%20Certificate.pdf#page=3). All six cases are fictional; this is not an official government service.

## Run

Node.js 20 or later. No database, package installation, or API key is required.

```bash
npm start
```

Open http://localhost:5173 and use the demo account: `reviewer` / `thane-demo-26`.

```bash
npm test
```

## Project structure

```
public/          UI, styles, labels, localization, HTTP client
src/serve.js    Node HTTP server (serves the UI and API)
src/api.js      API routes and request validation
src/workflow.js Review rules and state transitions
src/assist.js   Priority classification and evidence checks
src/suggestions.js  Marathi and English review assistance
data/cases.json Fictional initial records and audit events
test/           Workflow, API and localization tests
```

## Workflow

- Clerk checks documents. Reviewer compares amount and year. Final reviewer approves, rejects or returns the case.
- Try TH-106 (missing declaration), TH-108 (mismatched evidence) or TH-112 (complete three-stage journey).
- Returns require a reason. Simulated resubmission replaces missing or mismatched evidence and restarts review.
- The browser remembers the language and case history, so refresh does not lose progress. The server reconstructs each case from its original JSON record plus valid demo actions. It does not trust the status, amount or stage sent by the browser.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | /api/health | Basic service status |
| POST | /api/login | Demo sign-in |
| GET | /api/cases | Load and prioritize cases from JSON |
| POST | /api/cases/sync | Restore browser history on reload |
| POST | /api/cases/:id/decision | Validate a review action and return the updated case |

For example, after demo sign-in, the UI fetches the queue and sends a reason and the case's action history when an officer confirms a decision. The server replays allowed actions and generates both translations, evidence findings, allowed next actions and audit entries. The browser stores the resulting snapshot. Reset reloads the original file.

There is deliberately no database or shared mutable server state. The JSON file is read-only seed data; reviews persist in the browser, not as file writes on the server. The demo token and login are fixture credentials, not production authentication. This keeps the demo easy to run and avoids requiring accounts or secrets. A production service would require real identity, role-based permissions and a durable, protected audit log.

## Assistance

The backend runs a small Bernoulli Naive Bayes model trained on 20 labeled synthetic examples to recommend which applications need earlier attention. Inputs are missing documents, mismatched amount/year and queue age. The model does not decide eligibility.

At each step, deterministic evidence checks generate a localized summary and draft. The clerk sees missing documents, the reviewer sees amount/year discrepancies, and the final reviewer sees an evidence summary. Drafts are editable. Human confirmation is required for all decisions. No generative AI API or OCR is used.

## Measuring impact

Test manual vs assisted review on the same simulated applications. Compare review time, missed discrepancies and unnecessary returns, while also checking whether staff understand the Marathi labels. No real-world performance improvements have been measured.

## Deploying

GitHub Pages cannot execute the Node server. Use a Node-capable host, for example a web service supporting Node.js 20+ with start command `npm start` and the host-provided `PORT` environment variable. A one-module Worker build (`npm run build`) is included for the hosted preview; it bundles the same JSON fixture and API logic without a filesystem or database at runtime. The regular Node version reads JSON from disk.

Keep the repository's visibility and deployed link accessible to your intended reviewer. Before sharing, open both links signed out and test the demo login, language switch, and one complete review. The private preview is not automatically reviewer-accessible.
