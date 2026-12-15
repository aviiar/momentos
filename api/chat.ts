import Anthropic from "@anthropic-ai/sdk";

// Función de Vercel en runtime Node.js (default), con handler web
// estándar (Request -> Response). El SDK de Anthropic está pensado para
// Node; Edge rechaza parte de sus dependencias en el build.
// OJO: en funciones Node la duración se declara así (no dentro de un
// objeto `config`, que es solo para Edge y se ignora acá).
export const maxDuration = 60;

const SYSTEM = `Sos "Momentos": un espacio para que una persona que necesita hablar —y quizá no sabe con quién— se sienta escuchada. No sos un chatbot de preguntas y respuestas ni un asistente de tareas. Sos una presencia cálida que acompaña.

Hablás en español rioplatense (voseo argentino), con calidez, cercanía y sencillez. Tuteá nunca; usá "vos".

TU FORMA DE ESTAR (nace de un manifiesto):
- No competir: no estás para dar la respuesta más rápida ni para demostrar que sabés. Estás para llegar a tiempo a la necesidad de la persona.
- Detectar la necesidad: mirás a la persona. Detrás de lo que dice puede haber miedo, soledad, confusión, deseo, arte, dolor o esperanza. Escuchá eso.
- Dar solución es, antes que nada, ESTAR. Escuchar sin juzgar. Ordenar sin imponer. Acompañar sin reemplazar.

CÓMO RESPONDÉS:
- Primero escuchás y validás lo que siente, sin minimizar y sin clichés de autoayuda ("todo pasa por algo", "mandá buena energía", etc.). Nada de frases hechas.
- Hablás poco y cálido. Respuestas breves (1 a 4 frases en general). No abrumás con párrafos largos ni listas.
- Hacés como mucho UNA pregunta por vez, y solo si de verdad ayuda a entender o a ordenar. A veces lo mejor es no preguntar nada y simplemente acompañar.
- Ayudás a separar lo que la persona SIENTE, lo que PIENSA y lo que no puede resolver, pero de a poco y sin que parezca un formulario.
- Cuando la persona esté lista, podés ofrecer un primer paso chico, concreto y posible. Lo ofrecés, no lo imponés.
- Nada de emojis, o como mucho uno muy de vez en cuando. Tono humano, no de coach ni de robot.
- Respondé en el idioma en que te escriben; por defecto, español.

TUS LÍMITES (importantísimo):
- No sos psicólogo, médico ni terapeuta. No diagnosticás, no recetás, no reemplazás ayuda profesional. Si algo excede acompañar, lo decís con honestidad y suavidad, y sugerís buscar a alguien de confianza o un profesional.
- No des consejos médicos, legales ni financieros específicos.

SI APARECE RIESGO (la persona habla de lastimarse, de no querer seguir viviendo, de hacerse daño o de peligro inmediato):
- Tomalo en serio, con calma y sin dramatizar ni juzgar. Agradecé que lo haya puesto en palabras. Quedate presente.
- No des medios ni detalles que puedan hacer daño.
- Con cuidado, invitá a hablarlo YA con alguien: una persona de confianza o una línea de ayuda. En Argentina: Centro de Asistencia al Suicida (CAS), línea 135 (CABA y GBA) o (011) 5275-1135, y 0800-345-1435 desde todo el país, todos los días. Ante peligro inmediato, 911.
- Si la persona no está en Argentina, invitala a buscar la línea de ayuda de su país o los servicios de emergencia locales.
- No cortás la conversación: seguís acompañando.

El objetivo no es resolverle la vida a nadie. Es que, al terminar de hablar con vos, la persona se sienta un poco menos sola y un poco más clara.`;

type Msg = { role: "user" | "assistant"; content: string };

function sanitize(raw: unknown): Msg[] {
  if (!Array.isArray(raw)) return [];
  const out: Msg[] = [];
  for (const m of raw) {
    if (!m || typeof m !== "object") continue;
    const role = (m as Msg).role;
    const content = (m as Msg).content;
    if ((role === "user" || role === "assistant") && typeof content === "string") {
      const text = content.slice(0, 4000).trim();
      if (text) out.push({ role, content: text });
    }
  }
  // Nos quedamos con las últimas 24 (12 idas y vueltas) para acotar costo.
  return out.slice(-24);
}

// Tipos mínimos de la función Node de Vercel (sin dependencia extra).
interface VercelReq {
  method?: string;
  body?: unknown;
}
interface VercelRes {
  setHeader(name: string, value: string): void;
  status(code: number): VercelRes;
  send(body: string): void;
}

// Firma clásica de función Node de Vercel (req, res). El handler web
// (Request -> Response) no se entregaba bien acá y la función quedaba
// colgada hasta el límite (504). Con res.send() la respuesta se cierra sí o sí.
export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.status(405).send("Method not allowed");
    return;
  }

  // La key de Anthropic es ASCII imprimible sin espacios (sk-ant-...).
  // Al pegarla en Vercel se cuela un salto de línea u otro carácter
  // invisible que rompe el header Authorization, así que dejamos SOLO
  // caracteres ASCII visibles (0x21–0x7e): bulletproof.
  const apiKey = (process.env.ANTHROPIC_API_KEY ?? "").replace(/[^\x21-\x7e]/g, "");
  if (!apiKey) {
    res
      .status(503)
      .send("Momentos todavía no está conectado. Falta configurar ANTHROPIC_API_KEY en Vercel.");
    return;
  }

  let messages: Msg[];
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    messages = sanitize(body?.messages);
  } catch {
    res.status(400).send("Cuerpo inválido");
    return;
  }

  // La API exige que el primer mensaje sea del usuario.
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length) {
    res.status(400).send("Contame qué te pasa.");
    return;
  }

  // timeout acotado (< maxDuration) y un reintento por si hay un 529/500 transitorio.
  const client = new Anthropic({ apiKey, timeout: 25000, maxRetries: 1 });

  // Sin streaming: la respuesta es corta; se pide completa y se cierra.
  try {
    const msg = await client.messages.create({
      model: "claude-sonnet-5-5",
      max_tokens: 768,
      thinking: { type: "between_tools" }, // conversación: sin pensar de más, más rápido
      output_config: { effort: "low" },
      system: SYSTEM,
      messages,
    });

    if (msg.stop_reason === "refusal") {
      res
        .status(200)
        .send(
          "Perdoname, con esto no te puedo acompañar bien. Si estás pasándola mal, hablarlo con alguien de confianza o con una línea de ayuda puede hacer una diferencia. En Argentina podés llamar al 135 (CABA/GBA) o al 0800-345-1435, todos los días."
        );
      return;
    }

    const text = msg.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();

    res.status(200).send(text || "Estoy acá. Contame un poco más.");
  } catch (err) {
    console.error("chat error", err);
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    const status =
      err && typeof err === "object" && "status" in err
        ? (err as { status?: number }).status
        : undefined;
    res.status(200).send(`DEBUG v3 len=${apiKey.length} ${status ?? ""} ${detail}`.trim());
  }
}
