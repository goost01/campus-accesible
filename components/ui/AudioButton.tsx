"use client";

import { useState, useEffect } from "react";
import { isSpeechSupported, speak, stopSpeaking } from "@/lib/speech";

interface Props {
  /** Texto a leer cuando el audio está activo y hay instrucciones nuevas */
  text?: string;
}

export default function AudioButton({ text }: Props) {
  const [audioOn, setAudioOn]     = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    setSupported(isSpeechSupported());
  }, []);

  // Leer automáticamente cuando llega texto nuevo y audio está activado
  useEffect(() => {
    if (audioOn && text) {
      speak(text);
    }
  }, [text, audioOn]);

  function toggle() {
    if (audioOn) {
      stopSpeaking();
      setAudioOn(false);
    } else {
      setAudioOn(true);
      if (text) speak(text);
    }
  }

  if (!supported) return null;

  return (
    <button
      onClick={toggle}
      aria-pressed={audioOn}
      aria-label={audioOn ? "Desactivar instrucciones de audio" : "Activar instrucciones de audio"}
      title={audioOn ? "Audio activado" : "Audio desactivado"}
      className={`
        flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium
        border-2 transition-colors focus-visible:outline-none
        ${audioOn
          ? "bg-[var(--ca-blue)] border-[var(--ca-blue)] text-white"
          : "bg-white border-[var(--ca-border)] text-[var(--ca-text)] hover:border-[var(--ca-blue)]"
        }
      `}
    >
      <span aria-hidden="true">{audioOn ? "🔊" : "🔇"}</span>
      <span>{audioOn ? "Audio activo" : "Audio"}</span>
    </button>
  );
}
