"use client";

import dynamic from "next/dynamic";

const AdminMapEditor = dynamic(
  () => import("@/components/map/AdminMapEditor"),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-64">
        <p role="status" className="text-[var(--ca-text-muted)]">Cargando editor de mapa…</p>
      </div>
    ),
  }
);

export default function MapaPage() {
  return <AdminMapEditor />;
}
