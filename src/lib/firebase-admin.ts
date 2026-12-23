import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

/**
 * Resolve Firebase Admin credentials from the hosting provider's server-only
 * environment. Raw JSON is easiest to inspect; Base64 is useful when the
 * provider's environment editor makes multiline values awkward.
 */
function readServiceAccount(): Record<string, unknown> {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const base64Json = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();

  let source = rawJson;
  if (!source && base64Json) {
    try {
      source = Buffer.from(base64Json, "base64").toString("utf8");
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 could not be decoded. Encode the downloaded service-account JSON file as Base64.");
    }
  }

  if (!source) {
    throw new Error(
      "Firebase Admin credentials are missing. Add FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_BASE64 to the Render web service environment."
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error(
      "Firebase Admin credentials are not valid JSON. Use the complete downloaded Firebase service-account JSON file; do not add extra quotes around it."
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Firebase Admin service-account JSON must be a JSON object.");
  }

  const account = parsed as Record<string, unknown>;
  const projectId = account.project_id ?? account.projectId;
  const clientEmail = account.client_email ?? account.clientEmail;
  const privateKey = account.private_key ?? account.privateKey;

  if (
    typeof projectId !== "string" ||
    typeof clientEmail !== "string" ||
    typeof privateKey !== "string" ||
    !projectId ||
    !clientEmail ||
    !privateKey
  ) {
    throw new Error(
      "Firebase Admin service-account JSON is missing project_id, client_email or private_key. Download a fresh Admin SDK key from Firebase Console."
    );
  }

  // Render and other hosts may store JSON newlines as the two characters \n.
  return {
    ...account,
    project_id: projectId,
    client_email: clientEmail,
    private_key: privateKey.replace(/\\n/g, "\n"),
  };
}

export function getFirebaseAdminApp() {
  const existingApp = getApps().find(app => app.name === "[DEFAULT]");
  if (existingApp) return existingApp;

  const serviceAccount = readServiceAccount();
  return initializeApp({
    credential: cert(serviceAccount as Parameters<typeof cert>[0]),
    projectId: String(serviceAccount.project_id),
  });
}

export function getFirebaseAdminAuth() {
  return getAuth(getFirebaseAdminApp());
}

export function getFirebaseAdminFirestore() {
  return getFirestore(getFirebaseAdminApp());
}
