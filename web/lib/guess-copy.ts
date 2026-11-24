// [CODE] Text of the "Guess first" cards on the homepage (components/GuessCards.tsx), English and Spanish.
import type { Locale } from "./i18n";

const en = {
  title: "Guess first",
  text: "People remember a chart better when they guess before they see it. Try it: move the slider, then check.",
  question: (topic: string, total: number) => `Of our ${total} companies, how many added new text about ${topic} this year?`,
  slider: (topic: string) => `Your guess for ${topic}`,
  check: "Check my guess",
  again: "Guess again",
  yours: "Your guess",
  real: "Real number",
  result: (guess: number, real: number) =>
    guess === real
      ? `Exactly right: ${real}.`
      : `You guessed ${guess}. The real number is ${real}: ${Math.abs(real - guess)} ${real > guess ? "more" : "fewer"} than you thought.`,
  source: "From the latest annual reports (10-K). Nothing you guess is saved or sent.",
};

type Copy = typeof en;

const es: Copy = {
  title: "Adivina primero",
  text: "Se recuerda mejor un gráfico cuando adivinas antes de verlo. Pruébalo: mueve el control y comprueba.",
  question: (topic, total) => `De nuestras ${total} empresas, ¿cuántas añadieron texto nuevo sobre ${topic} este año?`,
  slider: (topic) => `Tu respuesta para ${topic}`,
  check: "Comprobar",
  again: "Volver a intentar",
  yours: "Tu respuesta",
  real: "Cifra real",
  result: (guess, real) =>
    guess === real
      ? `¡Exacto: ${real}!`
      : `Dijiste ${guess}. La cifra real es ${real}: ${Math.abs(real - guess)} ${real > guess ? "más" : "menos"} de lo que pensabas.`,
  source: "De los últimos informes anuales (10-K). Lo que adivinas no se guarda ni se envía.",
};

export const GUESS_COPY: Record<Locale, Copy> = { en, es };
