# ClearClause — AI Lease & Contract Risk Analyzer

> **Milestone 2 — Full Stack Frontend & AI-Powered Application Development**

ClearClause solves a real-world problem faced by renters, students, freelancers, and small business owners: signing complex leases, contractor agreements, and SaaS contracts without noticing predatory auto-renewal traps, unitemized deposit deductions, pre-payment IP transfers, or uncapped liability clauses.

Inspired by modern legal-tech and contract-clarity tools on Product Hunt, ClearClause turns dense legal text into an actionable **Safety Score**, **plain-English clause explanations**, **copyable fair redlines**, and **AI-drafted negotiation emails**.

---

## Target Users & Problem Solved

- **Renters & Students:** Spot 90-day certified-mail renewal traps, illegal deposit deductions, and unannounced landlord entry clauses before signing a residential lease.
- **Freelancers & Agencies:** Catch pre-payment IP assignment, Net-90 subjective payment delays, sweeping non-competes, and unlimited liability before starting client work.
- **Small Teams & Founders:** Audit vendor SaaS renewals, data/AI-training licenses, and NDA symmetry.

---

## Key Features & Milestone 2 Technical Coverage

### 1. React & Next.js App Router Architecture
- **Multi-page routing:**
  - `/` — Workspace Dashboard (KPI metrics, search, category tabs, status filters, risk toggle, delete confirmation modal)
  - `/analyze` — AI Contract Analyzer & Controlled Metadata Form (with one-click realistic sample loaders & AI-assisted form auto-fill)
  - `/documents/[id]` — Clause-by-Clause Review & AI Negotiation Email Studio
  - `/checklist` — Interactive Pre-Signing Readiness Checklist & Workspace Comparison
- **Reusable UI components:** `Button`, `Card`, `Badge`, `Modal`, `RiskMeter`, `Navbar`, `DocumentCard`, `ClauseCard` built with functional components, JSX/TSX, and props destructuring.

### 2. State Management & React Context API
- **`DocumentsContext` (`src/context/DocumentsContext.tsx`):** Configured via `createContext`, `DocumentsProvider`, and `useDocuments()` (`useContext`) to share agreements, filters, computed summary statistics, loading/error state, and CRUD operations across pages without prop drilling.
- **`ToastContext` (`src/context/ToastContext.tsx`):** Global non-blocking feedback notifications.
- **Controlled forms & validation:** Client-side and server-side validation with field-level error feedback on `/analyze` and edit modals.

### 3. Tailwind CSS Responsive UI
- Built with Tailwind CSS v4 using CSS Grid and Flexbox layouts, responsive mobile drawer navigation, and clean semantic color tokens for risk severity (`High`, `Medium`, `Low`).

### 4. REST API Integration & Full CRUD
- `GET /api/health` — Reports AI engine configuration (`geminiConfigured`, `model`).
- `GET /api/documents` & `POST /api/documents` — List and create reviewed agreements with validation.
- `GET /api/documents/[id]`, `PATCH /api/documents/[id]`, `DELETE /api/documents/[id]` — Read, update (status, metadata, clause resolution, negotiation notes, email drafts), and delete agreements.
- `POST /api/analyze` — Runs AI clause extraction + metadata auto-fill.
- `POST /api/negotiate` — Generates a tailored negotiation counter-proposal email from unresolved clauses.

### 5. Meaningful AI Integration (Google Gemini)
- Powered by the official **`@google/genai`** SDK (`interactions.create` with `gemini-4-hydrogen` and structured JSON schema `response_format`).
- **Two purposeful AI workflows (not a generic chatbot):**
  1. **Structured Clause Risk Extraction & AI-Assisted Form Filling:** Parses raw contract text into a 0–100 Safety Score, verbatim risk quotes, plain-English impact summaries, concrete redline wording, missing protections, and auto-filled form metadata.
  2. **Tone-Calibrated Negotiation Counter-Proposal Generator:** Converts open flagged clauses into a ready-to-send `Collaborative`, `Firm`, or `Formal` negotiation email.
- Includes a deterministic offline **Heuristic Scanner** fallback when `GEMINI_API_KEY` is not set so the app remains testable out of the box.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Google Gemini API key (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   GEMINI_MODEL=gemini-4-hydrogen
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Production build check:**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## Deploying to GitHub & Vercel

1. **Push to GitHub** (verify `.env.local` is ignored by `.gitignore`):
   ```bash
   git add .
   git commit -m "Build ClearClause AI contract analyzer"
   git remote add origin https://github.com/<your-username>/clearclause.git
   git push -u origin main
   ```
2. **Deploy on Vercel:**
   - Import the GitHub repository at [vercel.com/new](https://vercel.com/new).
   - Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL=gemini-4-hydrogen`) under **Project Settings → Environment Variables**.
   - Click **Deploy**.
