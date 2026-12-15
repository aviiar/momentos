// Momentos nace de un texto de Nacho Saenz:
//   "Estar para quien se siente solo.
//    Orientar a quien está perdido.
//    Calmar a quien está sobrepasado.
//    Potenciar al artista que necesita transformar una emoción en algo real."

export type StateId = "solo" | "perdido" | "sobrepasado" | "crear";

export interface Opener {
  id: StateId;
  label: string; // lo que ve la persona en el botón
  seed: string; // el mensaje que arranca la conversación en su nombre
}

// Accesos rápidos: si la persona no sabe por dónde empezar, toca uno
// y la conversación arranca sola. No son pasos obligatorios.
export const OPENERS: Opener[] = [
  { id: "solo", label: "Me siento solo", seed: "Me siento solo y necesito hablarlo con alguien." },
  { id: "perdido", label: "Estoy perdido", seed: "Estoy perdido, no sé qué camino tomar." },
  { id: "sobrepasado", label: "Estoy sobrepasado", seed: "Estoy sobrepasado, tengo todo encima y no doy más." },
  { id: "crear", label: "Quiero crear algo", seed: "Tengo algo adentro que quiero crear y no sé por dónde empezar." },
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
