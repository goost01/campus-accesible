import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

const NAV = [
  { href: "/admin",          label: "📊 Dashboard"    },
  { href: "/admin/mapa",     label: "🗺️ Editor de mapa" },
  { href: "/admin/elevators",label: "🛗 Infraestructura" },
  { href: "/admin/reports",  label: "⚠️ Reportes"     },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const role    = (session?.user as { role?: string })?.role;

  if (!session || role !== "ADMIN") redirect("/login");

  return (
    <div className="min-h-screen flex flex-col">
      {/* Cabecera */}
      <header className="bg-[var(--ca-blue)] text-white px-6 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Ir al mapa público" className="text-blue-200 hover:text-white text-sm transition-colors">
            ← Mapa
          </Link>
          <span className="text-white/30">|</span>
          <h1 className="text-lg font-bold">Panel de Administración</h1>
        </div>
        <span className="text-sm text-blue-200">{session.user?.name ?? session.user?.email}</span>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <nav
          aria-label="Navegación del panel de administración"
          className="w-56 flex-shrink-0 bg-[var(--ca-surface)] border-r border-[var(--ca-border)] py-4"
        >
          <ul role="list" className="flex flex-col gap-1 px-2">
            {NAV.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium
                             text-[var(--ca-text)] hover:bg-white hover:shadow-sm transition-all
                             focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Contenido */}
        <main id="main-content" className="flex-1 overflow-y-auto p-6 bg-[var(--ca-surface)]">
          {children}
        </main>
      </div>
    </div>
  );
}
