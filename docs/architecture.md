# Architecture — implementation blueprint

## Delivery strategy

Start as a modular monolith with strict module boundaries. Split services only after measurable scaling or team-ownership needs.

## System shape

```text
Next.js learner/admin applications
        |
FastAPI API boundary
(auth · validation · rate limits · authorization)
        |
Domain modules
(identity · careers · curriculum · learning · assessment
 practice · communication · interviews · resumes · jobs
 portfolio · productivity · analytics · notifications · community)
        |
AI orchestration gateway
(supervisor · specialist agents · retrieval · tools · policies
 structured output validation · usage controls · evaluations)
        |
PostgreSQL + pgvector | object storage | Redis | provider adapters
```

## AI agents

- Career Mentor (supervisor)
- Tutor
- Roadmap
- Career discovery
- Assessment
- Project coach
- English and communication
- Interview
- Resume
- Resource discovery
- Learning analytics

Every request must be authenticated, authorized, quota-checked and scoped to the minimum learner context required. Prompts and rubrics are versioned. Tool calls are allow-listed and validated. Record model, latency, token usage and cost metadata separately from learner skill evidence.

## Data principles

- PostgreSQL is the source of truth; UUID primary keys and UTC timestamps.
- Row-level security and server-side authorization for learner-owned records.
- Private object storage and short-lived signed URLs for documents.
- Immutable assessment attempts; versioned roadmaps, prompts and rubrics.
- Skill evidence records include source, rubric version, confidence and assessment date.
- External job/course records retain provider, source URL and last-verified timestamp.
- AI-generated resume suggestions never overwrite the user's original without approval.

## Security baseline

No secrets in client bundles. Use least-privilege service credentials, input validation, output validation, rate limits, audit logs for privileged actions, consent for voice recording, isolated code execution, retention/deletion workflows and tested backups. Admin content roles must not automatically access private resumes or interview recordings.

## API conventions

- Version REST endpoints under `/api/v1`.
- Use consistent error envelopes and request IDs.
- Use pagination for collections.
- WebSocket or streaming responses only where interaction requires it.
- Provider integrations are adapters; do not couple domain logic to a single vendor.

## Initial implementation sequence

1. App shell and navigation.
2. Authentication, profile and onboarding.
3. Career/skill catalogue and diagnostic assessment.
4. Curriculum, roadmap and learning progress.
5. AI gateway and tutor/mentor.
6. Practice rooms, communication and interview simulations.
7. Resume, portfolio and opportunity integrations.
8. Analytics, admin controls, security and production hardening.
