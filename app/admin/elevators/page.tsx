"use client";

import { useEffect, useState, useCallback } from "react";

interface CampusNode {
  id: string;
  name: string | null;
  type: string;
  active: boolean;
  reports: { id: string; type: string; status: string }[];
}

const TYPE_LABELS: Record<string, string> = {
  ELEVATOR:            "Ascensor",
  RAMP:                "Rampa",
  ACCESSIBLE_BATHROOM: "Baño accesible",
  ENTRANCE:            "Entrada",
  QUIET_ZONE:          "Zona tranquila",
  BUILDING:            "Edificio",
  INTERSECTION:        "Intersección",
};

export default function ElevatorsPage() {
  const [nodes, setNodes]     = useState<CampusNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState<string | null>(null);
  const [toast, setToast]     = useState("");

  const fetchNodes = useCallback(async () => {
    setLoading(true);
    const res  = await fetch("/api/admin/nodes");
    const data = await res.json();
    // Mostrar todos los nodos relevantes (no intersecciones)
    setNodes((data.nodes as CampusNode[]).filter((n) => n.type !== "INTERSECTION"));
    setLoading(false);
  }, []);

  useEffect(() => { fetchNodes(); }, [fetchNodes]);

  async function toggleActive(node: CampusNode) {
    setSaving(node.id);
    const res = await fetch(`/api/admin/nodes/${node.id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ active: !node.active }),
    });
    if (res.ok) {
      setNodes((prev) =>
        prev.map((n) => n.id === node.id ? { ...n, active: !n.active } : n)
      );
      const action = node.active ? "desactivado" : "activado";
      showToast(`${node.name ?? node.type} ${action} correctamente.`);
    }
    setSaving(null);
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  const elevators = nodes.filter((n) => n.type === "ELEVATOR");
  const others    = nodes.filter((n) => n.type !== "ELEVATOR");

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-[var(--ca-text)]">Infraestructura del campus</h2>
        <p className="text-[var(--ca-text-muted)] text-sm mt-1">
          Activa o desactiva elementos. Los nodos inactivos se excluyen del cálculo de rutas.
        </p>
      </div>

      {/* Toast de confirmación */}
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

      {loading ? (
        <p role="status" className="text-[var(--ca-text-muted)] text-sm">Cargando…</p>
      ) : (
        <>
          {/* Ascensores — prioridad alta */}
          <NodeTable
            title="🛗 Ascensores"
            description="Estado crítico — un ascensor inactivo se excluye automáticamente de las rutas y activa recálculo."
            nodes={elevators}
            saving={saving}
            onToggle={toggleActive}
          />

          {/* Otros elementos */}
          <NodeTable
            title="🗺️ Otros elementos de accesibilidad"
            nodes={others}
            saving={saving}
            onToggle={toggleActive}
          />
        </>
      )}
    </div>
  );
}

// ── Componente tabla de nodos ────────────────────────────────────────────────

interface NodeTableProps {
  title: string;
  description?: string;
  nodes: CampusNode[];
  saving: string | null;
  onToggle: (node: CampusNode) => void;
}

function NodeTable({ title, description, nodes, saving, onToggle }: NodeTableProps) {
  if (nodes.length === 0) return null;

  return (
    <section aria-labelledby={`table-${title}`}>
      <h3 id={`table-${title}`} className="text-base font-semibold text-[var(--ca-text)] mb-1">
        {title}
      </h3>
      {description && (
        <p className="text-xs text-[var(--ca-text-muted)] mb-3">{description}</p>
      )}
      <div className="bg-white rounded-xl border border-[var(--ca-border)] overflow-hidden shadow-sm">
        <table className="w-full text-sm" aria-label={title}>
          <thead>
            <tr className="border-b border-[var(--ca-border)] bg-[var(--ca-surface)]">
              <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Nombre</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Tipo</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Reportes activos</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Estado</th>
              <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Acción</th>
            </tr>
          </thead>
          <tbody>
            {nodes.map((node) => {
              const activeReports = node.reports.filter(
                (r) => r.status === "UNVERIFIED" || r.status === "ACTIVE"
              ).length;

              return (
                <tr key={node.id} className="border-b border-[var(--ca-border)] last:border-0">
                  <td className="px-4 py-3 font-medium text-[var(--ca-text)]">
                    {node.name ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--ca-text-muted)]">
                    {TYPE_LABELS[node.type] ?? node.type}
                  </td>
                  <td className="px-4 py-3">
                    {activeReports > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                        <span aria-hidden="true">⚠️</span> {activeReports}
                      </span>
                    ) : (
                      <span className="text-[var(--ca-text-muted)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full
                        ${node.active
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100   text-red-800"
                        }`}
                      aria-label={node.active ? "Activo" : "Inactivo"}
                    >
                      <span aria-hidden="true">{node.active ? "●" : "○"}</span>
                      {node.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onToggle(node)}
                      disabled={saving === node.id}
                      aria-label={`${node.active ? "Desactivar" : "Activar"} ${node.name ?? node.type}`}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors
                        disabled:opacity-50 disabled:cursor-not-allowed
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]
                        ${node.active
                          ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                          : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                        }`}
                    >
                      {saving === node.id
                        ? "Guardando…"
                        : node.active ? "Desactivar" : "Activar"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
