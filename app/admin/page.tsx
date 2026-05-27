import { db } from "@/lib/db";
import Link from "next/link";

export default async function AdminDashboard() {
  const [totalNodes, totalPlaces, reports, users] = await Promise.all([
    db.mapNode.count(),
    db.place.count(),
    db.report.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { node: { select: { name: true, type: true } } },
    }),
    db.user.count(),
  ]);

  const elevators       = await db.mapNode.findMany({ where: { type: "ELEVATOR" } });
  const activeElevators = elevators.filter((e) => e.active).length;
  const pendingReports  = await db.report.count({ where: { status: "UNVERIFIED" } });
  const activeReports   = await db.report.count({ where: { status: "ACTIVE" } });

  const stats = [
    { label: "Nodos del campus",    value: totalNodes,       icon: "🗺️", href: null           },
    { label: "Lugares buscables",   value: totalPlaces,      icon: "📍", href: null           },
    { label: "Usuarios registrados",value: users,            icon: "👤", href: null           },
    { label: "Ascensores activos",  value: `${activeElevators}/${elevators.length}`, icon: "🛗", href: "/admin/elevators" },
    { label: "Reportes pendientes", value: pendingReports,   icon: "🟡", href: "/admin/reports" },
    { label: "Reportes verificados",value: activeReports,    icon: "🔴", href: "/admin/reports" },
  ];

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-[var(--ca-text)]">Dashboard</h2>
        <p className="text-[var(--ca-text-muted)] text-sm mt-1">
          Estado general del campus accesible
        </p>
      </div>

      {/* Tarjetas de estadísticas */}
      <section aria-labelledby="stats-heading">
        <h3 id="stats-heading" className="sr-only">Estadísticas generales</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {stats.map(({ label, value, icon, href }) => {
            const card = (
              <div className={`bg-white rounded-xl border border-[var(--ca-border)] p-5 shadow-sm
                ${href ? "hover:border-[var(--ca-blue)] hover:shadow-md transition-all cursor-pointer" : ""}`}>
                <div className="flex items-start justify-between">
                  <span className="text-2xl" aria-hidden="true">{icon}</span>
                  {href && <span className="text-xs text-[var(--ca-blue)]">Ver →</span>}
                </div>
                <p className="text-3xl font-bold text-[var(--ca-text)] mt-3">{value}</p>
                <p className="text-sm text-[var(--ca-text-muted)] mt-1">{label}</p>
              </div>
            );
            return href
              ? <Link key={label} href={href} aria-label={`${label}: ${value}`}>{card}</Link>
              : <div key={label}>{card}</div>;
          })}
        </div>
      </section>

      {/* Últimos reportes */}
      <section aria-labelledby="recent-reports-heading">
        <div className="flex items-center justify-between mb-3">
          <h3 id="recent-reports-heading" className="text-base font-semibold text-[var(--ca-text)]">
            Reportes recientes
          </h3>
          <Link href="/admin/reports" className="text-sm text-[var(--ca-blue)] hover:underline">
            Ver todos →
          </Link>
        </div>

        {reports.length === 0 ? (
          <p className="text-sm text-[var(--ca-text-muted)] bg-white rounded-xl border border-[var(--ca-border)] p-6 text-center">
            No hay reportes aún.
          </p>
        ) : (
          <div className="bg-white rounded-xl border border-[var(--ca-border)] overflow-hidden shadow-sm">
            <table className="w-full text-sm" aria-label="Reportes recientes">
              <thead>
                <tr className="border-b border-[var(--ca-border)] bg-[var(--ca-surface)]">
                  <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Ubicación</th>
                  <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Problema</th>
                  <th className="text-left px-4 py-3 font-semibold text-[var(--ca-text)]">Estado</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--ca-border)] last:border-0">
                    <td className="px-4 py-3 text-[var(--ca-text)]">
                      {r.node.name ?? r.node.type}
                    </td>
                    <td className="px-4 py-3 text-[var(--ca-text-muted)]">
                      {REPORT_LABELS[r.type] ?? r.type}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    UNVERIFIED: { label: "No verificado", cls: "bg-yellow-100 text-yellow-800" },
    ACTIVE:     { label: "Verificado",    cls: "bg-red-100    text-red-800"    },
    INACTIVE:   { label: "Inactivo",      cls: "bg-gray-100   text-gray-600"   },
  };
  const { label, cls } = map[status] ?? { label: status, cls: "bg-gray-100 text-gray-600" };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

const REPORT_LABELS: Record<string, string> = {
  BLOCKED_RAMP:    "Rampa bloqueada",
  BROKEN_ELEVATOR: "Ascensor averiado",
  MISSING_SIGNAGE: "Señalética faltante",
  OTHER:           "Otro",
};
