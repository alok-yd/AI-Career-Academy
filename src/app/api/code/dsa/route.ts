import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from "@/lib/firebase-admin";
import { BUILT_IN_DSA_PROBLEMS, type DsaProblem } from "@/lib/dsa-problems";
import { consumeCodeQuota, normalizeProgramOutput, runJudge0 } from "@/lib/judge0";

export const runtime = "nodejs";
export const maxDuration = 90;

type PublicProblem = Omit<DsaProblem, "testCases">;

function publicProblem(problem: DsaProblem): PublicProblem {
  const { testCases: _privateTests, ...visible } = problem;
  return visible;
}

function extractJson(value: string) {
  const cleaned = value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The AI problem generator returned invalid JSON. Please try again.");
  return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
}

function normaliseGeneratedProblem(raw: Record<string, unknown>, id: string, languageName: string): DsaProblem {
  const difficulty = raw.difficulty === "Hard" ? "Hard" : raw.difficulty === "Medium" ? "Medium" : "Easy";
  const constraints = Array.isArray(raw.constraints)
    ? raw.constraints.filter((item): item is string => typeof item === "string").slice(0, 8).map(item => item.slice(0, 300))
    : [];
  const examples = Array.isArray(raw.examples)
    ? raw.examples.filter((item): item is Record<string, unknown> =>
        Boolean(item) && typeof item.input === "string" && typeof item.output === "string"
      ).slice(0, 3).map(item => ({
        input: String(item.input).slice(0, 2000),
        output: String(item.output).slice(0, 1000),
        explanation: typeof item.explanation === "string" ? item.explanation.slice(0, 800) : "",
      }))
    : [];
  const hiddenCases = Array.isArray(raw.testCases)
    ? raw.testCases.filter((item): item is Record<string, unknown> =>
        Boolean(item) && item.hidden === true
        && typeof item.input === "string"
        && typeof item.expectedOutput === "string"
      ).slice(0, 6).map(item => ({
        input: String(item.input).slice(0, 3000),
        expectedOutput: String(item.expectedOutput).slice(0, 1200),
        hidden: true,
      }))
    : [];

  if (typeof raw.title !== "string" || raw.title.length < 3) throw new Error("Generated problem is missing a valid title.");
  if (typeof raw.description !== "string" || raw.description.length < 20) throw new Error("Generated problem description is incomplete.");
  if (examples.length < 2 || hiddenCases.length < 4) {
    throw new Error("Gemini did not return enough sample examples and hidden edge cases. Generate another problem.");
  }
  if (typeof raw.starterCode !== "string" || raw.starterCode.trim().length < 20) {
    throw new Error("The generated problem is missing starter code for the selected language.");
  }

  const visibleTests = examples.map(example => ({
    input: example.input,
    expectedOutput: example.output,
    hidden: false,
  }));
  const seen = new Set(visibleTests.map(test => test.input + "\u0000" + test.expectedOutput));
  const uniqueHidden = hiddenCases.filter(test => {
    const key = test.input + "\u0000" + test.expectedOutput;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (uniqueHidden.length < 4) {
    throw new Error("The generated hidden tests duplicated the public examples. Generate another problem.");
  }

  return {
    id,
    title: raw.title.slice(0, 100),
    difficulty,
    topic: typeof raw.topic === "string" ? raw.topic.slice(0, 80) : "Algorithms",
    tags: Array.isArray(raw.tags) ? raw.tags.filter((item): item is string => typeof item === "string").slice(0, 6) : [],
    description: raw.description.slice(0, 5000),
    constraints: constraints.length ? constraints : ["Follow the input and output format exactly."],
    inputFormat: typeof raw.inputFormat === "string" ? raw.inputFormat.slice(0, 1600) : "Read the problem input from standard input.",
    outputFormat: typeof raw.outputFormat === "string" ? raw.outputFormat.slice(0, 1200) : "Print the result to standard output.",
    examples,
    starterCode: raw.starterCode.slice(0, 12000),
    starterLanguage: languageName.slice(0, 100),
    testCases: [...visibleTests, ...uniqueHidden].slice(0, 8),
  };
}

async function requireUser(request: NextRequest) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) throw new Error("Sign in to access DSA practice.");
  return getFirebaseAdminAuth().verifyIdToken(token);
}

async function consumeAiQuota(uid: string) {
  const db = getFirebaseAdminFirestore();
  const day = new Date().toISOString().slice(0, 10);
  const ref = db.collection("_privateAiUsage").doc(uid + "_" + day);
  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const used = Number(snapshot.data()?.requests || 0);
    if (used >= 50) return false;
    transaction.set(ref, { uid, day, requests: FieldValue.increment(1), updatedAt: Date.now() }, { merge: true });
    return true;
  });
}

export async function GET(request: NextRequest) {
  try {
    const decoded = await requireUser(request);
    const db = getFirebaseAdminFirestore();
    const generatedSnapshot = await db.collection("_privateCodingProblems")
      .where("uid", "==", decoded.uid)
      .limit(30)
      .get();
    const generated = generatedSnapshot.docs
      .map(document => document.data().problem as DsaProblem | undefined)
      .filter((problem): problem is DsaProblem =>
        problem !== undefined && typeof problem.id === "string" && problem.id.startsWith("ai-")
        && Array.isArray(problem.testCases) && problem.testCases.length > 0
      )
      .sort((a, b) => a.title.localeCompare(b.title));
    return NextResponse.json({
      problems: [...BUILT_IN_DSA_PROBLEMS, ...generated].map(publicProblem),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load DSA problems.";
    const status = message.includes("Firebase Admin") || message.includes("Firebase service account") ? 503 : 401;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const decoded = await requireUser(request);
    const body = await request.json();
    const action = body.action;

    if (action === "generate") {
      const role = typeof body.role === "string" ? body.role.slice(0, 80) : "Software Developer";
      const topic = typeof body.topic === "string" ? body.topic.slice(0, 80) : "Arrays and Hashing";
      const difficulty = body.difficulty === "Hard" || body.difficulty === "Medium" ? body.difficulty : "Easy";
      const languageName = typeof body.languageName === "string" ? body.languageName.slice(0, 100) : "Python";
      const withinQuota = await consumeAiQuota(decoded.uid);
      if (!withinQuota) return NextResponse.json({ error: "You have reached today's AI request limit (50). Try again tomorrow." }, { status: 429 });

      const apiKey = process.env.GEMINI_API_KEY;
      const model = process.env.GEMINI_MODEL;
      if (!apiKey || !model) return NextResponse.json({ error: "AI problem generation is not configured. Add GEMINI_API_KEY and GEMINI_MODEL on the server." }, { status: 503 });

      const prompt = [
        "Create one original LeetCode-style data structures and algorithms programming problem.",
        "Return exactly one JSON object and no markdown or prose.",
        "The public problem must include: title, difficulty, topic, tags, description, constraints, inputFormat, outputFormat, examples (two or three objects with input, output, explanation), starterCode.",
        "Also include testCases with at least six objects, each having input, expectedOutput and hidden boolean. Include every public example as a non-hidden test and at least four additional hidden edge cases.",
        "The task must be solvable as a single-file stdin/stdout program in the requested language. Specify the exact input and output format so the compiler can execute it. Do not require an interactive prompt. Do not put hidden test data in description, constraints, examples, or starterCode.",
        "Ensure the sample and hidden outputs are correct, unambiguous, and deterministic. Include boundary cases, duplicates, negatives or empty/one-element cases where relevant.",
        "Starter code must parse standard input and print the requested output, but leave the core algorithm as a TODO. It must not contain the full solution.",
        "Target role: " + role + ". Topic: " + topic + ". Difficulty: " + difficulty + ". Starter language: " + languageName + ".",
        "JSON strings must escape newlines properly."
      ].join("\n");

      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
        + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: "You are a careful programming-problem author. Test your own examples and edge cases mentally. Never reveal or include solutions in starter code." }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens: 5000, responseMimeType: "application/json" },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      });
      const result = await response.json();
      if (!response.ok) return NextResponse.json({ error: result?.error?.message || "Gemini could not generate a DSA problem." }, { status: 502 });
      const rawText = result?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("").trim() || "";
      const id = "ai-" + randomUUID();
      const problem = normaliseGeneratedProblem(extractJson(rawText), id, languageName);

      const db = getFirebaseAdminFirestore();
      await db.collection("_privateCodingProblems").doc(decoded.uid + "_" + id).set({
        uid: decoded.uid,
        problem,
        createdAt: Date.now(),
      });

      return NextResponse.json({ problem: publicProblem(problem), generated: true });
    }

    if (action === "submit") {
      const problemId = typeof body.problemId === "string" ? body.problemId : "";
      const sourceCode = typeof body.code === "string" ? body.code : "";
      const languageId = Number(body.languageId);
      if (!problemId) return NextResponse.json({ error: "Select a DSA problem first." }, { status: 400 });
      if (!sourceCode.trim()) return NextResponse.json({ error: "Write a solution before submitting." }, { status: 400 });
      if (sourceCode.length > 40000) return NextResponse.json({ error: "Code is limited to 40,000 characters." }, { status: 413 });
      if (!Number.isInteger(languageId) || languageId < 1 || languageId > 10000) return NextResponse.json({ error: "Choose a supported compiler language." }, { status: 400 });

      let problem = BUILT_IN_DSA_PROBLEMS.find(item => item.id === problemId);
      if (!problem && problemId.startsWith("ai-")) {
        const db = getFirebaseAdminFirestore();
        const snapshot = await db.collection("_privateCodingProblems").doc(decoded.uid + "_" + problemId).get();
        const stored = snapshot.data()?.problem as DsaProblem | undefined;
        if (stored && stored.id === problemId && Array.isArray(stored.testCases)) problem = stored;
      }
      if (!problem) return NextResponse.json({ error: "This problem is no longer available. Please choose or generate another problem." }, { status: 404 });

      const withinQuota = await consumeCodeQuota(decoded.uid, 60);
      if (!withinQuota) return NextResponse.json({ error: "You have reached today's code-run limit (60). Try again tomorrow." }, { status: 429 });

      const tests = problem.testCases.slice(0, 8);
      const results: { number: number; hidden: boolean; passed: boolean; status: string; actualOutput?: string; message?: string; time?: string | null; memory?: number | null }[] = [];
      let passedCount = 0;
      let stoppedForCompileError = false;

      for (let index = 0; index < tests.length; index++) {
        if (stoppedForCompileError) break;
        const test = tests[index];
        const result = await runJudge0(sourceCode, languageId, test.input);
        const statusId = Number(result.status?.id || 0);
        const status = result.status?.description || "Unknown";
        const passed = statusId === 3 && result.exit_code === 0
          && normalizeProgramOutput(result.stdout) === normalizeProgramOutput(test.expectedOutput);
        if (passed) passedCount++;
        const compileError = statusId === 6;
        if (compileError) stoppedForCompileError = true;

        results.push({
          number: index + 1,
          hidden: test.hidden,
          passed,
          status,
          actualOutput: test.hidden ? undefined : result.stdout || "",
          message: result.compile_output || result.stderr || result.message || undefined,
          time: result.time || null,
          memory: result.memory ?? null,
        });
      }

      return NextResponse.json({
        accepted: results.length === tests.length && passedCount === tests.length,
        passedCount,
        totalTests: tests.length,
        results,
      });
    }

    return NextResponse.json({ error: "Unknown DSA action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "DSA operation failed.";
    const status = message.includes("Firebase Admin") || message.includes("Firebase service account") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
