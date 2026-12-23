import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { consumeCodeQuota, runJudge0 } from "@/lib/judge0";

export const runtime = "nodejs";
export const maxDuration = 45;

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Sign in to run code." }, { status: 401 });
    const decoded = await getFirebaseAdminAuth().verifyIdToken(token);

    const body = await request.json();
    const sourceCode = typeof body.code === "string" ? body.code : "";
    const stdin = typeof body.stdin === "string" ? body.stdin : "";
    const languageId = Number(body.languageId);

    if (!sourceCode.trim()) return NextResponse.json({ error: "Write some code before running it." }, { status: 400 });
    if (sourceCode.length > 40000) return NextResponse.json({ error: "Code is limited to 40,000 characters per run." }, { status: 413 });
    if (stdin.length > 12000) return NextResponse.json({ error: "Program input is limited to 12,000 characters." }, { status: 413 });
    if (!Number.isInteger(languageId) || languageId < 1 || languageId > 10000) {
      return NextResponse.json({ error: "Choose a supported compiler language." }, { status: 400 });
    }

    const withinQuota = await consumeCodeQuota(decoded.uid, 60);
    if (!withinQuota) return NextResponse.json({ error: "You have reached today's code-run limit (60). Try again tomorrow." }, { status: 429 });

    const result = await runJudge0(sourceCode, languageId, stdin);
    return NextResponse.json({
      status: result.status?.description || "Unknown",
      statusId: result.status?.id || 0,
      stdout: result.stdout || "",
      stderr: result.stderr || "",
      compileOutput: result.compile_output || "",
      message: result.message || "",
      time: result.time || null,
      wallTime: result.wall_time || null,
      memory: result.memory ?? null,
      exitCode: result.exit_code ?? null,
      token: result.token || null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Code execution failed.";
    const status = message.includes("Firebase Admin") || message.includes("Firebase service account") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
