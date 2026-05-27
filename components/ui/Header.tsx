"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

interface Props {
  session:      Session | null;
  lowStimulus:  boolean;
  onToggleLowStimulus: () => void;
  onReportClick: () => void;
}

export default function Header({
  session,
  lowStimulus,
  onToggleLowStimulus,
  onReportClick,
}: Props) {
  return (
    <header className="bg-[var(--ca-blue)] text-white px-4 py-3 shadow-md flex-shrink-0">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 flex-wrap">
        {/* Logo */}
        <div>
          <h1 className="text-xl font-bold leading-tight">Campus Accesible</h1>
          <p className="text-blue-200 text-sm">Navegación sin barreras</p>
        </div>

        {/* Acciones */}
        <nav aria-label="Acciones de la aplicación" className="flex items-center gap-2 flex-wrap">
          {/* Reportar barrera — solo usuarios con sesión */}
          {session ? (
            <button
              onClick={onReportClick}
              aria-label="Reportar una barrera arquitectónica"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium
                         bg-[var(--ca-red)] hover:opacity-90 transition-opacity border-2
                         border-transparent focus-visible:border-white focus-visible:outline-none"
            >
              <span aria-hidden="true">⚠️</span>
              <span className="hidden sm:inline">Reportar barrera</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium
                         bg-white/15 hover:bg-white/25 transition-colors border-2
                         border-transparent focus-visible:border-white focus-visible:outline-none"
            >
              <span aria-hidden="true">👤</span>
              <span>Ingresar</span>
            </Link>
          )}

          {/* Modo bajo estímulo */}
          <button
            onClick={onToggleLowStimulus}
            aria-pressed={lowStimulus}
            aria-label={lowStimulus ? "Desactivar modo bajo estímulo" : "Activar modo bajo estímulo"}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium
              border-2 transition-colors focus-visible:outline-none focus-visible:border-white
              ${lowStimulus
                ? "bg-white text-[var(--ca-blue)] border-white"
                : "bg-transparent border-white/50 hover:border-white"
              }`}
          >
            <span aria-hidden="true">🧘</span>
            <span className="hidden sm:inline">
              {lowStimulus ? "Estímulo normal" : "Bajo estímulo"}
            </span>
          </button>

          {/* Menú usuario autenticado */}
          {session && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-blue-200 hidden md:inline">
                {session.user?.name ?? session.user?.email}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label="Cerrar sesión"
                className="rounded-lg px-3 py-2 text-sm font-medium bg-white/15
                           hover:bg-white/25 transition-colors border-2 border-transparent
                           focus-visible:border-white focus-visible:outline-none"
              >
                Salir
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
