"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import type { FormEvent } from "react";
import {
  Activity, ArrowLeft, Camera, CameraOff, CheckCircle2, ChevronRight,
  Clock3, Eye, Lightbulb, Mic, MicOff, PhoneOff, Play, Send,
  ShieldCheck, Sparkles, Volume2, VolumeX, Video, VideoOff,
} from "lucide-react";

type Turn = {
  role: "interviewer" | "candidate";
  agent: string;
  roundName: string;
  content: string;
  timestamp: string;
};

type SessionRecord = Record<string, unknown>;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not prepare the audio review."));
    reader.onerror = () => reject(new Error("Could not read the recorded audio."));
    reader.readAsDataURL(blob);
  });
}

type Props = {
  user: User;
  learnerName: string;
  initialRole: string;
  previousSessions: SessionRecord[];
  onSaveSession: (record: Record<string, unknown>) => Promise<unknown>;
};

type RecognitionResult = { 0: { transcript: string }; isFinal?: boolean };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type RecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => RecognitionInstance;
  webkitSpeechRecognition?: new () => RecognitionInstance;
};

const INTERVIEW_TYPES = [
  { id: "HR", label: "HR & recruiter", detail: "Introduction, motivation and fit" },
  { id: "Technical", label: "Technical", detail: "Core concepts and reasoning" },
  { id: "Coding", label: "Coding", detail: "Problem solving and complexity" },
  { id: "Behavioural", label: "Behavioural", detail: "Examples, ownership and teamwork" },
  { id: "Project Deep-Dive", label: "Project deep-dive", detail: "Decisions, trade-offs and impact" },
  { id: "Data Analyst", label: "Data analyst", detail: "SQL, statistics and business cases" },
  { id: "Full placement", label: "Full placement simulation", detail: "Eight progressive interview rounds" },
] as const;

const PLACEMENT_ROUNDS = [
  "Recruiter / HR screening",
  "Core technical fundamentals",
  "SQL and data problem solving",
  "Coding and analytical reasoning",
  "Project deep-dive",
  "Role-specific case study",
  "Behavioural and communication",
  "Final HR discussion",
];

const PERSONAS = [
  { id: "Friendly", detail: "Supportive and conversational" },
  { id: "Professional", detail: "Realistic corporate interviewer" },
  { id: "Strict technical", detail: "Direct, probing technical questions" },
];

const baseField = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50";
const baseButton = "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50";

function getError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function formatTime(seconds: number) {
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}

function getFillerCount(text: string) {
  const matches = text.toLowerCase().match(/\b(um+|uh+|erm|ah+|like|basically|actually|literally|you know)\b/g);
  return matches?.length || 0;
}

export default function InterviewArena(props: Props) {
  const { user, learnerName, initialRole, previousSessions, onSaveSession } = props;
  const [phase, setPhase] = useState<"lobby" | "room" | "report">("lobby");
  const [interviewType, setInterviewType] = useState<string>("Data Analyst");
  const [targetRole, setTargetRole] = useState(initialRole || "Data Analyst");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [persona, setPersona] = useState("Professional");
  const [companyStyle, setCompanyStyle] = useState("Product company");
  const [jobDescription, setJobDescription] = useState("");
  const [visualConsent, setVisualConsent] = useState(false);
  const [audioConsent, setAudioConsent] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [answerDraft, setAnswerDraft] = useState("");
  const [transcript, setTranscript] = useState<Turn[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState("");
  const [savedScore, setSavedScore] = useState<number | null>(null);
  const [savedSession, setSavedSession] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordedAudioMimeRef = useRef("audio/webm");
  const recordedAudioBytesRef = useRef(0);
  const audioTooLargeRef = useRef(false);
  const sessionStartRef = useRef(0);
  const micStartRef = useRef(0);
  const micActiveMsRef = useRef(0);
  const speechWordsRef = useRef(0);
  const audioSamplesRef = useRef<number[]>([]);
  const visualSamplesRef = useRef<string[]>([]);
  const visualMarksRef = useRef<number[]>([]);
  const [micActiveMs, setMicActiveMs] = useState(0);

  const currentRound = interviewType === "Full placement"
    ? PLACEMENT_ROUNDS[roundIndex] || PLACEMENT_ROUNDS[PLACEMENT_ROUNDS.length - 1]
    : interviewType + " interview";

  const candidateTurns = transcript.filter(turn => turn.role === "candidate");
  const answerText = candidateTurns.map(turn => turn.content).join(" ");
  const answerWords = answerText.trim() ? answerText.trim().split(/\s+/).length : 0;
  const activeMicMs = micActiveMs + (micOn ? Math.max(0, Date.now() - micStartRef.current) : 0);
  const speechWpm = activeMicMs > 1000 ? Math.round(speechWordsRef.current / (activeMicMs / 60000)) : 0;
  const fillerCount = getFillerCount(answerText);
  const averageMicLevel = audioSamplesRef.current.length
    ? Math.round(audioSamplesRef.current.reduce((sum, value) => sum + value, 0) / audioSamplesRef.current.length * 100)
    : 0;

  useEffect(() => {
    if (phase !== "room") return;
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - sessionStartRef.current) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (!micOn || !analyserRef.current) return;
    const analyser = analyserRef.current;
    const buffer = new Uint8Array(analyser.fftSize);
    const timer = window.setInterval(() => {
      analyser.getByteTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i++) {
        const sample = (buffer[i] - 128) / 128;
        sum += sample * sample;
      }
      const rms = Math.sqrt(sum / buffer.length);
      const level = Math.min(1, rms * 4);
      audioSamplesRef.current.push(level);
      if (audioSamplesRef.current.length > 1200) audioSamplesRef.current.shift();
      setMicLevel(Math.round(level * 100));
    }, 120);
    return () => window.clearInterval(timer);
  }, [micOn]);

  useEffect(() => {
    if (phase !== "room" || !visualConsent || !cameraOn) return;
    if (elapsedSeconds >= 1 && !visualMarksRef.current.includes(0)) captureVisualFrame(0);
    if (elapsedSeconds >= 60 && !visualMarksRef.current.includes(60)) captureVisualFrame(60);
    if (elapsedSeconds >= 120 && !visualMarksRef.current.includes(120)) captureVisualFrame(120);
  }, [phase, visualConsent, cameraOn, elapsedSeconds]);

  const stopMic = useCallback(async () => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state === "recording") {
      await new Promise<void>(resolve => {
        recorder.addEventListener("stop", () => resolve(), { once: true });
        recorder.stop();
      });
    }
    recorderRef.current = null;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (recognition) {
      try { recognition.stop(); } catch { /* already stopped */ }
    }
    if (micStartRef.current) {
      micActiveMsRef.current += Math.max(0, Date.now() - micStartRef.current);
      micStartRef.current = 0;
      setMicActiveMs(micActiveMsRef.current);
    }
    audioStreamRef.current?.getTracks().forEach(track => track.stop());
    audioStreamRef.current = null;
    analyserRef.current = null;
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") void audioContext.close().catch(() => undefined);
    setMicOn(false);
    setMicLevel(0);
  }, []);

    const stopCamera = useCallback(() => {
    cameraStreamRef.current?.getTracks().forEach(track => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  }, []);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      if (recognition) { try { recognition.stop(); } catch { /* ignore */ } }
      if (recorderRef.current?.state === "recording") { try { recorderRef.current.stop(); } catch { /* ignore */ } }
      cameraStreamRef.current?.getTracks().forEach(track => track.stop());
      audioStreamRef.current?.getTracks().forEach(track => track.stop());
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        void audioContextRef.current.close().catch(() => undefined);
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback((text: string) => {
    if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, [voiceOn]);

  const askAI = useCallback(async (
    mode: string,
    prompt: string,
    context: string,
    media: string[] = [],
  ) => {
    const token = await user.getIdToken();
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ mode, prompt, context, media }),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "AI interview service failed.");
    return String(body.text || "");
  }, [user]);

  const buildHistory = (turns: Turn[]) => turns.map(turn => {
    return (turn.role === "interviewer" ? "INTERVIEWER" : "CANDIDATE") + " [" + turn.roundName + "]: " + turn.content;
  }).join("\n\n");

  const requestQuestion = async (history: Turn[], roundName: string) => {
    setLoading(true);
    setError("");
    try {
      const prompt = [
        "Run a realistic job interview. You are a human-style interviewer, not a tutor.",
        "Ask exactly ONE clear question for the current round. Do not give the candidate the answer.",
        "Use the conversation history to choose a sensible next question or one relevant follow-up.",
        "Do not praise every answer. Keep a professional, natural interview tone.",
        "Do not include labels, scoring, analysis, markdown, or more than one question.",
        "If the candidate answer is vague, probe for a specific example, decision, trade-off or result.",
        "Current round: " + roundName,
        "Target role: " + targetRole,
        "Interview type: " + interviewType,
        "Difficulty: " + difficulty,
        "Company style: " + companyStyle,
        "Interviewer style: " + persona,
        "Job description: " + (jobDescription.trim() || "Not supplied"),
      ].join("\n");
      const question = await askAI("live interview interviewer", prompt, buildHistory(history));
      const nextTurn: Turn = {
        role: "interviewer",
        agent: persona + " interviewer",
        roundName,
        content: question.trim(),
        timestamp: new Date().toISOString(),
      };
      setTranscript(history.concat(nextTurn));
      speak(question.trim());
    } catch (caught) {
      setError(getError(caught));
    } finally {
      setLoading(false);
    }
  };

  const startInterview = async () => {
    window.speechSynthesis?.cancel();
    setTranscript([]);
    setReport("");
    setSavedScore(null);
    setSavedSession(false);
    setError("");
    setAnswerDraft("");
    setRoundIndex(0);
    setElapsedSeconds(0);
    setMicActiveMs(0);
    micActiveMsRef.current = 0;
    speechWordsRef.current = 0;
    micStartRef.current = 0;
    audioSamplesRef.current = [];
    audioChunksRef.current = [];
    recordedAudioBytesRef.current = 0;
    audioTooLargeRef.current = false;
    recordedAudioMimeRef.current = "audio/webm";
    visualSamplesRef.current = [];
    visualMarksRef.current = [];
    sessionStartRef.current = Date.now();
    setPhase("room");
    await requestQuestion([], interviewType === "Full placement" ? PLACEMENT_ROUNDS[0] : interviewType + " interview");
  };

    const startMic = async () => {
    setError("");
    const speechWindow = window as RecognitionWindow;
    const SpeechRecognitionConstructor = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionConstructor) {
      setError("Live speech-to-text is not supported in this browser. You can still use microphone-level feedback, optional audio review and typed answers.");
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      audioStreamRef.current = stream;
      const AudioContextConstructor = window.AudioContext;
      if (AudioContextConstructor) {
        const audioContext = new AudioContextConstructor();
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;
        audioContext.createMediaStreamSource(stream).connect(analyser);
        audioContextRef.current = audioContext;
        analyserRef.current = analyser;
      }

      if (audioConsent && typeof MediaRecorder !== "undefined") {
        const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"]
          .find(type => MediaRecorder.isTypeSupported(type));
        if (mimeType) {
          const recorder = new MediaRecorder(stream, { mimeType });
          recorder.ondataavailable = event => {
            if (!event.data || event.data.size === 0 || audioTooLargeRef.current) return;
            recordedAudioBytesRef.current += event.data.size;
            if (recordedAudioBytesRef.current > 5 * 1024 * 1024) {
              audioTooLargeRef.current = true;
              setError("Audio review exceeded the 5 MB upload limit. Transcript and local delivery metrics will still be available.");
              if (recorder.state === "recording") recorder.stop();
              return;
            }
            audioChunksRef.current.push(event.data);
            recordedAudioMimeRef.current = recorder.mimeType || mimeType;
          };
          recorder.start(1000);
          recorderRef.current = recorder;
        } else {
          setError("This browser cannot record a supported audio format. Speech transcription and local delivery metrics will still work.");
        }
      }

      if (SpeechRecognitionConstructor) {
        const speechWordsBeforeSegment = speechWordsRef.current;
        const recognition = new SpeechRecognitionConstructor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-IN";
        recognition.onresult = event => {
          let combined = "";
          for (let index = 0; index < event.results.length; index++) {
            combined += event.results[index][0].transcript + " ";
          }
          const spokenText = combined.trim();
          speechWordsRef.current = speechWordsBeforeSegment + (spokenText ? spokenText.split(/\s+/).length : 0);
          setAnswerDraft(spokenText);
        };
        recognition.onerror = () => setError("Speech recognition stopped. Check microphone permission or type your answer instead.");
        recognition.onend = () => {
          if (recognitionRef.current === recognition) void stopMic();
        };
        recognitionRef.current = recognition;
        recognition.start();
      }
      micStartRef.current = Date.now();
      setMicOn(true);
    } catch {
      await stopMic();
      setError("Microphone permission was denied or the microphone is unavailable. You can type your answer instead.");
    }
  };

    const toggleMic = () => {
    if (micOn) void stopMic();
    else void startMic();
  };

  const toggleCamera = async () => {
    if (cameraOn) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is unavailable in this browser. Text and voice modes still work.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch {
      setError("Camera permission was denied or the camera is unavailable. You can continue without video.");
    }
  };

  function captureVisualFrame(mark: number) {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || visualSamplesRef.current.length >= 3) return;
    const canvas = document.createElement("canvas");
    const width = Math.min(640, video.videoWidth);
    const height = Math.round(video.videoHeight * (width / video.videoWidth));
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.62);
    if (dataUrl.length > 900000) return;
    visualSamplesRef.current.push(dataUrl);
    visualMarksRef.current.push(mark);
  }

  const submitAnswer = async (event: FormEvent) => {
    event.preventDefault();
    const answer = answerDraft.trim();
    if (!answer || loading) return;
    await stopMic();
    const candidateTurn: Turn = {
      role: "candidate",
      agent: learnerName || "Candidate",
      roundName: currentRound,
      content: answer,
      timestamp: new Date().toISOString(),
    };
    const updated = transcript.concat(candidateTurn);
    setTranscript(updated);
    setAnswerDraft("");
    await requestQuestion(updated, currentRound);
  };

  const advanceRound = async () => {
    if (loading || interviewType !== "Full placement") return;
    const nextIndex = roundIndex + 1;
    if (nextIndex >= PLACEMENT_ROUNDS.length) {
      await finishInterview();
      return;
    }
    setRoundIndex(nextIndex);
    await requestQuestion(transcript, PLACEMENT_ROUNDS[nextIndex]);
  };

  const finishInterview = async () => {
    if (loading) return;
    await stopMic();
    if (visualConsent && cameraOn) captureVisualFrame(999);
    stopCamera();
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setLoading(true);
    setError("");
    try {
      const visualFrames = visualConsent ? visualSamplesRef.current.slice(0, 3) : [];
      const audioBlob = audioConsent && !audioTooLargeRef.current && audioChunksRef.current.length
        ? new Blob(audioChunksRef.current, { type: recordedAudioMimeRef.current.split(";")[0] || "audio/webm" })
        : null;
      const audioReviewData = audioBlob && audioBlob.size <= 5 * 1024 * 1024
        ? await blobToDataUrl(audioBlob)
        : null;
      const mediaItems = visualFrames.slice();
      if (audioReviewData) mediaItems.push(audioReviewData);

      const finalMicMs = micActiveMsRef.current;
      const finalAverageLevel = audioSamplesRef.current.length
        ? Math.round(audioSamplesRef.current.reduce((sum, value) => sum + value, 0) / audioSamplesRef.current.length * 100)
        : 0;
      const finalWpm = finalMicMs > 1000 ? Math.round(answerWords / (finalMicMs / 60000)) : 0;
      const voiceMetrics = {
        spokenWordsDetected: speechWordsRef.current,
        transcriptWords: answerWords,
        estimatedWordsPerMinute: finalWpm,
        fillerWordCount: fillerCount,
        microphoneActiveSeconds: Math.round(finalMicMs / 1000),
        averageRelativeMicLevel: finalAverageLevel,
        note: "Approximate indicators from browser speech transcription and local microphone-level sampling; not a personality or employability assessment.",
      };

      const prompt = [
        "You are an expert interview coach. Evaluate this practice interview using the candidate's answers as evidence.",
        "Be specific, constructive and fair. Do not invent achievements or details.",
        "Return these sections with clear headings: Overall assessment, Score out of 100 with rationale, Answer quality, Technical accuracy, Structure (STAR/clear reasoning), Communication clarity, Strengths, Improvement priorities, Example of how to improve one answer, Three actions for the next practice.",
        "Treat transcript and microphone metrics as approximate delivery cues, not proof of ability.",
        "If a recorded audio sample is included, add a Voice delivery observations section. Describe only audible and actionable cues such as clarity of articulation, speaking pace, pause use and volume consistency. Do not infer emotion, confidence, honesty, personality, identity, health, age, ethnicity or other sensitive traits. Do not judge or rank accent.",
        "If camera stills are included, add a Visual presentation observations section. Comment only on directly observable, non-sensitive factors such as whether the face and upper body are in frame, camera framing, visible posture alignment and background distractions.",
        "Do NOT infer confidence, honesty, intelligence, personality, emotion, gender, age, ethnicity, disability, health or any protected/sensitive trait from appearance or voice. Do not judge attractiveness. Do not make a hiring recommendation.",
        "Still frames cannot establish sustained eye contact or movement over time; state when evidence is insufficient rather than guessing.",
        "If there are too few candidate answers, say the evidence is limited and avoid pretending to have measured skills that were not tested.",
        "Role: " + targetRole + ". Interview: " + interviewType + ". Difficulty: " + difficulty + ". Company style: " + companyStyle + ".",
        "Voice delivery metrics: " + JSON.stringify(voiceMetrics),
      ].join("\n");
      const context = "Interview transcript:\n" + buildHistory(transcript)
        + "\n\nVisual review: " + (visualFrames.length
          ? "Candidate opted in to a maximum of three temporary camera stills for observable framing and posture feedback."
          : "No camera frames were supplied.")
        + "\nAudio review: " + (audioReviewData
          ? "Candidate opted in to send a temporary microphone recording for voice delivery feedback."
          : "No audio recording was supplied.");
      const feedback = await askAI("interview performance evaluator", prompt, context, mediaItems);
      setReport(feedback);
      const scoreMatch = feedback.match(/(?:score|overall score)[^\d]{0,30}(\d{1,3})\s*\/\s*100/i);
      const score = scoreMatch ? Math.max(0, Math.min(100, Number(scoreMatch[1]))) : null;
      setSavedScore(score);
      await onSaveSession({
        type: interviewType,
        targetRole,
        difficulty,
        persona,
        companyStyle,
        durationSeconds: elapsedSeconds,
        transcript,
        voiceMetrics,
        visualReviewIncluded: visualFrames.length > 0,
        visualFrameCount: visualFrames.length,
        audioReviewIncluded: Boolean(audioReviewData),
        feedback,
        overallScore: score,
        createdAt: new Date().toISOString(),
      });
      setSavedSession(true);
      audioChunksRef.current = [];
      setPhase("report");
    } catch (caught) {
      setError(getError(caught));
    } finally {
      setLoading(false);
    }
  };

    const goBackToLobby = async () => {
    await stopMic();
    stopCamera();
    // Discard any temporary media when the learner exits without completing review.
    audioChunksRef.current = [];
    recordedAudioBytesRef.current = 0;
    visualSamplesRef.current = [];
    visualMarksRef.current = [];
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setPhase("lobby");
  };

    const recentHistory = useMemo(() => previousSessions.slice(0, 5), [previousSessions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <div className="eyebrow">INTERVIEW ACADEMY · SIMULATION ROOM</div>
          <h2 className="mt-1 font-[Manrope] text-2xl font-extrabold tracking-tight text-ink">
            {phase === "room" ? "Live interview room" : phase === "report" ? "Your interview review" : "Practise in a realistic room"}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
            {phase === "lobby"
              ? "Choose a role and interviewer style. Practise with voice, camera or text, then get an evidence-based improvement report."
              : phase === "room"
                ? "Answer naturally. Your interviewer will ask one question at a time and adapt follow-ups to your responses."
                : "Turn your practice evidence into a focused plan for your next attempt."}
          </p>
        </div>
        {phase !== "lobby" && (
          <button type="button" onClick={goBackToLobby} className={baseButton + " border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}>
            <ArrowLeft size={14}/> Back to setup
          </button>
        )}
      </div>

      {phase === "lobby" && (
        <div className="grid gap-5 xl:grid-cols-[1.4fr_.8fr]">
          <section className="card space-y-5 p-5 md:p-6">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Video size={17}/></span>
              <div><h3 className="text-sm font-extrabold">Configure your interview</h3><p className="text-[11px] text-muted">Personalise the simulation to your target role.</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs font-bold text-slate-600">Interview format
                <select className={baseField} value={interviewType} onChange={event => setInterviewType(event.target.value)}>
                  {INTERVIEW_TYPES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-600">Target job role
                <input className={baseField} value={targetRole} onChange={event => setTargetRole(event.target.value)} placeholder="e.g. Junior Data Analyst"/>
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-600">Difficulty
                <select className={baseField} value={difficulty} onChange={event => setDifficulty(event.target.value)}>
                  <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
                </select>
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-600">Interviewer personality
                <select className={baseField} value={persona} onChange={event => setPersona(event.target.value)}>
                  {PERSONAS.map(item => <option key={item.id} value={item.id}>{item.id}</option>)}
                </select>
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-600 sm:col-span-2">Company / interview style
                <input className={baseField} value={companyStyle} onChange={event => setCompanyStyle(event.target.value)} placeholder="Product, consulting, fintech, startup..."/>
              </label>
              <label className="space-y-1.5 text-xs font-bold text-slate-600 sm:col-span-2">Optional job description
                <textarea className={baseField + " min-h-24 resize-y"} value={jobDescription} onChange={event => setJobDescription(event.target.value)} placeholder="Paste the job description to tailor questions to its actual skills and responsibilities."/>
              </label>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
              <div className="flex items-start gap-3">
                <input id="visual-consent" type="checkbox" checked={visualConsent} onChange={event => setVisualConsent(event.target.checked)} className="mt-0.5 h-4 w-4 accent-indigo-600"/>
                <label htmlFor="visual-consent" className="text-xs leading-5 text-indigo-950">
                  <span className="font-extrabold">Include optional camera presentation review.</span> If I turn on my camera, up to three small still frames may be sent to Gemini at the end for neutral feedback about framing, visible posture and background. The app does not record or save video or images. Leave unchecked for no visual analysis.
                </label>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
              <div className="flex items-start gap-3">
                <input id="audio-consent" type="checkbox" checked={audioConsent} onChange={event => setAudioConsent(event.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600"/>
                <label htmlFor="audio-consent" className="text-xs leading-5 text-emerald-950">
                  <span className="font-extrabold">Include optional voice delivery review.</span> While the microphone is on, audio is temporarily recorded in browser memory and sent to Gemini at the end for feedback on articulation, pauses, pace and volume consistency. It is not saved in Academy history. Maximum 5 MB per interview. Leave unchecked for transcript-only feedback.
                </label>
              </div>
            </div>
            <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <p className="max-w-md text-[11px] leading-5 text-muted">Camera and microphone stay off until you enable them in the room. You can always use text-only mode.</p>
              <button type="button" disabled={!targetRole.trim()} onClick={() => void startInterview()} className={baseButton + " bg-brand text-white shadow-sm shadow-indigo-100 hover:bg-brand-dark"}>
                <Play size={14}/> Enter interview room
              </button>
            </div>
          </section>
          <aside className="space-y-4">
            <section className="card p-5">
              <div className="eyebrow">WHAT HAPPENS IN THE ROOM</div>
              <div className="mt-4 space-y-4">
                {[
                  ["Adaptive questions", "The interviewer asks one question, listens to your answer and chooses a relevant follow-up."],
                  ["Voice practice", "Speak naturally, see live transcription and review estimated pace and filler words."],
                  ["Camera review", "When explicitly enabled, a few still frames support neutral framing and posture feedback."],
                  ["Improvement report", "Get strengths, gaps, answer structure advice and practical next steps."],
                ].map((item, index) => <div className="flex gap-3" key={item[0]}><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[11px] font-extrabold text-indigo-600">{index + 1}</span><div><div className="text-xs font-bold text-slate-800">{item[0]}</div><p className="mt-1 text-[11px] leading-5 text-muted">{item[1]}</p></div></div>)}
              </div>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">Recent practice</h3><span className="text-[10px] text-muted">{previousSessions.length} saved</span></div>
              {recentHistory.length ? <div className="mt-3 divide-y divide-slate-100">{recentHistory.map((session, index) => <div className="py-3" key={String(session.id || index)}><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-800">{String(session.targetRole || "Interview practice")}</span><span className="text-[10px] font-bold text-indigo-600">{session.overallScore == null ? "Reviewed" : String(session.overallScore) + "/100"}</span></div><p className="mt-1 text-[10px] text-muted">{String(session.type || "Interview")} · {String(session.createdAt || "").slice(0, 10)}</p></div>)}</div> : <p className="mt-3 text-xs leading-5 text-muted">Your completed sessions and feedback will appear here.</p>}
            </section>
          </aside>
        </div>
      )}

      {phase === "room" && (
        <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="relative min-h-64 overflow-hidden rounded-2xl bg-gradient-to-br from-[#18264f] via-[#263a72] to-[#4d5db4] p-5 text-white shadow-soft">
                <div className="absolute -right-10 -top-14 h-56 w-56 rounded-full border-[28px] border-white/10"/>
                <div className="relative flex h-full min-h-56 flex-col items-center justify-center text-center">
                  <div className={"mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-lg " + (speaking ? "ring-4 ring-indigo-200/60" : "")}>
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15"><Sparkles size={29}/></div>
                  </div>
                  <div className="text-sm font-extrabold">{persona} interviewer</div>
                  <div className="mt-1 text-[11px] text-indigo-100">{speaking ? "Speaking now" : loading ? "Preparing the next question..." : "Listening to your response"}</div>
                  <div className="mt-4 flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[10px] text-indigo-50"><span className={"h-1.5 w-1.5 rounded-full " + (loading ? "animate-pulse bg-amber-300" : "bg-emerald-300")}/>{currentRound}</div>
                </div>
                <div className="absolute bottom-3 left-4 text-[10px] font-semibold text-white/65">AI INTERVIEWER</div>
              </div>
              <div className="relative min-h-64 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <video ref={videoRef} autoPlay muted playsInline className={"h-full min-h-64 w-full object-cover [transform:scaleX(-1)] " + (cameraOn ? "block" : "hidden")}/>
                {!cameraOn && <div className="flex min-h-64 flex-col items-center justify-center p-5 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm"><CameraOff size={23}/></div><div className="mt-3 text-xs font-bold text-slate-700">Your camera is off</div><p className="mt-1 max-w-xs text-[10px] leading-5 text-muted">Turn it on when you are ready. The preview stays local to your browser.</p></div>}
                <div className="absolute bottom-3 left-3 rounded-lg bg-black/55 px-2.5 py-1.5 text-[10px] font-semibold text-white">{learnerName || "Candidate"} · You</div>
              </div>
            </div>

            <div className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700"><Clock3 size={15} className="text-indigo-500"/>{currentRound}<span className="text-slate-300">·</span><span className="font-mono tabular-nums">{formatTime(elapsedSeconds)}</span></div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={toggleMic} className={baseButton + " " + (micOn ? "bg-rose-600 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50")}>{micOn ? <Mic size={14}/> : <MicOff size={14}/>} {micOn ? "Mic live" : "Microphone"}</button>
                  <button type="button" onClick={() => void toggleCamera()} className={baseButton + " " + (cameraOn ? "bg-indigo-600 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50")}>{cameraOn ? <Camera size={14}/> : <VideoOff size={14}/>} {cameraOn ? "Camera on" : "Camera"}</button>
                  <button type="button" onClick={() => { if (voiceOn) window.speechSynthesis?.cancel(); setVoiceOn(value => !value); }} aria-label="Toggle interviewer voice" className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50">{voiceOn ? <Volume2 size={15}/> : <VolumeX size={15}/>}</button>
                </div>
              </div>
              {micOn && <div className="mt-3 flex items-center gap-3"><span className="text-[10px] font-semibold text-slate-500">Mic input</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: micLevel + "%" }}/></div><span className="w-8 text-right font-mono text-[10px] text-slate-500">{micLevel}%</span></div>}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted"><span className="inline-flex items-center gap-1"><ShieldCheck size={12}/> Media is opt-in</span><span>Speech is transcribed in-browser. Raw audio is sent only when you separately enable voice review; it is not saved in Academy history.</span></div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="card p-3"><div className="text-[10px] font-semibold text-muted">Estimated pace</div><div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{speechWpm || "—"} <span className="text-[10px] font-semibold text-muted">WPM</span></div></div>
              <div className="card p-3"><div className="text-[10px] font-semibold text-muted">Filler words</div><div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{fillerCount}</div></div>
              <div className="card p-3"><div className="text-[10px] font-semibold text-muted">Input level</div><div className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{averageMicLevel ? averageMicLevel + "%" : "—"}</div></div>
            </div>
            <p className="text-[10px] leading-5 text-muted">Voice indicators are approximate and device-dependent. They measure transcript pace, common filler words and relative microphone level—not accent quality, emotion or personality.</p>
          </div>

          <section className="card flex min-h-[620px] flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div><div className="text-xs font-extrabold text-slate-800">Interview conversation</div><div className="mt-0.5 text-[10px] text-muted">One question at a time · Adaptive follow-ups</div></div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">LIVE SESSION</span>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {!transcript.length && <p className="text-xs text-muted">Preparing your first question...</p>}
              {transcript.map((turn, index) => <div className={"max-w-[92%] rounded-2xl p-3 text-xs leading-6 " + (turn.role === "candidate" ? "ml-auto bg-indigo-600 text-white" : "mr-auto bg-slate-100 text-slate-800")} key={turn.timestamp + "-" + index}><div className={"mb-1 text-[10px] font-bold " + (turn.role === "candidate" ? "text-indigo-100" : "text-slate-500")}>{turn.agent} · {turn.roundName}</div>{turn.content}</div>)}
              {loading && <div className="mr-auto inline-flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-[11px] text-slate-500"><span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500"/> Interviewer is thinking...</div>}
              {error && <div className="rounded-xl border border-rose-100 bg-rose-50 p-3 text-[11px] leading-5 text-rose-700">{error}</div>}
            </div>
            <form onSubmit={submitAnswer} className="border-t border-slate-100 p-3">
              <textarea value={answerDraft} onChange={event => setAnswerDraft(event.target.value)} rows={3} placeholder="Speak with the microphone or type your answer here..." className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs leading-5 outline-none focus:border-indigo-300"/>
              <div className="mt-2 flex flex-wrap justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {interviewType === "Full placement" && <button type="button" disabled={loading || !candidateTurns.length} onClick={() => void advanceRound()} className={baseButton + " border border-indigo-100 bg-indigo-50 text-indigo-700"}>Next round <ChevronRight size={13}/></button>}
                  <button type="button" onClick={goBackToLobby} className={baseButton + " border border-slate-200 bg-white text-slate-600"}>Exit room</button>
                </div>
                <button type="submit" disabled={loading || !answerDraft.trim()} className={baseButton + " bg-brand text-white hover:bg-brand-dark"}><Send size={13}/> Send answer</button>
              </div>
            </form>
            <div className="border-t border-slate-100 p-3">
              <button type="button" disabled={loading || !candidateTurns.length} onClick={() => void finishInterview()} className={baseButton + " w-full bg-rose-600 text-white hover:bg-rose-700"}><PhoneOff size={14}/> End interview & get feedback</button>
            </div>
          </section>
        </div>
      )}

      {phase === "report" && (
        <section className="card space-y-5 p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div><div className="eyebrow">PERSONALISED PRACTICE REVIEW</div><h3 className="mt-1 font-[Manrope] text-xl font-extrabold">Interview performance report</h3><p className="mt-1 text-xs text-muted">{targetRole} · {interviewType} · {difficulty}</p></div>
            <div className="text-right"><div className="text-3xl font-extrabold text-indigo-600">{savedScore == null ? "—" : savedScore + "/100"}</div><div className="text-[10px] text-muted">AI coaching score</div></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl bg-indigo-50 p-3"><div className="text-[10px] font-semibold text-indigo-700">Estimated speaking pace</div><div className="mt-1 text-lg font-extrabold text-indigo-950">{speechWpm || "—"} WPM</div></div>
            <div className="rounded-xl bg-amber-50 p-3"><div className="text-[10px] font-semibold text-amber-700">Filler words in answers</div><div className="mt-1 text-lg font-extrabold text-amber-950">{fillerCount}</div></div>
            <div className="rounded-xl bg-emerald-50 p-3"><div className="text-[10px] font-semibold text-emerald-700">Visual review</div><div className="mt-1 text-lg font-extrabold text-emerald-950">{visualConsent && visualMarksRef.current.length ? "Included" : "Not included"}</div></div>
            <div className="rounded-xl bg-violet-50 p-3"><div className="text-[10px] font-semibold text-violet-700">Audio review</div><div className="mt-1 text-lg font-extrabold text-violet-950">{audioConsent ? "Opted in" : "Not included"}</div></div>
          </div>
          <div className="whitespace-pre-wrap rounded-2xl bg-slate-50 p-4 text-xs leading-6 text-slate-700">{report || (loading ? "Preparing your feedback..." : "No report available yet.")}</div>
          {savedSession && <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle2 size={15}/> Session saved to your practice history.</div>}
          {error && <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={goBackToLobby} className={baseButton + " border border-slate-200 bg-white text-slate-700"}><ArrowLeft size={14}/> Back to interview setup</button>
            <button type="button" onClick={() => void startInterview()} className={baseButton + " bg-brand text-white hover:bg-brand-dark"}><Play size={14}/> Practise again</button>
          </div>
          <p className="text-[10px] leading-5 text-muted">This is practice coaching based on the supplied answers and optional media samples. It is not a validated employability score or a hiring decision.</p>
        </section>
      )}
    </div>
  );
}
