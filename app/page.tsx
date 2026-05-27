"use client";

import dynamic from "next/dynamic";
import { useState, useCallback, useEffect } from "react";
import { useSession }      from "next-auth/react";
import SearchBar           from "@/components/ui/SearchBar";
import AudioButton         from "@/components/ui/AudioButton";
import AccessibilityLegend from "@/components/map/AccessibilityLegend";
import Header              from "@/components/ui/Header";
import ReportForm          from "@/components/forms/ReportForm";
import type { MapNodeData } from "@/components/map/MapView";

// Leaflet requiere window — importación dinámica con SSR desactivado
const MapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div
      className="map-container rounded-lg bg-[var(--ca-surface)] flex items-center justify-center"
      role="status"
      aria-label="Cargando mapa…"
    >
      <p className="text-[var(--ca-text-muted)] text-lg">Cargando mapa…</p>
    </div>
  ),
});

interface Place {
  id: string;
  name: string;
  node: MapNodeData;
}

interface RouteResult {
  path: MapNodeData[];
  totalDistance: number;
}

interface Report {
  id: string;
  type: string;
  status: string;
  node: MapNodeData;
}

export default function HomePage() {
  const { data: session }                       = useSession();
  const [mapNodes, setMapNodes]                 = useState<MapNodeData[]>([]);
  const [reports, setReports]                   = useState<Report[]>([]);
  const [selectedPlace, setSelectedPlace]       = useState<Place | null>(null);
  const [route, setRoute]                       = useState<RouteResult | null>(null);
  const [audioText, setAudioText]               = useState<string>("");
  const [routeError, setRouteError]             = useState<string>("");
  const [loadingRoute, setLoadingRoute]         = useState(false);
  const [lowStimulus, setLowStimulus]           = useState(false);
  const [showReportForm, setShowReportForm]     = useState(false);
  const [avoidStairs, setAvoidStairs]           = useState(true);

  // Cargar nodos y reportes al montar
  useEffect(() => {
    fetch("/api/places")
      .then((r) => r.json())
      .then((data: { places: Place[] }) => setMapNodes(data.places.map((p) => p.node)))
      .catch(console.error);

    fetchReports();
  }, []);

  async function fetchReports() {
    const res = await fetch("/api/reports").catch(() => null);
    if (!res?.ok) return;
    const data: { reports: Report[] } = await res.json();
    setReports(data.reports);
  }

  const handleSelectPlace = useCallback(
    async (place: Place) => {
      setSelectedPlace(place);
      setRouteError("");
      setRoute(null);

      const entranceRes = await fetch("/api/places?q=Entrada Principal");
      const entranceData: { places: Place[] } = await entranceRes.json();
      const entrance = entranceData.places[0];
      if (!entrance) return;

      setLoadingRoute(true);
      try {
        const res = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            startNodeId: entrance.node.id,
            endNodeId:   place.node.id,
            preferences: { avoidStairs },
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          setRouteError(err.error ?? "Error al calcular la ruta.");
          return;
        }

        const data: RouteResult = await res.json();
        setRoute(data);
        setAudioText(
          `Ruta calculada hacia ${place.name}. Distancia aproximada: ${data.totalDistance} metros. ${avoidStairs ? "Ruta sin escaleras." : ""}`
        );
      } catch {
        setRouteError("Error de conexión al calcular la ruta.");
      } finally {
        setLoadingRoute(false);
      }
    },
    [avoidStairs]
  );

  const handleNodeClick = useCallback((node: MapNodeData) => {
    setAudioText(`Elemento seleccionado: ${node.name ?? node.type}`);
  }, []);

  function handleReportSuccess() {
    setShowReportForm(false);
    fetchReports(); // Actualizar marcadores de reporte en el mapa
    setAudioText("Reporte enviado correctamente. Gracias por contribuir.");
  }

  // Marcadores de reportes como nodos especiales para el mapa
  const reportNodes: MapNodeData[] = reports.map((r) => ({
    ...r.node,
    // Sobreescribir tipo para mostrar ícono de reporte
    type: "REPORT" as MapNodeData["type"],
    name: r.node.name ?? "Barrera reportada",
  }));

  const allMapNodes = [...mapNodes, ...reportNodes];

  return (
    <div
      className="flex flex-col h-screen"
      data-low-stimulus={lowStimulus ? "true" : undefined}
    >
      <Header
        session={session}
        lowStimulus={lowStimulus}
        onToggleLowStimulus={() => setLowStimulus((v) => !v)}
        onReportClick={() => setShowReportForm(true)}
      />

      <main id="main-content" className="flex flex-1 overflow-hidden flex-col lg:flex-row">
        {/* ── Panel lateral ────────────────────────────────────── */}
        <aside
          aria-label="Panel de búsqueda y ruta"
          className="w-full lg:w-80 xl:w-96 flex-shrink-0 bg-white border-b lg:border-b-0
                     lg:border-r border-[var(--ca-border)] flex flex-col overflow-y-auto"
        >
          <div className="p-4 flex flex-col gap-4">
            <SearchBar onSelectPlace={handleSelectPlace} />
            <AudioButton text={audioText} />

            {/* Filtros */}
            <section aria-labelledby="filters-heading">
              <h2 id="filters-heading" className="text-sm font-semibold text-[var(--ca-text)] mb-2">
                Filtros de ruta
              </h2>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-[var(--ca-text)]">
                <input
                  type="checkbox"
                  checked={avoidStairs}
                  onChange={(e) => setAvoidStairs(e.target.checked)}
                  className="w-4 h-4 accent-[var(--ca-blue)]"
                  aria-label="Evitar escaleras en rutas calculadas"
                />
                ♿ Evitar escaleras
              </label>
            </section>

            {/* Estado de carga / error / resultado */}
            {loadingRoute && (
              <p role="status" className="text-sm text-[var(--ca-text-muted)]">
                Calculando ruta…
              </p>
            )}
            {routeError && (
              <p role="alert" className="text-sm text-[var(--ca-red)] bg-red-50 rounded-lg p-3">
                {routeError}
              </p>
            )}
            {route && selectedPlace && !loadingRoute && (
              <section
                aria-labelledby="route-result-heading"
                className="bg-blue-50 border border-blue-200 rounded-lg p-4"
              >
                <h2 id="route-result-heading" className="font-semibold text-[var(--ca-blue)] text-sm mb-1">
                  Ruta hacia {selectedPlace.name}
                </h2>
                <p className="text-sm text-[var(--ca-text)]">
                  📏 Distancia aprox.: <strong>{route.totalDistance} m</strong>
                </p>
                <p className="text-xs text-[var(--ca-text-muted)] mt-1">
                  {avoidStairs ? "✅ Ruta accesible — sin escaleras" : "Ruta estándar"}
                </p>
              </section>
            )}

            {/* Reportes activos */}
            {reports.length > 0 && (
              <section aria-labelledby="reports-heading">
                <h2 id="reports-heading" className="text-sm font-semibold text-[var(--ca-text)] mb-2">
                  ⚠️ Barreras reportadas ({reports.length})
                </h2>
                <ul className="flex flex-col gap-1.5" role="list">
                  {reports.slice(0, 3).map((r) => (
                    <li key={r.id} className="text-xs text-[var(--ca-text-muted)] flex items-start gap-2">
                      <span aria-hidden="true" className="mt-0.5 flex-shrink-0">
                        {r.status === "UNVERIFIED" ? "🟡" : "🔴"}
                      </span>
                      <span>
                        {r.node.name ?? "Ubicación"} — {REPORT_LABELS[r.type] ?? r.type}
                        {r.status === "UNVERIFIED" && " (no verificado)"}
                      </span>
                    </li>
                  ))}
                  {reports.length > 3 && (
                    <li className="text-xs text-[var(--ca-blue)]">
                      +{reports.length - 3} más en el mapa
                    </li>
                  )}
                </ul>
              </section>
            )}

            {/* Botón reportar para usuarios sin sesión */}
            {!session && (
              <a
                href="/login"
                className="text-center text-sm text-[var(--ca-blue)] hover:underline"
              >
                Inicia sesión para reportar barreras
              </a>
            )}

            <AccessibilityLegend />
          </div>
        </aside>

        {/* ── Mapa ─────────────────────────────────────────────── */}
        <section aria-label="Mapa del campus" className="flex-1 relative">
          <MapView
            nodes={allMapNodes}
            routePath={route?.path}
            onNodeClick={handleNodeClick}
          />
        </section>
      </main>

      {/* ── Modal de reporte ─────────────────────────────────── */}
      {showReportForm && (
        <ReportForm
          nodes={mapNodes}
          onClose={() => setShowReportForm(false)}
          onSuccess={handleReportSuccess}
        />
      )}
    </div>
  );
}

const REPORT_LABELS: Record<string, string> = {
  BLOCKED_RAMP:    "Rampa bloqueada",
  BROKEN_ELEVATOR: "Ascensor fuera de servicio",
  MISSING_SIGNAGE: "Señalética faltante",
  OTHER:           "Otro problema",
};
