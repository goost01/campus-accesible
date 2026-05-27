export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--ca-surface)] px-4">
      {/* Cabecera mínima */}
      <a
        href="/"
        className="mb-8 text-center group focus-visible:outline-none"
        aria-label="Volver al inicio — Campus Accesible"
      >
        <h1 className="text-2xl font-bold text-[var(--ca-blue)] group-hover:underline">
          Campus Accesible
        </h1>
        <p className="text-sm text-[var(--ca-text-muted)] mt-0.5">Navegación sin barreras</p>
      </a>

      {/* Tarjeta */}
      <div className="w-full max-w-md bg-white rounded-xl border border-[var(--ca-border)] shadow-sm p-8">
        {children}
      </div>

      <p className="mt-6 text-xs text-[var(--ca-text-muted)] text-center max-w-xs">
        Al registrarte aceptas que tus datos de accesibilidad son usados solo para mejorar tu experiencia de navegación.
      </p>
    </div>
  );
}
