import Anthropic from "@anthropic-ai/sdk";

// Función de Vercel en runtime Node.js, con handler web estándar
// (Request -> Response) y streaming. El SDK de Anthropic está pensado
// para Node; Edge rechaza parte de sus dependencias en el build.
export const config = { maxDuration: 30 };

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

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response(
      "Momentos todavía no está conectado. Falta configurar ANTHROPIC_API_KEY en Vercel.",
      { status: 503 }
    );
  }

  let messages: Msg[];
  try {
    const body = await req.json();
    messages = sanitize(body?.messages);
  } catch {
    return new Response("Cuerpo inválido", { status: 400 });
  }

  // La API exige que el primer mensaje sea del usuario.
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length) {
    return new Response("Contame qué te pasa.", { status: 400 });
  }

  const client = new Anthropic({ apiKey });
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let sentSomething = false;
      try {
        const run = client.messages.stream({
          model: "claude-sonnet-5-5",
          max_tokens: 2048,
          thinking: { type: "between_tools" }, // conversación: sin pensar de más, más rápido
          output_config: { effort: "low" },
          system: SYSTEM,
          messages,
        });

        for await (const event of run) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta" &&
            event.delta.text
          ) {
            sentSomething = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }

        const final = await run.finalMessage();
        if (final.stop_reason === "refusal" && !sentSomething) {
          controller.enqueue(
            encoder.encode(
              "Perdoname, con esto no te puedo acompañar bien. Si estás pasándola mal, hablarlo con alguien de confianza o con una línea de ayuda puede hacer una diferencia. En Argentina podés llamar al 135 (CABA/GBA) o al 0800-345-1435, todos los días."
            )
          );
        } else if (!sentSomething) {
          controller.enqueue(encoder.encode("Estoy acá. Contame un poco más."));
        }
      } catch (err) {
        if (!sentSomething) {
          controller.enqueue(
            encoder.encode(
              "Se me cortó algo de este lado. ¿Probás escribirlo de nuevo? Acá sigo."
            )
          );
        }
        console.error("chat error", err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
