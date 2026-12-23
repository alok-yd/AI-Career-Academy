"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import {
  Activity, AlertCircle, Bot, Check, ChevronDown, ChevronRight, Code2,
  Copy, Cpu, FileCode2, Flame, FlaskConical, Folder, Gauge, History,
  Lightbulb, Loader2, Play, RotateCcw, Search, Send, ShieldCheck,
  Sparkles, Terminal, Timer, WandSparkles, X,
} from "lucide-react";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <div className="flex h-[520px] items-center justify-center bg-[#1e1e1e] text-xs text-slate-400"><Loader2 className="mr-2 animate-spin" size={15}/>Loading VS Code editor…</div>,
});

type Language = { id: number; name: string; is_archived?: boolean };
type Example = { input: string; output: string; explanation: string };
type Problem = {
  id: string; title: string; difficulty: "Easy" | "Medium" | "Hard"; topic: string;
  tags: string[]; description: string; constraints: string[]; inputFormat: string;
  outputFormat: string; examples: Example[]; starterCode: string; starterLanguage?: string;
};
type RunResult = {
  status: string; statusId: number; stdout: string; stderr: string;
  compileOutput: string; message: string; time: string | null;
  wallTime: string | null; memory: number | null; exitCode: number | null;
};
type TestResult = {
  number: number; hidden: boolean; passed: boolean; status: string;
  actualOutput?: string; message?: string; time?: string | null; memory?: number | null;
};
type JudgeResult = { accepted: boolean; passedCount: number; totalTests: number; results: TestResult[] };
type ReviewRecord = Record<string, unknown>;
type Props = {
  user: User; initialRole: string; previousReviews: ReviewRecord[];
  onSaveSubmission: (record: Record<string, unknown>) => Promise<unknown>;
};

const buttonBase = "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45";
const fieldBase = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50";

function languageOf(name: string) {
  const value = name.toLowerCase();
  if (value.includes("python")) return "python";
  if (value.includes("javascript") || value.includes("node.js")) return "javascript";
  if (value.includes("typescript")) return "typescript";
  if (value.includes("c++")) return "cpp";
  if (value.startsWith("c#")) return "csharp";
  if (value.startsWith("c (")) return "c";
  if (value.includes("java")) return "java";
  if (value.includes("go (")) return "go";
  if (value.includes("rust")) return "rust";
  if (value.includes("php")) return "php";
  if (value.includes("ruby")) return "ruby";
  if (value.includes("swift")) return "swift";
  if (value.includes("kotlin")) return "kotlin";
  if (value.includes("sql")) return "sql";
  if (value.includes("bash")) return "shell";
  return "plaintext";
}

function starterForLanguage(name: string, problem?: Problem | null) {
  const lang = languageOf(name);
  if (problem?.starterCode && languageOf(problem.starterLanguage || "Python") === lang) return problem.starterCode;
  if (lang === "python") return "import sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    # TODO: implement your solution\n    pass\n\nif __name__ == '__main__':\n    solve()\n";
  if (lang === "cpp") return "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // TODO: read input and implement your solution\n    return 0;\n}\n";
  if (lang === "c") return "#include <stdio.h>\n\nint main(void) {\n    // TODO: read input and implement your solution\n    return 0;\n}\n";
  if (lang === "java") return "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        Scanner sc = new Scanner(System.in);\n        // TODO: read input and implement your solution\n    }\n}\n";
  if (lang === "javascript" || lang === "typescript") return "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\n\nfunction solve() {\n  // TODO: implement your solution\n}\n\nsolve();\n";
  if (lang === "csharp") return "using System;\nusing System.Linq;\n\nclass Program {\n    static void Main() {\n        var input = Console.In.ReadToEnd().Split((char[])null, StringSplitOptions.RemoveEmptyEntries);\n        // TODO: implement your solution\n    }\n}\n";
  if (lang === "go") return "package main\n\nimport (\n    \"bufio\"\n    \"fmt\"\n    \"os\"\n)\n\nfunc main() {\n    in := bufio.NewReader(os.Stdin)\n    _ = in\n    // TODO: implement your solution\n    fmt.Println()\n}\n";
  if (lang === "rust") return "use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    // TODO: implement your solution\n}\n";
  if (lang === "php") return "<?php\n$input = trim(stream_get_contents(STDIN));\n// TODO: implement your solution\n";
  if (lang === "ruby") return "input = STDIN.read.split\n# TODO: implement your solution\n";
  if (lang === "swift") return "import Foundation\nlet input = readLine() ?? \"\"\n// TODO: implement your solution\n";
  if (lang === "kotlin") return "fun main() {\n    val input = readLine() ?: \"\"\n    // TODO: implement your solution\n}\n";
  return "// Write your solution here\n";
}

function normaliseError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

async function readJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "The request failed.");
  return body;
}

export default function CodingStudio({ user, initialRole, previousReviews, onSaveSubmission }: Props) {
  const [mode, setMode] = useState<"dsa" | "playground">("dsa");
  const [languages, setLanguages] = useState<Language[]>([]);
  const [languageId, setLanguageId] = useState<number | null>(null);
  const [compilerConfigured, setCompilerConfigured] = useState(false);
  const [compilerMessage, setCompilerMessage] = useState("");
  const [problems, setProblems] = useState<Problem[]>([]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [topicFilter, setTopicFilter] = useState("All");
  const [code, setCode] = useState("");
  const [codeByLanguage, setCodeByLanguage] = useState<Record<string, string>>({});
  const [playgroundCodeByLanguage, setPlaygroundCodeByLanguage] = useState<Record<string, string>>({});
  const [stdin, setStdin] = useState("");
  const [activeConsoleTab, setActiveConsoleTab] = useState<"output" | "tests" | "ai">("output");
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [judgeResult, setJudgeResult] = useState<JudgeResult | null>(null);
  const [aiReview, setAiReview] = useState("");
  const [liveNote, setLiveNote] = useState("");
  const [liveCoach, setLiveCoach] = useState(true);
  const [liveBusy, setLiveBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [generatorDifficulty, setGeneratorDifficulty] = useState("Medium");
  const [generatorTopic, setGeneratorTopic] = useState("Arrays and Hashing");
  const [showGenerator, setShowGenerator] = useState(false);
  const [copied, setCopied] = useState(false);
  const liveSequenceRef = useRef(0);
  const lastLiveAtRef = useRef(0);
  const lastLiveCodeRef = useRef("");

  const token = useCallback(async () => user.getIdToken(), [user]);
  const selectedLanguage = useMemo(
    () => languages.find(language => language.id === languageId) || languages[0] || null,
    [languages, languageId],
  );
  const visibleProblems = useMemo(() => problems.filter(item => {
    const matchesDifficulty = difficultyFilter === "All" || item.difficulty === difficultyFilter;
    const matchesTopic = topicFilter === "All" || item.topic.toLowerCase().includes(topicFilter.toLowerCase());
    const matchesSearch = !searchTerm.trim() || (item.title + " " + item.topic + " " + item.tags.join(" ")).toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDifficulty && matchesTopic && matchesSearch;
  }), [problems, difficultyFilter, topicFilter, searchTerm]);

  const loadRoom = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const authToken = await token();
      const headers = { Authorization: "Bearer " + authToken };
      const responses = await Promise.all([
        fetch("/api/code/languages", { headers }),
        fetch("/api/code/dsa", { headers }),
      ]);
      const languageBody = await readJson(responses[0]);
      const problemBody = await readJson(responses[1]);
      const nextLanguages = Array.isArray(languageBody.languages) ? languageBody.languages as Language[] : [];
      const nextProblems = Array.isArray(problemBody.problems) ? problemBody.problems as Problem[] : [];
      setLanguages(nextLanguages);
      setCompilerConfigured(Boolean(languageBody.configured));
      setCompilerMessage(String(languageBody.message || ""));
      setProblems(nextProblems);
      if (nextProblems.length) {
        setProblem(nextProblems[0]);
        setStdin(nextProblems[0].examples?.[0]?.input || "");
      }
      const python = nextLanguages.find(language => language.name.toLowerCase().includes("python"));
      const preferred = python || nextLanguages.find(language => language.name.toLowerCase().includes("c++")) || nextLanguages[0];
      if (preferred) {
        setLanguageId(preferred.id);
        setCode(starterForLanguage(preferred.name, nextProblems[0] || null));
      }
    } catch (caught) {
      setError(normaliseError(caught));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void loadRoom(); }, [loadRoom]);

  const askAi = useCallback(async (modeName: string, prompt: string, context: string) => {
    const authToken = await token();
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + authToken },
      body: JSON.stringify({ mode: modeName, prompt, context }),
    });
    const body = await readJson(response);
    return String(body.text || "");
  }, [token]);

  useEffect(() => {
    if (!liveCoach || !selectedLanguage || code.trim().length < 55 || busy || loading) return;
    if (code === lastLiveCodeRef.current) return;
    const nextCoachDelay = Math.max(4500, 12000 - Math.max(0, Date.now() - lastLiveAtRef.current));
    const timer = window.setTimeout(async () => {
      const now = Date.now();
      lastLiveAtRef.current = now;
      lastLiveCodeRef.current = code;
      const sequence = ++liveSequenceRef.current;
      setLiveBusy(true);
      try {
        const note = await askAi(
          "live coding mentor",
          "Review the learner's current code snapshot while they are practising. Return at most three concise, concrete observations: likely syntax/logic mistakes, a bug risk, or a complexity concern. Do not give away the whole solution unless there is a clear blocker. Do not claim code was compiled or executed. If there is no clear issue, say the code looks structurally reasonable and name one thing to verify.",
          "Practice mode: " + mode + "\nProblem: " + (mode === "dsa" && problem ? problem.title + "\n" + problem.description : "Free coding playground — inspect this program for likely bugs.") + "\nLanguage: " + (selectedLanguage?.name || "unknown") + "\nCurrent code:\n" + code,
        );
        if (sequence === liveSequenceRef.current) setLiveNote(note);
      } catch (caught) {
        if (sequence === liveSequenceRef.current) setLiveNote(normaliseError(caught));
      } finally {
        if (sequence === liveSequenceRef.current) setLiveBusy(false);
      }
    }, nextCoachDelay);
    return () => window.clearTimeout(timer);
  }, [askAi, busy, code, liveCoach, loading, mode, problem, selectedLanguage]);

  const switchMode = (nextMode: "dsa" | "playground") => {
    if (nextMode === mode) return;
    if (languageId !== null && mode === "dsa") {
      setCodeByLanguage(previous => ({ ...previous, [String(languageId)]: code }));
    }
    if (nextMode === "playground") {
      setCode(starterForLanguage(selectedLanguage?.name || "Python", null));
      setStdin("");
    } else {
      setCode(codeByLanguage[String(languageId)] || starterForLanguage(selectedLanguage?.name || "Python", problem));
      setStdin(problem?.examples?.[0]?.input || "");
    }
    setRunResult(null);
    setJudgeResult(null);
    setAiReview("");
    setLiveNote("");
    setMode(nextMode);
  };

  const switchMode = (nextMode: "dsa" | "playground") => {
    if (nextMode === mode) return;
    const key = String(languageId ?? "");
    if (mode === "dsa") {
      if (key) setCodeByLanguage(previous => ({ ...previous, [key]: code }));
      setCode(playgroundCodeByLanguage[key] || starterForLanguage(selectedLanguage?.name || "Python", null));
      setStdin("");
    } else {
      if (key) setPlaygroundCodeByLanguage(previous => ({ ...previous, [key]: code }));
      setCode(codeByLanguage[key] || starterForLanguage(selectedLanguage?.name || "Python", problem));
      setStdin(problem?.examples?.[0]?.input || "");
    }
    setRunResult(null);
    setJudgeResult(null);
    setAiReview("");
    setLiveNote("");
    setMode(nextMode);
  };

  const changeProblem = (nextProblem: Problem) => {
    setProblem(nextProblem);
    setCodeByLanguage({});
    const preferredLanguage = nextProblem.starterLanguage
      ? languages.find(item => languageOf(item.name) === languageOf(nextProblem.starterLanguage || ""))
      : undefined;
    const editorLanguage = preferredLanguage || selectedLanguage;
    if (preferredLanguage) setLanguageId(preferredLanguage.id);
    setCode(starterForLanguage(editorLanguage?.name || "Python", nextProblem));
    setStdin(nextProblem.examples?.[0]?.input || "");
    setRunResult(null);
    setJudgeResult(null);
    setAiReview("");
    setLiveNote("");
    setActiveConsoleTab("output");
    setError("");
  };

  const changeLanguage = (nextId: number) => {
    const nextLanguage = languages.find(language => language.id === nextId);
    if (!nextLanguage) return;
    const oldKey = String(languageId ?? "");
    const nextKey = String(nextId);
    if (mode === "dsa") {
      if (oldKey) setCodeByLanguage(previous => ({ ...previous, [oldKey]: code }));
      setCode(codeByLanguage[nextKey] || starterForLanguage(nextLanguage.name, problem));
    } else {
      if (oldKey) setPlaygroundCodeByLanguage(previous => ({ ...previous, [oldKey]: code }));
      setCode(playgroundCodeByLanguage[nextKey] || starterForLanguage(nextLanguage.name, null));
    }
    setLanguageId(nextId);
    setRunResult(null);
    setJudgeResult(null);
    setAiReview("");
    setLiveNote("");
  };

  const runCode = async () => {
    if (!selectedLanguage || !compilerConfigured) {
      setError(compilerMessage || "Connect a Judge0 compiler instance to enable code execution.");
      return;
    }
    setBusy(true);
    setError("");
    setRunResult(null);
    setJudgeResult(null);
    setActiveConsoleTab("output");
    try {
      const authToken = await token();
      const response = await fetch("/api/code/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + authToken },
        body: JSON.stringify({ code, languageId: selectedLanguage.id, stdin }),
      });
      const body = await readJson(response) as RunResult;
      setRunResult(body);
    } catch (caught) {
      setError(normaliseError(caught));
    } finally {
      setBusy(false);
    }
  };

  const reviewCode = async (automatic = false, result?: JudgeResult) => {
    if (!code.trim()) return;
    if (!automatic) {
      setBusy(true);
      setError("");
    }
    setActiveConsoleTab("ai");
    try {
      const prompt = [
        "Act as a senior programming mentor reviewing code in an online coding lab.",
        "Analyse correctness, algorithm choice, time and space complexity, readability, edge cases and likely bugs.",
        "When test results are provided, use them as primary evidence and explain the failing case pattern without revealing hidden test inputs or expected outputs.",
        "Give a corrected full program in the selected language when a concrete correction is needed. Put corrected code in one fenced code block and keep the code complete and compilable.",
        "Do not claim you compiled or executed the code unless the execution results explicitly show it.",
        "Do not invent requirements not present in the problem statement.",
      ].join("\n");
      const context = "Practice mode: " + mode
        + "\nProblem: " + (mode === "dsa" ? (problem?.title || "DSA practice") : "Free coding playground")
        + "\nStatement: " + (mode === "dsa" ? (problem?.description || "No fixed problem.") : "Review this code as a standalone program.")
        + "\nInput format: " + (problem?.inputFormat || "Standard input")
        + "\nOutput format: " + (problem?.outputFormat || "Standard output")
        + "\nLanguage: " + (selectedLanguage?.name || "unknown")
        + "\nCode:\n" + code
        + "\nManual run result:\n" + (runResult ? JSON.stringify(runResult) : "Not run")
        + "\nDSA judge result:\n" + (result ? JSON.stringify(result.results.map(item => ({
          test: item.number, hidden: item.hidden, passed: item.passed, status: item.status,
          message: item.hidden ? undefined : item.message,
        }))) : "Not submitted");
      const feedback = await askAi("coding reviewer", prompt, context);
      setAiReview(feedback);
      if (!automatic) {
        await onSaveSubmission({
          type: mode === "dsa" ? "dsa" : "playground",
          problemId: mode === "dsa" ? (problem?.id || "") : "",
          problemTitle: mode === "dsa" ? (problem?.title || "DSA code review") : "Free coding playground review",
          language: selectedLanguage?.name || "",
          feedback,
          code,
          createdAt: new Date().toISOString(),
        });
      }
      if (automatic && result) {
        await onSaveSubmission({
          type: "dsa",
          problemId: problem?.id || "",
          problemTitle: problem?.title || "DSA practice",
          language: selectedLanguage?.name || "",
          accepted: result.accepted,
          passedCount: result.passedCount,
          totalTests: result.totalTests,
          code,
          feedback,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (caught) {
      const message = normaliseError(caught);
      setAiReview(message);
      if (automatic && result) {
        try {
          await onSaveSubmission({
            type: "dsa",
            problemId: problem?.id || "",
            problemTitle: problem?.title || "DSA practice",
            language: selectedLanguage?.name || "",
            accepted: result.accepted,
            passedCount: result.passedCount,
            totalTests: result.totalTests,
            code,
            feedback: message,
            createdAt: new Date().toISOString(),
          });
        } catch {
          setError("The attempt was judged, but its history could not be saved.");
        }
      }
    } finally {
      if (!automatic) setBusy(false);
    }
  };

  const submitDsa = async () => {
    if (!problem || !selectedLanguage) return;
    if (!compilerConfigured) {
      setError(compilerMessage || "Connect Judge0 to run and submit DSA solutions.");
      return;
    }
    setBusy(true);
    setError("");
    setJudgeResult(null);
    setRunResult(null);
    setAiReview("");
    setActiveConsoleTab("tests");
    try {
      const authToken = await token();
      const response = await fetch("/api/code/dsa", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + authToken },
        body: JSON.stringify({ action: "submit", problemId: problem.id, languageId: selectedLanguage.id, code }),
      });
      const result = await readJson(response) as JudgeResult;
      setJudgeResult(result);
      if (result.accepted) {
        await onSaveSubmission({
          type: "dsa",
          problemId: problem.id,
          problemTitle: problem.title,
          language: selectedLanguage.name,
          accepted: true,
          passedCount: result.passedCount,
          totalTests: result.totalTests,
          code,
          createdAt: new Date().toISOString(),
        });
      } else {
        await reviewCode(true, result);
      }
    } catch (caught) {
      setError(normaliseError(caught));
    } finally {
      setBusy(false);
    }
  };

  const generateProblem = async () => {
    if (!selectedLanguage) return;
    setBusy(true);
    setError("");
    try {
      const authToken = await token();
      const response = await fetch("/api/code/dsa", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + authToken },
        body: JSON.stringify({
          action: "generate", role: initialRole || "Software Developer",
          topic: generatorTopic, difficulty: generatorDifficulty, languageName: selectedLanguage.name,
        }),
      });
      const body = await readJson(response);
      const nextProblem = body.problem as Problem;
      setProblems(previous => [nextProblem, ...previous.filter(item => item.id !== nextProblem.id)]);
      changeProblem(nextProblem);
      setShowGenerator(false);
    } catch (caught) {
      setError(normaliseError(caught));
    } finally {
      setBusy(false);
    }
  };

  const requestHint = async () => {
    if (!problem) return;
    setBusy(true);
    setActiveConsoleTab("ai");
    setError("");
    try {
      const hint = await askAi(
        "DSA tutor",
        "Give a progressive hint for this problem. First explain the key observation, then the data structure or algorithm that may help. Do not provide the complete solution unless the learner explicitly asks for it. Do not reveal hidden tests.",
        "Problem: " + problem.title + "\n" + problem.description + "\nConstraints: " + problem.constraints.join("; ") + "\nLanguage: " + (selectedLanguage?.name || "unknown"),
      );
      setAiReview(hint);
    } catch (caught) {
      setAiReview(normaliseError(caught));
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  };

  const loadExample = (example: Example) => {
    setStdin(example.input);
    setActiveConsoleTab("output");
  };

  const editorLanguage = selectedLanguage ? languageOf(selectedLanguage.name) : "python";
  const completionCount = previousReviews.filter(item => item.type === "dsa" || item.type === "playground").length;
  const output = runResult?.compileOutput || runResult?.stderr || runResult?.stdout || runResult?.message || "Run your program to see output here.";
  const statusTone = runResult?.statusId === 3 && runResult.exitCode === 0
    ? "text-emerald-700 bg-emerald-50"
    : runResult ? "text-rose-700 bg-rose-50" : "text-slate-500 bg-slate-100";

  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div><div className="eyebrow">VIRTUAL PRACTICE ROOM · AI CODING LAB</div><h1 className="mt-1 font-[Manrope] text-2xl font-extrabold tracking-tight text-ink md:text-[30px]">Your coding workspace</h1><p className="mt-1.5 max-w-3xl text-sm leading-6 text-muted">Write, compile, run, debug and submit algorithms in one browser workspace. Your AI coding coach can review code as you work.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-600"><History className="mr-1 inline" size={13}/>{completionCount} saved attempts</div>
          <span className={"rounded-xl px-3 py-2 text-[10px] font-bold " + (compilerConfigured ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}><span className={"mr-1 inline-block h-1.5 w-1.5 rounded-full " + (compilerConfigured ? "bg-emerald-500" : "bg-amber-500")}/>{compilerConfigured ? "Compiler connected" : "Compiler setup required"}</span>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2">
        <div className="flex gap-1">
          <button type="button" onClick={() => switchMode("dsa")} className={buttonBase + " " + (mode === "dsa" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50")}><Flame size={14}/> DSA practice</button>
          <button type="button" onClick={() => switchMode("playground")} className={buttonBase + " " + (mode === "playground" ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50")}><Code2 size={14}/> Code playground</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[10px] font-semibold text-slate-600"><input type="checkbox" checked={liveCoach} onChange={event => setLiveCoach(event.target.checked)} className="h-3.5 w-3.5 accent-indigo-600"/><Sparkles size={13} className="text-indigo-600"/> Live AI coach</label>
          <div className="relative min-w-[185px]">
            <select aria-label="Programming language" value={languageId ?? ""} onChange={event => changeLanguage(Number(event.target.value))} className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-3 pr-8 text-[11px] font-bold text-slate-700 outline-none focus:border-indigo-300" disabled={!languages.length}>
              {languages.map(language => <option key={language.id} value={language.id}>{language.name}</option>)}
            </select><ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-3 text-slate-400"/>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="card flex min-h-64 items-center justify-center text-sm text-muted"><Loader2 className="mr-2 animate-spin" size={17}/>Preparing your compiler and problem set…</div>
      ) : (
        <div className="grid items-start gap-4 2xl:grid-cols-[330px_minmax(0,1fr)]">
          {mode === "dsa" && (
            <aside className="space-y-4">
              <section className="card overflow-hidden">
                <div className="border-b border-slate-100 p-4">
                  <div className="flex items-center justify-between"><div className="eyebrow">PROBLEM LIBRARY</div><span className="text-[10px] font-semibold text-muted">{problems.length} problems</span></div>
                  <div className="relative mt-3"><Search size={13} className="absolute left-3 top-3 text-slate-400"/><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search DSA problems" className="w-full rounded-lg border border-slate-200 py-2.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-300"/></div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <select value={difficultyFilter} onChange={event => setDifficultyFilter(event.target.value)} className={fieldBase}><option>All</option><option>Easy</option><option>Medium</option><option>Hard</option></select>
                    <select value={topicFilter} onChange={event => setTopicFilter(event.target.value)} className={fieldBase}><option>All</option><option>Array</option><option>Stack</option><option>Binary</option><option>Tree</option><option>Graph</option><option>Dynamic</option></select>
                  </div>
                </div>
                <div className="max-h-[360px] space-y-1 overflow-y-auto p-2">
                  {visibleProblems.map(item => <button type="button" key={item.id} onClick={() => changeProblem(item)} className={"w-full rounded-xl p-3 text-left transition " + (problem?.id === item.id ? "bg-indigo-50 ring-1 ring-indigo-100" : "hover:bg-slate-50")}>
                    <div className="flex items-start justify-between gap-2"><span className="text-xs font-bold text-slate-800">{item.title}</span><span className={"shrink-0 rounded-md px-1.5 py-1 text-[9px] font-bold " + (item.difficulty === "Easy" ? "bg-emerald-50 text-emerald-700" : item.difficulty === "Medium" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700")}>{item.difficulty}</span></div>
                    <p className="mt-1 text-[10px] text-muted">{item.topic}</p>{item.id.startsWith("ai-") && <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-bold text-violet-600"><Sparkles size={10}/> Gemini generated</span>}
                  </button>)}
                  {!visibleProblems.length && <p className="p-4 text-xs text-muted">No problems match these filters.</p>}
                </div>
                <div className="border-t border-slate-100 p-3">
                  <button type="button" onClick={() => setShowGenerator(value => !value)} className={buttonBase + " w-full bg-violet-50 text-violet-700 hover:bg-violet-100"}><WandSparkles size={14}/> Generate a new DSA problem with Gemini</button>
                  {showGenerator && <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3">
                    <label className="block text-[10px] font-bold text-slate-600">Topic<select value={generatorTopic} onChange={event => setGeneratorTopic(event.target.value)} className={fieldBase + " mt-1"}>{["Arrays and Hashing","Two Pointers","Sliding Window","Stack and Queue","Binary Search","Linked Lists","Trees and BST","Graphs and BFS/DFS","Heap and Priority Queue","Dynamic Programming","Greedy","Backtracking","Bit Manipulation"].map(topic => <option key={topic}>{topic}</option>)}</select></label>
                    <label className="block text-[10px] font-bold text-slate-600">Difficulty<select value={generatorDifficulty} onChange={event => setGeneratorDifficulty(event.target.value)} className={fieldBase + " mt-1"}><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
                    <button type="button" onClick={() => void generateProblem()} disabled={busy} className={buttonBase + " w-full bg-violet-600 text-white hover:bg-violet-700"}>{busy ? <Loader2 size={13} className="animate-spin"/> : <Sparkles size={13}/>} Generate challenge</button>
                  </div>}
                </div>
              </section>

              {problem && <section className="card space-y-4 p-4">
                <div><div className="eyebrow">{problem.topic}</div><h2 className="mt-1 font-[Manrope] text-lg font-extrabold text-slate-900">{problem.title}</h2><div className="mt-2 flex flex-wrap gap-1.5">{problem.tags.map(tag => <span key={tag} className="rounded-md bg-slate-100 px-2 py-1 text-[9px] font-semibold text-slate-600">{tag}</span>)}</div></div>
                <p className="whitespace-pre-wrap text-xs leading-6 text-slate-700">{problem.description}</p>
                <div><div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Constraints</div><ul className="space-y-1 pl-4 text-[10px] leading-5 text-slate-600">{problem.constraints.map((item,index) => <li key={index} className="list-disc">{item}</li>)}</ul></div>
                <div className="rounded-xl bg-slate-50 p-3"><div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Input format</div><p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-slate-700">{problem.inputFormat}</p><div className="mt-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Output format</div><p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-slate-700">{problem.outputFormat}</p></div>
                <div className="space-y-2"><div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Examples</div>{problem.examples.map((example,index) => <div key={index} className="rounded-xl border border-slate-100 p-3">
                  <div className="flex items-center justify-between"><span className="text-[10px] font-bold text-slate-600">Example {index+1}</span><button type="button" onClick={() => loadExample(example)} className="text-[10px] font-bold text-indigo-600 hover:underline">Load input</button></div>
                  <div className="mt-2 grid grid-cols-2 gap-2"><div><div className="text-[9px] font-bold text-slate-400">INPUT</div><pre className="mt-1 overflow-x-auto whitespace-pre-wrap font-mono text-[10px] text-slate-700">{example.input}</pre></div><div><div className="text-[9px] font-bold text-slate-400">OUTPUT</div><pre className="mt-1 whitespace-pre-wrap font-mono text-[10px] text-slate-700">{example.output}</pre></div></div>
                  <p className="mt-2 text-[10px] leading-5 text-muted">{example.explanation}</p>
                </div>)}</div>
                <button type="button" onClick={() => void requestHint()} disabled={busy} className={buttonBase + " w-full border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"}><Lightbulb size={13}/> Get a progressive AI hint</button>
              </section>}
            </aside>
          )}

          <section className="min-w-0 space-y-3">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2.5">
                <div className="flex items-center gap-2"><Folder size={14} className="text-amber-500"/><span className="text-[10px] font-bold text-slate-600">workspace</span><ChevronRight size={12} className="text-slate-300"/><FileCode2 size={14} className="text-indigo-500"/><span className="text-[11px] font-bold text-slate-700">{editorLanguage === "python" ? "main.py" : editorLanguage === "cpp" ? "main.cpp" : editorLanguage === "java" ? "Main.java" : editorLanguage === "javascript" ? "main.js" : editorLanguage === "typescript" ? "main.ts" : editorLanguage === "c" ? "main.c" : "main." + editorLanguage}</span><span className="ml-1 rounded bg-white px-1.5 py-0.5 text-[9px] text-slate-400">●</span></div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => setCode(starterForLanguage(selectedLanguage?.name || "Python", problem))} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold text-slate-500 hover:bg-white"><RotateCcw size={12} className="mr-1 inline"/>Reset</button>
                  <button type="button" onClick={() => void copyCode()} className="rounded-lg px-2 py-1.5 text-[10px] font-semibold text-slate-500 hover:bg-white"><Copy size={12} className="mr-1 inline"/>{copied ? "Copied" : "Copy"}</button>
                  <button type="button" onClick={() => void reviewCode(false)} disabled={busy} className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[10px] font-bold text-violet-700 hover:bg-violet-100"><Sparkles size={12} className="mr-1 inline"/>AI review</button>
                  <button type="button" onClick={() => void runCode()} disabled={busy || !compilerConfigured} className="rounded-lg bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-slate-700 disabled:opacity-50"><Play size={12} className="mr-1 inline"/>Run code</button>
                  {mode === "dsa" && <button type="button" onClick={() => void submitDsa()} disabled={busy || !problem || !compilerConfigured} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"><Send size={12} className="mr-1 inline"/>Submit solution</button>}
                </div>
              </div>
              <div className="flex items-center justify-between border-b border-[#333] bg-[#1e1e1e] px-3 py-2 text-[10px] text-slate-400"><div className="flex items-center gap-3"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#e06c75]"/><span className="h-2 w-2 rounded-full bg-[#e5c07b]"/><span className="h-2 w-2 rounded-full bg-[#98c379]"/></span><span>{selectedLanguage?.name || "Select language"}</span><span className="text-slate-600">·</span><span>UTF-8</span><span className="text-slate-600">·</span><span>Spaces: 4</span></div><span className="hidden sm:inline">Monaco Editor · VS Code engine</span></div>
              <MonacoEditor
                height="520px"
                language={editorLanguage}
                theme="vs-dark"
                value={code}
                onChange={value => setCode(value || "")}
                options={{
                  minimap: { enabled: true }, fontSize: 13, lineHeight: 22, tabSize: 4,
                  insertSpaces: true, automaticLayout: true, scrollBeyondLastLine: false,
                  wordWrap: "on", roundedSelection: false, readOnly: false,
                  padding: { top: 14, bottom: 14 }, suggestOnTriggerCharacters: true,
                  quickSuggestions: true, formatOnPaste: true, formatOnType: true,
                  bracketPairColorization: { enabled: true }, renderLineHighlight: "all",
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 bg-[#1e1e1e] px-3 py-2 text-[9px] text-slate-400">
                <span>{code.split("\n").length} lines · {code.length} characters</span>
                <span className="flex items-center gap-1">{liveCoach ? <Sparkles size={11} className="text-violet-300"/> : <ShieldCheck size={11}/>} {liveBusy ? "AI analysing…" : liveCoach ? "Live AI coach enabled" : "Live AI coach paused"}</span>
              </div>
            </div>

            {compilerMessage && !compilerConfigured && <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-5 text-amber-900"><AlertCircle className="mr-1 inline" size={13}/>{compilerMessage} Code editing and AI review are available; execution is disabled until the server-side Judge0 connection is configured.</div>}
            {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs leading-5 text-rose-700"><AlertCircle size={14} className="mr-1 inline"/>{error}</div>}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
                <div className="flex gap-1">
                  <button type="button" onClick={() => setActiveConsoleTab("output")} className={"rounded-lg px-3 py-2 text-[10px] font-bold " + (activeConsoleTab === "output" ? "bg-slate-100 text-slate-900" : "text-slate-500")}><Terminal size={12} className="mr-1 inline"/>Terminal</button>
                  {mode === "dsa" && <button type="button" onClick={() => setActiveConsoleTab("tests")} className={"rounded-lg px-3 py-2 text-[10px] font-bold " + (activeConsoleTab === "tests" ? "bg-slate-100 text-slate-900" : "text-slate-500")}><FlaskConical size={12} className="mr-1 inline"/>Test cases {judgeResult ? "(" + judgeResult.passedCount + "/" + judgeResult.totalTests + ")" : ""}</button>}
                  <button type="button" onClick={() => setActiveConsoleTab("ai")} className={"rounded-lg px-3 py-2 text-[10px] font-bold " + (activeConsoleTab === "ai" ? "bg-slate-100 text-slate-900" : "text-slate-500")}><Bot size={12} className="mr-1 inline"/>AI coach</button>
                </div>
                {runResult && <span className={"rounded-lg px-2.5 py-1.5 text-[9px] font-bold " + statusTone}>{runResult.status}</span>}
                {judgeResult && mode === "dsa" && <span className={"rounded-lg px-2.5 py-1.5 text-[9px] font-bold " + (judgeResult.accepted ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>{judgeResult.accepted ? "Accepted" : "Not accepted"} · {judgeResult.passedCount}/{judgeResult.totalTests}</span>}
              </div>

              {activeConsoleTab === "output" && <div className="space-y-3 p-4">
                <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
                  <label className="text-[10px] font-bold text-slate-500">STANDARD INPUT
                    <textarea value={stdin} onChange={event => setStdin(event.target.value)} rows={5} placeholder="Enter input for your program…" className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-5 text-slate-700 outline-none focus:border-indigo-300"/>
                  </label>
                  <div><div className="text-[10px] font-bold text-slate-500">PROGRAM OUTPUT</div><div className="mt-1.5 min-h-[128px] rounded-xl bg-[#111827] p-3 text-[11px] leading-5 text-slate-100"><pre className="whitespace-pre-wrap break-words font-mono">{output}</pre></div>{runResult && <div className="mt-2 flex flex-wrap gap-3 text-[9px] text-slate-500"><span><Timer size={10} className="mr-1 inline"/>CPU {runResult.time || "—"} s</span><span><Gauge size={10} className="mr-1 inline"/>Memory {runResult.memory == null ? "—" : runResult.memory + " KB"}</span><span>Exit {runResult.exitCode == null ? "—" : runResult.exitCode}</span></div>}</div>
                </div>
              </div>}

              {activeConsoleTab === "tests" && <div className="space-y-3 p-4">
                {!judgeResult && <div className="rounded-xl bg-slate-50 p-4 text-xs leading-5 text-muted">Submit your solution to execute sample and hidden test cases in the sandbox. Hidden inputs and expected outputs remain on the server.</div>}
                {judgeResult && <><div className={"flex items-center justify-between rounded-xl p-4 " + (judgeResult.accepted ? "bg-emerald-50" : "bg-rose-50")}><div><div className={"text-sm font-extrabold " + (judgeResult.accepted ? "text-emerald-800" : "text-rose-800")}>{judgeResult.accepted ? "All tests passed" : "Some tests failed"}</div><div className="mt-1 text-[10px] text-slate-600">Passed {judgeResult.passedCount} of {judgeResult.totalTests} test cases</div></div><div className={"text-2xl font-extrabold " + (judgeResult.accepted ? "text-emerald-700" : "text-rose-700")}>{Math.round(judgeResult.passedCount / Math.max(1, judgeResult.totalTests) * 100)}%</div></div>
                  <div className="space-y-2">{judgeResult.results.map(item => <div key={item.number} className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3"><div className="flex items-start gap-2"><span className={"mt-0.5 flex h-5 w-5 items-center justify-center rounded-full " + (item.passed ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700")}>{item.passed ? <Check size={12}/> : <X size={12}/>}</span><div><div className="text-[11px] font-bold text-slate-700">Test case {item.number} {item.hidden && <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] text-slate-500">Hidden</span>}</div><div className="mt-1 text-[10px] text-slate-500">{item.passed ? "Passed" : item.status}</div>{!item.hidden && item.actualOutput !== undefined && <pre className="mt-1 whitespace-pre-wrap rounded bg-slate-50 p-2 font-mono text-[10px] text-slate-600">Actual: {item.actualOutput || "(no output)"}</pre>}{item.message && !item.hidden && <p className="mt-1 text-[10px] text-rose-600">{item.message}</p>}</div></div><span className="shrink-0 text-[9px] text-slate-400">{item.time ? item.time + " s" : ""}</span></div>)}</div>
                </>}
              </div>}

              {activeConsoleTab === "ai" && <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-xs font-extrabold text-slate-800"><Sparkles size={15} className="text-violet-600"/> AI coding mentor</div><span className="text-[9px] text-slate-400">{liveBusy ? "Checking your recent changes…" : liveCoach ? "Monitors after you pause typing" : "Manual review mode"}</span></div>
                {liveNote && <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3"><div className="mb-1 text-[10px] font-extrabold text-indigo-700">LIVE CODE OBSERVATION</div><p className="whitespace-pre-wrap text-xs leading-5 text-indigo-950">{liveNote}</p></div>}
                {aiReview ? <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">{aiReview}</div> : <p className="text-xs leading-5 text-muted">Ask for a hint, request a full review or submit your DSA solution. Gemini can explain mistakes and suggest a corrected program.</p>}
                <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void reviewCode(false)} disabled={busy} className={buttonBase + " bg-violet-600 text-white hover:bg-violet-700"}><Sparkles size={13}/> Analyse my code</button><button type="button" onClick={() => void requestHint()} disabled={busy || !problem} className={buttonBase + " border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}><Lightbulb size={13}/> Give me a hint</button></div>
              </div>}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="card flex items-center gap-3 p-3"><span className="rounded-xl bg-indigo-50 p-2 text-indigo-600"><Cpu size={15}/></span><div><div className="text-[9px] font-semibold text-muted">Runtime</div><div className="text-xs font-extrabold text-slate-800">2 sec CPU cap</div></div></div>
              <div className="card flex items-center gap-3 p-3"><span className="rounded-xl bg-emerald-50 p-2 text-emerald-600"><ShieldCheck size={15}/></span><div><div className="text-[9px] font-semibold text-muted">Execution</div><div className="text-xs font-extrabold text-slate-800">Sandboxed · network off</div></div></div>
              <div className="card flex items-center gap-3 p-3"><span className="rounded-xl bg-amber-50 p-2 text-amber-600"><Activity size={15}/></span><div><div className="text-[9px] font-semibold text-muted">AI coaching</div><div className="text-xs font-extrabold text-slate-800">Live + on demand</div></div></div>
            </div>
            {!compilerConfigured && <p className="text-[10px] leading-5 text-muted">Compiler configuration is server-only. Add JUDGE0_API_URL and, when required by your Judge0 host, its authentication header token or RapidAPI credentials to your deployment environment. Never add compiler credentials to NEXT_PUBLIC variables.</p>}
          </section>
        </div>
      )}
    </div>
  );
}
