"use client";

import { useState } from "react";

const REPORT_TYPES = [
  { value: "BLOCKED_RAMP",     label: "🚧 Rampa bloqueada"         },
  { value: "BROKEN_ELEVATOR",  label: "🚫 Ascensor fuera de servicio" },
  { value: "MISSING_SIGNAGE",  label: "⚠️ Señalética faltante"     },
  { value: "OTHER",            label: "📌 Otro problema"            },
];

interface MapNode {
  id: string;
  name: string | null;
  type: string;
}

interface Props {
  nodes: MapNode[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReportForm({ nodes, onClose, onSuccess }: Props) {
  const [nodeId, setNodeId]         = useState("");
  const [type, setType]             = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors]         = useState<Record<string, string>>({});
  const [loading, setLoading]       = useState(false);
  const [apiError, setApiError]     = useState("");

  // Mostrar solo nodos relevantes (no intersecciones)
  const selectableNodes = nodes.filter(
    (n) => n.type !== "INTERSECTION"
  );

  function validate() {
    const e: Record<string, string> = {};
    if (!nodeId) e.nodeId = "Selecciona la ubicación del problema.";
    if (!type)   e.type   = "Selecciona el tipo de problema.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setLoading(true);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodeId, type, description }),
    });
    setLoading(false);

    if (res.ok) {
      onSuccess();
    } else if (res.status === 401) {
      setApiError("Debes iniciar sesión para reportar una barrera.");
    } else {
      const data = await res.json();
      setApiError(data.error ?? "Error al enviar el reporte.");
    }
  }

  return (
    /* Fondo oscuro modal */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-6 flex flex-col gap-5">
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-4">
          <h2 id="report-title" className="text-lg font-bold text-[var(--ca-text)]">
            Reportar barrera
          </h2>
          <button
            onClick={onClose}
            aria-label="Cerrar formulario de reporte"
            className="text-[var(--ca-text-muted)] hover:text-[var(--ca-text)] text-xl leading-none
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]
                       rounded p-0.5"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {apiError && (
            <p role="alert" className="text-sm text-[var(--ca-red)] bg-red-50 rounded-lg px-4 py-3 border border-red-200">
              {apiError}
            </p>
          )}

          {/* Ubicación */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-node" className="text-sm font-medium text-[var(--ca-text)]">
              Ubicación del problema <span aria-hidden="true">*</span>
            </label>
            <select
              id="report-node"
              required
              value={nodeId}
              onChange={(e) => setNodeId(e.target.value)}
              aria-describedby={errors.nodeId ? "node-error" : undefined}
              className={`rounded-lg border-2 px-4 py-3 text-base bg-white
                focus:outline-none transition-colors
                ${errors.nodeId
                  ? "border-[var(--ca-red)]"
                  : "border-[var(--ca-border)] focus:border-[var(--ca-focus)]"
                }`}
            >
              <option value="">Selecciona un lugar…</option>
              {selectableNodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.name ?? node.type}
                </option>
              ))}
            </select>
            {errors.nodeId && (
              <p id="node-error" role="alert" className="text-xs text-[var(--ca-red)]">
                {errors.nodeId}
              </p>
            )}
          </div>

          {/* Tipo de problema */}
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-[var(--ca-text)] mb-1">
              Tipo de problema <span aria-hidden="true">*</span>
            </legend>
            {errors.type && (
              <p role="alert" className="text-xs text-[var(--ca-red)]">{errors.type}</p>
            )}
            {REPORT_TYPES.map(({ value, label }) => (
              <label key={value} className="flex items-center gap-3 cursor-pointer text-sm text-[var(--ca-text)]">
                <input
                  type="radio"
                  name="report-type"
                  value={value}
                  checked={type === value}
                  onChange={() => setType(value)}
                  className="w-4 h-4 accent-[var(--ca-blue)]"
                />
                {label}
              </label>
            ))}
          </fieldset>

          {/* Descripción opcional */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="report-desc" className="text-sm font-medium text-[var(--ca-text)]">
              Descripción adicional{" "}
              <span className="text-[var(--ca-text-muted)] font-normal">(opcional)</span>
            </label>
            <textarea
              id="report-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={300}
              placeholder="Ej: La rampa está bloqueada por una obra desde el lunes…"
              className="rounded-lg border-2 border-[var(--ca-border)] px-4 py-3 text-base
                         focus:border-[var(--ca-focus)] focus:outline-none transition-colors resize-none"
            />
            <p className="text-xs text-[var(--ca-text-muted)] text-right">
              {description.length}/300
            </p>
          </div>

          {/* Botones */}
          <div className="flex gap-3 mt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border-2 border-[var(--ca-border)] py-3 text-sm
                         font-medium text-[var(--ca-text)] hover:border-[var(--ca-blue)]
                         transition-colors focus-visible:outline-none
                         focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-[var(--ca-red)] text-white py-3 text-sm
                         font-semibold hover:opacity-90 transition-opacity
                         disabled:opacity-60 disabled:cursor-not-allowed
                         focus-visible:outline-none focus-visible:ring-2
                         focus-visible:ring-[var(--ca-focus)] focus-visible:ring-offset-2"
            >
              {loading ? "Enviando…" : "Enviar reporte"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
