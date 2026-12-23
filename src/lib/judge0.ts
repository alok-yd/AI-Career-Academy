export type Judge0Language = {
  id: number;
  name: string;
  is_archived?: boolean;
  source_file?: string | null;
  compile_cmd?: string | null;
  run_cmd?: string | null;
};

export type Judge0Result = {
  token?: string;
  status?: { id?: number; description?: string };
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  wall_time?: string | null;
  memory?: number | null;
  exit_code?: number | null;
};

function getConfig() {
  const baseUrl = (process.env.JUDGE0_API_URL || "").trim().replace(/\/+$/, "");
  if (!baseUrl) throw new Error("The code compiler is not configured. Set JUDGE0_API_URL on the server.");
  const parsed = new URL(baseUrl);
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
    throw new Error("JUDGE0_API_URL must use HTTPS except for a local development instance.");
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const authToken = process.env.JUDGE0_AUTH_TOKEN;
  if (authToken) headers[process.env.JUDGE0_AUTH_HEADER || "X-Auth-Token"] = authToken;
  const rapidApiKey = process.env.JUDGE0_RAPIDAPI_KEY;
  const rapidApiHost = process.env.JUDGE0_RAPIDAPI_HOST;
  if (rapidApiKey) headers["X-RapidAPI-Key"] = rapidApiKey;
  if (rapidApiHost) headers["X-RapidAPI-Host"] = rapidApiHost;
  return { baseUrl, headers };
}

async function judge0Fetch(url: string, init?: RequestInit) {
  const { headers } = getConfig();
  const response = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init?.headers || {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof body?.error === "string" ? body.error : "The compiler service returned HTTP " + response.status + ".";
    throw new Error(detail);
  }
  return body;
}

export async function getJudge0Languages(): Promise<Judge0Language[]> {
  const { baseUrl } = getConfig();
  const data = await judge0Fetch(baseUrl + "/languages/");
  if (!Array.isArray(data)) throw new Error("The compiler did not return a valid language list.");
  return data.filter((item): item is Judge0Language =>
    Number.isInteger(item?.id) && typeof item?.name === "string" && !item?.is_archived
  );
}

export async function runJudge0(
  sourceCode: string,
  languageId: number,
  stdin = "",
  expectedOutput?: string,
): Promise<Judge0Result> {
  const { baseUrl } = getConfig();
  const submission = await judge0Fetch(baseUrl + "/submissions/?base64_encoded=false&wait=false", {
    method: "POST",
    body: JSON.stringify({
      source_code: sourceCode,
      language_id: languageId,
      stdin,
      expected_output: expectedOutput,
      cpu_time_limit: 2,
      cpu_extra_time: 0.5,
      wall_time_limit: 5,
      memory_limit: 128000,
      stack_limit: 64000,
      max_processes_and_or_threads: 30,
      max_file_size: 1024,
      enable_network: false,
      number_of_runs: 1,
    }),
  }) as { token?: string; status?: { id?: number; description?: string } };

  if (!submission.token) {
    if (submission.status) return submission as Judge0Result;
    throw new Error("The compiler did not return a submission token.");
  }

  for (let attempt = 0; attempt < 18; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 450));
    const result = await judge0Fetch(
      baseUrl + "/submissions/" + encodeURIComponent(submission.token)
        + "?base64_encoded=false&fields=token,status,stdout,stderr,compile_output,message,time,wall_time,memory,exit_code"
    ) as Judge0Result;
    const statusId = Number(result.status?.id || 0);
    if (statusId !== 1 && statusId !== 2) return result;
  }

  return {
    token: submission.token,
    status: { id: 2, description: "Processing time limit reached" },
    message: "Your program is still queued. Run it again in a moment.",
  };
}

export async function consumeCodeQuota(uid: string, limit = 60) {
  const { getFirebaseAdminFirestore } = await import("@/lib/firebase-admin");
  const { FieldValue } = await import("firebase-admin/firestore");
  const db = getFirebaseAdminFirestore();
  const day = new Date().toISOString().slice(0, 10);
  const ref = db.collection("_privateCodeUsage").doc(uid + "_" + day);
  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const used = Number(snapshot.data()?.requests || 0);
    if (used >= limit) return false;
    transaction.set(ref, {
      uid,
      day,
      requests: FieldValue.increment(1),
      updatedAt: Date.now(),
    }, { merge: true });
    return true;
  });
}

export function normalizeProgramOutput(value: unknown) {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map(line => line.trimEnd())
    .join("\n")
    .trim();
}
