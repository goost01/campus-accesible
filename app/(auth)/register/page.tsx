"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const ACCESSIBILITY_OPTIONS = [
  { id: "avoidStairs",      label: "Evitar escaleras (movilidad reducida)" },
  { id: "preferElevators",  label: "Preferir ascensores" },
  { id: "lowStimulus",      label: "Modo bajo estímulo (neurodivergencia)" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [prefs, setPrefs]       = useState<Record<string, boolean>>({});
  const [errors, setErrors]     = useState<Record<string, string>>({});
  const [loading, setLoading]   = useState(false);
  const [apiError, setApiError] = useState("");

  function validate() {
    const e: Record<string, string> = {};
    if (!name.trim())              e.name     = "El nombre es obligatorio.";
    if (!email.trim())             e.email    = "El correo es obligatorio.";
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = "Ingresa un correo válido.";
    if (password.length < 8)       e.password = "La contraseña debe tener al menos 8 caracteres.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, accessibilityPreferences: prefs }),
    });
    setLoading(false);

    if (res.ok) {
      router.push("/login?registered=1");
    } else {
      const data = await res.json();
      setApiError(data.error ?? "Error al crear la cuenta. Intenta nuevamente.");
    }
  }

  function togglePref(id: string) {
    setPrefs((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <>
      <h2 className="text-xl font-bold text-[var(--ca-text)] mb-6">Crear cuenta</h2>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {apiError && (
          <p role="alert" className="text-sm text-[var(--ca-red)] bg-red-50 rounded-lg px-4 py-3 border border-red-200">
            {apiError}
          </p>
        )}

        {/* Nombre */}
        <Field label="Nombre" error={errors.name}>
          <input id="name" type="text" autoComplete="name" required
            value={name} onChange={(e) => setName(e.target.value)}
            aria-describedby={errors.name ? "name-error" : undefined}
            className={inputCls(!!errors.name)} placeholder="Tu nombre" />
        </Field>

        {/* Email */}
        <Field label="Correo electrónico" error={errors.email} errorId="email-error">
          <input id="email" type="email" autoComplete="email" required
            value={email} onChange={(e) => setEmail(e.target.value)}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputCls(!!errors.email)} placeholder="tucorreo@universidad.cl" />
        </Field>

        {/* Contraseña */}
        <Field label="Contraseña" error={errors.password} errorId="password-error">
          <input id="password" type="password" autoComplete="new-password" required
            value={password} onChange={(e) => setPassword(e.target.value)}
            aria-describedby={errors.password ? "password-error" : "password-hint"}
            className={inputCls(!!errors.password)} placeholder="Mínimo 8 caracteres" />
          {!errors.password && (
            <p id="password-hint" className="text-xs text-[var(--ca-text-muted)]">
              Mínimo 8 caracteres.
            </p>
          )}
        </Field>

        {/* Preferencias de accesibilidad */}
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-[var(--ca-text)] mb-1">
            Preferencias de accesibilidad{" "}
            <span className="text-[var(--ca-text-muted)] font-normal">(opcional)</span>
          </legend>
          <p className="text-xs text-[var(--ca-text-muted)] -mt-1 mb-1">
            Se aplicarán automáticamente al calcular tus rutas.
          </p>
          {ACCESSIBILITY_OPTIONS.map(({ id, label }) => (
            <label key={id} className="flex items-center gap-3 cursor-pointer text-sm text-[var(--ca-text)]">
              <input
                type="checkbox"
                checked={!!prefs[id]}
                onChange={() => togglePref(id)}
                className="w-4 h-4 accent-[var(--ca-blue)] flex-shrink-0"
              />
              {label}
            </label>
          ))}
        </fieldset>

        <button
          type="submit"
          disabled={loading}
          className="mt-1 w-full rounded-lg bg-[var(--ca-blue)] text-white font-semibold
                     py-3 text-base hover:bg-[var(--ca-blue-dark)] transition-colors
                     disabled:opacity-60 disabled:cursor-not-allowed
                     focus-visible:outline-none focus-visible:ring-2
                     focus-visible:ring-[var(--ca-focus)] focus-visible:ring-offset-2"
        >
          {loading ? "Creando cuenta…" : "Crear cuenta"}
        </button>
      </form>

      <p className="mt-6 text-sm text-center text-[var(--ca-text-muted)]">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="text-[var(--ca-blue)] font-medium hover:underline">
          Inicia sesión
        </Link>
      </p>
    </>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function inputCls(hasError: boolean) {
  return [
    "rounded-lg border-2 px-4 py-3 text-base w-full",
    "focus:outline-none transition-colors",
    hasError
      ? "border-[var(--ca-red)] focus:border-[var(--ca-red)]"
      : "border-[var(--ca-border)] focus:border-[var(--ca-focus)]",
  ].join(" ");
}

function Field({
  label, error, errorId, children,
}: {
  label: string; error?: string; errorId?: string; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-[var(--ca-text)]">{label}</label>
      {children}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--ca-red)]">
          {error}
        </p>
      )}
    </div>
  );
}
