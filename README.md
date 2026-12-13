# TalentMirror AI

**AI-Powered Human Capital Intelligence SaaS Platform**

> *"Discover the talent that titles cannot define."*

TalentMirror AI helps enterprises look beyond static job titles to uncover hidden workforce capabilities, verify peer recognition with deterministic integrity checks, match employees to projects with explainable weighted formulas, and monitor workforce readiness.

---

## Key Features

- **Cinematic AI Talent Network Intro**: HTML5 Canvas particle/skill-node network with travelling signal pulses, mouse parallax, `prefers-reduced-motion` support, and seamless React Router transitions.
- **Multi-Tenant Authentication & RBAC**: Organization-isolated workspaces with `hr_admin` and `employee` roles, `bcryptjs` password hashing, `httpOnly` JWT cookies, and employee invitation links.
- **Employee Onboarding & Document Management**: Rich employee profiles (declared skills, experience, education, certifications, projects, career interests), CSV/Excel bulk import (`xlsx`), and PDF/DOCX/TXT resume uploads with Multer, SHA-256 duplicate detection, and HR review confirmation.
- **Gemini AI Hidden Talent Discovery**: Structured JSON skill extraction across 6 categories, verbatim **evidence verification** against source text (rejecting hallucinated skills), and **semantic skill normalization** via Gemini embeddings + cosine similarity with MongoDB caching.
- **Peer-Driven Growth Intelligence**: Colleague recognition with privacy controls (`recipient_and_hr` / `hr_only`), deterministic fraud detection (`NO_SHARED_PROJECT`, `RECIPROCAL_ENDORSEMENT`, `ENDORSEMENT_RING`, `ABNORMAL_VELOCITY`), HR moderation queue, and Gemini feedback theme summarization.
- **Project Intelligence & Explainable Matching Engine**: AI project brief parser (HR-reviewed before saving), 5-factor deterministic weighted matching (`Skill`, `Experience`, `Availability`, `Role Alignment`, `Leadership`) with live weight sliders, formula breakdowns, AI score explanations, and Natural Language Talent Search.
- **Team Composition & Almost-Fit Engine**: Greedy weighted set-cover team builder with availability/allocation conflict alerts, manual member replacement, saved team proposals (never auto-assigning), and evidence-gated upskilling recommendations.
- **Workforce Analytics, Copilot, ROI & Privacy**: Recharts dashboards over live MongoDB aggregations, configurable HR ROI estimator, grounded HR Workforce Copilot, Employee Career Dashboard, consent toggles, audit logs, JSON data export, and account deletion.

---

## Architecture Overview

```
React + TypeScript + Tailwind (Vite :5173)
   │  /api/* (Vite dev proxy / Reverse proxy in prod)
   ▼
Express + TypeScript API (:5000)
   ├── Security: Helmet, CORS, Rate Limiting, JWT (httpOnly cookie + Bearer), RBAC
   ├── Deterministic Engines: Evidence Verifier, Fraud Detection, Weighted Matching, Greedy Set-Cover
   ├── AI Layer (Backend-Only): @google/genai (Structured JSON + Embeddings + Grounded Copilot)
   └── Data Layer: Mongoose ODM ──► MongoDB (talentmirror_ai)
```

---

## Folder Structure

```
e:\Talentmirror ai\
├── client/                         # React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── ai/                 # DiscoveredSkillCard
│   │   │   ├── analytics/          # HR Analytics, Copilot, Employee Career & Privacy tabs
│   │   │   ├── auth/               # ProtectedRoute
│   │   │   ├── intro/              # TalentNetworkCanvas, networkEngine, IntroScreen
│   │   │   ├── layout/             # Navbar, Footer, DashboardShell
│   │   │   ├── peer/               # EmployeePeerGrowthTab, HrPeerModerationTab
│   │   │   ├── projects/           # HrProjectMatchingTab, HrTeamBuilderTab
│   │   │   └── ui/                 # Button, Card, Input, Badge, BrandLogo
│   │   ├── context/                # AuthContext
│   │   ├── hooks/                  # useReducedMotion, useSystemHealth
│   │   ├── pages/                  # LandingPage, LoginPage, RegisterPage, AcceptInvitePage, Dashboards
│   │   ├── services/               # api.ts (typed fetch + XHR upload progress)
│   │   └── types/                  # Shared frontend TypeScript interfaces
│   ├── vite.config.ts
│   └── package.json
├── server/                         # Node.js + Express + TypeScript + Mongoose
│   ├── src/
│   │   ├── config/                 # env.ts, db.ts
│   │   ├── controllers/            # auth, employee, document, ai, endorsement, project, analytics, privacy, health
│   │   ├── middleware/             # auth.middleware.ts, upload.middleware.ts, errorHandler.ts
│   │   ├── models/                 # Organization, User, Employee, DocumentRecord, DiscoveredSkill,
│   │   │                           # SkillEmbeddingCache, PeerEndorsement, Project, ProposedTeam, AuditLog
│   │   ├── routes/                 # Express routers mounted under /api/*
│   │   ├── services/               # documentParser, evidenceVerifier, skillNormalizationService,
│   │   │                           # geminiDiscoveryService, fraudDetectionService, feedbackSummaryService,
│   │   │                           # matchingEngineService, projectAiService, teamRecommendationService, auditService
│   │   └── index.ts
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## Installation & Environment Setup

### Prerequisites
- **Node.js** v20+ (tested on v22.11.0)
- **MongoDB** v6+ (local `mongod` or MongoDB Atlas)
- **Google Gemini API Key** (for AI skill discovery, embeddings, brief parsing, explanations, Copilot, and career recommendations)

### 1. Install Dependencies
```powershell
cd "e:\Talentmirror ai\server"
npm install

cd "e:\Talentmirror ai\client"
npm install
```

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/talentmirror_ai
JWT_SECRET=replace_with_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_gemini_api_key_here
```

Copy `client/.env.example` to `client/.env`:
```env
VITE_API_BASE_URL=/api
```

### 3. Database & Gemini Setup
- **MongoDB**: Start your local MongoDB service (`net start MongoDB` on Windows) or set `MONGODB_URI` to a MongoDB Atlas connection string. Mongoose automatically creates collections and indexes on startup.
- **Gemini API**: Obtain a key from [Google AI Studio](https://aistudio.google.com/) and set `GEMINI_API_KEY` in `server/.env`. Never place `GEMINI_API_KEY` in `client/.env` or frontend code.

---

## Run Commands

**Development (2 terminals):**
```powershell
# Terminal 1 — Backend API (:5000)
cd "e:\Talentmirror ai\server"
npm run dev

# Terminal 2 — Frontend Vite (:5173)
cd "e:\Talentmirror ai\client"
npm run dev
```

**Production Build:**
```powershell
cd "e:\Talentmirror ai\server"
npm run build
npm start

cd "e:\Talentmirror ai\client"
npm run build
```

---

## API Documentation

All protected routes require a valid JWT (`tm_token` httpOnly cookie or `Authorization: Bearer <token>`).

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/accept-invite`, `GET /api/auth/me`
- **Employees**: `GET /api/employees/me`, `POST /api/employees/me`, `PATCH /api/employees/me`, `GET /api/employees` (HR), `POST /api/employees` (HR), `POST /api/employees/invite` (HR), `POST /api/employees/bulk-import` (HR), `PATCH /api/employees/:id` (HR)
- **Documents**: `GET /api/documents`, `POST /api/documents/upload` (multipart PDF/DOCX/TXT), `POST /api/documents/:id/review` (HR)
- **AI Discovery**: `POST /api/ai/discover/:employeeId`, `GET /api/ai/skills/:employeeId`, `PATCH /api/ai/skills/:skillId/status`
- **Peer Growth**: `GET /api/endorsements/colleagues`, `POST /api/endorsements`, `GET /api/endorsements/received`, `GET /api/endorsements/given`, `POST /api/endorsements/me/summarize`, `GET /api/endorsements/moderation` (HR), `PATCH /api/endorsements/:id/moderate` (HR), `GET /api/endorsements/analytics` (HR)
- **Projects & Matching (HR)**: `POST /api/projects/parse-brief`, `POST /api/projects/search`, `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id/matches`, `PATCH /api/projects/:id/weights`, `POST /api/projects/:id/shortlist`, `POST /api/projects/:id/explain/:employeeId`, `GET /api/projects/:id/team-recommendation`, `GET /api/projects/:id/proposed-teams`, `POST /api/projects/:id/proposed-teams`
- **Analytics & Career**: `GET /api/analytics/workforce` (HR), `POST /api/analytics/copilot` (HR), `GET /api/analytics/career-me`, `POST /api/analytics/career-me/recommendations`
- **Privacy & Audit**: `PATCH /api/privacy/consent`, `GET /api/privacy/access-log`, `GET /api/privacy/export-me`, `DELETE /api/privacy/delete-account`

---

## Deployment Instructions

1. Provision a managed **MongoDB** cluster (e.g., MongoDB Atlas) and obtain the SRV URI.
2. Set production environment variables on your backend host (Render, Railway, Fly.io, AWS, etc.):
   - `NODE_ENV=production`
   - `PORT=5000`
   - `CLIENT_URL=https://your-frontend-domain.com`
   - `MONGODB_URI=<production-mongodb-uri>`
   - `JWT_SECRET=<cryptographically-random-64-char-secret>`
   - `GEMINI_API_KEY=<production-gemini-key>`
3. Build and start the backend (`npm run build && npm start`).
4. Build the frontend (`cd client && npm run build`) and deploy `client/dist/` to Vercel/Netlify/Cloudflare Pages or behind an Nginx reverse proxy routing `/api/*` to the Express server.
5. Configure persistent volume storage (or S3/GCS adapter) for `server/uploads/` if deploying to ephemeral containers.
