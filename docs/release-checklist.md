# Release checklist

- [ ] Configure production Firebase project and authorized domains.
- [ ] Enable Firebase Authentication providers and email verification policy.
- [ ] Publish and test Firestore and Storage rules with emulator/security tests.
- [ ] Add server-only Firebase service account and Gemini secret in deployment settings.
- [ ] Configure and smoke-test a managed or self-hosted Judge0 endpoint, auth headers and active language catalogue.
- [ ] Set a supported Gemini model identifier and validate region/quota/cost settings.
- [ ] Configure ADMIN_UIDS and verify every admin user.
- [ ] Enable Firebase App Check and abuse/rate-limit protections.
- [ ] Configure backups/exports, data retention and deletion workflows.
- [ ] Add privacy policy, terms, consent text and user support process.
- [ ] Verify WCAG accessibility, keyboard navigation and responsive layouts.
- [ ] Run npm run typecheck and npm run build against the configured environment.
- [ ] Test sign-up, verification, sign-in, reset, account deletion and document deletion.
- [ ] Test rules to prove user A cannot access user B data or Storage objects.
- [ ] Review AI safety, resume hallucination handling, coding sandbox resource limits, hidden-test privacy, cost caps and incident logs.
- [ ] Deploy and smoke-test all routes on the production domain.
