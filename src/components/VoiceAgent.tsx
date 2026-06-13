"use client";

import { useEffect, useRef, useState } from "react";

type TranscriptMessage = {
  id: string;
  role: "patient" | "ai";
  text: string;
};

type GeminiHistoryMessage = {
  role: "user" | "model";
  text: string;
};

type SpeechRecognitionResultEvent = Event & {
  results: SpeechRecognitionResultList;
};

type SpeechRecognitionErrorEvent = Event & {
  error: string;
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const STORAGE_KEY = "hospital-voice-agent-transcript";

export default function VoiceAgent() {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isCallActiveRef = useRef(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      try {
        setTranscript(JSON.parse(saved) as TranscriptMessage[]);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transcript));
  }, [transcript]);

  const addMessage = (role: "patient" | "ai", text: string) => {
    setTranscript((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        role,
        text,
      },
    ]);
  };

  const speakText = (text: string): Promise<void> => {
    return new Promise((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);

      utterance.lang = "en-US";
      utterance.rate = 1;
      utterance.pitch = 1;

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        resolve();
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        resolve();
      };

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    });
  };

  const buildHistory = (): GeminiHistoryMessage[] => {
    return transcript.map((msg) => ({
      role: msg.role === "patient" ? "user" : "model",
      text: msg.text,
    }));
  };

  const sendToAI = async (patientText: string) => {
    try {
      setError(null);

      const response = await fetch("/api/voice-agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: patientText,
          history: buildHistory(),
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
        details?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(data.details || data.error || "AI reply failed");
      }

      addMessage("ai", data.reply);
      await speakText(data.reply);

      if (isCallActiveRef.current) {
        recognitionRef.current?.start();
      }
    } catch (err) {
      console.error("Voice agent AI error:", err);
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  const setupSpeechRecognition = () => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setError(
        "Speech recognition is not supported in this browser. Please use Chrome.",
      );
      return null;
    }

    const recognition = new SpeechRecognitionAPI();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      setError("Speech recognition error. Please try again.");
    };

    recognition.onresult = async (event) => {
      const patientText = event.results[0]?.[0]?.transcript?.trim();

      if (!patientText) return;

      addMessage("patient", patientText);
      await sendToAI(patientText);
    };

    return recognition;
  };

  const startCall = async () => {
    try {
      setError(null);

      await navigator.mediaDevices.getUserMedia({ audio: true });

      const recognition = setupSpeechRecognition();

      if (!recognition) return;

      recognitionRef.current = recognition;
      isCallActiveRef.current = true;
      setIsCallActive(true);

      const welcome = "Welcome to City Hospital. How can I help you?";
      addMessage("ai", welcome);

      await speakText(welcome);

      recognition.start();
    } catch (err) {
      console.error("Microphone permission error:", err);
      setError("Please allow microphone permission to start the call.");
    }
  };

  const stopCall = () => {
    isCallActiveRef.current = false;
    setIsCallActive(false);
    setIsListening(false);
    setIsSpeaking(false);

    recognitionRef.current?.stop();
    window.speechSynthesis.cancel();
  };

  const clearTranscript = () => {
    setTranscript([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <section className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6">
        <p className="text-sm font-medium text-blue-600">
          Week 1 Voice Agent Demo
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          AI Hospital Voice Receptionist
        </h1>

        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Click start call, speak through your browser microphone, and the AI
          receptionist will reply using Gemini and browser speech.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={startCall}
          disabled={isCallActive}
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          Start Call
        </button>

        <button
          type="button"
          onClick={stopCall}
          disabled={!isCallActive}
          className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
        >
          Stop Call
        </button>

        <button
          type="button"
          onClick={clearTranscript}
          className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Clear Transcript
        </button>
      </div>

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <StatusCard
          title="Call"
          value={isCallActive ? "Active" : "Stopped"}
          active={isCallActive}
        />

        <StatusCard
          title="Microphone"
          value={isListening ? "Listening" : "Not Listening"}
          active={isListening}
        />

        <StatusCard
          title="AI Voice"
          value={isSpeaking ? "Speaking" : "Idle"}
          active={isSpeaking}
        />
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">
            Conversation Transcript
          </h2>

          <span className="text-xs text-slate-500">
            {transcript.length} messages
          </span>
        </div>

        {transcript.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            No conversation yet. Click Start Call to begin.
          </div>
        ) : (
          <div className="max-h-[450px] space-y-3 overflow-y-auto pr-2">
            {transcript.map((message) => (
              <div
                key={message.id}
                className={`max-w-[85%] rounded-xl p-3 text-sm ${
                  message.role === "patient"
                    ? "ml-auto bg-blue-600 text-white"
                    : "mr-auto border border-slate-200 bg-white text-slate-800"
                }`}
              >
                <p
                  className={`mb-1 text-xs font-semibold uppercase tracking-wide ${
                    message.role === "patient"
                      ? "text-blue-100"
                      : "text-slate-500"
                  }`}
                >
                  {message.role === "patient" ? "Patient" : "AI Receptionist"}
                </p>

                <p>{message.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function StatusCard({
  title,
  value,
  active,
}: {
  title: string;
  value: string;
  active: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {title}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            active ? "bg-green-500" : "bg-slate-300"
          }`}
        />

        <p className="font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}