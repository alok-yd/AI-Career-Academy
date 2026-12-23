import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return NextResponse.json({ admin: false }, { status: 401 });
    if (!getApps().length) {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
      if (!raw) return NextResponse.json({ error: "Admin verifier is not configured." }, { status: 503 });
      initializeApp({ credential: cert(JSON.parse(raw)) });
    }
    const decoded = await getAuth().verifyIdToken(token);
    const allowed = (process.env.ADMIN_UIDS || "").split(",").map(value => value.trim()).filter(Boolean);
    return NextResponse.json({ admin: allowed.includes(decoded.uid) });
  } catch {
    return NextResponse.json({ admin: false }, { status: 401 });
  }
}
