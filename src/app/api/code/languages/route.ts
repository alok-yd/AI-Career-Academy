import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { getJudge0Languages } from "@/lib/judge0";

export const runtime = "nodejs";

const FALLBACK_LANGUAGES = [
  { id: 50, name: "C (GCC 9.2.0)" },
  { id: 54, name: "C++ (GCC 9.2.0)" },
  { id: 51, name: "C# (Mono 6.6.0.161)" },
  { id: 62, name: "Java (OpenJDK 13.0.1)" },
  { id: 63, name: "JavaScript (Node.js 12.14.0)" },
  { id: 71, name: "Python (3.8.1)" },
  { id: 74, name: "TypeScript (3.7.4)" },
  { id: 60, name: "Go (1.13.5)" },
  { id: 73, name: "Rust (1.40.0)" },
  { id: 68, name: "PHP (7.4.1)" },
  { id: 72, name: "Ruby (2.7.0)" },
];

export async function GET(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Sign in to access the compiler." }, { status: 401 });
    await getFirebaseAdminAuth().verifyIdToken(token);

    try {
      const list = await getJudge0Languages();
      return NextResponse.json({ configured: true, languages: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Compiler service unavailable.";
      return NextResponse.json({
        configured: false,
        languages: FALLBACK_LANGUAGES,
        message,
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Authentication failed.";
    const status = message.includes("Firebase Admin") || message.includes("Firebase service account") ? 503 : 401;
    return NextResponse.json({ error: message }, { status });
  }
}
