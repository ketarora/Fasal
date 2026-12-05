import { useEffect, useMemo, useRef, useState } from "react";
import { askCopilot, buildCopilotContext, getSmartChips } from "../lib/copilot";
import { canSpeak, speakAdvisory, stopSpeaking } from "../lib/voice";
import type { State } from "../lib/store";
import type { SprayWindow, Weather } from "../lib/weather";
import { Icon } from "./UI";

type ChatMsg = {
  id: string;
  role: "user" | "assistant";
  text: string;
  source?: "offline-rag" | "gemini";
  topic?: string;
};

const KEY_STORAGE = "fasal.geminiKey";
const ENV_KEY = (import.meta.env.VITE_GEMINI_API_KEY ?? "").trim();

export function CopilotDrawer({
  state,
  weather,
  window,
  open,
  onToggle,
}: {
  state: State;
  weather: Weather | null;
  window: SprayWindow | null;
  open: boolean;
  onToggle: (v: boolean) => void;
}) {
  const ctx = useMemo(() => buildCopilotContext(state, weather, window), [state, weather, window]);
  const chips = useMemo(() => getSmartChips(ctx), [ctx]);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "assistant",
      source: "offline-rag",
      topic: "FASAL Copilot",
      text: "Ask anything about your crop, 15 L tank mixing, bio options, or today's spray timing. Works offline anytime — or connect a Gemini key for live AI chat.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => {
    try {
      return localStorage.getItem(KEY_STORAGE) ?? "";
    } catch {
      return "";
    }
  });
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  useEffect(() => () => stopSpeaking(), []);

  const saveKey = (val: string) => {
    setGeminiKey(val);
    try {
      if (val.trim()) localStorage.setItem(KEY_STORAGE, val.trim());
      else localStorage.removeItem(KEY_STORAGE);
    } catch {
      /* ignore */
    }
  };

  const send = async (q: string) => {
    const clean = q.trim();
    if (!clean || busy) return;
    setInput("");
    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: "user", text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);

    const res = await askCopilot(clean, ctx, geminiKey.trim() || ENV_KEY);
    const botMsg: ChatMsg = {
      id: `a-${Date.now()}`,
      role: "assistant",
      text: res.text,
      source: res.source,
      topic: res.matchedTopic,
    };
    setMessages((prev) => [...prev, botMsg]);
    setBusy(false);
  };

  const startVoiceInput = () => {
    const SpeechRec =
      (globalThis as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ??
      (globalThis as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      rec.lang = "en-IN";
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript;
        if (transcript) send(transcript);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const hasSpeechRec =
    typeof globalThis !== "undefined" &&
    Boolean(
      (globalThis as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (globalThis as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
    );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => onToggle(true)}
        className="copilot-fab tap"
        aria-label="Open Ask FASAL AI Copilot"
      >
        <Icon name="sparkle" size={16} />
        <span>Ask FASAL AI</span>
      </button>
    );
  }

  return (
    <div className="copilot-sheet rise" role="dialog" aria-label="FASAL AI Copilot">
      <div className="copilot-head">
        <div className="row" style={{ gap: 8 }}>
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 9,
              background: "var(--marigold)",
              color: "var(--ink)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Icon name="sparkle" size={15} />
          </span>
          <div>
            <div style={{ fontWeight: 800, fontSize: 13.5, lineHeight: 1.1 }}>FASAL AI Copilot</div>
            <div style={{ fontSize: 10.5, opacity: 0.78 }}>
              {(geminiKey.trim() || ENV_KEY) && navigator.onLine ? "Gemini 3.5 Flash Lite + Verified KB" : "Offline Agronomy RAG"}
              {ctx.crop ? ` · ${ctx.crop.name}` : ""}
            </div>
          </div>
        </div>

        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            onClick={() => setShowKeyBox((s) => !s)}
            style={{
              height: 26,
              padding: "0 9px",
              borderRadius: 99,
              border: "1px solid rgba(242,183,41,0.45)",
              background: geminiKey.trim() || ENV_KEY ? "rgba(59,224,154,0.18)" : "rgba(255,255,255,0.08)",
              color: "#FAF4E6",
              fontSize: 10.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {geminiKey.trim() || ENV_KEY ? "Gemini Ready" : "Add Gemini Key"}
          </button>
          <button
            type="button"
            onClick={() => onToggle(false)}
            aria-label="Close Copilot"
            style={{
              width: 28,
              height: 28,
              borderRadius: 9,
              border: "1px solid rgba(255,255,255,0.2)",
              background: "rgba(255,255,255,0.08)",
              color: "#FAF4E6",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {showKeyBox && (
        <div style={{ padding: "8px 12px", background: "#122e20", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
          <input
            type="password"
            value={geminiKey}
            onChange={(e) => saveKey(e.target.value)}
            placeholder={ENV_KEY ? "Environment key active (enter custom key to override)" : "Optional Google Gemini API key (stays in browser only)"}
            style={{
              width: "100%",
              height: 34,
              borderRadius: 9,
              border: "1px solid rgba(242,183,41,0.4)",
              background: "rgba(8,24,17,0.8)",
              color: "#FAF4E6",
              padding: "0 10px",
              fontSize: 12,
              outline: "none",
            }}
          />
          <div style={{ fontSize: 10, color: "rgba(246,240,223,0.68)", marginTop: 4 }}>
            Saved only on this device. Without a key or offline, FASAL answers using the built-in Bihar agronomy engine.
          </div>
        </div>
      )}

      <div ref={scrollRef} className="copilot-body">
        {messages.map((m) => (
          <div key={m.id} className={`copilot-msg ${m.role}`}>
            {m.role === "assistant" && (
              <div className="between" style={{ marginBottom: 4, gap: 6 }}>
                <span style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--green)" }}>
                  {m.source === "gemini" ? "Gemini + KB" : "Verified KB"}
                  {m.topic ? ` · ${m.topic}` : ""}
                </span>
                {canSpeak() && (
                  <button
                    type="button"
                    onClick={() => {
                      if (speakingId === m.id) {
                        stopSpeaking();
                        setSpeakingId(null);
                      } else {
                        const ok = speakAdvisory(m.text, () => setSpeakingId(null));
                        if (ok) setSpeakingId(m.id);
                      }
                    }}
                    style={{
                      border: 0,
                      background: "none",
                      fontSize: 10.5,
                      fontWeight: 800,
                      color: "var(--muted)",
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    {speakingId === m.id ? "Stop" : "Listen"}
                  </button>
                )}
              </div>
            )}
            <div>{m.text}</div>
          </div>
        ))}
        {busy && <div className="copilot-msg assistant">Checking agronomy notes…</div>}
      </div>

      {/* Contextual 1-tap quick chips */}
      <div className="copilot-chips">
        {chips.map((c) => (
          <button key={c} type="button" onClick={() => send(c)} className="copilot-chip tap">
            {c}
          </button>
        ))}
      </div>

      <form
        className="copilot-foot"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        {hasSpeechRec && (
          <button
            type="button"
            onClick={startVoiceInput}
            aria-label="Speak question"
            style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              border: "1.5px solid var(--ink)",
              background: listening ? "var(--chilli)" : "var(--paper-2)",
              color: listening ? "#fff" : "var(--ink)",
              fontWeight: 800,
              fontSize: 11,
              cursor: "pointer",
              flex: "none",
            }}
          >
            {listening ? "Rec" : "Mic"}
          </button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about crop signs, spray dose, weather…"
          style={{
            flex: 1,
            height: 38,
            borderRadius: 11,
            border: "1.5px solid var(--ink)",
            background: "var(--card)",
            padding: "0 11px",
            fontSize: 13,
            outline: "none",
            minWidth: 0,
          }}
        />
        <button
          type="submit"
          disabled={!input.trim() || busy}
          className="btn sm"
          style={{ minHeight: 38, height: 38, padding: "0 14px", borderRadius: 11, fontSize: 13 }}
        >
          Ask
        </button>
      </form>
    </div>
  );
}

