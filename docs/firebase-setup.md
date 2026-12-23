# Firebase setup for AI Career Academy

The repository is preconfigured with the Firebase Web App configuration supplied for project \`ai-career-academy\`. The same public values are present as defaults in \`src/lib/firebase.ts\` and in \`.env.example\`, so the frontend no longer needs a manual \`.env.local\` file just to initialize Firebase.

## 1. Enable Authentication providers

In the [Firebase Console](https://console.firebase.google.com/project/ai-career-academy/authentication):

1. Open **Authentication → Sign-in method**.
2. Enable **Email/Password**.
3. Enable **Google** and choose a support email.
4. Under **Settings → Authorized domains**, ensure \`localhost\` and your production domain \`ai-career-academy-5p5w.onrender.com\` are listed.

## 2. Create/verify Firestore

In the [Firestore Database section](https://console.firebase.google.com/project/ai-career-academy/firestore):

1. Create the database if it does not already exist.
2. Choose a location appropriate for your users and infrastructure; the database location cannot be changed after creation.
3. Publish the repository's \`firebase/firestore.rules\` rules.

## 3. Enable Firebase Storage

In the [Storage section](https://console.firebase.google.com/project/ai-career-academy/storage):

1. Create/enable the default Storage bucket if it is not already provisioned.
2. Confirm that the bucket shown in Firebase matches \`ai-career-academy.firebasestorage.app\`.
3. Publish \`firebase/storage.rules\`.

## 4. Deploy Firebase rules

From the repository root, after installing and authenticating the Firebase CLI:

\`\`\`bash
npm install -g firebase-tools
firebase login
firebase deploy --project ai-career-academy --only firestore:rules,storage
\`\`\`

You can also copy the rules into the Firebase Console manually. \`firebase.json\` already maps the rule files.

## 5. Fix Firebase Admin credentials on Render

The Firebase Web App configuration is public browser configuration. It cannot authenticate the server-side Firebase Admin SDK. This is why the deployed app currently reports that \`FIREBASE_SERVICE_ACCOUNT_JSON\` is not configured.

### A. Download a Firebase Admin service-account key

1. Open [Firebase Project Settings → Service accounts](https://console.firebase.google.com/project/ai-career-academy/settings/serviceaccounts/adminsdk).
2. Select the Firebase Admin SDK section.
3. Click **Generate new private key** and download the JSON file.
4. Keep this file private. Never commit it to GitHub, put it in Firestore, or share it in a chat.

### B. Add it to the Render web service

1. Open the [Render Dashboard](https://dashboard.render.com/).
2. Select the web service serving \`ai-career-academy-5p5w.onrender.com\`.
3. Open **Environment**.
4. Add one of these server-only environment variables:

   **Recommended: Base64 value**
   - Key: \`FIREBASE_SERVICE_ACCOUNT_BASE64\`
   - Value: Base64-encoded contents of the downloaded JSON file.

   On Windows PowerShell, run this locally (replace the path with the downloaded file path):
   \`\`\`powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\serviceAccountKey.json"))
   \`\`\`
   Copy the command output into the Render value field. This avoids newline/quoting problems in private keys.

   **Alternative: raw JSON**
   - Key: \`FIREBASE_SERVICE_ACCOUNT_JSON\`
   - Value: the complete contents of the downloaded JSON file, including its outer braces. Do not add extra quotes around the whole JSON document.

5. Save the environment changes and let Render redeploy/restart the service. If it does not start a deploy automatically, use **Manual Deploy → Deploy latest commit**.

The server supports either variable. If both are set, \`FIREBASE_SERVICE_ACCOUNT_JSON\` takes precedence. Do **not** prefix either variable with \`NEXT_PUBLIC_\`.

## 6. Configure Gemini AI

For AI tutor, roadmap generation and feedback, set these server-only variables in the same Render Environment page:

- \`GEMINI_API_KEY\`
- \`GEMINI_MODEL\` — a model identifier enabled for your Gemini API project.

The AI gateway has a per-user daily request cap. Firebase Admin credentials are needed before AI routes can verify learner ID tokens and write the private usage counter.

## 7. Configure admin access

Set \`ADMIN_UIDS\` to a comma-separated list of Firebase Authentication UIDs allowed to pass the admin verification endpoint. Leave it blank when no admin access is required.

## 8. Firebase Analytics

The project uses the supplied Measurement ID \`G-3BY5H2M266\`. Analytics initialization is browser-only and checks SDK support before enabling. The app does not send resume text, learner notes, interview answers or other private learner content as Analytics events.

## 9. Local run

\`\`\`bash
npm install
npm run dev
\`\`\`

Open http://localhost:3000. The public Firebase web configuration is already wired into the frontend. Server-side AI/admin features require the private service-account environment variable and Gemini configuration.

## Data layout

- \`users/{uid}\`: learner profile and onboarding status
- \`users/{uid}/tasks\`: daily tasks and planner items
- \`users/{uid}/roadmap\`: ordered career milestones
- \`users/{uid}/notes\`: learning notes
- \`users/{uid}/quizAttempts\`: quiz results
- \`users/{uid}/interviews\`: interview practice sessions and feedback
- \`users/{uid}/projects\`: project and portfolio records
- \`users/{uid}/applications\`: job/internship application tracker
- \`users/{uid}/courses\`: learning resources/bookmarks
- \`users/{uid}/resumes\`: resume metadata (documents stay in Storage)
- \`users/{uid}/sessions\`: focus and learning sessions
- \`communityPosts/{postId}\`: learner-created discussion posts

Rules compare the Firebase Authentication UID with the learner path. Never weaken these rules to make client errors disappear; fix the relevant owner-scoped access pattern instead.
