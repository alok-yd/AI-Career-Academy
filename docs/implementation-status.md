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
- [x] Monaco-based VS Code-style coding workspace and dynamic Judge0 language catalogue
- [x] Server-side Judge0 execution adapter with CPU, wall-time, memory, file-size, network and daily quota controls
- [x] Program stdin/stdout, compiler errors and runtime metrics panel
- [x] Gemini live code observations, progressive DSA hints, code reviews and corrected-program suggestions
- [x] Built-in Two Sum, Valid Parentheses and Binary Search DSA challenges
- [x] Gemini-generated DSA challenges with sample tests and server-held hidden test fixtures
- [x] Server-side hidden-test judging and saved coding practice attempts
- [x] Communication practice and browser speech-to-text where supported
- [x] Virtual interview room with adaptive Gemini interviewer, browser speech recognition, interviewer speech synthesis and timed sessions
- [x] Eight-round placement interview path, saved transcript and evidence-based coaching report
- [x] Optional mic audio recording for Gemini feedback on audible delivery cues (up to 5 MB; not stored in Firestore)
- [x] Optional up-to-three still-frame visual review for neutral framing/posture/background observations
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
- [ ] Provision, secure, monitor and load-test a production Judge0 service or managed endpoint; set server-only credentials in Render
- [ ] Full data-science notebooks, datasets and reproducible execution
- [ ] Full real-time duplex audio/video interviewer with continuous live media streaming (current room uses request/response questions, browser speech recognition/TTS and end-of-session media review)
- [ ] Robust video-based movement/posture analysis over time; current visual review is limited to a few still frames
- [ ] Licensed job-feed APIs and provider adapters
- [ ] OAuth integrations for GitHub, LinkedIn, Calendar and other providers
- [ ] Full admin content management, moderation queue, audit logs and institutional tenancy
- [ ] Email/push notifications, recurring reminders and calendar sync
- [ ] Subscriptions, billing and institutional plans
- [ ] Account deletion, user data export and tested retention workflows
- [ ] Accessibility, security, load and disaster-recovery verification
- [ ] Production deployment and end-to-end acceptance testing

The learner workspace stores its data in Firebase. Example career and learning content is starter curriculum, not a reviewed or comprehensive syllabus. Activity indicators are not validated employability scores. No code is executed by the web server, no job feed is represented as live unless connected to an authorised provider, and AI outputs do not guarantee placements.
