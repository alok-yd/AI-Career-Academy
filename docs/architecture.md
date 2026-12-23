# Architecture — Firebase-backed modular application

## Current application shape

```text
Next.js learner workspace
  |-- Firebase Authentication (email/password + Google)
  |-- Cloud Firestore (learner profiles, plans, progress, practice records)
  |-- Firebase Storage (private resume and learner files)
  |
  |-- Next.js server routes
       |-- Firebase Admin ID-token verification
       |-- Gemini API gateway (server-side key only)
       |-- Judge0 API adapter (server-side credentials, sandboxed execution)
       |-- Private DSA test storage and judging routes
       |-- Admin UID allowlist verification
  |
Optional FastAPI service foundation
  |-- reserved for isolated execution, licensed integrations and heavier jobs
```

The initial connected MVP uses Firestore as its operational document store to keep Firebase identity and learner ownership consistent. A relational analytics store and pgvector retrieval layer can be introduced later when reporting/query needs justify them; they are not required for this client MVP.

## Product modules

- Identity and onboarding
- Career catalogue and primary career goal
- Roadmap, tasks and learning sessions
- Learning Studio, notes and quizzes
- Monaco coding studio, Judge0 compiler runner, stdin/stdout and resource-limited DSA hidden-test judging
- Gemini hints, debounced live code observations and full-program review suggestions
- Communication practice
- Interview preparation and feedback
- Project and portfolio records
- Private resume/document storage
- Job discovery links and application tracking
- Course/resource directory and bookmarks
- Planner, goals and focus timer
- Community feed
- Activity analytics
- UID-gated administration entry

## Firebase data layout

- `users/{uid}`: profile, preferences and onboarding status
- `users/{uid}/{collection}/{documentId}`: learner-owned records
- `communityPosts/{postId}`: authenticated learner discussion posts
- `users/{uid}/...` in Cloud Storage: private learner documents

Firestore and Storage rules compare the authenticated Firebase UID with the owner path. The client cannot assign admin roles. The admin route verifies tokens with Firebase Admin and checks a server environment allowlist.

## AI gateway

Each AI request:
1. Requires an authenticated Firebase ID token.
2. Is verified server-side using Firebase Admin.
3. Receives only the prompt and limited context explicitly included by the client.
4. Calls the configured Gemini model using a server-only API key.
5. Returns validated text or a clear configuration/provider error.

Specialist modes include mentor, tutor, coding coach, communication coach, interview evaluator and resume reviewer. The current gateway is a stateless request/response MVP; versioned agent orchestration, retrieval, tool permissions, usage metering and evaluation datasets are future hardening tasks.

## Security and privacy

- Firebase web config is public client configuration; service account JSON and Gemini keys are server-only.
- Firestore learner records are nested by UID and protected by Firestore Rules.
- Storage objects are private and scoped to the same UID.
- Resume files are not automatically parsed; the learner can paste text for analysis.
- Community posts are authenticated and length-limited.
- Admin verification uses the server-only `ADMIN_UIDS` allowlist.
- Production still needs App Check, provider capacity planning, queue monitoring, abuse review, tested backup/export/deletion processes and an independent security review.

## Known integration boundaries

- Job portals and course providers are linked externally; no unlicensed scraping or live-feed claims.
- Browser speech recognition depends on browser/device permission and availability.
- Learner code is never executed inside the Next.js process. The server forwards it to a configured Judge0 sandbox with CPU, wall-time, memory, file-size and network controls.
- Judge0 credentials remain server-only. The browser can see the active language catalogue but cannot access runner credentials.
- DSA hidden tests are stored in a server-only top-level Firestore collection that explicitly denies browser access; Admin SDK routes grade submissions.
- Real-time audio/video interviews, payment processing, college tenancy and full admin moderation require dedicated integrations and operational design.
