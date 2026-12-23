import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function decodeBase64(value: string): string {
  try {
    return Buffer.from(value.replace(/\s/g, ""), "base64").toString("utf8").replace(/^\uFEFF/, "").trim();
  } catch {
    return "";
  }
}

function parseCredentialObject(value: string): Record<string, unknown> | null {
  try {
    let parsed: unknown = JSON.parse(value);
    // Also tolerate a JSON document that was accidentally JSON-stringified.
    if (typeof parsed === "string") parsed = JSON.parse(parsed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function readServiceAccount(): Record<string, unknown> {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const base64Value = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();

  if (!rawJson && !base64Value) {
    throw new Error(
      "Firebase Admin credentials are missing. Add FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_BASE64 to the Render web service environment."
    );
  }

  // Try every provided value. In particular, autodetect Base64 pasted into
  // FIREBASE_SERVICE_ACCOUNT_JSON so an older/misnamed Render variable does
  // not mask a correctly supplied Base64 variable.
  const candidates: string[] = [];
  if (rawJson) {
    candidates.push(rawJson);
    const decodedRaw = decodeBase64(rawJson);
    if (decodedRaw) candidates.push(decodedRaw);
  }
  if (base64Value) {
    candidates.push(base64Value);
    const decodedBase64 = decodeBase64(base64Value);
    if (decodedBase64) candidates.push(decodedBase64);
  }

  let account: Record<string, unknown> | null = null;
  for (const candidate of candidates) {
    account = parseCredentialObject(candidate);
    if (account) break;
  }

  if (!account) {
    throw new Error(
      "Firebase Admin credentials could not be parsed. Set FIREBASE_SERVICE_ACCOUNT_JSON to the complete downloaded JSON file, or set FIREBASE_SERVICE_ACCOUNT_BASE64 to its Base64 encoding. Do not use the Firebase Web App config."
    );
  }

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
      "Firebase Admin credential is valid JSON but is not a service-account key. It must contain project_id, client_email and private_key. Download it from Firebase Console → Project settings → Service accounts."
    );
  }

  // Render may store private-key line breaks as the two characters backslash+n.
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
