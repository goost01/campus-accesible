"use client";

import { useEffect, useState, useCallback } from "react";

interface Report {
  id: string;
  type: string;
  status: string;
  description: string | null;
  createdAt: string;
  node: { id: string; name: string | null; type: string };
  user: { id: string; name: string | null; email: string };
}

const STATUS_OPTIONS = [
  { value: "UNVERIFIED", label: "No verificado", cls: "bg-yellow-100 text-yellow-800" },
  { value: "ACTIVE",     label: "Verificado",    cls: "bg-red-100    text-red-800"    },
  { value: "INACTIVE",   label: "Inactivo",      cls: "bg-gray-100   text-gray-600"   },
];

const REPORT_LABELS: Record<string, string> = {
  BLOCKED_RAMP:    "🚧 Rampa bloqueada",
  BROKEN_ELEVATOR: "🛗 Ascensor averiado",
  MISSING_SIGNAGE: "⚠️ Señalética faltante",
  OTHER:           "📌 Otro",
};

export default function AdminReportsPage() {
  const [reports, setReports]   = useState<Report[]>([]);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState<string | null>(null);
  const [filter, setFilter]     = useState<string>("ALL");
  const [toast, setToast]       = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    const res  = await fetch("/api/admin/reports");
    const data = await res.json();
    setReports(data.reports ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  async function updateStatus(report: Report, newStatus: string) {
    setSaving(report.id);
    const res = await fetch(`/api/admin/reports/${report.id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setReports((prev) =>
        prev.map((r) => r.id === report.id ? { ...r, status: newStatus } : r)
      );
      const statusLabel = STATUS_OPTIONS.find((s) => s.value === newStatus)?.label;
      showToast(`Reporte marcado como "${statusLabel}".`);
    }
    setSaving(null);
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  const filtered = filter === "ALL"
    ? reports
    : reports.filter((r) => r.status === filter);

  const counts = {
    ALL:        reports.length,
    UNVERIFIED: reports.filter((r) => r.status === "UNVERIFIED").length,
    ACTIVE:     reports.filter((r) => r.status === "ACTIVE").length,
    INACTIVE:   reports.filter((r) => r.status === "INACTIVE").length,
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-[var(--ca-text)]">Gestión de reportes</h2>
        <p className="text-[var(--ca-text-muted)] text-sm mt-1">
          Verifica o descarta los reportes de barreras enviados por la comunidad.
        </p>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[var(--ca-green)] text-white
                     px-5 py-3 rounded-lg shadow-lg text-sm font-medium z-50"
        >
          ✓ {toast}
        </div>
      )}

      {/* Filtros por estado */}
      <div
        role="group"
        aria-label="Filtrar reportes por estado"
        className="flex gap-2 flex-wrap"
      >
        {[
          { value: "ALL",        label: `Todos (${counts.ALL})`                      },
          { value: "UNVERIFIED", label: `🟡 No verificados (${counts.UNVERIFIED})`   },
          { value: "ACTIVE",     label: `🔴 Verificados (${counts.ACTIVE})`          },
          { value: "INACTIVE",   label: `⚫ Inactivos (${counts.INACTIVE})`           },
        ].map(({ value, label }) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium border-2 transition-colors
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]
              ${filter === value
                ? "bg-[var(--ca-blue)] border-[var(--ca-blue)] text-white"
                : "bg-white border-[var(--ca-border)] text-[var(--ca-text)] hover:border-[var(--ca-blue)]"
              }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p role="status" className="text-[var(--ca-text-muted)] text-sm">Cargando reportes…</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-[var(--ca-border)] p-10 text-center shadow-sm">
          <p className="text-[var(--ca-text-muted)] text-sm">No hay reportes en esta categoría.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((report) => (
            <article
              key={report.id}
              className="bg-white rounded-xl border border-[var(--ca-border)] p-5 shadow-sm"
              aria-label={`Reporte: ${REPORT_LABELS[report.type] ?? report.type}`}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                {/* Info izquierda */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[var(--ca-text)] text-sm">
                      {REPORT_LABELS[report.type] ?? report.type}
                    </span>
                    <StatusBadge status={report.status} />
                  </div>
                  <p className="text-sm text-[var(--ca-text-muted)]">
                    📍 {report.node.name ?? report.node.type}
                  </p>
                  {report.description && (
                    <p className="text-sm text-[var(--ca-text)] bg-[var(--ca-surface)] rounded-lg px-3 py-2 mt-1 max-w-md">
                      &ldquo;{report.description}&rdquo;
                    </p>
                  )}
                  <p className="text-xs text-[var(--ca-text-muted)] mt-1">
                    Reportado por <strong>{report.user.name ?? report.user.email}</strong>
                    {" · "}{new Date(report.createdAt).toLocaleDateString("es-CL", {
                      day: "numeric", month: "short", year: "numeric",
                    })}
                  </p>
                </div>

                {/* Acciones */}
                <div
                  role="group"
                  aria-label="Cambiar estado del reporte"
                  className="flex gap-2 flex-shrink-0 flex-wrap"
                >
                  {STATUS_OPTIONS.filter((s) => s.value !== report.status).map(({ value, label }) => (
                    <button
                      key={value}
                      onClick={() => updateStatus(report, value)}
                      disabled={saving === report.id}
                      aria-label={`Marcar como ${label}`}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors
                        disabled:opacity-50 disabled:cursor-not-allowed
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]
                        ${value === "ACTIVE"
                          ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                          : value === "INACTIVE"
                          ? "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                          : "bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100"
                        }`}
                    >
                      {saving === report.id ? "Guardando…" : label}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const opt = STATUS_OPTIONS.find((s) => s.value === status);
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${opt?.cls ?? ""}`}>
      {opt?.label ?? status}
    </span>
  );
}
