import { useState, useRef, useEffect, useCallback } from "react";
import { OPENERS, MANIFESTO } from "./data";

type Role = "user" | "assistant";
interface Msg {
  role: Role;
  content: string;
}

export default function App() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [showManifesto, setShowManifesto] = useState(false);

  const started = messages.length > 0;
  const threadRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;

      const history = [...messages, { role: "user" as Role, content: text }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history }),
        });

        if (!res.ok || !res.body) {
          const fallback = await res.text().catch(() => "");
          pushAssistant(
            setMessages,
            fallback || "No puedo responder en este momento. Probá de nuevo en un rato. Acá sigo."
          );
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          const current = acc;
          setMessages((m) => {
            const next = [...m];
            next[next.length - 1] = { role: "assistant", content: current };
            return next;
          });
        }
      } catch {
        pushAssistant(
          setMessages,
          "Se cortó la conexión. Cuando quieras, volvé a escribirme. Acá estoy."
        );
      } finally {
        setBusy(false);
        composerRef.current?.focus();
      }
    },
    [messages, busy]
  );

  function reset() {
    setMessages([]);
    setInput("");
    setBusy(false);
    setShowManifesto(false);
    requestAnimationFrame(() => composerRef.current?.focus());
  }

  return (
    <div className={`app ${started ? "is-chat" : "is-intro"}`}>
      <Atmosphere />

      <header className="bar">
        <button className="wordmark" onClick={reset} aria-label="Momentos — volver al inicio">
          <span className="brand-dot" aria-hidden /> MOMENTOS
        </button>
        <nav className="bar-nav">
          <button className="link" onClick={() => setShowManifesto((v) => !v)}>
            {showManifesto ? "Cerrar" : "Manifiesto"}
          </button>
          {started && (
            <button className="link" onClick={reset}>
              Nuevo momento
            </button>
          )}
        </nav>
      </header>

      {showManifesto && <ManifestoPanel onClose={() => setShowManifesto(false)} />}

      {!started ? (
        <Intro onSend={send} input={input} setInput={setInput} composerRef={composerRef} busy={busy} />
      ) : (
        <Chat
          messages={messages}
          threadRef={threadRef}
          onSend={send}
          input={input}
          setInput={setInput}
          composerRef={composerRef}
          busy={busy}
        />
      )}
    </div>
  );
}

function pushAssistant(
  setMessages: React.Dispatch<React.SetStateAction<Msg[]>>,
  text: string
) {
  setMessages((m) => {
    const next = [...m];
    next[next.length - 1] = { role: "assistant", content: text };
    return next;
  });
}

/* ---------------- Intro ---------------- */
function Intro({
  onSend,
  input,
  setInput,
  composerRef,
  busy,
}: {
  onSend: (t: string) => void;
  input: string;
  setInput: (v: string) => void;
  composerRef: React.RefObject<HTMLTextAreaElement>;
  busy: boolean;
}) {
  useEffect(() => {
    composerRef.current?.focus();
  }, [composerRef]);

  return (
    <main className="intro">
      <div className="intro-core">
        <p className="kicker">Un lugar para ser escuchado</p>
        <h1 className="headline">
          ¿Necesitás hablar
          <br />y no sabés <em>con quién?</em>
        </h1>
        <p className="sub">
          Escribí lo que sea. Del otro lado te leo, con calma y sin juzgarte.
        </p>

        <Composer
          value={input}
          setValue={setInput}
          onSend={onSend}
          composerRef={composerRef}
          busy={busy}
          big
          placeholder="Escribí acá. Como te salga."
        />

        <div className="openers">
          <span className="openers-label">o empezá por acá</span>
          {OPENERS.map((o) => (
            <button key={o.id} className="opener" onClick={() => onSend(o.seed)} disabled={busy}>
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <footer className="intro-foot">
        <p className="note">
          No es terapia ni reemplaza ayuda profesional.{" "}
          <strong>Tus mensajes se usan solo para responderte; no quedan guardados.</strong>
        </p>
        <p className="dedication">Una idea y obra de Nacho Saenz. Para Ichu.</p>
      </footer>
    </main>
  );
}

/* ---------------- Chat ---------------- */
function Chat({
  messages,
  threadRef,
  onSend,
  input,
  setInput,
  composerRef,
  busy,
}: {
  messages: Msg[];
  threadRef: React.RefObject<HTMLDivElement>;
  onSend: (t: string) => void;
  input: string;
  setInput: (v: string) => void;
  composerRef: React.RefObject<HTMLTextAreaElement>;
  busy: boolean;
}) {
  return (
    <main className="chat">
      <div className="thread" ref={threadRef}>
        {messages.map((m, i) => {
          const streaming = busy && i === messages.length - 1 && m.role === "assistant";
          return (
            <div key={i} className={`turn turn-${m.role}`}>
              <span className="turn-tag">{m.role === "user" ? "Vos" : "Momentos"}</span>
              <p className="turn-text">
                {m.content}
                {streaming && <span className="typing" aria-label="escribiendo" />}
              </p>
            </div>
          );
        })}
      </div>
      <div className="composer-dock">
        <Composer
          value={input}
          setValue={setInput}
          onSend={onSend}
          composerRef={composerRef}
          busy={busy}
          placeholder="Seguí contándome…"
        />
      </div>
    </main>
  );
}

/* ---------------- Composer ---------------- */
function Composer({
  value,
  setValue,
  onSend,
  composerRef,
  busy,
  big,
  placeholder,
}: {
  value: string;
  setValue: (v: string) => void;
  onSend: (t: string) => void;
  composerRef: React.RefObject<HTMLTextAreaElement>;
  busy: boolean;
  big?: boolean;
  placeholder: string;
}) {
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend(value);
    }
  }

  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, big ? 220 : 150) + "px";
  }, [value, big, composerRef]);

  return (
    <form
      className={`composer ${big ? "composer-big" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        onSend(value);
      }}
    >
      <textarea
        ref={composerRef}
        className="composer-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        rows={1}
        disabled={busy}
      />
      <button
        className="composer-send"
        type="submit"
        disabled={busy || !value.trim()}
        aria-label="Enviar"
      >
        {busy ? "…" : "Hablar →"}
      </button>
    </form>
  );
}

/* ---------------- Humo que sigue al mouse ---------------- */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  tone: [number, number, number];
}

// tonos azules y grises
const TONES: [number, number, number][] = [
  [150, 182, 220], // azul suave
  [120, 142, 170], // gris azulado
  [92, 108, 134], // gris pizarra
  [186, 204, 228], // azul claro frío
];

function Atmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    // puntero con retardo => el humo queda atrás, fluyendo
    const target = { x: w / 2, y: h * 0.42 };
    const soft = { x: target.x, y: target.y, px: target.x, py: target.y };
    let hasPointer = false;
    let idle = Math.random() * 1000;

    function onMove(e: PointerEvent) {
      target.x = e.clientX;
      target.y = e.clientY;
      hasPointer = true;
    }
    window.addEventListener("pointermove", onMove, { passive: true });

    const parts: Particle[] = [];
    let raf = 0;
    let last = performance.now();

    function frame(now: number) {
      const dt = Math.min(now - last, 42);
      last = now;

      // sin mouse (o en reduce / mobile): deriva suave y autónoma
      if (!hasPointer || reduce) {
        idle += dt * 0.0005;
        target.x = w * (0.5 + 0.26 * Math.cos(idle * 0.7));
        target.y = h * (0.44 + 0.2 * Math.sin(idle));
      }

      soft.px = soft.x;
      soft.py = soft.y;
      soft.x += (target.x - soft.x) * 0.1;
      soft.y += (target.y - soft.y) * 0.1;
      const dx = soft.x - soft.px;
      const dy = soft.y - soft.py;
      const speed = Math.hypot(dx, dy);

      const emit = reduce ? 1 : Math.min(4, 1 + speed * 0.14);
      for (let i = 0; i < emit; i++) {
        const t = emit > 1 ? i / emit : 0;
        const tone = TONES[(Math.random() * TONES.length) | 0];
        parts.push({
          x: soft.px + dx * t + (Math.random() - 0.5) * 16,
          y: soft.py + dy * t + (Math.random() - 0.5) * 16,
          vx: dx * 0.045 + (Math.random() - 0.5) * 0.22,
          vy: dy * 0.045 + (Math.random() - 0.5) * 0.22 - 0.07,
          life: 0,
          max: 1700 + Math.random() * 1800,
          r: 28 + Math.random() * 52,
          tone,
        });
      }

      ctx!.clearRect(0, 0, w, h);
      ctx!.globalCompositeOperation = "lighter";
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        const k = p.life / p.max;
        if (k >= 1) {
          parts.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt * 0.06;
        p.y += p.vy * dt * 0.06;
        p.vy -= 0.0005 * dt; // flota hacia arriba, como humo
        const fade = Math.sin(k * Math.PI);
        const r = p.r * (0.55 + k);
        const a = fade * 0.085;
        const [R, G, B] = p.tone;
        const g = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(${R},${G},${B},${a})`);
        g.addColorStop(1, `rgba(${R},${G},${B},0)`);
        ctx!.fillStyle = g;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx!.fill();
      }
      if (parts.length > 440) parts.splice(0, parts.length - 440);

      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="smoke" aria-hidden />;
}

/* ---------------- Manifiesto ---------------- */
function ManifestoPanel({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="manifesto-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Manifiesto"
      onClick={onClose}
    >
      <div className="manifesto-modal" onClick={(e) => e.stopPropagation()}>
        <button className="manifesto-close" onClick={onClose} aria-label="Cerrar">
          ×
        </button>
        <div className="manifesto-body">
          <p className="kicker">El porqué de todo esto</p>
          {MANIFESTO.split("\n\n").map((para, i) => (
            <p key={i} className="manifesto-para">
              {para.split("\n").map((line, j) => (
                <span key={j}>
                  {line}
                  <br />
                </span>
              ))}
            </p>
          ))}
          <p className="dedication">Una idea y obra de Nacho Saenz. Para Ichu.</p>
        </div>
      </div>
    </div>
  );
}
