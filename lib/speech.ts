/**
 * Wrapper de la Web Speech API para instrucciones de audio.
 * Solo funciona en el cliente (navegador). No importar en Server Components.
 */

export interface SpeechOptions {
  lang?: string; // ej. "es-CL", "es-ES"
  rate?: number; // velocidad: 0.1 – 10, default 1
  pitch?: number; // tono: 0 – 2, default 1
  volume?: number; // volumen: 0 – 1, default 1
}

const DEFAULT_OPTIONS: SpeechOptions = {
  lang: "es-CL",
  rate: 0.9,
  pitch: 1,
  volume: 1,
};

/**
 * Verifica si el navegador soporta la Web Speech API.
 */
export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Habla el texto dado. Cancela cualquier locución en curso primero.
 */
export function speak(text: string, options: SpeechOptions = {}): void {
  if (!isSpeechSupported()) return;

  const merged = { ...DEFAULT_OPTIONS, ...options };

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = merged.lang ?? "es-CL";
  utterance.rate = merged.rate ?? 0.9;
  utterance.pitch = merged.pitch ?? 1;
  utterance.volume = merged.volume ?? 1;

  window.speechSynthesis.speak(utterance);
}

/**
 * Detiene la locución en curso.
 */
export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

/**
 * Pausa la locución en curso.
 */
export function pauseSpeaking(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.pause();
}

/**
 * Reanuda la locución pausada.
 */
export function resumeSpeaking(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.resume();
}

/**
 * Verifica si hay una locución en curso.
 */
export function isSpeaking(): boolean {
  if (!isSpeechSupported()) return false;
  return window.speechSynthesis.speaking;
}
