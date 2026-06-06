import { useState, useEffect, useRef } from "react";
import { STATES, MANIFESTO, type MomentState } from "./data";

type Phase = "intro" | "choose" | "write" | "order" | "step";

export default function App() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [state, setState] = useState<MomentState | null>(null);
  const [moment, setMoment] = useState("");
  const [answers, setAnswers] = useState<string[]>([]);

  function reset() {
    setState(null);
    setMoment("");
    setAnswers([]);
    setPhase("choose");
  }

  return (
    <div className="app">
      <Aurora />
      <header className="topbar">
        <button className="brand" onClick={() => setPhase("intro")}>
          <span className="brand-dot" /> Momentos
        </button>
        <nav className="topnav">
          <a href="#manifiesto">Manifiesto</a>
          <button className="ghost" onClick={() => setPhase("choose")}>
            Empezar
          </button>
        </nav>
      </header>

      <main className="stage">
        {phase === "intro" && <Intro onStart={() => setPhase("choose")} />}
        {phase === "choose" && (
          <Choose
            onPick={(s) => {
              setState(s);
              setPhase("write");
            }}
          />
        )}
        {phase === "write" && state && (
          <WriteMoment
            state={state}
            value={moment}
            onChange={setMoment}
            onBack={() => setPhase("choose")}
            onNext={() => {
              setAnswers(new Array(state.ordering.length).fill(""));
              setPhase("order");
            }}
          />
        )}
        {phase === "order" && state && (
          <Order
            state={state}
            answers={answers}
            onChange={setAnswers}
            onBack={() => setPhase("write")}
            onNext={() => setPhase("step")}
          />
        )}
        {phase === "step" && state && (
          <FirstStep
            state={state}
            moment={moment}
            answers={answers}
            onRestart={reset}
          />
        )}
      </main>

      <Manifesto />
      <Dedication />
      <footer className="footer">
        <p>No competir. Detectar necesidad. Dar solución.</p>
        <p className="muted">Una idea y obra de Nacho Saenz.</p>
        <p className="rights">© 2026 Momentos · Todos los derechos reservados.</p>
      </footer>
    </div>
  );
}

/* ---------- Fondo vivo y calmo ---------- */
function Aurora() {
  return (
    <div className="aurora" aria-hidden>
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
    </div>
  );
}

/* ---------- Intro ---------- */
function Intro({ onStart }: { onStart: () => void }) {
  return (
    <section className="hero reveal">
      <p className="eyebrow">Un lugar para ser escuchado</p>
      <h1 className="title">
        Momentos
      </h1>
      <p className="lead">
        No siempre necesitás una respuesta más rápida.
        <br />
        A veces necesitás claridad, calma, y que alguien
        <br />
        te ayude a ordenar lo que sentís.
      </p>

      <div className="pillars">
        <div className="pillar">
          <span className="pillar-num">01</span>
          <h3>No competir</h3>
          <p>No se trata de ganar una carrera, sino de llegar a tiempo a tu necesidad.</p>
        </div>
        <div className="pillar">
          <span className="pillar-num">02</span>
          <h3>Detectar necesidad</h3>
          <p>Mirarte a vos. Detrás de cada pregunta hay miedo, deseo, arte o esperanza.</p>
        </div>
        <div className="pillar">
          <span className="pillar-num">03</span>
          <h3>Dar solución</h3>
          <p>Estar. Escuchar sin juzgar. Ordenar sin imponer. Acompañar sin reemplazar.</p>
        </div>
      </div>

      <button className="cta" onClick={onStart}>
        Contame qué te pasa
        <span className="cta-arrow">→</span>
      </button>
      <p className="reassure">Tu momento queda en este dispositivo. Nada se envía a ningún lado.</p>
    </section>
  );
}

/* ---------- Elegir estado ---------- */
function Choose({ onPick }: { onPick: (s: MomentState) => void }) {
  return (
    <section className="choose reveal">
      <p className="step-kicker">Paso 1 · ¿Cómo estás ahora?</p>
      <h2 className="section-title">No hay respuesta incorrecta.</h2>
      <p className="section-sub">Elegí lo que más se parece a este momento tuyo.</p>
      <div className="cards">
        {STATES.map((s) => (
          <button key={s.id} className="state-card" onClick={() => onPick(s)}>
            <span className="state-emoji">{s.emoji}</span>
            <span className="state-label">{s.label}</span>
            <span className="state-verb">{s.verb} →</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------- Escribir el momento ---------- */
function WriteMoment({
  state,
  value,
  onChange,
  onBack,
  onNext,
}: {
  state: MomentState;
  value: string;
  onChange: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <section className="write reveal">
      <p className="step-kicker">Paso 2 · Te escucho</p>
      <div className="accompany">
        <span className="accompany-emoji">{state.emoji}</span>
        <p>{state.accompany}</p>
      </div>
      <label className="write-label">{state.prompt}</label>
      <textarea
        ref={ref}
        className="textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Escribí acá. Como te salga. Sin orden."
        rows={7}
      />
      <div className="actions">
        <button className="back" onClick={onBack}>
          ← Volver
        </button>
        <button className="cta small" disabled={value.trim().length < 2} onClick={onNext}>
          Ordenarlo juntos →
        </button>
      </div>
    </section>
  );
}

/* ---------- Ordenar ---------- */
function Order({
  state,
  answers,
  onChange,
  onBack,
  onNext,
}: {
  state: MomentState;
  answers: string[];
  onChange: (a: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  function set(i: number, v: string) {
    const next = [...answers];
    next[i] = v;
    onChange(next);
  }

  return (
    <section className="order reveal">
      <p className="step-kicker">Paso 3 · Ordenemos sin imponer</p>
      <h2 className="section-title">Separemos lo que se mezcló.</h2>
      <p className="section-sub">
        No hay que contestar todo. Solo lo que te haga sentir un poco más liviano/a.
      </p>
      <div className="order-list">
        {state.ordering.map((o, i) => (
          <div key={i} className="order-item">
            <div className="order-head">
              <span className="order-index">{i + 1}</span>
              <div>
                <h4>{o.title}</h4>
                <p>{o.question}</p>
              </div>
            </div>
            <input
              className="input"
              value={answers[i] ?? ""}
              onChange={(e) => set(i, e.target.value)}
              placeholder="Tu respuesta…"
            />
          </div>
        ))}
      </div>
      <div className="actions">
        <button className="back" onClick={onBack}>
          ← Volver
        </button>
        <button className="cta small" onClick={onNext}>
          Ver mi primer paso →
        </button>
      </div>
    </section>
  );
}

/* ---------- Primer paso / cierre ---------- */
function FirstStep({
  state,
  moment,
  answers,
  onRestart,
}: {
  state: MomentState;
  moment: string;
  answers: string[];
  onRestart: () => void;
}) {
  const filled = state.ordering
    .map((o, i) => ({ title: o.title, value: (answers[i] ?? "").trim() }))
    .filter((a) => a.value.length > 0);

  return (
    <section className="result reveal">
      <p className="step-kicker">Estás más cerca de lo que creías</p>
      <h2 className="section-title">Lo que hablamos, en orden.</h2>

      <div className="summary">
        <div className="summary-block">
          <span className="summary-tag">Tu momento</span>
          <p className="summary-text">“{moment.trim()}”</p>
        </div>
        {filled.length > 0 && (
          <div className="summary-grid">
            {filled.map((a, i) => (
              <div key={i} className="summary-cell">
                <span className="summary-cell-title">{a.title}</span>
                <p>{a.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="step-card">
        <span className="step-card-tag">Un primer paso, chico y posible</span>
        <p className="step-card-text">{state.firstStep}</p>
      </div>

      <div className="breathe">
        <span className="breathe-icon">◯</span>
        <p>{state.breathing}</p>
      </div>

      <div className="closing">
        <p>
          No vine a resolver tu vida por vos. Vine a recordarte qué tan alto podés
          llegar, y a acompañarte hasta que entiendas que muchas veces tu única
          limitación está en tu cabeza.
        </p>
      </div>

      <div className="actions center">
        <button className="ghost" onClick={onRestart}>
          Empezar otro momento
        </button>
      </div>
    </section>
  );
}

/* ---------- Manifiesto ---------- */
function Manifesto() {
  return (
    <section id="manifiesto" className="manifesto">
      <p className="step-kicker center">El porqué de todo esto</p>
      <div className="manifesto-body">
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
      </div>
    </section>
  );
}

/* ---------- Dedicatoria ---------- */
function Dedication() {
  return (
    <section className="dedication">
      <div className="dedication-card">
        <p className="ded-lead">
          Las empresas son iguales a la familia, y las personas nunca son
          accesorios: para alguien siempre somos indispensables, algo que se ama y
          de lo que no querés separarte.
        </p>
        <div className="ded-line" />
        <p className="ded-name">Para Ichu 🤍</p>
        <p className="ded-quote">“Yerba mala nunca muere.”</p>
        <p className="ded-quote soft">Dios se lleva a sus mejores soldados.</p>
      </div>
    </section>
  );
}
