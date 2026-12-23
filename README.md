# AI Career Academy

AI Career Academy is a career-readiness workspace for students, freshers, working professionals and career switchers. It brings career planning, structured learning, practical exercises, communication practice, interviews, portfolio work and opportunity tracking into one learner workspace.

## Stack

- Next.js App Router, React and TypeScript
- Tailwind CSS and Lucide icons
- Firebase Authentication (email/password and Google)
- Cloud Firestore for learner profiles, progress and workspace records
- Firebase Storage for private learner documents
- Firebase Admin on the server for ID-token verification
- Gemini API through a server-side route (the API key is never sent to the browser)
- FastAPI service foundation for future isolated workloads and integrations

## Features in this repository

- Account creation, sign-in, Google sign-in and password recovery
- First-run onboarding and career selection
- Dashboard, career explorer and roadmap
- Learning Studio, notes and quizzes
- VS Code-style Monaco coding room with a live language catalogue from Judge0
- Sandboxed multi-language compilation/execution through a server-side Judge0 adapter
- Gemini live code observations, hints, corrected-program suggestions and code reviews
- DSA library with Gemini-generated challenges, sample tests and server-held hidden tests
- Communication practice and browser speech-to-text where supported
- Interview practice with AI feedback
- Project and portfolio tracking
- Resume document storage and AI review
- Job and internship discovery links with an application tracker
- Course/resource directory and bookmarks
- Planner, goals and focus timer
- Community discussion feed
- Learning and career analytics derived from saved activity
- Profile preferences and account sign-out

Some external provider integrations require the learner's own provider account/API access. Job/course links are discovery links, not a claim of a licensed live job feed. Source code is sent from the authenticated server route to the configured Judge0 sandbox; it is not executed inside the Next.js process.

## Setup

1. Create a Firebase project at https://console.firebase.google.com.
2. Enable **Authentication → Email/Password** and **Google** providers.
3. Create a **Cloud Firestore** database.
4. Create a **Firebase Storage** bucket.
5. Add the Firestore and Storage rules from `firebase/` in the Firebase console.
6. Copy `.env.example` to `.env.local` and fill in the Firebase web configuration.
7. Create a Firebase service account for server-side ID-token verification and put its JSON in `FIREBASE_SERVICE_ACCOUNT_JSON`. Keep it server-only.
8. Create a Gemini API key and set `GEMINI_API_KEY` and a currently supported `GEMINI_MODEL`.
9. Configure the compiler provider using the server-only JUDGE0_API_URL and optional Judge0 auth/RapidAPI variables. See docs/coding-room-setup.md. The compiler is disabled until this is configured.
10. Install and run:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Security notes

- Firestore records are scoped under `users/{uid}`; rules prevent one learner from reading or writing another learner's records.
- Storage paths are scoped under `users/{uid}/`; uploads are size- and type-restricted.
- Server AI requests verify the Firebase ID token before calling Gemini.
- Admin access is an explicit server-side UID allowlist using `ADMIN_UIDS`; never let a client edit its own role.
- Do not commit `.env.local`, service account JSON, private documents or API keys.
- Production deployment still requires domain allowlists, Firebase App Check, abuse controls, logging, backups and security review.

## Current scope and limitations

This repository provides a connected MVP foundation. It does not include a licensed real-time job feed, a hosted arbitrary-code execution sandbox, production voice telephony, payment/subscription processing, a multi-tenant college admin system, or a completed moderation operation. Those require separate provider credentials, deployment configuration and operational review. AI outputs are suggestions, not verified credentials or job guarantees.

## Project structure

- `src/components/academy-app.tsx`: authenticated learner workspace and product modules
- `src/lib/firebase.ts`: Firebase client initialization
- `src/lib/data.ts`: Firestore persistence helpers
- `src/app/api/ai/chat/route.ts`: authenticated Gemini gateway
- `firebase/firestore.rules`, `firebase/storage.rules`: data access controls
- `docs/`: architecture, setup and release documentation

## Principles

White-first accessible interface; evidence-based readiness; learner approval for resume edits; no fabricated experience/certificates; private-by-default files and least-privilege access.
