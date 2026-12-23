# Firebase setup for AI Career Academy

The repository is preconfigured with the Firebase Web App configuration supplied for project `ai-career-academy`. The same public values are present as defaults in `src/lib/firebase.ts` and in `.env.example`, so the frontend no longer needs a manual `.env.local` file just to initialize Firebase.

## 1. Enable Authentication providers

In the [Firebase Console](https://console.firebase.google.com/project/ai-career-academy/authentication):

1. Open **Authentication → Sign-in method**.
2. Enable **Email/Password**.
3. Enable **Google** and choose a support email.
4. Under **Settings → Authorized domains**, ensure `localhost` and your eventual production domain are listed.

The app includes email/password sign-up and sign-in, Google sign-in, password reset, and a resend-verification action in learner settings.

## 2. Create/verify Firestore

In the [Firestore Database section](https://console.firebase.google.com/project/ai-career-academy/firestore):

1. Create the database if it does not already exist.
2. Choose a location appropriate for your users and infrastructure; the database location cannot be changed after creation.
3. Publish the repository's `firebase/firestore.rules` rules.

The client uses Cloud Firestore for learner profiles, roadmap items, tasks, notes, quiz attempts, sessions, interview practices, projects, applications, resume metadata and course bookmarks. Community posts live in a shared top-level collection.

## 3. Enable Firebase Storage

In the [Storage section](https://console.firebase.google.com/project/ai-career-academy/storage):

1. Create/enable the default Storage bucket if it is not already provisioned.
2. Confirm that the bucket shown in Firebase matches `ai-career-academy.firebasestorage.app`.
3. Publish `firebase/storage.rules`.

The Storage rules allow each signed-in learner to read, upload, update and delete files only within their own `users/{uid}/` path. Uploads are capped at 15 MB and restricted by content type.

## 4. Deploy Firebase rules

From the repository root, after installing and authenticating the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase use ai-career-academy
firebase deploy --only firestore:rules,storage
```

You can also copy the rules into the Firebase Console manually. `firebase.json` already maps the rule files.

## 5. Configure server-side Firebase Admin (needed for AI and admin verification)

The Firebase Web App configuration does **not** contain a Firebase Admin service account. Create/download a service account from **Project settings → Service accounts** and configure its JSON in the hosting provider's server environment as `FIREBASE_SERVICE_ACCOUNT_JSON`. Do not commit that JSON, place it in Firestore, or expose it as a `NEXT_PUBLIC_` variable.

The AI route verifies Firebase ID tokens using Firebase Admin, and the administrator gate checks the server-side `ADMIN_UIDS` allowlist.

## 6. Configure Gemini AI

Set these server-side environment variables in your hosting provider:

- `GEMINI_API_KEY`
- `GEMINI_MODEL` — use a model identifier enabled for your Gemini API project.

The AI gateway has a per-user daily request cap. Without these values, authentication and Firebase data features can work, but AI requests return a configuration message.

## 7. Firebase Analytics

The project uses the supplied Measurement ID `G-3BY5H2M266`. Analytics initialization is browser-only and checks SDK support before enabling. The app does not send resume text, learner notes, interview answers or other private learner content as Analytics events.

## 8. Local run

The supplied Firebase web configuration is already wired into the frontend:

```bash
npm install
npm run dev
```

Open http://localhost:3000. No private service account or Gemini key is required to load the Firebase client; those secrets are required only for the server-side features described above.

## Data layout

- `users/{uid}`: learner profile and onboarding status
- `users/{uid}/tasks`: daily tasks and planner items
- `users/{uid}/roadmap`: ordered career milestones
- `users/{uid}/notes`: learning notes
- `users/{uid}/quizAttempts`: quiz results
- `users/{uid}/interviews`: interview practice sessions and feedback
- `users/{uid}/projects`: project and portfolio records
- `users/{uid}/applications`: job/internship application tracker
- `users/{uid}/courses`: learning resources/bookmarks
- `users/{uid}/resumes`: resume metadata (documents stay in Storage)
- `users/{uid}/sessions`: focus and learning sessions
- `communityPosts/{postId}`: learner-created discussion posts

Rules compare the Firebase Authentication UID with the learner path. Never weaken these rules to make client errors disappear; fix the relevant owner-scoped access pattern instead.
