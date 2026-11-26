# TalentIQ

**A simple, local-first hiring workspace for small recruiting teams.** TalentIQ helps recruiters keep candidate profiles, manage job openings, screen PDF and DOCX resumes, and review a clear job match for every candidate.

The app is built around six straightforward areas: Dashboard, Candidates, Jobs, Resume Screening, Reports and Settings. Candidate and job details open from the record lists. Data stays in a local SQLite database on your machine, and optional AI never changes a job match score.

![TalentIQ](https://img.shields.io/badge/TalentIQ-v1-7567ff) ![Node](https://img.shields.io/badge/Node.js-%E2%89%A522.13-3c873a) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6) ![SQLite](https://img.shields.io/badge/SQLite-local--first-35d5ea)

---

## Quick start

**Requirements:** Node.js **22.13 or newer** (TalentIQ uses the built-in `node:sqlite` module) and npm.

Open the **project root** in VS Code or Antigravity and run:

```bash
npm install
npm run dev
```

Then open **http://localhost:5173**.

There is no separate frontend or backend server. In development, Express owns the port and Vite runs in middleware mode with HMR. One root `package.json` and one command are all you need.

### Production

```bash
npm run build
npm start
```

`npm start` serves the compiled frontend from `dist/` and the API from the same Express process. Run `npm run build` first; `npm start` intentionally refuses to start if no production build exists.

### Commands

| Command | What it does |
| --- | --- |
| `npm install` | Installs all frontend and backend dependencies from the root |
| `npm run dev` | Starts the single Express + Vite development server on port 5173 |
| `npm run build` | Type-checks with TypeScript, then creates the production bundle in `dist/` |
| `npm start` | Serves the production build and API from one process |
| `npm test` | Runs the complete Vitest + Supertest suite |
| `npm run test:watch` | Runs tests in watch mode while developing |

To use a different port, set `PORT` in `.env` (and update the URL you open).

---

## What you can do

### Dashboard
Four live numbers — Candidates, Active jobs, Resumes screened and Hiring progress — followed by Recent candidates, Active job openings and Recent screening activity. Every number comes from the workspace database. A fresh workspace shows helpful actions instead of invented figures.

### Candidates
- Search by name, skill or location and filter by hiring status or experience.
- See each candidate's latest job applied for, experience, skills and hiring status.
- Create and edit profiles with contact details, skills, education and work history.
- Move candidates through **New → Screening → Interview → Offer → Hired / Rejected**.
- Open a full profile with contact information, education, work experience, skills, resumes and job match results.
- Remove a candidate together with their resumes and match history.

### Jobs
- Create, edit, close and remove job openings.
- Capture title, department, location, description, required skills, preferred skills, minimum and maximum experience, and education requirement.
- See matched candidate counts and the status of each opening.
- Open a job to review matched candidates and refresh their job matches.

### Resume screening
- Follow a guided flow: **choose a job → upload resumes → screen resumes → review results**.
- Upload up to **10 PDF or DOCX files per batch**, each up to **10 MB**.
- Validate file extension, MIME type and magic bytes before parsing.
- Extract text with `unpdf` (PDF) or `mammoth` (DOCX), then detect name, email, phone, location, skills, education and years of experience.
- Create a new candidate or attach the resume to an existing candidate with the same email.
- Review job match, matching skills, missing skills, relevant experience and a short recruiter recommendation for every resume.
- Open **View details** for a plain-language explanation of the result.
- Search previous uploads, preview extracted text, download originals and remove stored files.

### Job matching
Matching is available where it belongs: inside a job opening and during resume screening. There is no separate matching workspace in the main navigation. Results include an overall job match plus **skills, experience, education and job-description** factors. Matched skills, missing skills, strengths, gaps and review flags are shown in recruiter-friendly language. Matching settings live under optional Advanced settings.

### Reports
- A concise summary of candidates, resumes screened, average job match and candidates in interview or beyond.
- Two simple charts: hiring progress by stage and the most common skills in the candidate pool.
- Results by job opening, with matched candidates and average job match.
- Export the current report as a CSV file.

### Settings
- See where data is stored and the resume upload limit.
- Review and remove labelled sample data without touching records you added.
- Optional **Advanced settings** hold the four job-match weights and optional AI options.
- API keys stay on the server and are never shown in the browser.

### Optional AI assistance
When a server-side Gemini key is configured, the existing AI endpoints can generate candidate summaries, role analysis, match explanations and interview-question suggestions. AI output is always labelled, is never used as an input to the job match score, and can be disabled in Advanced settings. The normal recruiter flow does not depend on AI; without a key, every other feature works normally.

---

## How matching works

The matching engine is local, deterministic and reproducible. Scores are computed from four signals:

| Factor | Default weight | What it measures |
| --- | ---: | --- |
| Skills | 55% | Coverage of required skills, plus preferred-skill credit and transferable aliases |
| Experience | 25% | Stated years compared with the role minimum, with a neutral outcome when no minimum is set |
| Education | 10% | Highest detected degree level compared with the requirement |
| Keywords | 10% | Role terminology found in the candidate's resume and profile |

Weights are normalised, so changing one slider in Advanced settings redistributes the score without breaking the 0–100 range. Each result stores:
- the overall and per-factor scores;
- matched and missing skills;
- strengths and gaps;
- review flags;
- a human-readable explanation of the calculation;
- the exact weights used at the time.

**Protected traits are excluded.** The engine does not use name, gender, age, race, religion, disability, nationality, marital status or similar personal characteristics. Identity-swap tests confirm that changing a candidate's name does not change the score. The UI explicitly states that a human makes the hiring decision.

---

## Resume parsing

Supported formats:
- **PDF** — text-based PDFs through `unpdf`.
- **DOCX** — Office Open XML documents through `mammoth`.

Uploads are held in memory during validation and capped by multer at 10 MB (configurable). Files are checked by signature magic bytes, stored under random safe filenames, and only reachable through a validated download route.

What parsing can detect:
- email and phone;
- name (from the resume text and filename fallback);
- location;
- skills from a normalised skill catalog with aliases;
- degree and institution lines;
- work history entries and years of experience.

What it cannot do:
- OCR image-only or scanned PDFs;
- understand arbitrary layouts or multi-column tables with perfect accuracy;
- guarantee dates and seniority when the resume omits them.

Parse warnings are returned in the UI so a recruiter can review the extracted profile before relying on it.

---

## Optional Gemini setup

AI is off unless you provide a key. Create a root `.env` file only if you need AI:

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Then set:

```dotenv
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.0-flash
```

Restart `npm run dev`. The key is read only by the Express server and is never included in the browser bundle, API responses or client-side code. The **Test connection** button in Settings verifies the key and model.

If Gemini is rate-limited, unavailable or misconfigured, the API returns a clear error and deterministic matching remains unaffected.

---

## Storage and sample data

- Database: `data/talentiq.db` (SQLite, WAL mode).
- Uploaded resumes: `data/uploads/`.
- Both are created automatically and ignored by Git.
- No external database or migration command is required.

**New installs are empty by default.** No candidates, jobs or resumes are created automatically. Helpful empty states point to the next action, such as “Add your first job” or “Upload your first resume”.

Sample data is **opt-in**. Set this in `.env` before starting the app if you want labelled demo records:

```dotenv
SEED_DEMO_DATA=true
```

When enabled on an empty database, TalentIQ adds **4 Indian sample candidates, 4 sample jobs, 7 sample resumes and 6 activity entries**, all marked with a **Sample** badge. Seeding is idempotent: restarting does not duplicate records, and an existing database is never overwritten.

To clear sample records later, open **Settings → Sample data → Remove sample data**. This deletes only rows marked as sample and leaves records you added yourself untouched. Removing the database file is not required and is never done automatically at startup.

The production database and uploaded files are not touched by the test suite; tests use temporary paths.

---

## Configuration

All settings are optional. Defaults work out of the box.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5173` | Single server port |
| `DATABASE_PATH` | `./data/talentiq.db` | SQLite file location |
| `UPLOADS_DIR` | `./data/uploads` | Stored resume files |
| `MAX_FILE_SIZE_MB` | `10` | Per-file upload limit (capped at 25 MB) |
| `SEED_DEMO_DATA` | `false` | Opt in to labelled sample data on an empty database |
| `GEMINI_API_KEY` | empty | Enables optional server-side AI |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Default Gemini model |

Relative paths resolve from the project root.

---

## Project structure

```text
talentiq/
├── package.json              # One root manifest and all scripts
├── index.html                # Vite HTML entry
├── vite.config.ts            # React plugin + Tailwind setup
├── tailwind.config.js
├── tsconfig.json
├── .env.example
├── public/
│   └── favicon.svg
├── server/                   # Express API, parsers and matching engine
│   ├── index.ts              # Single HTTP server: Vite middleware or dist/
│   ├── app.ts                # Express app, routes, health and security
│   ├── database.ts           # SQLite schema, connection and helpers
│   ├── seed.ts               # Idempotent, clearly labelled demo data
│   ├── validation.ts         # Zod request schemas
│   ├── middleware/
│   │   └── errorHandler.ts
│   ├── routes/
│   │   ├── candidates.ts
│   │   ├── jobs.ts
│   │   ├── resumes.ts
│   │   ├── matches.ts
│   │   ├── analytics.ts
│   │   ├── settings.ts
│   │   └── ai.ts
│   └── services/
│       ├── matchingEngine.ts # Deterministic scoring and explanations
│       ├── matchService.ts   # Match persistence and rankings
│       ├── resumeParser.ts   # PDF/DOCX parsing and profile extraction
│       ├── aiService.ts      # Optional Gemini integration
│       └── skills.ts         # Skill normalisation and aliases
├── src/                      # React + TypeScript frontend
│   ├── App.tsx               # Lazy-loaded routes
│   ├── pages/                # Dashboard, Candidates, Jobs, Screening,
│   │                         # Reports, Settings, detail views
│   ├── components/           # Layout, forms, modal, match breakdown, charts
│   ├── services/api.ts       # Typed API client and ApiError handling
│   ├── hooks/                # useApi, useDebounce
│   ├── context/              # Toast provider
│   ├── styles/index.css      # Design tokens, flat cards, simple transitions
│   └── types/index.ts
└── test/                     # Vitest + Supertest suites
    ├── api.test.ts
    ├── database.test.ts
    ├── matchingEngine.test.ts
    └── fixtures.ts
```

---

## API overview

All endpoints are under `/api`. Responses are JSON; successful writes return the created or updated resource. Errors use a consistent shape:

```json
{
  "error": {
    "code": "CANDIDATE_NOT_FOUND",
    "message": "Candidate not found.",
    "details": []
  }
}
```

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server, database and AI configuration status |
| `GET` | `/api/candidates` | Search, filter, sort and paginate candidates |
| `POST` | `/api/candidates` | Create a candidate |
| `GET` | `/api/candidates/:id` | Profile with resumes and match history |
| `PUT` | `/api/candidates/:id` | Update a candidate |
| `PATCH` | `/api/candidates/:id/stage` | Move a candidate through the pipeline |
| `DELETE` | `/api/candidates/:id` | Delete candidate data and stored files |
| `GET` | `/api/jobs` | Search, filter and sort roles |
| `POST` | `/api/jobs` | Create a role |
| `GET` | `/api/jobs/:id` | Role with coverage and average score |
| `PUT` | `/api/jobs/:id` | Update a role |
| `DELETE` | `/api/jobs/:id` | Delete a role |
| `POST` | `/api/resumes/upload` | Upload and parse a PDF/DOCX resume |
| `GET` | `/api/resumes` | List resumes |
| `GET` | `/api/resumes/:id` | Resume metadata and extracted text |
| `GET` | `/api/resumes/:id/download` | Download the original file |
| `DELETE` | `/api/resumes/:id` | Delete a resume and its stored file |
| `GET` | `/api/matches/job/:jobId` | Latest rankings for a role |
| `POST` | `/api/matches/run` | Run matching for a role or candidate |
| `GET` | `/api/matches/candidate/:candidateId` | Candidate match history |
| `GET` | `/api/matches/:id` | Single explainable match result |
| `GET` | `/api/analytics/dashboard` | Dashboard aggregates |
| `GET` | `/api/analytics` | Full analytics workspace |
| `GET` | `/api/settings` | Workspace, sample-data, matching and AI settings |
| `PUT` | `/api/settings` | Update matching weights and AI settings |
| `DELETE` | `/api/settings/demo-data` | Remove only records labelled as sample |
| `GET` | `/api/ai/status` | AI availability |
| `POST` | `/api/ai/test` | Test Gemini connectivity |
| `POST` | `/api/ai/summarize-candidate` | Optional candidate summary |
| `POST` | `/api/ai/analyze-job` | Optional role analysis |
| `POST` | `/api/ai/explain-match` | Optional narrative around an existing match |
| `POST` | `/api/ai/interview-questions` | Optional interview-question suggestions |

---

## Tests

The project includes **18 automated tests across 3 suites**:

- `test/api.test.ts` — health, candidate CRUD, job CRUD with experience ranges, resume upload validation, real PDF/DOCX parsing, duplicate-candidate handling, latest-job fields, matching rankings, analytics, sample-data settings and resume lifecycle.
- `test/matchingEngine.test.ts` — weighted scoring, custom weight normalisation, identity independence, experience gaps, degree mapping and neutral requirements.
- `test/database.test.ts` — SQLite initialisation, WAL mode, schema, default settings, opt-in Indian sample data, idempotent seeding and safe sample-data removal.

Run them with:

```bash
npm test
```

Latest verified result:

```text
✓ test/matchingEngine.test.ts (6 tests)
✓ test/api.test.ts (9 tests)
✓ test/database.test.ts (2 tests)

Test Files  3 passed (3)
Tests       18 passed (18)
```

Tests create isolated temporary SQLite databases and upload directories. They do not modify `data/talentiq.db`.

---

## Security and privacy notes

- API keys stay on the server; no key is ever sent to the browser.
- Helmet sets security headers; CSP is disabled only because the same-origin Vite/React app is served from this process.
- Uploaded files are validated by extension, MIME type and magic bytes, capped at 10 MB, and stored under random filenames.
- Downloads resolve against the uploads directory and reject path traversal or missing files.
- SQL access uses prepared statements; request bodies and query inputs are validated with Zod.
- Resume and job text is treated as untrusted data in AI prompts.
- Candidate data remains local unless optional Gemini suggestions are requested.
- No protected personal characteristics are used in scoring.
- This project has no authentication layer; run it on a trusted local machine or behind your own access control before exposing it to a network.

---

## Limitations

- **Single-user by design.** There is no authentication, teams, roles or multi-tenant isolation.
- **SQLite single-node storage.** Fine for one server and local teams; not a distributed deployment database.
- **No OCR.** Scanned or image-only PDFs will parse poorly or return a warning.
- **Parser heuristics.** Unusual resume layouts, tables and date formats can reduce extraction accuracy; always review the parsed profile.
- **Synchronous-in-process parsing.** Uploads are processed in the request. Very large batches can take time; there is no background job queue.
- **AI is optional, not automatic.** Without `GEMINI_API_KEY` the AI actions intentionally return a configuration error. AI output is advisory and never part of scoring.
- **No email/calendar integration, offer workflow or interview scheduling.** Hiring progress ends at tracking stages and optional interview-question suggestions.
- **No automated backups.** Back up `data/talentiq.db` and `data/uploads/` yourself.
- **Sample data is opt-in, never automatic.** Fresh installs start empty; sample records can be removed from Settings.

---

## Design

TalentIQ uses a soft dark visual system with flat cards, restrained violet accents, Lucide icons, Inter for UI text and Manrope for display headings. The six-item sidebar collapses into an accessible mobile drawer, tables become card lists, and charts resize to their containers. Loading, empty and error states are handled throughout rather than failing silently. Dates use `DD/MM/YYYY`, and the interface avoids technical matching jargon.

Human decision required. Local-first. Explainable by design.
