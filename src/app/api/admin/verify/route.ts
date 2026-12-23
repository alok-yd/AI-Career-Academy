import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer\\s+/i, "");
    if (!token) return NextResponse.json({ admin: false }, { status: 401 });

    const decoded = await getFirebaseAdminAuth().verifyIdToken(token);
    const allowed = (process.env.ADMIN_UIDS || "").split(",").map(value => value.trim()).filter(Boolean);
    return NextResponse.json({ admin: allowed.includes(decoded.uid) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Firebase Admin")) {
      return NextResponse.json({ error: message }, { status: 503 });
    }
    return NextResponse.json({ admin: false }, { status: 401 });
  }
}
