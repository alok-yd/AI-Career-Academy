# Product feature map

| Area | Implemented learner workflow | External requirement / limitation |
| --- | --- | --- |
| Identity | Email/password, Google, reset password, profile onboarding | Firebase project configuration |
| Career | Career catalogue, primary goal, career focus | Career taxonomy can be expanded by admins |
| Roadmap | Milestones, progress state, learner tasks | AI-generated roadmap uses Gemini configuration |
| Learning | Lesson catalogue, notes, quizzes, saved attempts | Curriculum content needs editorial review |
| Practice | Monaco/VS Code-style coding workspace, Judge0 multi-language execution, stdin/stdout terminal, Gemini live code observations and reviews, built-in and Gemini-generated DSA challenges with hidden-test judging | Requires a configured managed or self-hosted Judge0 endpoint; provider language list and quotas vary |
| Communication | Speaking prompts, text reflection, speech-to-text where supported | Speech recognition depends on browser/device |
| Interviews | Virtual interview room, adaptive one-question-at-a-time Gemini interviewer, browser speech-to-text and spoken questions, eight-round placement flow, opt-in mic audio review and up to three camera stills for visual presentation feedback, saved coaching reports | Browser speech/media support varies; media is sent only after consent; still images do not provide continuous body-language tracking or emotion/personality inference; true real-time duplex audio/video requires a separate Live API/media session integration |
| Projects | Project records, links, status and evidence | GitHub OAuth is a separate integration |
| Resume | Private file upload/download, analysis prompt and suggestions | AI analysis requires extracted text or learner-provided summary |
| Jobs | Provider search links and application tracker | No live licensed feed unless a provider API is configured |
| Courses | Curated provider directory and bookmarks | Provider enrolment/certificate verification stays with provider |
| Planner | Tasks, goals, focus timer and activity records | Browser notifications require permission and deployment setup |
| Community | Authenticated post feed | Full moderation, reporting and anti-abuse workflows require operations |
| Analytics | Counts and completion derived from learner records | Scores are activity indicators, not validated employability predictions |
| Admin | UID-gated admin entry foundation | Admin content-management workflows and audit operations remain a production extension |
