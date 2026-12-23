# Implementation status

This is an actively evolving MVP. A UI or code path is not considered production-complete until configured, tested and operated in its target environment.

## Foundation
- [x] Next.js App Router, TypeScript and Tailwind
- [x] White-first responsive authenticated learner workspace
- [x] Firebase client initialization (Authentication, Firestore and Storage)
- [x] Firestore owner-scoped rules and private Storage rules
- [x] Firebase Admin ID-token verification for server AI/admin routes
- [x] Gemini server-side request gateway
- [x] FastAPI workload-service health foundation
- [x] Architecture, Firebase setup and release documentation
- [x] GitHub Actions typecheck/build workflow added
- [ ] Latest GitHub Actions run must pass before release

## Learner workflows implemented in code
- [x] Email/password registration and sign-in
- [x] Google sign-in and password reset
- [x] Onboarding profile and primary career selection
- [x] Career explorer
- [x] Starter roadmap and AI-assisted roadmap draft
- [x] Daily tasks, learning sessions and focus timer
- [x] Learning tracks, notes, revision quiz and flashcards
- [x] Baseline diagnostic assessment
- [x] Coding prompt workspace and AI review (no code execution)
- [x] Communication practice and browser speech-to-text where supported
- [x] HR, technical, coding, behavioural and project interview practice
- [x] Project/portfolio records
- [x] Private resume file upload/download/delete
- [x] Resume text review, job-description match and cover-letter drafting
- [x] Job discovery links and application tracker
- [x] Course/resource directory and bookmarks
- [x] Community discussion posts
- [x] Activity analytics derived from saved records
- [x] UID-allowlisted admin entry route

## Requires external configuration or additional engineering
- [ ] Firebase project setup, providers, domain allowlist and rules deployment
- [ ] Firebase App Check, production quotas, alerting and abuse controls
- [ ] Gemini key/model setup, usage budgets, structured evaluation and prompt regression tests
- [ ] Automated PDF/DOCX extraction and resume exports
- [ ] Isolated coding/SQL execution sandbox with resource/network limits
- [ ] Full data-science notebooks, datasets and reproducible execution
- [ ] Real-time audio/video interview rooms and voice scoring
- [ ] Licensed job-feed APIs and provider adapters
- [ ] OAuth integrations for GitHub, LinkedIn, Calendar and other providers
- [ ] Full admin content management, moderation queue, audit logs and institutional tenancy
- [ ] Email/push notifications, recurring reminders and calendar sync
- [ ] Subscriptions, billing and institutional plans
- [ ] Account deletion, user data export and tested retention workflows
- [ ] Accessibility, security, load and disaster-recovery verification
- [ ] Production deployment and end-to-end acceptance testing

The learner workspace stores its data in Firebase. Example career and learning content is starter curriculum, not a reviewed or comprehensive syllabus. Activity indicators are not validated employability scores. No code is executed by the web server, no job feed is represented as live unless connected to an authorised provider, and AI outputs do not guarantee placements.
