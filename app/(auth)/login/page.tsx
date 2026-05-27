"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Correo o contraseña incorrectos. Intenta nuevamente.");
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <>
      <h2 className="text-xl font-bold text-[var(--ca-text)] mb-6">
        Iniciar sesión
      </h2>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {/* Error general */}
        {error && (
          <p role="alert" className="text-sm text-[var(--ca-red)] bg-red-50 rounded-lg px-4 py-3 border border-red-200">
            {error}
          </p>
        )}

        {/* Email */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium text-[var(--ca-text)]">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border-2 border-[var(--ca-border)] px-4 py-3 text-base
                       focus:border-[var(--ca-focus)] focus:outline-none transition-colors"
            placeholder="tucorreo@universidad.cl"
          />
        </div>

        {/* Contraseña */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-medium text-[var(--ca-text)]">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-lg border-2 border-[var(--ca-border)] px-4 py-3 text-base
                       focus:border-[var(--ca-focus)] focus:outline-none transition-colors"
            placeholder="••••••••"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="mt-1 w-full rounded-lg bg-[var(--ca-blue)] text-white font-semibold
                     py-3 text-base hover:bg-[var(--ca-blue-dark)] transition-colors
                     disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none
                     focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)] focus-visible:ring-offset-2"
        >
          {loading ? "Ingresando…" : "Ingresar"}
        </button>
      </form>

      <p className="mt-6 text-sm text-center text-[var(--ca-text-muted)]">
        ¿No tienes cuenta?{" "}
        <Link href="/register" className="text-[var(--ca-blue)] font-medium hover:underline">
          Regístrate aquí
        </Link>
      </p>
    </>
  );
}
