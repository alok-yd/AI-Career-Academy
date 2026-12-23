"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup,
  signOut, GoogleAuthProvider
} from "firebase/auth";
import { deleteObject, getBlob, ref as storageRef, uploadBytes } from "firebase/storage";
import {
  Activity, ArrowRight, Award, BookOpen, BriefcaseBusiness, CalendarDays,
  Check, CheckCircle2, ChevronDown, CircleHelp, Clock3, Code2, Compass,
  FileText, Flame, GraduationCap, LayoutDashboard, Lightbulb, LogOut,
  Menu, MessageCircle, Mic, Mic2, Play, Plus, Search, Send, Settings,
  ShieldCheck, Sparkles, Target, TrendingUp, Upload, Users, X, Zap
} from "lucide-react";
import { auth, firebaseConfigured, requireFirebase } from "@/lib/firebase";
import {
  addCommunityPost, addItem, getProfile, listCommunityPosts, listItems,
  patchItem, saveProfile, type WorkspaceItem
} from "@/lib/data";

type Section =
  | "Dashboard" | "My career" | "Learning roadmap" | "Assessment center" | "AI Learning Studio"
  | "Virtual practice rooms" | "Communication" | "Interview academy"
  | "Projects & portfolio" | "Resume builder" | "Jobs & internships"
  | "Courses & resources" | "Planner" | "Community" | "Analytics" | "Settings" | "Admin";

type RecordItem = WorkspaceItem & Record<string, unknown>;
type Records = Record<string, RecordItem[]>;
type Career = { title: string; category: string; description: string; skills: string[]; level: string };

const CAREERS: Career[] = [
  { title: "Data Scientist", category: "AI & Data", description: "Turn complex data into insights, models and measurable decisions.", skills: ["Python", "SQL", "Statistics", "Machine Learning", "Data Storytelling"], level: "Intermediate" },
  { title: "Data Analyst", category: "AI & Data", description: "Explore data, build dashboards and explain business performance.", skills: ["SQL", "Excel", "Python", "Power BI", "Statistics"], level: "Beginner friendly" },
  { title: "Machine Learning Engineer", category: "AI & Data", description: "Build, evaluate and deploy reliable machine-learning systems.", skills: ["Python", "ML", "Deep Learning", "APIs", "MLOps"], level: "Advanced" },
  { title: "Generative AI Engineer", category: "AI & Data", description: "Build LLM-powered products, retrieval systems and AI agents.", skills: ["Python", "LLMs", "RAG", "Prompt Design", "Evaluation"], level: "Intermediate" },
  { title: "AI Engineer", category: "AI & Data", description: "Integrate model capabilities into useful software products.", skills: ["Python", "APIs", "LLMs", "Machine Learning", "Cloud"], level: "Intermediate" },
  { title: "Data Engineer", category: "AI & Data", description: "Design dependable data pipelines, warehouses and platforms.", skills: ["SQL", "Python", "ETL", "Spark", "Cloud"], level: "Intermediate" },
  { title: "Full Stack Developer", category: "Software", description: "Create complete web products across frontend and backend.", skills: ["JavaScript", "React", "Node.js", "Databases", "Testing"], level: "Beginner friendly" },
  { title: "Backend Developer", category: "Software", description: "Build secure APIs, services, data models and integrations.", skills: ["Python/Java", "REST APIs", "SQL", "Security", "Testing"], level: "Beginner friendly" },
  { title: "Frontend Developer", category: "Software", description: "Build accessible, responsive and polished web interfaces.", skills: ["HTML", "CSS", "JavaScript", "React", "Accessibility"], level: "Beginner friendly" },
  { title: "Cloud / DevOps Engineer", category: "Infrastructure", description: "Automate delivery and operate scalable cloud infrastructure.", skills: ["Linux", "Networking", "Docker", "CI/CD", "Cloud"], level: "Intermediate" },
  { title: "Cybersecurity Analyst", category: "Infrastructure", description: "Identify risks, investigate incidents and improve security posture.", skills: ["Networking", "Linux", "Security", "Scripting", "Incident Response"], level: "Intermediate" },
  { title: "UI/UX Designer", category: "Design", description: "Research user needs and design clear digital experiences.", skills: ["User Research", "Wireframing", "Prototyping", "Visual Design", "Usability"], level: "Beginner friendly" },
  { title: "QA Automation Engineer", category: "Quality", description: "Prevent defects with systematic testing and automation.", skills: ["Testing", "Python/JS", "Playwright", "APIs", "CI"], level: "Intermediate" },
  { title: "Business Analyst", category: "Business", description: "Translate business needs into clear requirements and decisions.", skills: ["Analysis", "SQL", "Excel", "Communication", "Documentation"], level: "Beginner friendly" }
];

const NAV: { group: string; items: { name: Section; icon: typeof LayoutDashboard }[] }[] = [
  { group: "OVERVIEW", items: [{ name: "Dashboard", icon: LayoutDashboard }, { name: "My career", icon: Compass }, { name: "Learning roadmap", icon: Target }, { name: "Assessment center", icon: Award }] },
  { group: "LEARN & PRACTISE", items: [{ name: "AI Learning Studio", icon: Sparkles }, { name: "Virtual practice rooms", icon: Code2 }, { name: "Communication", icon: Mic2 }, { name: "Interview academy", icon: MessageCircle }] },
  { group: "CAREER TOOLS", items: [{ name: "Projects & portfolio", icon: BriefcaseBusiness }, { name: "Resume builder", icon: FileText }, { name: "Jobs & internships", icon: GraduationCap }, { name: "Courses & resources", icon: BookOpen }] },
  { group: "GROW & CONNECT", items: [{ name: "Planner", icon: CalendarDays }, { name: "Community", icon: Users }, { name: "Analytics", icon: TrendingUp }] }
];

const COLLECTIONS = ["tasks", "roadmap", "notes", "quizAttempts", "interviews", "projects", "applications", "courses", "resumes", "sessions", "goals", "lessonProgress", "practiceReviews", "diagnosticAttempts", "jobMatches"];
const LESSONS = [
  { title: "Python foundations", category: "Programming", time: "35 min", detail: "Variables, data types, control flow and functions.", skill: "Python" },
  { title: "SQL for analysis", category: "Data", time: "40 min", detail: "Filtering, joins, grouping and window functions.", skill: "SQL" },
  { title: "Statistics essentials", category: "Mathematics", time: "30 min", detail: "Distributions, sampling, confidence and hypothesis tests.", skill: "Statistics" },
  { title: "Exploratory data analysis", category: "Data", time: "45 min", detail: "Clean, explore and communicate patterns in datasets.", skill: "Data Analysis" },
  { title: "Machine learning workflow", category: "AI & ML", time: "50 min", detail: "Train/validation splits, baselines, metrics and error analysis.", skill: "Machine Learning" },
  { title: "Professional communication", category: "Communication", time: "20 min", detail: "Clear explanations, concise updates and active listening.", skill: "Communication" }
];
const QUIZ = [
  { q: "Which SQL clause filters groups after aggregation?", options: ["WHERE", "HAVING", "ORDER BY", "LIMIT"], answer: 1, explain: "HAVING filters grouped results after GROUP BY; WHERE filters rows before grouping." },
  { q: "Why do we keep a test set separate from training?", options: ["To increase training data", "To tune every model repeatedly", "To estimate performance on unseen data", "To remove missing values"], answer: 2, explain: "A held-out test set gives a less biased estimate of generalisation when it is not used during tuning." },
  { q: "What is the average-case time complexity of hash-table lookup?", options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 0, explain: "Hash tables provide expected constant-time lookup, while pathological collisions can make it linear." }
];
const DIAGNOSTIC = [
  { skill: "Programming", question: "What does len([2, 4, 6, 8]) return in Python?", options: ["2", "3", "4", "8"], answer: 2, reason: "The list contains four elements." },
  { skill: "SQL", question: "Which SQL clause filters rows before grouping?", options: ["HAVING", "WHERE", "ORDER BY", "SELECT"], answer: 1, reason: "WHERE filters rows before aggregation; HAVING filters grouped results." },
  { skill: "Statistics", question: "What is the median of 2, 4, 9, 10, 20?", options: ["4", "9", "10", "20"], answer: 1, reason: "The middle value of the ordered five observations is 9." },
  { skill: "Algorithms", question: "A single loop visits each of n elements once. What is its time complexity?", options: ["O(1)", "O(log n)", "O(n)", "O(n²)"], answer: 2, reason: "The number of iterations grows linearly with n." },
  { skill: "Communication", question: "Which answer is strongest in a behavioural interview?", options: ["A vague claim", "A long unrelated story", "A specific example with action and outcome", "A memorised slogan"], answer: 2, reason: "A clear, relevant example with your actions and outcome is easier to evaluate." }
];
const FLASHCARDS = [
  { front: "What does Big-O notation describe?", back: "How an algorithm's resource use grows as input size grows, usually time or space." },
  { front: "What is a SQL JOIN?", back: "A way to combine rows from tables using a related column or join condition." },
  { front: "What is overfitting?", back: "When a model learns training-specific patterns/noise and performs poorly on unseen data." },
  { front: "What is the purpose of a validation set?", back: "To compare models and tune hyperparameters without using the final test set." },
  { front: "What makes a useful project README?", back: "Problem, setup, usage, architecture, examples, limitations and your actual contribution." }
];
const INTERVIEW_QUESTIONS: Record<string, string[]> = {
  HR: ["Tell me about yourself and the direction you want your career to take.", "Describe a challenge you handled and what you learned.", "Why are you interested in this role?"],
  Technical: ["Explain a technical concept you recently learned as if I were a teammate.", "How would you debug a slow API endpoint?", "What trade-offs would you consider when choosing a database?"],
  Coding: ["Given an array of integers, explain how you would find the pair that sums to a target.", "How would you detect a cycle in a linked list?", "Explain the time and space complexity of your approach."],
  "Project defense": ["Walk me through a project you built, the problem and your contribution.", "What was the hardest bug or design decision?", "How would you improve the project for production?"],
  Behavioral: ["Tell me about a time you received difficult feedback.", "Describe how you prioritise when several deadlines conflict.", "Give an example of learning something unfamiliar quickly."]
};
const PROVIDERS = [
  { name: "freeCodeCamp", type: "Free learning", href: "https://www.freecodecamp.org/learn/" },
  { name: "Microsoft Learn", type: "Cloud and developer paths", href: "https://learn.microsoft.com/training/" },
  { name: "Google Cloud Skills Boost", type: "Cloud labs", href: "https://www.cloudskillsboost.google/" },
  { name: "AWS Skill Builder", type: "Cloud learning", href: "https://skillbuilder.aws/" },
  { name: "Coursera", type: "University and industry courses", href: "https://www.coursera.org/" },
  { name: "edX", type: "Academic courses", href: "https://www.edx.org/" },
  { name: "Kaggle Learn", type: "Data and ML micro-courses", href: "https://www.kaggle.com/learn" },
  { name: "Google for Developers", type: "Developer guides", href: "https://developers.google.com/learn" }
];
const JOB_PROVIDERS = [
  { name: "LinkedIn Jobs", href: "https://www.linkedin.com/jobs/" },
  { name: "Naukri", href: "https://www.naukri.com/" },
  { name: "Indeed India", href: "https://in.indeed.com/" },
  { name: "Adzuna India", href: "https://www.adzuna.in/" }
];
const STARTER_ROADMAP = [
  ["Foundations and learning setup", "Programming, Git, command line and learning habits", 1],
  ["Core technical skills", "Build confidence in the essential languages and tools", 2],
  ["Data and problem solving", "Practise SQL, statistics and analytical thinking", 3],
  ["Applied projects", "Build one guided project and document decisions", 4],
  ["Specialisation", "Study role-specific tools and complete a deeper project", 5],
  ["Interview and portfolio readiness", "Revise fundamentals and practise explaining your work", 6]
];

function friendlyError(error: unknown) {
  const code = (error as { code?: string })?.code || "";
  const messages: Record<string, string> = {
    "auth/email-already-in-use": "An account already exists for this email. Sign in instead.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/weak-password": "Use a stronger password with at least 6 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your internet connection."
  };
  return messages[code] || (error instanceof Error ? error.message : "Something went wrong. Please try again.");
}

function Button({ children, onClick, disabled = false, variant = "primary", type = "button" }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "secondary" | "plain" | "danger"; type?: "button" | "submit";
}) {
  const styles = {
    primary: "bg-brand text-white hover:bg-brand-dark shadow-sm shadow-indigo-100",
    secondary: "bg-indigo-50 text-indigo-700 hover:bg-indigo-100",
    plain: "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
    danger: "bg-rose-50 text-rose-600 hover:bg-rose-100"
  };
  return <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]}`}>{children}</button>;
}

function Field({ label, value, onChange, placeholder = "", type = "text", required = false }: {
  label: string; value: string | number; onChange: (value: string) => void; placeholder?: string; type?: string; required?: boolean;
}) {
  return <label className="block space-y-1.5"><span className="text-xs font-bold text-slate-600">{label}</span><input required={required} type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50"/></label>;
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="block space-y-1.5"><span className="text-xs font-bold text-slate-600">{label}</span><select value={value} onChange={e => onChange(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-indigo-300">{options.map(option => <option key={option}>{option}</option>)}</select></label>;
}

function SectionTitle({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle?: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><div className="eyebrow">{eyebrow}</div><h2 className="mt-1 font-[Manrope] text-2xl font-extrabold tracking-tight text-ink">{title}</h2>{subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">{subtitle}</p>}</div>{action}</div>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center"><div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-indigo-500 shadow-sm"><Sparkles size={20}/></div><div className="text-sm font-extrabold text-slate-700">{title}</div><p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-slate-500">{detail}</p></div>;
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setMessage("");
    try {
      const { auth } = requireFirebase();
      if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await saveProfile(credential.user.uid, { fullName: name.trim(), email: credential.user.email, onboardingCompleted: false });
        await sendEmailVerification(credential.user);
        setMessage("Account created. A verification email has been sent; you can continue with onboarding.");
        onAuthenticated();
      } else if (mode === "reset") {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage("Password reset email sent. Check your inbox.");
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthenticated();
      }
    } catch (error) { setMessage(friendlyError(error)); }
    finally { setBusy(false); }
  }

  async function google() {
    setBusy(true); setMessage("");
    try {
      const { auth } = requireFirebase();
      await signInWithPopup(auth, new GoogleAuthProvider());
      onAuthenticated();
    } catch (error) { setMessage(friendlyError(error)); }
    finally { setBusy(false); }
  }

  return <div className="flex min-h-screen bg-white">
    <div className="hidden w-[43%] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#233a9a] via-[#5269dc] to-[#8e85ef] p-12 text-white lg:flex">
      <div className="flex items-center gap-3"><div className="rounded-2xl bg-white/15 p-3"><GraduationCap size={25}/></div><div className="font-[Manrope] text-lg font-extrabold">AI Career Academy</div></div>
      <div className="relative"><div className="mb-5 inline-flex rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-extrabold tracking-widest">YOUR CAREER, YOUR PACE</div><h1 className="max-w-lg font-[Manrope] text-4xl font-extrabold leading-tight">Build skills. Practise with purpose. Move forward with confidence.</h1><p className="mt-5 max-w-md text-sm leading-7 text-indigo-100">A focused workspace for learning, projects, communication and interview readiness — guided by an AI mentor.</p><div className="mt-9 grid max-w-md grid-cols-2 gap-3">{["Personalised roadmap","Practice that builds proof","Interview preparation","Progress you can understand"].map(item => <div key={item} className="rounded-xl border border-white/15 bg-white/10 p-3 text-xs font-semibold"><Check size={14} className="mb-2 inline"/> {item}</div>)}</div></div>
      <div className="text-[10px] text-indigo-100">Learn with purpose. No shortcuts or job guarantees.</div>
      <div className="pointer-events-none absolute left-[28%] top-[10%] h-80 w-80 rounded-full border-[38px] border-white/5"/>
    </div>
    <div className="flex flex-1 items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3 lg:hidden"><span className="rounded-xl bg-brand p-2.5 text-white"><GraduationCap size={22}/></span><b className="font-[Manrope]">AI Career Academy</b></div>
        <div className="eyebrow">WELCOME TO YOUR WORKSPACE</div>
        <h2 className="mt-2 font-[Manrope] text-3xl font-extrabold">{mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Welcome back"}</h2>
        <p className="mt-2 text-sm text-muted">{mode === "signup" ? "Set up your learning space and choose the career you want to work towards." : mode === "reset" ? "We’ll send you a secure password reset link." : "Sign in to continue building your career skills."}</p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          {mode === "signup" && <Field label="Your name" value={name} onChange={setName} placeholder="Enter your name" required/>}
          <Field label="Email address" value={email} onChange={setEmail} placeholder="you@example.com" type="email" required/>
          {mode !== "reset" && <Field label="Password" value={password} onChange={setPassword} placeholder="At least 6 characters" type="password" required/>}
          {mode === "signin" && <div className="text-right"><button type="button" onClick={() => {setMode("reset");setMessage("");}} className="text-xs font-bold text-brand">Forgot password?</button></div>}
          <Button type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"} <ArrowRight size={14}/></Button>
        </form>
        {mode !== "reset" && <><div className="my-5 flex items-center gap-3 text-[10px] text-slate-400"><span className="h-px flex-1 bg-slate-200"/><span>OR CONTINUE WITH</span><span className="h-px flex-1 bg-slate-200"/></div><Button variant="plain" disabled={busy} onClick={google} ><span className="font-extrabold">G</span> Continue with Google</Button></>}
        {message && <p className="mt-4 rounded-xl bg-indigo-50 p-3 text-xs leading-5 text-indigo-700">{message}</p>}
        <p className="mt-7 text-center text-xs text-slate-500">{mode === "signup" ? "Already have an account?" : "New to AI Career Academy?"} <button onClick={() => {setMode(mode === "signup" ? "signin" : "signup");setMessage("");}} className="font-extrabold text-brand">{mode === "signup" ? "Sign in" : "Create account"}</button></p>
        {mode === "reset" && <button onClick={() => setMode("signin")} className="mt-3 w-full text-center text-xs font-bold text-brand">Back to sign in</button>}
      </div>
    </div>
  </div>;
}

function Onboarding({ user, onComplete }: { user: User; onComplete: (values: Record<string, unknown>) => Promise<void> }) {
  const [values, setValues] = useState({
    fullName: user.displayName || "",
    education: "Bachelor's degree",
    graduationYear: "2027",
    experience: "Student / Fresher",
    location: "India",
    language: "English",
    primaryCareer: "Data Scientist",
    dailyHours: "2",
    currentLevel: "Beginner",
    targetMonths: "6"
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof values, value: string) => setValues(old => ({ ...old, [key]: value }));
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await onComplete({ ...values, graduationYear: Number(values.graduationYear), dailyHours: Number(values.dailyHours), targetMonths: Number(values.targetMonths), onboardingCompleted: true, email: user.email || "", createdAt: Date.now() }); }
    catch (e) { setError(friendlyError(e)); }
    finally { setBusy(false); }
  }
  return <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10"><div className="w-full max-w-3xl rounded-3xl border border-slate-100 bg-white p-6 shadow-soft md:p-9"><div className="mb-6 flex items-center gap-3"><div className="rounded-xl bg-brand p-2.5 text-white"><GraduationCap size={22}/></div><div><div className="eyebrow">PERSONALISE YOUR ACADEMY</div><h1 className="font-[Manrope] text-2xl font-extrabold">Let’s build your career plan</h1></div></div><div className="mb-7 h-1.5 rounded-full bg-slate-100"><div className="h-full w-full rounded-full bg-brand"/></div><form onSubmit={submit} className="space-y-6"><div><h3 className="mb-3 font-extrabold">About you</h3><div className="grid gap-4 md:grid-cols-2"><Field label="Full name" value={values.fullName} onChange={v=>set("fullName",v)} required/><Field label="Location" value={values.location} onChange={v=>set("location",v)}/><SelectField label="Education" value={values.education} onChange={v=>set("education",v)} options={["High school","Diploma","Bachelor's degree","Master's degree","Other"]}/><Field label="Graduation year" type="number" value={values.graduationYear} onChange={v=>set("graduationYear",v)}/><SelectField label="Current status" value={values.experience} onChange={v=>set("experience",v)} options={["Student / Fresher","Working professional","Career switcher","Returning to work"]}/><SelectField label="Preferred language" value={values.language} onChange={v=>set("language",v)} options={["English","Hindi"]}/></div></div><div><h3 className="mb-3 font-extrabold">Your career direction</h3><div className="grid gap-4 md:grid-cols-2"><SelectField label="Primary career goal" value={values.primaryCareer} onChange={v=>set("primaryCareer",v)} options={CAREERS.map(c=>c.title)}/><SelectField label="Current skill level" value={values.currentLevel} onChange={v=>set("currentLevel",v)} options={["Beginner","Intermediate","Advanced"]}/><SelectField label="Daily learning time" value={values.dailyHours} onChange={v=>set("dailyHours",v)} options={["0.5","1","2","3","4","5"]}/><SelectField label="Target preparation window (months)" value={values.targetMonths} onChange={v=>set("targetMonths",v)} options={["3","6","9","12","18"]}/></div></div><div className="rounded-xl bg-indigo-50 p-4 text-xs leading-5 text-indigo-800"><ShieldCheck size={15} className="mr-1 inline"/> Your roadmap is a draft that you can adjust. Your completed evidence is preserved when you change career goals.</div>{error && <p className="text-xs text-rose-600">{error}</p>}<div className="flex justify-end"><Button type="submit" disabled={busy}>{busy ? "Creating your workspace..." : "Create my learning plan"} <ArrowRight size={14}/></Button></div></form></div></div>;
}

export default function AcademyApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [records, setRecords] = useState<Records>({});
  const [active, setActive] = useState<Section>("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [community, setCommunity] = useState<Record<string, unknown>[]>([]);
  const [communityText, setCommunityText] = useState("");
  const [newTask, setNewTask] = useState("");
  const [newNote, setNewNote] = useState("");
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [diagnosticAnswers, setDiagnosticAnswers] = useState<Record<number, number>>({});
  const [diagnosticSubmitted, setDiagnosticSubmitted] = useState(false);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardRevealed, setFlashcardRevealed] = useState(false);
  const [codeText, setCodeText] = useState("# Write your solution and ask the AI reviewer for feedback.\n");
  const [practiceFeedback, setPracticeFeedback] = useState("");
  const [communicationText, setCommunicationText] = useState("");
  const [speechText, setSpeechText] = useState("");
  const [interviewType, setInterviewType] = useState("HR");
  const [interviewQuestion, setInterviewQuestion] = useState(INTERVIEW_QUESTIONS.HR[0]);
  const [interviewAnswer, setInterviewAnswer] = useState("");
  const [interviewFeedback, setInterviewFeedback] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectUrl, setProjectUrl] = useState("");
  const [applicationCompany, setApplicationCompany] = useState("");
  const [applicationRole, setApplicationRole] = useState("");
  const [applicationStatus, setApplicationStatus] = useState("Saved");
  const [goalTitle, setGoalTitle] = useState("");
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [jobDescriptionText, setJobDescriptionText] = useState("");
  const [coverLetterDetails, setCoverLetterDetails] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [downloadBusy, setDownloadBusy] = useState(false);

  const loadWorkspace = useCallback(async (uid: string) => {
    const pairs = await Promise.all(COLLECTIONS.map(async name => [name, await listItems(uid, name)] as const));
    const next: Records = {};
    for (const [name, items] of pairs) next[name] = items as RecordItem[];
    setRecords(next);
    try { setCommunity(await listCommunityPosts() as Record<string, unknown>[]); } catch { setCommunity([]); }
  }, []);

  useEffect(() => {
    if (!auth) { setAuthReady(true); return; }
    const unsubscribe = onAuthStateChanged(auth, async current => {
      setUser(current); setAuthReady(false); setNotice("");
      if (!current) { setProfile(null); setRecords({}); setAdmin(false); setAuthReady(true); return; }
      try {
        const [savedProfile] = await Promise.all([getProfile(current.uid), loadWorkspace(current.uid)]);
        setProfile(savedProfile);
        const token = await current.getIdToken();
        const response = await fetch("/api/admin/verify", { headers: { Authorization: `Bearer ${token}` } });
        if (response.ok) { const body = await response.json(); setAdmin(Boolean(body.admin)); }
      } catch (error) { setNotice(friendlyError(error)); }
      finally { setAuthReady(true); }
    });
    return unsubscribe;
  }, [loadWorkspace]);

  useEffect(() => {
    if (!timerRunning) return;
    if (focusSeconds <= 0) { setTimerRunning(false); setNotice("Focus session complete. Take a short break and record what you accomplished."); return; }
    const id = window.setInterval(() => setFocusSeconds(value => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, focusSeconds]);

  const items = (name: string) => records[name] || [];
  const saveRecord = async (name: string, value: Record<string, unknown>) => {
    if (!user) throw new Error("Please sign in first.");
    const saved = await addItem(user.uid, name, value) as RecordItem;
    setRecords(old => ({ ...old, [name]: [saved, ...(old[name] || [])] }));
    return saved;
  };
  const updateRecord = async (name: string, id: string, value: Record<string, unknown>) => {
    if (!user) return;
    await patchItem(user.uid, name, id, value);
    setRecords(old => ({ ...old, [name]: (old[name] || []).map(record => record.id === id ? { ...record, ...value } : record) }));
  };
  const finishOnboarding = async (values: Record<string, unknown>) => {
    if (!user) return;
    await saveProfile(user.uid, values);
    setProfile(values);
    if (!items("roadmap").length) {
      const career = String(values.primaryCareer || "Data Scientist");
      for (const [title, detail, order] of STARTER_ROADMAP) await saveRecord("roadmap", { title, description: detail, position: order, career, status: "Not started" });
    }
    if (!items("tasks").length) {
      for (const title of ["Complete your first baseline skill assessment", "Study one core lesson for 25 minutes", "Write a short reflection about today's learning"]) await saveRecord("tasks", { title, category: "Getting started", status: "Open", dueDate: new Date().toISOString().slice(0, 10) });
    }
    setNotice("Your learning workspace is ready.");
  };

  const callAI = async (mode: string, prompt: string, context = "") => {
    if (!user) throw new Error("Sign in to use AI.");
    const token = await user.getIdToken();
    const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ mode, prompt, context }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "AI request failed.");
    return String(body.text || "");
  };

  const askMentor = async () => {
    if (!aiPrompt.trim()) return;
    setAiBusy(true); setAiAnswer("");
    try {
      const response = await callAI("career mentor", aiPrompt, `Career goal: ${String(profile?.primaryCareer || "not selected")}; level: ${String(profile?.currentLevel || "unknown")}; education: ${String(profile?.education || "unknown")}`);
      setAiAnswer(response);
      setAiPrompt("");
    } catch (error) { setAiAnswer(friendlyError(error)); }
    finally { setAiBusy(false); }
  };

  const signOutNow = async () => { if (auth) await signOut(auth); };
  const career = CAREERS.find(item => item.title === profile?.primaryCareer) || CAREERS[0];
  const taskList = items("tasks");
  const completedTasks = taskList.filter(item => item.status === "Done").length;
  const roadmapList = items("roadmap");
  const roadmapDone = roadmapList.filter(item => item.status === "Completed").length;
  const minutes = items("sessions").reduce((sum, item) => sum + Number(item.minutes || 0), 0);
  const initials = String(profile?.fullName || user?.displayName || user?.email || "Learner").split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase();

  if (!firebaseConfigured) return <div className="flex min-h-screen items-center justify-center bg-canvas p-5"><div className="card max-w-xl p-8"><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600"><Settings size={22}/></div><h1 className="font-[Manrope] text-2xl font-extrabold">Connect your Firebase project</h1><p className="mt-2 text-sm leading-6 text-muted">The application is ready for Firebase, but its public web configuration is missing. Add the six NEXT_PUBLIC_FIREBASE_* values from your Firebase Web App to .env.local and restart Next.js.</p><p className="mt-4 text-xs text-slate-500">See docs/firebase-setup.md for the step-by-step setup. Do not paste your service account key into browser variables.</p></div></div>;
  if (!authReady) return <div className="flex min-h-screen items-center justify-center bg-canvas"><div className="text-center"><div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-brand"/><p className="mt-3 text-xs font-semibold text-slate-500">Opening your learning workspace...</p></div></div>;
  if (!user) return <AuthScreen onAuthenticated={() => undefined}/>;
  if (!profile?.onboardingCompleted) return <Onboarding user={user} onComplete={finishOnboarding}/>;

  const moduleHeader = (eyebrow: string, title: string, subtitle: string) => <SectionTitle eyebrow={eyebrow} title={title} subtitle={subtitle}/>;
  const percent = roadmapList.length ? Math.round(roadmapDone / roadmapList.length * 100) : 0;

  const renderDashboard = () => <div>
    <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400"><CalendarDays size={14}/>{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase()}</div><h1 className="font-[Manrope] text-2xl font-extrabold tracking-tight md:text-[30px]">Good to see you, {String(profile.fullName || "learner").split(" ")[0]}. <span>👋</span></h1><p className="mt-2 text-sm text-muted">Make a little progress today. Your next step is already here.</p></div><Button onClick={() => setActive("AI Learning Studio")}><Sparkles size={15}/> Ask your AI mentor <ArrowRight size={14}/></Button></div>
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Learning sessions", value: String(items("sessions").length), note: "Sessions recorded", icon: BookOpen, tone: "bg-indigo-50 text-indigo-600" },
        { label: "Tasks completed", value: String(completedTasks), note: `${taskList.length} planned tasks`, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600" },
        { label: "Focus time", value: `${Math.floor(minutes / 60)}h ${minutes % 60}m`, note: "From saved sessions", icon: Clock3, tone: "bg-amber-50 text-amber-600" },
        { label: "Projects", value: String(items("projects").length), note: "Portfolio records", icon: Award, tone: "bg-sky-50 text-sky-600" }
      ].map(stat => <div key={stat.label} className="card p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{stat.label}</span><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}><stat.icon size={17}/></span></div><div className="mt-3 font-[Manrope] text-2xl font-extrabold">{stat.value}</div><div className="mt-1 text-[10px] font-semibold text-slate-400">{stat.note}</div></div>)}
    </div>
    <div className="mb-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#293f9e] via-[#4e63d8] to-[#8176e8] p-6 text-white shadow-soft md:p-7"><div className="absolute -right-8 -top-12 h-56 w-56 rounded-full border-[30px] border-white/5"/><div className="relative max-w-lg"><div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold"><Target size={13}/> YOUR PRIMARY CAREER GOAL</div><h2 className="font-[Manrope] text-2xl font-extrabold md:text-[27px]">{String(profile.primaryCareer)}</h2><p className="mt-2 max-w-md text-xs leading-6 text-indigo-100">{career.description} Your plan is a starting point — adapt it as your skills and interests change.</p><div className="mt-6 flex flex-wrap items-center gap-5"><div><div className="text-3xl font-extrabold">{percent}%</div><div className="mt-1 text-[10px] text-indigo-100">Roadmap completed</div></div><div className="h-10 w-px bg-white/20"/><div><div className="text-lg font-bold">{roadmapList.length} milestones</div><div className="mt-1 text-[10px] text-indigo-100">Saved to your account</div></div><button onClick={() => setActive("Learning roadmap")} className="ml-auto flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50">Open roadmap <ArrowRight size={14}/></button></div></div></div>
      <div className="card flex flex-col justify-between p-6"><div><div className="flex items-center justify-between"><div className="eyebrow">AI CAREER MENTOR</div><span className="rounded-lg bg-violet-50 p-2 text-violet-600"><Lightbulb size={17}/></span></div><h3 className="mt-4 font-[Manrope] text-lg font-extrabold">Build evidence, not just streaks.</h3><p className="mt-2 text-xs leading-6 text-muted">A strong portfolio combines clear problem statements, working solutions and honest explanations of your contribution. Choose one project and make the next improvement today.</p></div><Button variant="secondary" onClick={() => setActive("Projects & portfolio")}>Open project studio <ArrowRight size={13}/></Button></div>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
      <div className="card p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><div className="eyebrow">YOUR DAILY PLAN</div><h3 className="mt-1 font-[Manrope] text-lg font-extrabold">Next actions</h3></div><span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-[10px] font-bold text-indigo-600">{completedTasks}/{taskList.length} done</span></div>{taskList.length ? <div className="space-y-3">{taskList.slice(0, 5).map(task => <div key={task.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><button onClick={() => updateRecord("tasks", task.id, { status: task.status === "Done" ? "Open" : "Done" })} className={`flex h-8 w-8 items-center justify-center rounded-full border ${task.status === "Done" ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-200 text-slate-300"}`}><Check size={14}/></button><div className="min-w-0 flex-1"><div className={`text-xs font-bold ${task.status === "Done" ? "text-slate-400 line-through" : "text-slate-700"}`}>{String(task.title)}</div><div className="mt-1 text-[10px] text-slate-400">{String(task.category || "Personal plan")}</div></div></div>)}</div> : <EmptyState title="Your plan starts here" detail="Add a task in the planner or follow the first step of your roadmap."/>}<button onClick={() => setActive("Planner")} className="mt-5 text-xs font-bold text-brand">Open planner <ArrowRight size={14} className="ml-1 inline"/></button></div>
      <div className="card p-5 md:p-6"><div className="eyebrow">CAREER SKILLS</div><h3 className="mt-1 font-[Manrope] text-lg font-extrabold">Skills to build</h3><div className="mt-4 flex flex-wrap gap-2">{career.skills.map(skill => <span key={skill} className="rounded-full bg-indigo-50 px-3 py-2 text-[11px] font-bold text-indigo-700">{skill}</span>)}</div><p className="mt-5 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">Skill readiness is not inferred from dashboard activity. Complete assessments and save practical evidence before treating a skill as demonstrated.</p></div>
    </div>
  </div>;

  const renderCareer = () => <div>{moduleHeader("CAREER EXPLORER", "Choose a direction with clarity", "Explore role expectations and update your primary goal without losing completed learning evidence.")}<div className="mb-5 rounded-2xl bg-indigo-50 p-4 text-xs text-indigo-800"><b>Current goal:</b> {String(profile.primaryCareer)}. Select another role to update the focus of your next roadmap.</div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{CAREERS.map(item => <div key={item.title} className="card p-5"><div className="mb-3 flex items-center justify-between"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">{item.category}</span>{item.title === profile.primaryCareer && <span className="text-[10px] font-bold text-emerald-600">CURRENT GOAL</span>}</div><h3 className="font-[Manrope] text-base font-extrabold">{item.title}</h3><p className="mt-2 min-h-12 text-xs leading-5 text-muted">{item.description}</p><div className="mt-3 flex flex-wrap gap-1.5">{item.skills.map(skill => <span key={skill} className="rounded-md bg-indigo-50 px-2 py-1 text-[9px] font-semibold text-indigo-700">{skill}</span>)}</div><div className="mt-4 flex items-center justify-between"><span className="text-[10px] text-slate-400">{item.level}</span><Button variant={item.title === profile.primaryCareer ? "plain" : "secondary"} disabled={item.title === profile.primaryCareer} onClick={async () => { const next = { ...profile, primaryCareer: item.title }; await saveProfile(user!.uid, next); setProfile(next); setNotice(`Career goal changed to ${item.title}. Existing records have been preserved.`); }}>{item.title === profile.primaryCareer ? "Selected" : "Set as goal"}</Button></div></div>)}</div></div>;

  const renderRoadmap = () => <div>{moduleHeader("PERSONALISED PLAN", "Your learning roadmap", "Work through milestones in sequence, adjust the plan and keep a record of what you have completed.")}<div className="card mb-5 p-5"><div className="flex items-center justify-between"><div><div className="text-sm font-extrabold">Progress for {String(profile.primaryCareer)}</div><p className="mt-1 text-xs text-muted">{roadmapDone} of {roadmapList.length} milestones completed</p></div><div className="font-[Manrope] text-2xl font-extrabold text-brand">{percent}%</div></div><div className="progress-track mt-4"><div className="progress-fill" style={{ width: `${percent}%` }}/></div></div>{roadmapList.length ? <div className="space-y-3">{[...roadmapList].sort((a,b)=>Number(a.position||0)-Number(b.position||0)).map((step,index) => <div key={step.id} className="card flex items-start gap-4 p-5"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.status === "Completed" ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"}`}>{step.status === "Completed" ? <CheckCircle2 size={18}/> : <span className="text-sm font-extrabold">{index+1}</span>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-extrabold">{String(step.title)}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-500">{String(step.status || "Not started")}</span></div><p className="mt-1 text-xs leading-5 text-muted">{String(step.description || "")}</p><p className="mt-2 text-[10px] text-slate-400">Career focus: {String(step.career || profile.primaryCareer)}</p></div><Button variant={step.status === "Completed" ? "plain" : "secondary"} onClick={() => updateRecord("roadmap", step.id, { status: step.status === "Completed" ? "In progress" : "Completed" })}>{step.status === "Completed" ? "Reopen" : "Mark complete"}</Button></div>)}</div> : <EmptyState title="No roadmap milestones yet" detail="Complete onboarding or add a career goal to begin your plan."/>}</div>;

  const renderLearning = () => <div>{moduleHeader("LEARNING STUDIO", "Learn, practise and reflect", "Use the learning loop: understand a concept, see an example, practise, then check what you can explain.")}<div className="mb-5 grid gap-4 md:grid-cols-2"><div className="card p-5"><div className="mb-2 flex items-center gap-2 text-xs font-extrabold text-indigo-700"><Sparkles size={15}/> ASK THE AI TUTOR</div><textarea value={aiPrompt} onChange={e=>setAiPrompt(e.target.value)} placeholder="What concept should we work through? Ask for a beginner explanation, worked example or revision quiz..." rows={3} className="w-full resize-none rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-300"/><div className="mt-3 flex justify-end"><Button disabled={aiBusy || !aiPrompt.trim()} onClick={askMentor}>{aiBusy ? "Thinking..." : "Ask AI tutor"} <Send size={13}/></Button></div>{aiAnswer && <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-700">{aiAnswer}</div>}</div><div className="card p-5"><div className="mb-2 text-xs font-extrabold text-slate-700">LEARNING NOTES</div><textarea value={newNote} onChange={e=>setNewNote(e.target.value)} rows={3} placeholder="Capture a key idea, example or question..." className="w-full resize-none rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-300"/><div className="mt-3 flex justify-end"><Button disabled={!newNote.trim()} onClick={async()=>{await saveRecord("notes",{title:newNote.trim().slice(0,70),body:newNote.trim(),topic:"Personal note"});setNewNote("");setNotice("Note saved.");}}><Plus size={14}/> Save note</Button></div></div></div><h3 className="mb-3 font-[Manrope] text-lg font-extrabold">Curated learning tracks</h3><div className="grid gap-3 md:grid-cols-2">{LESSONS.map((lesson,index)=>{const done=items("lessonProgress").some(item=>item.title===lesson.title);return <div className="card flex gap-3 p-4" key={lesson.title}><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><BookOpen size={18}/></div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><span className="text-[9px] font-extrabold uppercase tracking-wider text-indigo-600">{lesson.category}</span><span className="text-[10px] text-slate-400">{lesson.time}</span></div><h4 className="mt-1 text-sm font-extrabold">{lesson.title}</h4><p className="mt-1 text-xs leading-5 text-muted">{lesson.detail}</p><button disabled={done} onClick={async()=>{await saveRecord("lessonProgress",{title:lesson.title,skill:lesson.skill,status:"Completed"});await saveRecord("sessions",{title:lesson.title,minutes:parseInt(lesson.time,10)||25,type:"lesson"});setNotice("Lesson recorded as completed.");}} className="mt-3 text-[10px] font-extrabold text-brand disabled:text-emerald-600">{done ? "Completed ✓" : "Mark lesson complete →"}</button></div></div>})}</div><div className="card mt-6 p-5"><div className="mb-4 flex items-center justify-between"><div><div className="eyebrow">KNOWLEDGE CHECK</div><h3 className="mt-1 font-[Manrope] text-lg font-extrabold">Quick revision quiz</h3></div><span className="text-[10px] font-bold text-slate-400">{Object.keys(quizAnswers).length}/{QUIZ.length} answered</span></div><div className="space-y-5">{QUIZ.map((question,index)=><div key={question.q}><p className="text-sm font-bold">{index+1}. {question.q}</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{question.options.map((option,choice)=><button key={option} onClick={()=>{setQuizAnswers(old=>({...old,[index]:choice}));setQuizSubmitted(false);}} className={`rounded-xl border px-3 py-2.5 text-left text-xs transition ${quizAnswers[index]===choice ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-slate-100 hover:bg-slate-50"}`}>{option}</button>)}</div>{quizSubmitted && <p className={`mt-2 text-xs leading-5 ${quizAnswers[index]===question.answer ? "text-emerald-700" : "text-rose-600"}`}>{quizAnswers[index]===question.answer ? "Correct. " : "Not quite. "}{question.explain}</p>}</div>)}</div><div className="mt-5 flex flex-wrap items-center justify-between gap-3"><Button variant="plain" onClick={()=>{setQuizAnswers({});setQuizSubmitted(false);}}>Reset quiz</Button><Button disabled={Object.keys(quizAnswers).length!==QUIZ.length} onClick={async()=>{setQuizSubmitted(true);const score=QUIZ.filter((q,i)=>quizAnswers[i]===q.answer).length;await saveRecord("quizAttempts",{title:"Quick revision quiz",score,total:QUIZ.length,percent:Math.round(score/QUIZ.length*100)});}}>Check answers & save result</Button></div></div><div className="card mt-5 p-5"><div className="flex items-center justify-between"><div><div className="eyebrow">ACTIVE RECALL</div><h3 className="mt-1 font-[Manrope] text-lg font-extrabold">Flashcards</h3></div><span className="text-[10px] text-slate-400">{flashcardIndex+1}/{FLASHCARDS.length}</span></div><button onClick={()=>setFlashcardRevealed(!flashcardRevealed)} className="mt-4 flex min-h-32 w-full items-center justify-center rounded-2xl bg-indigo-50 p-5 text-center text-sm font-bold text-indigo-900">{flashcardRevealed?FLASHCARDS[flashcardIndex].back:FLASHCARDS[flashcardIndex].front}</button><div className="mt-3 flex justify-between"><Button variant="plain" onClick={()=>{setFlashcardIndex(i=>(i+FLASHCARDS.length-1)%FLASHCARDS.length);setFlashcardRevealed(false);}}>Previous</Button><Button onClick={()=>{setFlashcardIndex(i=>(i+1)%FLASHCARDS.length);setFlashcardRevealed(false);}}>Next card <ArrowRight size={13}/></Button></div></div><div className="mt-5 card p-5"><h3 className="font-extrabold">Your saved notes</h3>{items("notes").length ? <div className="mt-3 space-y-2">{items("notes").slice(0,8).map(note=><div key={note.id} className="rounded-xl bg-slate-50 p-3"><b className="text-xs">{String(note.title)}</b><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-500">{String(note.body)}</p></div>)}</div> : <p className="mt-2 text-xs text-slate-500">Your notes will appear here.</p>}</div></div>;

  const renderAssessment = () => <div>{moduleHeader("BASELINE & SKILL CHECKS", "Diagnostic assessment", "Take this short baseline check to identify starting points. It is an orientation tool, not a certified test or hiring score.")}<div className="card p-5"><div className="mb-4 flex items-center justify-between"><div><div className="text-sm font-extrabold">Foundational skills diagnostic</div><p className="mt-1 text-xs text-muted">Five questions · one best answer each</p></div><span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-[10px] font-bold text-indigo-700">{Object.keys(diagnosticAnswers).length}/{DIAGNOSTIC.length} answered</span></div><div className="space-y-5">{DIAGNOSTIC.map((q,index)=><div key={q.skill}><div className="mb-1 text-[9px] font-extrabold uppercase tracking-widest text-indigo-600">{q.skill}</div><p className="text-sm font-bold">{index+1}. {q.question}</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{q.options.map((option,choice)=><button key={option} onClick={()=>{setDiagnosticAnswers(old=>({...old,[index]:choice}));setDiagnosticSubmitted(false);}} className={`rounded-xl border p-3 text-left text-xs ${diagnosticAnswers[index]===choice?"border-indigo-300 bg-indigo-50 text-indigo-800":"border-slate-100 hover:bg-slate-50"}`}>{option}</button>)}</div>{diagnosticSubmitted&&<p className={`mt-2 text-xs leading-5 ${diagnosticAnswers[index]===q.answer?"text-emerald-700":"text-rose-600"}`}>{diagnosticAnswers[index]===q.answer?"Correct. ":"Review this concept. "}{q.reason}</p>}</div>)}</div><div className="mt-6 flex flex-wrap justify-between gap-2"><Button variant="plain" onClick={()=>{setDiagnosticAnswers({});setDiagnosticSubmitted(false);}}>Reset diagnostic</Button><Button disabled={Object.keys(diagnosticAnswers).length!==DIAGNOSTIC.length} onClick={async()=>{const score=DIAGNOSTIC.filter((q,index)=>diagnosticAnswers[index]===q.answer).length;setDiagnosticSubmitted(true);await saveRecord("diagnosticAttempts",{title:"Foundational skills diagnostic",score,total:DIAGNOSTIC.length,percent:Math.round(score/DIAGNOSTIC.length*100),answers:diagnosticAnswers,skills:DIAGNOSTIC.map(q=>q.skill)});}}>Submit & save baseline</Button></div></div><div className="card mt-5 p-5"><h3 className="font-extrabold">Previous diagnostics</h3>{items("diagnosticAttempts").length?items("diagnosticAttempts").map(attempt=><div key={attempt.id} className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><b className="text-xs">{String(attempt.title)}</b><p className="mt-1 text-[10px] text-slate-400">{String(attempt.score)}/{String(attempt.total)} correct</p></div><span className="font-[Manrope] font-extrabold text-brand">{String(attempt.percent)}%</span></div>):<p className="mt-2 text-xs text-slate-500">Your saved diagnostic results will appear here.</p>}</div></div>;

  const renderPractice = () => <div>{moduleHeader("VIRTUAL PRACTICE ROOMS", "Practise by doing", "Choose a prompt, write your approach and get structured feedback. This workspace reviews code but does not execute untrusted code.")}<div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]"><div className="card p-5"><div className="flex items-center justify-between"><div className="eyebrow">CODING PRACTICE</div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-700">Review only · no execution</span></div><h3 className="mt-2 font-[Manrope] text-lg font-extrabold">Two Sum — explain your approach</h3><p className="mt-2 text-xs leading-6 text-muted">Given an integer array and a target, return the indices of two distinct elements whose sum equals the target. Explain your data structure choice and complexity.</p><textarea value={codeText} onChange={e=>setCodeText(e.target.value)} rows={12} className="mt-4 w-full rounded-xl border border-slate-200 bg-[#f9faff] p-4 font-mono text-xs leading-6 outline-none focus:border-indigo-300"/><div className="mt-3 flex justify-end"><Button disabled={aiBusy || codeText.trim().length<10} onClick={async()=>{setAiBusy(true);setPracticeFeedback("");try{const answer=await callAI("coding coach",`Review this solution for the Two Sum problem. Assess correctness, complexity, edge cases, clarity and tests. Do not claim you executed it.\n\n${codeText}`);setPracticeFeedback(answer);await saveRecord("practiceReviews",{title:"Two Sum code review",feedback:answer,language:"Python"});}catch(e){setPracticeFeedback(friendlyError(e));}finally{setAiBusy(false);}}}>{aiBusy ? "Reviewing..." : "Review my solution"} <Sparkles size={14}/></Button></div>{practiceFeedback && <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">{practiceFeedback}</div>}</div><div className="space-y-4"><div className="card p-5"><div className="eyebrow">PRACTICE TRACKS</div><div className="mt-3 space-y-3">{[{name:"Python problem solving",icon:Code2,desc:"Functions, arrays, dictionaries and complexity."},{name:"SQL challenges",icon:Activity,desc:"Joins, grouping, CTEs and window functions."},{name:"Data & ML lab",icon:TrendingUp,desc:"Explore metrics, feature design and model evaluation."},{name:"Aptitude practice",icon:Zap,desc:"Quantitative, reasoning and verbal questions."}].map(track=><div key={track.name} className="flex gap-3 rounded-xl bg-slate-50 p-3"><track.icon size={17} className="mt-0.5 text-indigo-600"/><div><div className="text-xs font-bold">{track.name}</div><p className="mt-1 text-[10px] text-slate-500">{track.desc}</p></div></div>)}</div></div><div className="card p-5"><div className="eyebrow">RECENT PRACTICE REVIEWS</div>{items("practiceReviews").length ? items("practiceReviews").slice(0,4).map(review=><div key={review.id} className="mt-3 border-b border-slate-100 pb-2 last:border-0"><div className="text-xs font-bold">{String(review.title)}</div><p className="mt-1 line-clamp-2 text-[10px] text-slate-500">{String(review.feedback)}</p></div>) : <p className="mt-2 text-xs text-slate-500">Your completed reviews appear here.</p>}</div></div></div></div>;

  const renderCommunication = () => <div>{moduleHeader("COMMUNICATION ACADEMY", "Speak clearly and confidently", "Practise fluency, structure and professional communication. Feedback prioritises clarity and intelligibility, not accent imitation.")}<div className="grid gap-5 lg:grid-cols-2"><div className="card p-5"><div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-indigo-700"><Mic2 size={16}/> SPEAKING PROMPT</div><div className="rounded-xl bg-indigo-50 p-4"><div className="text-[10px] font-extrabold text-indigo-600">TODAY'S SCENARIO</div><p className="mt-2 text-sm font-bold text-slate-700">Introduce yourself in a professional setting. Include your current learning goal, one project and what kind of opportunity you are seeking.</p></div><label className="mt-4 block text-xs font-bold text-slate-600">Speech transcript / practice answer</label><textarea value={communicationText} onChange={e=>setCommunicationText(e.target.value)} rows={7} placeholder="Type your response or use speech-to-text..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs leading-6 outline-none focus:border-indigo-300"/><div className="mt-3 flex flex-wrap justify-between gap-2"><Button variant="plain" onClick={()=>{const browser=window as unknown as {SpeechRecognition?:new()=>{lang:string;start:()=>void;onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}> >})=>void)|null;onerror:(()=>void)|null};webkitSpeechRecognition?:new()=>{lang:string;start:()=>void;onresult:((event:{results:ArrayLike<ArrayLike<{transcript:string}> >})=>void)|null;onerror:(()=>void)|null}};const Recognition=browser.SpeechRecognition||browser.webkitSpeechRecognition;if(!Recognition){setNotice("Speech recognition is not supported in this browser. Type your practice answer instead.");return;}const recognition=new Recognition();recognition.lang=String(profile.language)==="Hindi"?"hi-IN":"en-IN";recognition.onresult=event=>setCommunicationText(old=>old+" "+event.results[0][0].transcript);recognition.onerror=()=>setNotice("Speech recognition could not start. Check microphone permission.");recognition.start();}}><Mic size={14}/> Start speech-to-text</Button><Button disabled={aiBusy||!communicationText.trim()} onClick={async()=>{setAiBusy(true);setAiAnswer("");try{const result=await callAI("communication coach",`Give constructive feedback on this self-introduction. Assess structure, clarity, grammar, concision and professional tone. Give a polished example without inventing facts.\n\n${communicationText}`,`Preferred language: ${String(profile.language||"English")}`);setAiAnswer(result);await saveRecord("sessions",{title:"Communication practice",minutes:5,type:"communication"});}catch(e){setAiAnswer(friendlyError(e));}finally{setAiBusy(false);}}}>{aiBusy?"Evaluating...":"Evaluate my response"} <Sparkles size={14}/></Button></div></div><div className="card p-5"><div className="eyebrow">PRACTICE SCENARIOS</div><div className="mt-3 space-y-3">{["Daily 5-minute conversation","HR interview introduction","Explain a technical project","Participate in a group discussion","Give a project status update","Write a professional email","Present an idea to a team"].map((scenario,index)=><button key={scenario} onClick={()=>setCommunicationText(`Scenario: ${scenario}\n\nMy response: `)} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left hover:bg-slate-50"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><Mic2 size={15}/></span><span className="flex-1 text-xs font-bold">{scenario}</span><ArrowRight size={14} className="text-slate-400"/></button>)}</div>{aiAnswer && <div className="mt-5 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">{aiAnswer}</div>}</div></div></div>;

  const renderInterview = () => <div>{moduleHeader("INTERVIEW ACADEMY", "Prepare for the real conversation", "Practise different interview rounds, write your answer and receive a rubric-based review.")}<div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><div className="card p-5"><div className="eyebrow">CHOOSE A ROUND</div><div className="mt-3 space-y-2">{Object.keys(INTERVIEW_QUESTIONS).map(type=><button key={type} onClick={()=>{setInterviewType(type);setInterviewQuestion(INTERVIEW_QUESTIONS[type][0]);setInterviewAnswer("");setInterviewFeedback("");}} className={`w-full rounded-xl border p-3 text-left text-xs font-bold ${interviewType===type?"border-indigo-200 bg-indigo-50 text-indigo-700":"border-slate-100 hover:bg-slate-50"}`}>{type} round</button>)}</div><div className="mt-5 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500">Evaluation focus: relevance, structure, technical reasoning, evidence, clarity and reflection. Practice feedback is coaching, not a hiring decision.</div></div><div className="card p-5"><div className="eyebrow">{interviewType.toUpperCase()} PRACTICE</div><h3 className="mt-2 font-[Manrope] text-lg font-extrabold">Interview question</h3><p className="mt-3 rounded-xl bg-indigo-50 p-4 text-sm font-semibold leading-6 text-indigo-900">{interviewQuestion}</p><div className="mt-3 flex flex-wrap gap-2">{INTERVIEW_QUESTIONS[interviewType].map((q,index)=><button key={q} onClick={()=>{setInterviewQuestion(q);setInterviewFeedback("");}} className="rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-600">Question {index+1}</button>)}</div><label className="mt-5 block text-xs font-bold text-slate-600">Your answer</label><textarea value={interviewAnswer} onChange={e=>setInterviewAnswer(e.target.value)} rows={8} placeholder="Structure your response. Use specific examples and be honest about your contribution..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs leading-6 outline-none focus:border-indigo-300"/><div className="mt-3 flex justify-end"><Button disabled={aiBusy||!interviewAnswer.trim()} onClick={async()=>{setAiBusy(true);setInterviewFeedback("");try{const feedback=await callAI("interview evaluator",`Evaluate this ${interviewType} interview answer. Return: strengths, gaps, a score from 1-5 with rationale, follow-up question, and a stronger answer structure. Do not add facts not provided.\nQuestion: ${interviewQuestion}\nAnswer: ${interviewAnswer}`);setInterviewFeedback(feedback);await saveRecord("interviews",{type:interviewType,question:interviewQuestion,answer:interviewAnswer,feedback});}catch(e){setInterviewFeedback(friendlyError(e));}finally{setAiBusy(false);}}}>{aiBusy?"Evaluating...":"Submit for AI feedback"} <ArrowRight size={14}/></Button></div>{interviewFeedback && <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">{interviewFeedback}</div>}</div></div><div className="card mt-5 p-5"><h3 className="font-extrabold">Practice history</h3>{items("interviews").length ? <div className="mt-3 space-y-2">{items("interviews").slice(0,5).map(record=><div key={record.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><b className="text-xs">{String(record.type)} interview</b><p className="mt-1 text-[10px] text-slate-500">{String(record.question)}</p></div><span className="text-[10px] font-bold text-emerald-600">Reviewed</span></div>)}</div> : <p className="mt-2 text-xs text-slate-500">Your interview practice history will appear here.</p>}</div></div>;

  const renderProjects = () => <div>{moduleHeader("PROJECT STUDIO", "Turn your skills into proof", "Document real projects, your contribution, technologies and links. Be specific and truthful about what you built.")}<div className="card mb-5 p-5"><h3 className="font-extrabold">Add a project</h3><div className="mt-4 grid gap-3 md:grid-cols-2"><Field label="Project title" value={projectTitle} onChange={setProjectTitle} placeholder="e.g. Customer churn analysis"/><Field label="Repository or demo URL" value={projectUrl} onChange={setProjectUrl} placeholder="https://github.com/..."/><div className="md:col-span-2"><label className="block text-xs font-bold text-slate-600">Problem, approach and your contribution</label><textarea value={projectDescription} onChange={e=>setProjectDescription(e.target.value)} rows={3} className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-300" placeholder="What problem did you solve? What did you personally build? What did you learn?"/></div></div><div className="mt-3 flex justify-end"><Button disabled={!projectTitle.trim()} onClick={async()=>{await saveRecord("projects",{title:projectTitle.trim(),description:projectDescription,url:projectUrl,status:"In progress"});setProjectTitle("");setProjectDescription("");setProjectUrl("");setNotice("Project saved to your portfolio.");}}><Plus size={14}/> Save project</Button></div></div><div className="grid gap-4 md:grid-cols-2">{items("projects").map(project=><div className="card p-5" key={project.id}><div className="flex items-start justify-between"><div className="rounded-xl bg-sky-50 p-2.5 text-sky-600"><BriefcaseBusiness size={18}/></div><select value={String(project.status||"In progress")} onChange={e=>updateRecord("projects",project.id,{status:e.target.value})} className="rounded-lg border border-slate-200 p-2 text-[10px]"><option>In progress</option><option>Completed</option><option>On hold</option></select></div><h3 className="mt-3 font-extrabold">{String(project.title)}</h3><p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-muted">{String(project.description||"No description yet.")}</p>{project.url && <a href={String(project.url)} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-brand">Open project link ↗</a>}</div>)}</div>{!items("projects").length && <EmptyState title="Your portfolio is waiting" detail="Add a project with an honest description of your role, implementation and learnings."/>}</div>;

  const renderResume = () => <div>{moduleHeader("CAREER TOOLKIT", "Resume workspace", "Keep your original document private. Ask for suggestions, review every change and never add experience or skills you cannot substantiate.")}<div className="grid gap-5 lg:grid-cols-2"><div className="card p-5"><div className="mb-3 flex items-center gap-2 text-xs font-extrabold"><Upload size={15} className="text-brand"/> PRIVATE DOCUMENT UPLOAD</div><input type="file" accept=".pdf,.doc,.docx,.txt,image/*" onChange={e=>setResumeFile(e.target.files?.[0]||null)} className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs"/><p className="mt-2 text-[10px] text-slate-400">Maximum 15 MB. Files are stored under your private Firebase Storage path.</p><Button disabled={!resumeFile||busy} onClick={async()=>{if(!user||!resumeFile)return;setBusy(true);try{const path=`users/${user.uid}/resumes/${Date.now()}-${resumeFile.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;await uploadBytes(storageRef(requireFirebase().storage,path),resumeFile,{contentType:resumeFile.type||"application/octet-stream"});await saveRecord("resumes",{fileName:resumeFile.name,storagePath:path,size:resumeFile.size,uploadedAt:Date.now()});setResumeFile(null);setNotice("Resume uploaded securely.");}catch(e){setNotice(friendlyError(e));}finally{setBusy(false);}}}><Upload size={14}/> {busy?"Uploading...":"Upload resume"}</Button><div className="mt-5 border-t border-slate-100 pt-4"><label className="text-xs font-bold">Paste resume text for AI review</label><textarea value={resumeText} onChange={e=>setResumeText(e.target.value)} rows={6} placeholder="Paste the text from your resume. Remove personal contact details if they are not needed for review." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs leading-5 outline-none focus:border-indigo-300"/><Button disabled={aiBusy||resumeText.trim().length<40} onClick={async()=>{setAiBusy(true);setAiAnswer("");try{const response=await callAI("resume reviewer",`Review the resume text for clarity, role relevance, impact, project quality, ATS readability and missing evidence. Separate observations from recommendations. Never invent results or credentials.\n\n${resumeText}`,`Target career: ${String(profile.primaryCareer)}`);setAiAnswer(response);await saveRecord("resumes",{fileName:"Pasted resume text review",analysis:response,targetCareer:String(profile.primaryCareer)});}catch(e){setAiAnswer(friendlyError(e));}finally{setAiBusy(false);}}}> {aiBusy?"Reviewing...":"Analyse resume"} <Sparkles size={14}/></Button></div>{aiAnswer && <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">{aiAnswer}</div>}<div className="mt-5 border-t border-slate-100 pt-4"><div className="eyebrow">JOB DESCRIPTION MATCHER</div><textarea value={jobDescriptionText} onChange={e=>setJobDescriptionText(e.target.value)} rows={4} placeholder="Paste the target job description..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-300"/><Button disabled={aiBusy||jobDescriptionText.trim().length<40||resumeText.trim().length<40} onClick={async()=>{setAiBusy(true);try{const result=await callAI("job description matcher",`Compare this resume to the job description. Return aligned skills, missing requirements, evidence gaps, truthful tailoring suggestions and questions for the learner. Never invent experience.\nRESUME:\n${resumeText}\nJOB DESCRIPTION:\n${jobDescriptionText}`);setAiAnswer(result);await saveRecord("jobMatches",{targetCareer:String(profile.primaryCareer),analysis:result});}catch(e){setAiAnswer(friendlyError(e));}finally{setAiBusy(false);}}}>Match resume to job <Sparkles size={13}/></Button></div><div className="mt-5 border-t border-slate-100 pt-4"><div className="eyebrow">COVER LETTER DRAFT</div><textarea value={coverLetterDetails} onChange={e=>setCoverLetterDetails(e.target.value)} rows={3} placeholder="Add the company, role and genuine reasons you are interested..." className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-300"/><Button disabled={aiBusy||!coverLetterDetails.trim()||!resumeText.trim()} onClick={async()=>{setAiBusy(true);try{const result=await callAI("cover letter coach",`Draft a concise tailored cover letter using only the facts provided. Mark any missing facts with [ADD DETAIL]; do not fabricate claims. Resume facts:\n${resumeText}\nRole details:\n${coverLetterDetails}`);setAiAnswer(result);}catch(e){setAiAnswer(friendlyError(e));}finally{setAiBusy(false);}}}>Draft cover letter <Sparkles size={13}/></Button></div></div><div className="card p-5"><div className="eyebrow">YOUR PRIVATE RESUME FILES</div>{items("resumes").filter(item=>Boolean(item.storagePath)).length ? <div className="mt-3 space-y-3">{items("resumes").filter(item=>Boolean(item.storagePath)).map(file=><div key={file.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><span className="rounded-lg bg-rose-50 p-2 text-rose-600"><FileText size={17}/></span><div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">{String(file.fileName)}</div><div className="text-[10px] text-slate-400">{Math.round(Number(file.size||0)/1024)} KB</div></div><Button variant="plain" disabled={downloadBusy} onClick={async()=>{setDownloadBusy(true);try{const blob=await getBlob(storageRef(requireFirebase().storage,String(file.storagePath)));const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=String(file.fileName);a.click();URL.revokeObjectURL(url);}catch(e){setNotice(friendlyError(e));}finally{setDownloadBusy(false);}}}>Download</Button><button onClick={async()=>{try{await deleteObject(storageRef(requireFirebase().storage,String(file.storagePath)));await updateRecord("resumes",file.id,{storagePath:"",deleted:true});setNotice("Stored file deleted.");}catch(e){setNotice(friendlyError(e));}}} className="text-rose-500"><X size={15}/></button></div>)}</div> : <EmptyState title="No documents uploaded" detail="Your private resume files will appear here after upload."/>}<div className="mt-5 rounded-xl bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">AI analysis currently uses the text you paste into the review box. Uploaded PDF/DOCX files are stored securely but are not automatically parsed in this MVP.</div></div></div></div>;

  const renderJobs = () => <div>{moduleHeader("OPPORTUNITY HUB", "Find opportunities and stay organised", "Search established job platforms, then track each application here. External links are provider searches, not an integrated live feed.")}<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{JOB_PROVIDERS.map(provider=><a key={provider.name} href={provider.href} target="_blank" rel="noreferrer" className="card flex items-center gap-3 p-4 hover:border-indigo-200"><span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600"><BriefcaseBusiness size={17}/></span><span className="flex-1 text-xs font-extrabold">{provider.name}</span><ArrowRight size={14} className="text-slate-400"/></a>)}</div><div className="card my-5 p-5"><h3 className="font-extrabold">Track an application</h3><div className="mt-3 grid gap-3 md:grid-cols-3"><Field label="Company" value={applicationCompany} onChange={setApplicationCompany} placeholder="Company name"/><Field label="Role" value={applicationRole} onChange={setApplicationRole} placeholder="Job title"/><SelectField label="Status" value={applicationStatus} onChange={setApplicationStatus} options={["Saved","Applied","Assessment","Interview","Offer","Rejected","Withdrawn"]}/></div><div className="mt-3 flex justify-end"><Button disabled={!applicationCompany.trim()||!applicationRole.trim()} onClick={async()=>{await saveRecord("applications",{company:applicationCompany,role:applicationRole,status:applicationStatus,appliedAt:Date.now()});setApplicationCompany("");setApplicationRole("");setNotice("Application added to your tracker.");}}><Plus size={14}/> Add application</Button></div></div><div className="card p-5"><div className="flex items-center justify-between"><h3 className="font-extrabold">Application tracker</h3><span className="text-[10px] text-slate-400">{items("applications").length} records</span></div>{items("applications").length ? <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-[10px] text-slate-400"><tr><th className="py-2">COMPANY</th><th>ROLE</th><th>STATUS</th><th>UPDATE</th></tr></thead><tbody>{items("applications").map(item=><tr key={item.id} className="border-t border-slate-100"><td className="py-3 font-bold">{String(item.company)}</td><td>{String(item.role)}</td><td>{String(item.status)}</td><td><select value={String(item.status)} onChange={e=>updateRecord("applications",item.id,{status:e.target.value})} className="rounded-lg border border-slate-200 p-1.5 text-[10px]"><option>Saved</option><option>Applied</option><option>Assessment</option><option>Interview</option><option>Offer</option><option>Rejected</option><option>Withdrawn</option></select></td></tr>)}</tbody></table></div> : <p className="mt-3 text-xs text-slate-500">Add an application to begin tracking it.</p>}</div></div>;

  const renderCourses = () => <div>{moduleHeader("LEARNING RESOURCES", "Courses and trusted resources", "Explore learning providers and save the resources you plan to use. Provider links open their own websites.")}<div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{PROVIDERS.map(provider=><div key={provider.name} className="card flex items-center gap-3 p-4"><div className="rounded-xl bg-violet-50 p-2.5 text-violet-600"><BookOpen size={18}/></div><div className="min-w-0 flex-1"><div className="text-xs font-extrabold">{provider.name}</div><div className="mt-1 text-[10px] text-slate-400">{provider.type}</div></div><a href={provider.href} target="_blank" rel="noreferrer" className="text-xs font-bold text-brand">Visit ↗</a><button title="Save resource" onClick={async()=>{await saveRecord("courses",{name:provider.name,url:provider.href,type:provider.type,status:"Saved"});setNotice("Resource saved.");}} className="rounded-lg bg-slate-50 p-2 text-slate-500 hover:text-brand"><Plus size={15}/></button></div>)}</div><div className="card mt-5 p-5"><h3 className="font-extrabold">Saved resources</h3>{items("courses").length ? <div className="mt-3 space-y-2">{items("courses").map(item=><div key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><b className="text-xs">{String(item.name)}</b><p className="mt-1 text-[10px] text-slate-400">{String(item.type||"Resource")}</p></div><a href={String(item.url||"#")} target="_blank" rel="noreferrer" className="text-xs font-bold text-brand">Open ↗</a></div>)}</div> : <p className="mt-2 text-xs text-slate-500">Save a resource from the directory to see it here.</p>}</div></div>;

  const renderPlanner = () => <div>{moduleHeader("PRODUCTIVITY", "Plan your next focused session", "Turn large goals into small actions. Task and focus-session records are saved to your account.")}<div className="grid gap-5 lg:grid-cols-[1fr_.8fr]"><div className="card p-5"><h3 className="font-extrabold">Add a task</h3><div className="mt-3 flex gap-2"><input value={newTask} onChange={e=>setNewTask(e.target.value)} onKeyDown={e=>e.key==="Enter"&&undefined} placeholder="What is your next action?" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-xs outline-none focus:border-indigo-300"/><Button disabled={!newTask.trim()} onClick={async()=>{await saveRecord("tasks",{title:newTask.trim(),category:"Personal plan",status:"Open"});setNewTask("");}}><Plus size={14}/> Add</Button></div><div className="mt-4 space-y-2">{taskList.map(task=><div key={task.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><button onClick={()=>updateRecord("tasks",task.id,{status:task.status==="Done"?"Open":"Done"})} className={`flex h-6 w-6 items-center justify-center rounded-full border ${task.status==="Done"?"border-emerald-500 bg-emerald-500 text-white":"border-slate-200"}`}><Check size={12}/></button><span className={`flex-1 text-xs font-semibold ${task.status==="Done"?"text-slate-400 line-through":"text-slate-700"}`}>{String(task.title)}</span><button onClick={()=>updateRecord("tasks",task.id,{archived:true,status:"Archived"})} className="text-slate-300 hover:text-rose-500"><X size={14}/></button></div>)}</div></div><div className="card p-5 text-center"><div className="eyebrow">FOCUS TIMER</div><div className="mx-auto mt-5 flex h-48 w-48 items-center justify-center rounded-full border-[10px] border-indigo-50 bg-indigo-50/50"><div><div className="font-[Manrope] text-4xl font-extrabold tabular-nums">{String(Math.floor(focusSeconds/60)).padStart(2,"0")}:{String(focusSeconds%60).padStart(2,"0")}</div><div className="mt-1 text-[10px] font-bold text-slate-400">FOCUS TIME</div></div></div><div className="mt-5 flex justify-center gap-2"><Button onClick={()=>setTimerRunning(!timerRunning)}>{timerRunning?"Pause":"Start focus"} <Play size={13}/></Button><Button variant="plain" onClick={()=>{setTimerRunning(false);setFocusSeconds(25*60);}}>Reset</Button></div><Button variant="secondary" onClick={async()=>{await saveRecord("sessions",{title:"Focus session",minutes:25,type:"focus"});setNotice("A 25-minute focus session was recorded. Adjust the saved duration if you completed a different amount.");}}>Record 25-minute session</Button></div></div><div className="card mt-5 p-5"><h3 className="font-extrabold">Goals</h3><div className="mt-3 flex gap-2"><input value={goalTitle} onChange={e=>setGoalTitle(e.target.value)} placeholder="Write a weekly learning goal..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-xs outline-none"/><Button disabled={!goalTitle.trim()} onClick={async()=>{await saveRecord("goals",{title:goalTitle.trim(),status:"Active"});setGoalTitle("");}}><Plus size={14}/> Add goal</Button></div>{items("goals").map(goal=><div key={goal.id} className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 p-3"><span className="text-xs font-semibold">{String(goal.title)}</span><button onClick={()=>updateRecord("goals",goal.id,{status:goal.status==="Completed"?"Active":"Completed"})} className="text-[10px] font-bold text-brand">{String(goal.status)} · Update</button></div>)}</div></div>;

  const renderCommunity = () => <div>{moduleHeader("LEARN TOGETHER", "Community conversations", "Share a learning question, useful resource or project milestone. Be respectful and never post private personal documents.")}<div className="card p-5"><textarea value={communityText} onChange={e=>setCommunityText(e.target.value)} rows={3} maxLength={2000} placeholder="What are you learning or what question can the community help with?" className="w-full resize-none rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-indigo-300"/><div className="mt-3 flex justify-end"><Button disabled={!communityText.trim()} onClick={async()=>{try{const post=await addCommunityPost(user.uid,String(profile.fullName||"Learner"),communityText.trim());setCommunity(old=>[post,...old]);setCommunityText("");}catch(e){setNotice(friendlyError(e));}}}><Send size={14}/> Share with community</Button></div></div><div className="mt-5 space-y-3">{community.map((post,index)=><div key={String(post.id||index)} className="card p-5"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-xs font-extrabold text-indigo-700">{String(post.author||"L").slice(0,1).toUpperCase()}</div><div><div className="text-xs font-extrabold">{String(post.author||"Learner")}</div><div className="text-[10px] text-slate-400">{new Date(Number(post.createdAt||Date.now())).toLocaleString()}</div></div></div><p className="mt-3 whitespace-pre-wrap text-xs leading-6 text-slate-700">{String(post.body||"")}</p></div>)}{!community.length && <EmptyState title="Start a useful conversation" detail="Your post will be visible to signed-in learners in this Firebase project."/>}</div></div>;

  const renderAnalytics = () => <div>{moduleHeader("LEARNING ANALYTICS", "See the work behind your progress", "These indicators are calculated from records you save. They are not a validated job-readiness prediction or a placement guarantee.")}<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Roadmap milestones",value:`${roadmapDone}/${roadmapList.length}`},{label:"Lessons completed",value:String(items("lessonProgress").length)},{label:"Quiz attempts",value:String(items("quizAttempts").length)},{label:"Interview practices",value:String(items("interviews").length)}].map(stat=><div className="card p-5" key={stat.label}><div className="text-xs font-semibold text-slate-500">{stat.label}</div><div className="mt-3 font-[Manrope] text-2xl font-extrabold">{stat.value}</div></div>)}</div><div className="mt-5 grid gap-5 lg:grid-cols-2"><div className="card p-5"><h3 className="font-extrabold">Evidence collected</h3><div className="mt-4 space-y-3">{[{name:"Projects",count:items("projects").length},{name:"Practice reviews",count:items("practiceReviews").length},{name:"Communication sessions",count:items("sessions").filter(item=>item.type==="communication").length},{name:"Resume reviews",count:items("resumes").filter(item=>Boolean(item.analysis)).length}].map(row=><div key={row.name}><div className="mb-1 flex justify-between text-xs"><span>{row.name}</span><b>{row.count}</b></div><div className="progress-track"><div className="progress-fill" style={{width:`${Math.min(100,row.count*15)}%`}}/></div></div>)}</div></div><div className="card p-5"><h3 className="font-extrabold">Quiz history</h3>{items("quizAttempts").length ? items("quizAttempts").map(attempt=><div key={attempt.id} className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><b className="text-xs">{String(attempt.title)}</b><p className="mt-1 text-[10px] text-slate-400">{String(attempt.score)}/{String(attempt.total)} correct</p></div><span className="font-[Manrope] font-extrabold text-brand">{String(attempt.percent)}%</span></div>) : <p className="mt-2 text-xs text-slate-500">Complete a revision quiz to see the result.</p>}</div></div><div className="mt-5 rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-800">Readiness should be judged across technical knowledge, practical work, communication, interviews and portfolio evidence, including recency and confidence. This screen currently reports activity counts only.</div></div>;

  const renderSettings = () => <div>{moduleHeader("ACCOUNT SETTINGS", "Your profile and preferences", "Update your learner profile and sign out securely.")}<div className="card max-w-2xl p-5"><div className="flex items-center gap-3 border-b border-slate-100 pb-5"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 font-extrabold text-indigo-700">{initials}</div><div><h3 className="font-extrabold">{String(profile.fullName)}</h3><p className="text-xs text-slate-400">{user.email}</p><p className="mt-1 text-[10px] text-slate-400">{user.emailVerified?"Email verified":"Email not verified yet"}</p></div></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><div className="text-[10px] font-bold text-slate-400">PRIMARY CAREER</div><div className="mt-1 text-sm font-bold">{String(profile.primaryCareer)}</div></div><div><div className="text-[10px] font-bold text-slate-400">EDUCATION</div><div className="mt-1 text-sm font-bold">{String(profile.education)}</div></div><div><div className="text-[10px] font-bold text-slate-400">PREFERRED LANGUAGE</div><div className="mt-1 text-sm font-bold">{String(profile.language)}</div></div><div><div className="text-[10px] font-bold text-slate-400">DAILY LEARNING TIME</div><div className="mt-1 text-sm font-bold">{String(profile.dailyHours)} hours</div></div></div><div className="mt-6 flex flex-wrap gap-2"><Button variant="plain" onClick={async()=>{await saveProfile(user.uid,{preferredLanguage:profile.language==="Hindi"?"hi":"en"});setNotice("Preferences saved.");}}>Save preferences</Button><Button variant="danger" onClick={signOutNow}><LogOut size={14}/> Sign out</Button></div></div><div className="card mt-5 max-w-2xl p-5"><h3 className="font-extrabold">Privacy and data</h3><p className="mt-2 text-xs leading-6 text-muted">Your learner records are stored under your Firebase user ID. Resume files use a private Storage path. Use Firebase console tools for authorised support and deletion workflows. Account deletion and a complete data export should be added before public production launch.</p><p className="mt-2 text-xs text-muted">AI requests send only the text and limited context included in each request. Avoid entering passwords, payment information or unnecessary sensitive personal data.</p></div></div>;

  const renderAdmin = () => <div>{moduleHeader("ADMINISTRATION", "Admin access", "This route is shown only when your Firebase UID is included in the server-side ADMIN_UIDS allowlist.")}<div className="card max-w-2xl p-5"><ShieldCheck className="text-emerald-600"/><h3 className="mt-3 font-extrabold">Administrator identity verified</h3><p className="mt-2 text-xs leading-6 text-muted">Your UID passed the server-side allowlist check. This release includes the secure entry gate; curriculum editing, user moderation, audit logs and institutional controls need dedicated admin workflows before being enabled.</p><div className="mt-4 rounded-xl bg-slate-50 p-3 text-[10px] text-slate-500">UID: {user.uid}</div></div></div>;

  const content = active === "Dashboard" ? renderDashboard()
    : active === "My career" ? renderCareer()
    : active === "Learning roadmap" ? renderRoadmap()
    : active === "Assessment center" ? renderAssessment()
    : active === "AI Learning Studio" ? renderLearning()
    : active === "Virtual practice rooms" ? renderPractice()
    : active === "Communication" ? renderCommunication()
    : active === "Interview academy" ? renderInterview()
    : active === "Projects & portfolio" ? renderProjects()
    : active === "Resume builder" ? renderResume()
    : active === "Jobs & internships" ? renderJobs()
    : active === "Courses & resources" ? renderCourses()
    : active === "Planner" ? renderPlanner()
    : active === "Community" ? renderCommunity()
    : active === "Analytics" ? renderAnalytics()
    : active === "Settings" ? renderSettings()
    : renderAdmin();

  return <div className="shell flex">
    <aside className="sidebar fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-100 bg-white px-5 py-6 lg:flex">
      <div className="mb-8 flex items-center gap-3 px-1"><div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-indigo-200"><GraduationCap size={22}/></div><div><div className="font-[Manrope] text-[15px] font-extrabold tracking-tight">career<span className="text-brand">academy</span></div><div className="text-[9px] font-semibold tracking-widest text-slate-400">LEARN · PRACTISE · GROW</div></div></div>
      <div className="mb-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 p-4"><div className="mb-2 flex items-center gap-2 text-[10px] font-extrabold text-indigo-700"><Sparkles size={13}/> YOUR CAREER GOAL</div><div className="font-[Manrope] text-sm font-extrabold text-slate-800">{String(profile.primaryCareer)}</div><div className="mt-1 text-[10px] text-slate-500">Personalised learning path</div><div className="mt-3 progress-track"><div className="progress-fill" style={{width:`${percent}%`}}/></div><div className="mt-1 text-right text-[10px] font-bold text-indigo-600">{percent}% completed</div></div>
      <nav className="flex-1 space-y-5 overflow-y-auto">{NAV.map(group=><div key={group.group}><div className="mb-2 px-3 text-[9px] font-extrabold tracking-[.16em] text-slate-400">{group.group}</div><div className="space-y-1">{group.items.map(item=><button key={item.name} onClick={()=>setActive(item.name)} className={`nav-link w-full text-left ${active===item.name?"active":""}`}><item.icon size={17}/><span>{item.name}</span>{item.name==="AI Learning Studio"&&<span className="ml-auto rounded-md bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-600">AI</span>}</button>)}</div></div>)}{admin&&<button onClick={()=>setActive("Admin")} className={`nav-link w-full ${active==="Admin"?"active":""}`}><ShieldCheck size={17}/> Admin portal</button>}</nav>
      <div className="mt-4 border-t border-slate-100 pt-4"><button onClick={()=>setActive("Settings")} className="nav-link w-full"><Settings size={17}/> Settings</button><div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-700">{initials}</div><div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">{String(profile.fullName||"Learner")}</div><div className="truncate text-[10px] text-slate-400">{String(profile.primaryCareer)}</div></div><button onClick={signOutNow} title="Sign out"><LogOut size={14} className="text-slate-400"/></button></div></div>
    </aside>
    <main className="min-w-0 flex-1 lg:ml-[248px]">
      <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-xl md:px-9"><div className="flex items-center gap-3"><button className="lg:hidden" onClick={()=>setMenuOpen(!menuOpen)}><Menu size={20}/></button><div className="relative hidden sm:block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input placeholder="Search this workspace..." onKeyDown={e=>{if(e.key==="Enter"){const q=e.currentTarget.value.toLowerCase();const match=NAV.flatMap(g=>g.items).find(item=>item.name.toLowerCase().includes(q));if(match)setActive(match.name);}}} className="w-64 rounded-xl border border-slate-100 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-200"/></div><span className="text-sm font-bold text-slate-700 sm:hidden">Career Academy</span></div><div className="flex items-center gap-3"><div className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 sm:flex"><Flame size={14}/> Keep learning</div><button onClick={()=>setActive("Settings")} className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-700">{initials}</button></div></header>
      {menuOpen&&<div className="fixed inset-0 z-40 bg-slate-900/20 lg:hidden" onClick={()=>setMenuOpen(false)}><div className="h-full w-72 overflow-y-auto bg-white p-5" onClick={e=>e.stopPropagation()}><div className="mb-5 flex items-center justify-between font-extrabold">Explore <button onClick={()=>setMenuOpen(false)}><X size={18}/></button></div>{NAV.flatMap(g=>g.items).map(item=><button key={item.name} onClick={()=>{setActive(item.name);setMenuOpen(false);}} className="nav-link w-full"><item.icon size={17}/>{item.name}</button>)}</div></div>}
      <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-9">{notice&&<div className="mb-5 flex items-start justify-between rounded-xl bg-indigo-50 px-4 py-3 text-xs text-indigo-800"><span>{notice}</span><button onClick={()=>setNotice("")}><X size={14}/></button></div>}{content}<footer className="mt-10 flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-[10px] text-slate-400 sm:flex-row"><span>© {new Date().getFullYear()} AI Career Academy</span><span>Progress is personal. Evidence matters more than promises.</span></footer></div>
    </main>
  </div>;
}
