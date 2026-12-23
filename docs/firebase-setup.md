# Firebase setup for AI Career Academy

The repository is preconfigured with the Firebase Web App configuration supplied for project \`ai-career-academy\`. The same public values are present as defaults in \`src/lib/firebase.ts\` and in \`.env.example\`.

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

## 5. Configure Firebase Admin credentials on Render

The Firebase Web App configuration is public browser configuration. It is not a Firebase Admin service-account key. The server requires the downloaded Admin SDK JSON file to verify Firebase ID tokens and access Firestore from protected API routes.

### A. Download the correct service-account key

1. Open [Firebase Project Settings → Service accounts](https://console.firebase.google.com/project/ai-career-academy/settings/serviceaccounts/adminsdk).
2. Choose **Firebase Admin SDK**.
3. Click **Generate new private key** and download the JSON file.
4. Keep the file private. Never commit it to GitHub or share it in a chat.

### B. Add one credential variable to Render

1. Open [Render Dashboard](https://dashboard.render.com/).
2. Select the web service serving \`ai-career-academy-5p5w.onrender.com\`.
3. Open **Environment**.
4. Set one of the following:

   **Recommended Base64 method**
   - Key: \`FIREBASE_SERVICE_ACCOUNT_BASE64\`
   - Value: run this in Windows PowerShell, changing the path to your downloaded file:
   \`\`\`powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\\Downloads\\serviceAccountKey.json"))
   \`\`\`
   - Copy the full command output into the Render value.

   **Raw JSON method**
   - Key: \`FIREBASE_SERVICE_ACCOUNT_JSON\`
   - Value: paste the complete contents of the downloaded JSON file, starting with \`{\` and ending with \`}\`. Do not wrap the whole document in extra quotes.

5. Save the changes and let Render redeploy/restart the service. Otherwise select **Manual Deploy → Deploy latest commit**.

**Important:** Do not paste Base64 into \`FIREBASE_SERVICE_ACCOUNT_JSON\` intentionally; use \`FIREBASE_SERVICE_ACCOUNT_BASE64\`. The latest server parser can now detect Base64 in either field and also tries both fields if both exist, so a stale malformed variable will not automatically mask a valid credential in the other field. Do not prefix either variable with \`NEXT_PUBLIC_\`.

If you previously set a wrong value, you can delete the old \`FIREBASE_SERVICE_ACCOUNT_JSON\` variable in Render or replace it with the full raw JSON. Never put the service-account JSON into GitHub.

## 6. Configure Gemini AI

For AI tutor, roadmap generation and feedback, set these server-only variables in the same Render Environment page:

- \`GEMINI_API_KEY\`
- \`GEMINI_MODEL\` — a model identifier enabled for your Gemini API project.

AI requests also need the Firebase Admin credential because the gateway verifies the learner's Firebase ID token and records the server-side usage limit.

## 7. Configure admin access

Set \`ADMIN_UIDS\` to a comma-separated list of Firebase Authentication UIDs allowed to pass the admin verification endpoint. Leave it blank when no admin access is required.

## 8. Local run

\`\`\`bash
npm install
npm run dev
\`\`\`

Open http://localhost:3000. Server-side AI/admin features require the private service-account credential and Gemini configuration.

## Data layout

- \`users/{uid}\`: learner profile and onboarding status
- \`users/{uid}/tasks\`: planner items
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
