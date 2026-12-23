"use client";

import { useState } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, Award, BookOpen, BriefcaseBusiness,
  CalendarDays, CheckCircle2, ChevronDown, CircleHelp, Code2, Compass,
  Flame, GraduationCap, LayoutDashboard, Lightbulb, Menu, MessageCircle,
  Mic2, Play, Plus, Search, Settings2, Sparkles, Target, TrendingUp,
  Users, X, Zap
} from "lucide-react";

const navigation = [
  { label: "OVERVIEW", items: [{ name: "Dashboard", icon: LayoutDashboard }, { name: "My career", icon: Compass }, { name: "Learning roadmap", icon: Target }] },
  { label: "LEARN & PRACTISE", items: [{ name: "AI Learning Studio", icon: Sparkles }, { name: "Virtual practice rooms", icon: Code2 }, { name: "Communication", icon: Mic2 }, { name: "Interview academy", icon: MessageCircle }] },
  { label: "CAREER TOOLS", items: [{ name: "Projects & portfolio", icon: BriefcaseBusiness }, { name: "Resume builder", icon: FileIcon }, { name: "Jobs & internships", icon: GraduationCap }] },
];
function FileIcon({ size = 18 }: { size?: number }) { return <BookOpen size={size} />; }

const tasks = [
  { title: "Python: functions & modules", type: "Learning · 25 min", done: false, color: "bg-violet-50 text-violet-600" },
  { title: "Solve 2 SQL window-function problems", type: "Practice · 30 min", done: false, color: "bg-sky-50 text-sky-600" },
  { title: "Speak for 5 minutes in English", type: "Communication · 5 min", done: true, color: "bg-emerald-50 text-emerald-600" },
];
const skills = [{ name: "Python programming", value: 72, color: "bg-indigo-500" }, { name: "SQL & databases", value: 54, color: "bg-sky-500" }, { name: "Statistics", value: 38, color: "bg-violet-500" }, { name: "Communication", value: 66, color: "bg-emerald-500" }];

export default function Home() {
  const [active, setActive] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [completed, setCompleted] = useState(tasks.map(t => t.done));
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([{ role: "assistant", text: "Hi! I’m your AI Career Mentor. What would you like to make progress on today?" }]);
  const toggleTask = (index: number) => setCompleted(old => old.map((v, i) => i === index ? !v : v));
  const sendMessage = () => {
    if (!question.trim()) return;
    setMessages(old => [...old, { role: "user", text: question.trim() }, { role: "assistant", text: "That’s a great question. Your mentor workspace is ready for the Gemini-powered backend connection. For now, break the goal into one small action, practise it, and record what you learn." }]);
    setQuestion("");
  };

  return <div className="shell flex">
    <aside className="sidebar fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-slate-100 bg-white px-5 py-6 lg:flex">
      <div className="mb-9 flex items-center gap-3 px-1">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-indigo-200"><GraduationCap size={22}/></div>
        <div><div className="font-[Manrope] text-[15px] font-extrabold tracking-tight">career<span className="text-brand">academy</span></div><div className="text-[10px] font-semibold tracking-widest text-slate-400">LEARN · PRACTISE · GROW</div></div>
      </div>
      <div className="mb-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold text-indigo-700"><Sparkles size={14}/> YOUR CAREER GOAL</div>
        <div className="font-[Manrope] text-sm font-extrabold text-slate-800">Data Scientist</div>
        <div className="mt-1 text-[11px] text-slate-500">Personalised learning path</div>
        <div className="mt-3 progress-track"><div className="progress-fill" style={{width:"46%"}}/></div>
        <div className="mt-1 text-right text-[10px] font-bold text-indigo-600">46% roadmap progress</div>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto">
        {navigation.map(group => <div key={group.label}><div className="mb-2 px-3 text-[9px] font-extrabold tracking-[.16em] text-slate-400">{group.label}</div><div className="space-y-1">{group.items.map(item => <button key={item.name} onClick={() => setActive(item.name)} className={`nav-link w-full text-left ${active === item.name ? "active" : ""}`}><item.icon size={17}/><span>{item.name}</span>{item.name === "AI Learning Studio" && <span className="ml-auto rounded-md bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-600">AI</span>}</button>)}</div></div>)}
      </nav>
      <div className="mt-5 border-t border-slate-100 pt-4"><button className="nav-link w-full"><Settings2 size={17}/> Settings</button><div className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-700">AY</div><div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">Your workspace</div><div className="text-[10px] text-slate-400">Free learner plan</div></div><ChevronDown size={15} className="text-slate-400"/></div></div>
    </aside>

    <main className="min-w-0 flex-1 lg:ml-[248px]">
      <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-xl md:px-9">
        <div className="flex items-center gap-3"><button className="lg:hidden" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20}/></button><div className="relative hidden sm:block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input placeholder="Search lessons, skills, careers..." className="w-64 rounded-xl border border-slate-100 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-200"/></div><span className="text-sm font-bold text-slate-700 lg:hidden">Career Academy</span></div>
        <div className="flex items-center gap-3"><div className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-700 sm:flex"><Flame size={14}/> 7 day streak</div><button className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-50"><Activity size={18}/><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500"/></button><div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-xs font-bold text-white">AY</div></div>
      </header>

      {menuOpen && <div className="fixed inset-0 z-40 bg-slate-900/20 lg:hidden" onClick={() => setMenuOpen(false)}><div className="h-full w-72 bg-white p-5" onClick={e => e.stopPropagation()}><div className="mb-5 flex items-center justify-between font-extrabold">Explore <button onClick={() => setMenuOpen(false)}><X size={18}/></button></div>{navigation.flatMap(g => g.items).map(item => <button key={item.name} onClick={() => {setActive(item.name);setMenuOpen(false)}} className="nav-link w-full">{<item.icon size={17}/>} {item.name}</button>)}</div></div>}

      <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-9">
        <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400"><CalendarDays size={14}/> TUESDAY, 23 DECEMBER 2026</div><h1 className="font-[Manrope] text-2xl font-extrabold tracking-tight text-ink md:text-[30px]">Good evening. Ready to grow? <span>👋</span></h1><p className="mt-2 text-sm text-muted">Small, consistent steps build remarkable careers. Let’s make today count.</p></div><button onClick={() => setMentorOpen(true)} className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-brand-dark"><Sparkles size={15}/> Talk to your AI mentor <ArrowRight size={14}/></button></div>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[{label:"Learning time",value:"12.5 hrs",note:"+2.4 hrs this week",icon:BookOpen,tone:"bg-indigo-50 text-indigo-600"},{label:"Practice completed",value:"28",note:"4 more than last week",icon:Code2,tone:"bg-sky-50 text-sky-600"},{label:"Current streak",value:"7 days",note:"Your best is 12 days",icon:Flame,tone:"bg-amber-50 text-amber-600"},{label:"Skills in progress",value:"8",note:"3 improved this week",icon:TrendingUp,tone:"bg-emerald-50 text-emerald-600"}].map(stat => <div key={stat.label} className="card p-5"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{stat.label}</span><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tone}`}><stat.icon size={17}/></span></div><div className="mt-3 font-[Manrope] text-2xl font-extrabold">{stat.value}</div><div className="mt-1 text-[10px] font-semibold text-emerald-600">{stat.note}</div></div>)}
        </section>

        <section className="mb-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#293f9e] via-[#4e63d8] to-[#8176e8] p-6 text-white shadow-soft md:p-7"><div className="absolute -right-8 -top-12 h-56 w-56 rounded-full border-[30px] border-white/5"/><div className="absolute right-16 top-24 h-28 w-28 rounded-full bg-white/5 blur-xl"/><div className="relative max-w-lg"><div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold tracking-wide"><Target size={13}/> YOUR NORTH STAR</div><h2 className="font-[Manrope] text-2xl font-extrabold md:text-[27px]">Become a Data Scientist</h2><p className="mt-2 max-w-md text-xs leading-6 text-indigo-100">Build the foundations, master machine learning, and turn data into decisions. Your roadmap is designed around your current skills.</p><div className="mt-6 flex flex-wrap items-center gap-5"><div><div className="text-3xl font-extrabold">46%</div><div className="mt-1 text-[10px] text-indigo-100">Roadmap completed</div></div><div className="h-10 w-px bg-white/20"/><div><div className="text-lg font-bold">12 weeks</div><div className="mt-1 text-[10px] text-indigo-100">Suggested learning plan</div></div><button onClick={() => setActive("Learning roadmap")} className="ml-auto flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50">View roadmap <ArrowRight size={14}/></button></div></div></div>
          <div className="card flex flex-col justify-between p-6"><div><div className="flex items-center justify-between"><div className="eyebrow">AI MENTOR INSIGHT</div><span className="rounded-lg bg-violet-50 p-2 text-violet-600"><Lightbulb size={17}/></span></div><h3 className="mt-4 font-[Manrope] text-lg font-extrabold">Turn practice into proof.</h3><p className="mt-2 text-xs leading-6 text-muted">You’ve been learning Python consistently. This week, build a small data-cleaning project and add it to your portfolio to demonstrate what you can do.</p></div><button onClick={() => setActive("Projects & portfolio")} className="mt-5 flex items-center gap-2 text-xs font-bold text-brand">Explore project ideas <ArrowRight size={14}/></button></div>
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
          <div className="card p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><div className="eyebrow">YOUR DAILY PLAN</div><h3 className="mt-1 font-[Manrope] text-lg font-extrabold">Today’s focus</h3></div><span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-[10px] font-bold text-indigo-600">{completed.filter(Boolean).length}/{tasks.length} done</span></div><div className="space-y-3">{tasks.map((task,i) => <button key={task.title} onClick={() => toggleTask(i)} className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:border-indigo-100 hover:bg-slate-50"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${task.color}`}>{completed[i] ? <CheckCircle2 size={17}/> : <Play size={15}/>}</span><span className="min-w-0 flex-1"><span className={`block text-xs font-bold ${completed[i] ? "text-slate-400 line-through" : "text-slate-700"}`}>{task.title}</span><span className="mt-1 block text-[10px] text-slate-400">{task.type}</span></span><span className={`h-5 w-5 rounded-full border ${completed[i] ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-200"} flex items-center justify-center`}>{completed[i] && <CheckCircle2 size={13}/>}</span></button>)}</div><button onClick={() => setActive("Learning roadmap")} className="mt-5 flex items-center gap-2 text-xs font-bold text-brand">Open full study planner <ArrowRight size={14}/></button></div>
          <div className="card p-5 md:p-6"><div className="mb-5 flex items-center justify-between"><div><div className="eyebrow">GROWING EVERY WEEK</div><h3 className="mt-1 font-[Manrope] text-lg font-extrabold">Skill development</h3></div><button className="rounded-lg p-2 text-slate-400 hover:bg-slate-50"><ArrowDownRight size={17}/></button></div><div className="space-y-5">{skills.map(skill => <div key={skill.name}><div className="mb-2 flex justify-between text-xs"><span className="font-semibold text-slate-600">{skill.name}</span><span className="font-bold text-slate-700">{skill.value}%</span></div><div className="progress-track"><div className={`progress-fill ${skill.color}`} style={{width:`${skill.value}%`}}/></div></div>)}</div><div className="mt-6 rounded-xl bg-slate-50 p-3 text-[10px] leading-5 text-slate-500"><Zap size={13} className="mr-1 inline text-amber-500"/> Skill levels become evidence-based once you complete assessments and practical projects.</div></div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3"><button onClick={() => setActive("Interview academy")} className="card flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5"><span className="rounded-xl bg-violet-50 p-3 text-violet-600"><MessageCircle size={19}/></span><span className="flex-1"><b className="block text-xs">Interview practice</b><small className="text-[10px] text-slate-400">Build confidence, one round at a time</small></span><ArrowRight size={15} className="text-slate-400"/></button><button onClick={() => setActive("Communication")} className="card flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5"><span className="rounded-xl bg-emerald-50 p-3 text-emerald-600"><Mic2 size={19}/></span><span className="flex-1"><b className="block text-xs">English speaking room</b><small className="text-[10px] text-slate-400">Practise clear professional communication</small></span><ArrowRight size={15} className="text-slate-400"/></button><button onClick={() => setActive("Projects & portfolio")} className="card flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5"><span className="rounded-xl bg-sky-50 p-3 text-sky-600"><Award size={19}/></span><span className="flex-1"><b className="block text-xs">Build your portfolio</b><small className="text-[10px] text-slate-400">Turn skills into demonstrable work</small></span><ArrowRight size={15} className="text-slate-400"/></button></section>

        {active !== "Dashboard" && <div className="card mt-6 flex flex-col items-start gap-3 p-6"><div className="eyebrow">WORKSPACE MODULE</div><h3 className="font-[Manrope] text-xl font-extrabold">{active}</h3><p className="max-w-2xl text-sm leading-6 text-muted">This module is part of the AI Career Academy workspace. Its dedicated workflows, data model and AI tools will be delivered in the next implementation phases. Your navigation is working; no placeholder action is presented as completed.</p><button onClick={() => setActive("Dashboard")} className="text-xs font-bold text-brand">Return to dashboard</button></div>}
        <footer className="mt-9 flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-[10px] text-slate-400 sm:flex-row"><span>© 2026 AI Career Academy. Learn with purpose.</span><span>Built to help you grow — not to promise shortcuts.</span></footer>
      </div>
    </main>

    {mentorOpen && <div className="fixed inset-0 z-50 flex items-end justify-end bg-slate-900/20 p-0 sm:p-5" onClick={() => setMentorOpen(false)}><div className="flex h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-white shadow-2xl sm:h-[650px] sm:rounded-2xl" onClick={e => e.stopPropagation()}><div className="flex items-center justify-between border-b border-slate-100 p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-indigo-50 p-2.5 text-brand"><Sparkles size={19}/></div><div><b className="block text-sm">AI Career Mentor</b><span className="text-[10px] text-emerald-600">Your growth companion</span></div></div><button onClick={() => setMentorOpen(false)} className="rounded-lg p-2 hover:bg-slate-50"><X size={17}/></button></div><div className="flex-1 space-y-3 overflow-y-auto p-5">{messages.map((m,i) => <div key={i} className={`max-w-[88%] rounded-2xl p-3 text-xs leading-6 ${m.role === "assistant" ? "bg-slate-50 text-slate-700" : "ml-auto bg-brand text-white"}`}>{m.text}</div>)}</div><div className="border-t border-slate-100 p-4"><div className="flex items-center gap-2 rounded-xl border border-slate-200 p-2"><input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage()} placeholder="Ask about your learning or career..." className="min-w-0 flex-1 px-2 text-xs outline-none"/><button onClick={sendMessage} className="rounded-lg bg-brand p-2 text-white"><ArrowRight size={15}/></button></div><p className="mt-2 text-center text-[9px] text-slate-400">AI guidance will connect to your approved learner context.</p></div></div></div>}
  </div>;
}
