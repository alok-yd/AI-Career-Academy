# Firebase project setup

1. Create a Firebase project.
2. In Authentication → Sign-in method, enable Email/Password and Google.
3. Create a Cloud Firestore database in production mode.
4. Create a Storage bucket.
5. Publish `firebase/firestore.rules` and `firebase/storage.rules` in the Firebase console (or deploy using the Firebase CLI).
6. Register a Web App and copy its public configuration to `.env.local`.
7. Create a service account in Project settings → Service accounts. Store its JSON securely as the single-line `FIREBASE_SERVICE_ACCOUNT_JSON` server environment variable. Never commit the file.
8. Set `GEMINI_API_KEY` and `GEMINI_MODEL` in the server environment.
9. Add authorized administrators' Firebase UIDs to `ADMIN_UIDS`, comma-separated. The browser cannot grant itself administrator access.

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

All learner-owned paths are protected by rules that compare the path UID to Firebase Authentication's UID. The app does not store service account material or Gemini API keys in Firestore or client code.
