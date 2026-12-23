# AI Career Academy

An AI-powered career readiness workspace for learners, freshers and career switchers.

## Current implementation

The initial frontend foundation includes:
- Premium, white-first responsive learner dashboard.
- Navigation for career planning, learning, practice, communication and career tools.
- Daily task interactions and skill progress presentation.
- AI mentor chat interface (UI foundation only; model connection is not yet configured).
- Accessible, reusable visual foundations using Tailwind CSS and Lucide icons.

> Dashboard metrics and learner examples are demonstration data, not real user records. Authentication, persistence, Gemini calls and learner-specific analytics are not yet connected.

## Stack

- Next.js App Router, React and TypeScript
- Tailwind CSS
- Lucide React

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Environment

Do not place provider secrets in browser code. The planned backend will read Gemini credentials from server-side environment variables. See `.env.example`.

## Product principles

- White-first light UI; no dark-first experience.
- Evidence-based readiness, never job guarantees.
- No fabricated experience, certificates or portfolio claims.
- Learners approve changes to their own career documents.
- Private-by-default learner data and least-privilege access.

## Planned architecture

The intended production architecture is a modular monolith: Next.js client, FastAPI backend, PostgreSQL + pgvector, Supabase Auth/Storage, Redis for caching and jobs, and a provider-independent AI orchestration gateway with Gemini as the first model provider. See `docs/architecture.md`.
