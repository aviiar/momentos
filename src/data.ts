// Los cuatro momentos nacen directamente del texto de Nacho:
//   "Estar para quien se siente solo.
//    Orientar a quien está perdido.
//    Calmar a quien está sobrepasado.
//    Potenciar al artista que necesita transformar una emoción en algo real."

export type StateId = "solo" | "perdido" | "sobrepasado" | "crear";

export interface MomentState {
  id: StateId;
  emoji: string;
  label: string; // cómo lo elige la persona
  verb: string; // qué hacemos por esa persona
  accompany: string; // mensaje de acompañamiento, sin juzgar
  prompt: string; // invitación a escribir
  // Preguntas para ordenar lo que siente / piensa / no puede resolver
  ordering: { title: string; question: string }[];
  // Un primer paso concreto, chico, posible
  firstStep: string;
  breathing: string;
}

export const STATES: MomentState[] = [
  {
    id: "solo",
    emoji: "🫧",
    label: "Me siento solo/a",
    verb: "Estar",
    accompany:
      "Acá estoy. No tenés que pasar por esto en silencio. Sentirse solo no significa estar fallando en nada: significa que algo dentro tuyo necesita ser escuchado.",
    prompt: "Contame qué te está haciendo sentir solo/a hoy. No hace falta que tenga forma.",
    ordering: [
      { title: "Lo que sentís", question: "¿Qué emoción aparece primero cuando pensás en esto?" },
      { title: "Lo que pensás", question: "¿Hay algo que te repetís a vos mismo/a una y otra vez?" },
      { title: "Lo que extrañás", question: "¿Qué o quién te gustaría tener cerca en este momento?" },
    ],
    firstStep:
      "Escribirle un mensaje (aunque no lo mandes todavía) a una persona en la que confiás. Solo ponerlo en palabras ya te acerca.",
    breathing: "Inhalá 4 segundos. Sostené 4. Soltá en 6. Tres veces. No estás solo/a en esto.",
  },
  {
    id: "perdido",
    emoji: "🧭",
    label: "Estoy perdido/a",
    verb: "Orientar",
    accompany:
      "No estás perdido/a porque no sirvas. Estás perdido/a porque te importa hacia dónde vas. Vamos a ordenar el mapa juntos, sin apurarte.",
    prompt: "Contame frente a qué decisión o encrucijada estás. Escribilo como te salga.",
    ordering: [
      { title: "La situación", question: "¿Cuál es la decisión o el cruce que tenés enfrente?" },
      { title: "Las opciones", question: "¿Qué caminos posibles ves, aunque no te gusten todos?" },
      { title: "Lo que te frena", question: "¿Qué es lo que más miedo te da de elegir?" },
    ],
    firstStep:
      "Elegí el camino que elegirías si supieras que no podés fracasar. No para hacerlo ya, sino para ver hacia dónde te tira el corazón.",
    breathing: "Respirá hondo. No tenés que resolver todo hoy. Solo dar el próximo paso claro.",
  },
  {
    id: "sobrepasado",
    emoji: "🌊",
    label: "Estoy sobrepasado/a",
    verb: "Calmar",
    accompany:
      "Respirá. Si todo se siente demasiado, no es porque seas débil: es porque estás cargando mucho a la vez. Vamos a bajar el volumen y separar las cosas, una por una.",
    prompt: "Largá todo lo que tenés en la cabeza acá. Sin orden, sin filtro. Vaciarlo es el primer alivio.",
    ordering: [
      { title: "Lo urgente", question: "De todo esto, ¿qué necesita atención hoy de verdad?" },
      { title: "Lo que puede esperar", question: "¿Qué estás tratando como urgente pero en realidad puede esperar?" },
      { title: "Lo que no depende de vos", question: "¿Qué de esto no podés controlar y te estás cargando igual?" },
    ],
    firstStep:
      "Elegí UNA sola cosa de la lista. La más chica. Hacé solo esa. El resto va a seguir estando, pero con menos peso.",
    breathing: "Inhalá 4. Sostené 7. Soltá 8. Dos veces. Tu cuerpo necesita saber que estás a salvo.",
  },
  {
    id: "crear",
    emoji: "✷",
    label: "Tengo algo para crear",
    verb: "Potenciar",
    accompany:
      "Hay una emoción adentro tuyo buscando salir y volverse real. Eso no es poca cosa: es lo más valiente que puede hacer una persona. Vamos a darle forma.",
    prompt: "Contame qué emoción o idea querés transformar en algo. Una canción, un texto, un proyecto, lo que sea.",
    ordering: [
      { title: "La emoción", question: "¿Qué sentís que querés que la gente sienta con esto?" },
      { title: "La forma", question: "¿En qué se quiere convertir? (canción, dibujo, texto, app, gesto...)" },
      { title: "Lo que te detiene", question: "¿Qué te dice la cabeza para que no empieces?" },
    ],
    firstStep:
      "Creá la versión más imperfecta posible hoy. Un boceto, dos líneas, treinta segundos. Lo terminado nace de lo empezado.",
    breathing: "Tu única limitación está en tu cabeza. Hoy le ganás con un solo gesto pequeño.",
  },
];

export const MANIFESTO = `No creo que el futuro se construya compitiendo.
Creo que se construye entendiendo mejor a las personas.

Porque muchas veces una persona no necesita una herramienta más rápida.
Necesita claridad.
Necesita calma.
Necesita sentirse acompañada.
Necesita que alguien la ayude a ordenar lo que siente, lo que piensa o lo que no puede resolver sola.

El verdadero diferencial no está en demostrar quién sabe más.
Está en escuchar mejor.

Competir te hace mirar al costado.
Detectar necesidad te hace mirar a la persona.

Y cuando mirás a la persona, entendés algo simple:
detrás de cada pregunta puede haber miedo, soledad, confusión, deseo, arte, dolor o esperanza.

Dar solución no es solo responder.
Es estar.
Es escuchar sin juzgar.
Es ordenar sin imponer.
Es acompañar sin reemplazar.`;
