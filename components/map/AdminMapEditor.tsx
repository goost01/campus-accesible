"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { Map as LeafletMap, Marker, Polyline } from "leaflet";
import { createMarkerHtml, NODE_ICON_CONFIG, type NodeType } from "./mapIcons";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CampusNode {
  id: string;
  name: string | null;
  type: NodeType;
  lat: number;
  lng: number;
  active: boolean;
}

interface CampusEdge {
  id: string;
  fromId: string;
  toId: string;
  hasStairs: boolean;
  slope: number;
  distance: number;
  surface: string;
  active: boolean;
  from: { id: string; lat: number; lng: number };
  to:   { id: string; lat: number; lng: number };
}

type Mode = "VIEW" | "ADD_NODE" | "ADD_EDGE" | "DELETE";

const ADDABLE_TYPES: { value: NodeType; label: string }[] = [
  { value: "INTERSECTION",        label: "Intersección"    },
  { value: "ELEVATOR",            label: "Ascensor"        },
  { value: "RAMP",                label: "Rampa accesible" },
  { value: "ACCESSIBLE_BATHROOM", label: "Baño accesible"  },
  { value: "QUIET_ZONE",          label: "Zona tranquila"  },
];

const SURFACE_TYPES = [
  { value: "PAVEMENT",     label: "Pavimento" },
  { value: "COBBLESTONE",  label: "Adoquín"   },
  { value: "DIRT",         label: "Tierra"    },
  { value: "RAMP_SURFACE", label: "Rampa"     },
];

// ─── Haversine ────────────────────────────────────────────────────────────────

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.asin(Math.sqrt(a)));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminMapEditor() {
  // Leaflet refs
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<LeafletMap | null>(null);
  const markersRef   = useRef<Map<string, Marker>>(new Map());
  const linesRef     = useRef<Map<string, Polyline>>(new Map());

  // Refs for Leaflet event closures (always fresh)
  const modeRef      = useRef<Mode>("VIEW");
  const firstNodeRef = useRef<{ id: string; lat: number; lng: number } | null>(null);

  // Data state
  const [nodes,    setNodes]    = useState<CampusNode[]>([]);
  const [edges,    setEdges]    = useState<CampusEdge[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [mapReady, setMapReady] = useState(false);

  // UI state
  const [mode,        setMode]        = useState<Mode>("VIEW");
  const [firstNodeId, setFirstNodeId] = useState<string | null>(null);
  const [toast,       setToast]       = useState("");

  // Node modal
  const [nodeModal, setNodeModal] = useState<{ lat: number; lng: number } | null>(null);
  const [nodeName,  setNodeName]  = useState("");
  const [nodeType,  setNodeType]  = useState<NodeType>("INTERSECTION");

  // Edge modal
  const [edgeModal,     setEdgeModal]     = useState<{
    fromId: string; toId: string;
    fromLat: number; fromLng: number;
    toLat: number;   toLng: number;
  } | null>(null);
  const [edgeHasStairs, setEdgeHasStairs] = useState(false);
  const [edgeSlope,     setEdgeSlope]     = useState(0);
  const [edgeSurface,   setEdgeSurface]   = useState("PAVEMENT");

  // Keep modeRef in sync
  useEffect(() => { modeRef.current = mode; }, [mode]);

  // ─── Helpers ───────────────────────────────────────────────────────────────

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }, []);

  const loadData = useCallback(async () => {
    const [nr, er] = await Promise.all([
      fetch("/api/admin/nodes"),
      fetch("/api/admin/edges"),
    ]);
    const { nodes: n } = await nr.json();
    const { edges: e } = await er.json();
    setNodes(n ?? []);
    setEdges(e ?? []);
    setLoading(false);
  }, []);

  // ─── API mutations ─────────────────────────────────────────────────────────

  const deleteNode = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/nodes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setNodes(prev => prev.filter(n => n.id !== id));
      setEdges(prev => prev.filter(e => e.fromId !== id && e.toId !== id));
      showToast("Nodo eliminado.");
    }
  }, [showToast]);

  const deleteEdge = useCallback(async (id: string) => {
    const res = await fetch(`/api/admin/edges/${id}`, { method: "DELETE" });
    if (res.ok) {
      setEdges(prev => prev.filter(e => e.id !== id));
      showToast("Camino eliminado.");
    }
  }, [showToast]);

  // ─── Marker click ──────────────────────────────────────────────────────────

  const handleMarkerClick = useCallback((node: CampusNode) => {
    const m = modeRef.current;

    if (m === "DELETE") {
      if (confirm(`¿Eliminar "${node.name ?? node.type}"?\nSe eliminarán también sus caminos.`)) {
        deleteNode(node.id);
      }
      return;
    }

    if (m === "ADD_EDGE") {
      if (!firstNodeRef.current) {
        firstNodeRef.current = { id: node.id, lat: node.lat, lng: node.lng };
        setFirstNodeId(node.id);
        showToast(`Origen: ${node.name ?? node.type}. Selecciona el nodo destino.`);
      } else if (firstNodeRef.current.id !== node.id) {
        const from = firstNodeRef.current;
        setEdgeModal({
          fromId:  from.id,  toId:  node.id,
          fromLat: from.lat, fromLng: from.lng,
          toLat:   node.lat, toLng:   node.lng,
        });
        setEdgeHasStairs(false);
        setEdgeSlope(0);
        setEdgeSurface("PAVEMENT");
        firstNodeRef.current = null;
        setFirstNodeId(null);
      }
    }
  }, [deleteNode, showToast]);

  // ─── Initialize Leaflet ────────────────────────────────────────────────────

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    import("leaflet").then((L) => {
      if (!containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: [-33.4664, -70.5978],
        zoom: 18,
        keyboard: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 20,
      }).addTo(map);

      // Map click for ADD_NODE
      map.on("click", (e: { latlng: { lat: number; lng: number } }) => {
        if (modeRef.current !== "ADD_NODE") return;
        setNodeModal({ lat: e.latlng.lat, lng: e.latlng.lng });
        setNodeName("");
        setNodeType("INTERSECTION");
      });

      mapRef.current = map;
      setMapReady(true);
    });

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // ─── Render markers ────────────────────────────────────────────────────────

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (!map) return;

      markersRef.current.forEach(m => m.remove());
      markersRef.current.clear();

      nodes.forEach((node) => {
        const config = NODE_ICON_CONFIG[node.type] ?? NODE_ICON_CONFIG["BUILDING"];
        const icon = L.divIcon({
          html:        createMarkerHtml(node.type, node.id === firstNodeId),
          className:   "",
          iconSize:    [36, 36],
          iconAnchor:  [18, 18],
          popupAnchor: [0, -20],
        });

        const marker = L.marker([node.lat, node.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<strong>${node.name ?? config.label}</strong><br/>
             <small style="color:#64748b">${config.label}</small>`
          );

        marker.on("click", (e: { originalEvent: Event }) => {
          e.originalEvent.stopPropagation();
          handleMarkerClick(node);
        });

        markersRef.current.set(node.id, marker);
      });
    });
  }, [nodes, firstNodeId, mapReady, handleMarkerClick]);

  // ─── Render polylines ──────────────────────────────────────────────────────

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (!map) return;

      linesRef.current.forEach(p => p.remove());
      linesRef.current.clear();

      edges.forEach((edge) => {
        const color = !edge.active
          ? "#9ca3af"
          : edge.hasStairs ? "#ea580c" : "#1d4ed8";

        const line = L.polyline(
          [[edge.from.lat, edge.from.lng], [edge.to.lat, edge.to.lng]],
          { color, weight: 4, opacity: 0.85, dashArray: edge.hasStairs ? "8 6" : undefined }
        ).addTo(map);

        line.bindTooltip(
          `${edge.hasStairs ? "Con escaleras" : "Sin escaleras"} · ${edge.distance}m · pendiente ${edge.slope}%`,
          { sticky: true }
        );

        line.on("click", (e: { originalEvent: Event }) => {
          e.originalEvent.stopPropagation();
          if (modeRef.current !== "DELETE") return;
          if (confirm(`¿Eliminar camino?\n${edge.hasStairs ? "Con escaleras" : "Sin escaleras"} — ${edge.distance}m`)) {
            deleteEdge(edge.id);
          }
        });

        linesRef.current.set(edge.id, line);
      });
    });
  }, [edges, mapReady, deleteEdge]);

  // ─── Load on mount ─────────────────────────────────────────────────────────

  useEffect(() => { loadData(); }, [loadData]);

  // ─── Mode change ───────────────────────────────────────────────────────────

  function changeMode(newMode: Mode) {
    if (newMode !== "ADD_EDGE") {
      firstNodeRef.current = null;
      setFirstNodeId(null);
    }
    setMode(newMode);
  }

  // ─── Submit node ───────────────────────────────────────────────────────────

  async function submitNode() {
    if (!nodeModal) return;
    const res = await fetch("/api/admin/nodes", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nodeName.trim() || null,
        type: nodeType,
        lat:  nodeModal.lat,
        lng:  nodeModal.lng,
      }),
    });
    if (res.ok) {
      const { node } = await res.json();
      setNodes(prev => [...prev, node]);
      showToast(`${NODE_ICON_CONFIG[nodeType]?.label ?? nodeType} añadido.`);
    }
    setNodeModal(null);
  }

  // ─── Submit edge ───────────────────────────────────────────────────────────

  async function submitEdge() {
    if (!edgeModal) return;
    const distance = haversine(edgeModal.fromLat, edgeModal.fromLng, edgeModal.toLat, edgeModal.toLng);
    const res = await fetch("/api/admin/edges", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fromId:    edgeModal.fromId,
        toId:      edgeModal.toId,
        hasStairs: edgeHasStairs,
        slope:     edgeSlope,
        surface:   edgeSurface,
        distance,
      }),
    });
    if (res.ok) {
      const { edge } = await res.json();
      setEdges(prev => [...prev, edge]);
      showToast(`Camino de ${distance}m añadido.`);
    }
    setEdgeModal(null);
  }

  // ─── Computed ──────────────────────────────────────────────────────────────

  const pendingDist = edgeModal
    ? haversine(edgeModal.fromLat, edgeModal.fromLng, edgeModal.toLat, edgeModal.toLng)
    : 0;

  const cursorClass =
    mode === "ADD_NODE" ? "cursor-crosshair" :
    mode === "DELETE"   ? "cursor-not-allowed" : "";

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4" style={{ height: "calc(100vh - 9rem)" }}>

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-[var(--ca-text)]">Editor de Mapa</h2>
        <p className="text-[var(--ca-text-muted)] text-sm mt-1">
          Añade rampas, ascensores, intersecciones y caminos sobre el mapa real del campus.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        {([
          { m: "VIEW"     as Mode, label: "👁 Ver",           title: "Solo visualización"                    },
          { m: "ADD_NODE" as Mode, label: "📍 Agregar nodo",  title: "Clic en el mapa para añadir un nodo"   },
          { m: "ADD_EDGE" as Mode, label: "↔ Agregar camino", title: "Selecciona dos nodos para conectarlos" },
          { m: "DELETE"   as Mode, label: "🗑 Eliminar",      title: "Clic en un elemento para borrarlo"     },
        ]).map(({ m, label, title }) => (
          <button
            key={m}
            onClick={() => changeMode(m)}
            title={title}
            aria-pressed={mode === m}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border-2 transition-colors
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ca-focus)]
              ${mode === m
                ? "bg-[var(--ca-blue)] border-[var(--ca-blue)] text-white"
                : "bg-white border-[var(--ca-border)] text-[var(--ca-text)] hover:border-[var(--ca-blue)]"
              }`}
          >
            {label}
          </button>
        ))}

        {/* Legend */}
        <div className="ml-auto flex items-center gap-4 text-xs text-[var(--ca-text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-5 h-0.5 bg-[#1d4ed8]"></span>Sin escaleras
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-5 h-0.5 bg-[#ea580c]"
                  style={{ backgroundImage: "repeating-linear-gradient(90deg,#ea580c 0 6px,transparent 6px 10px)" }}>
            </span>Con escaleras
          </span>
        </div>
      </div>

      {/* Mode hint */}
      {mode === "ADD_NODE" && (
        <p className="text-sm bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-[var(--ca-blue)]">
          Haz clic en cualquier punto del mapa para colocar un nodo.
        </p>
      )}
      {mode === "ADD_EDGE" && !firstNodeId && (
        <p className="text-sm bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 text-[var(--ca-blue)]">
          Haz clic en el nodo de origen del camino.
        </p>
      )}
      {mode === "ADD_EDGE" && firstNodeId && (
        <p className="text-sm bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 text-amber-700">
          Origen seleccionado. Ahora haz clic en el nodo destino.
        </p>
      )}
      {mode === "DELETE" && (
        <p className="text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2 text-[var(--ca-red)]">
          Haz clic sobre un nodo o camino para eliminarlo.
        </p>
      )}

      {/* Map */}
      <div className="flex-1 relative min-h-0">
        {loading && (
          <div className="absolute inset-0 z-[1000] bg-white/80 flex items-center justify-center rounded-lg">
            <p role="status" className="text-[var(--ca-text-muted)]">Cargando datos del campus…</p>
          </div>
        )}
        <div
          ref={containerRef}
          className={`w-full h-full rounded-lg border border-[var(--ca-border)] ${cursorClass}`}
          style={{ minHeight: 400 }}
          role="application"
          aria-label="Editor de mapa del campus"
        />
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[var(--ca-green)] text-white
                     px-5 py-3 rounded-lg shadow-lg text-sm font-medium z-[9999]"
        >
          ✓ {toast}
        </div>
      )}

      {/* ── Node Modal ──────────────────────────────────────────────────────── */}
      {nodeModal && (
        <div className="fixed inset-0 bg-black/40 z-[9998] flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="node-modal-title"
            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm flex flex-col gap-4"
          >
            <h3 id="node-modal-title" className="font-bold text-[var(--ca-text)] text-lg">
              Agregar nodo
            </h3>
            <p className="text-xs text-[var(--ca-text-muted)]">
              {nodeModal.lat.toFixed(6)}, {nodeModal.lng.toFixed(6)}
            </p>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="node-type" className="text-sm font-medium text-[var(--ca-text)]">Tipo</label>
              <select
                id="node-type"
                value={nodeType}
                onChange={e => setNodeType(e.target.value as NodeType)}
                className="rounded-lg border-2 border-[var(--ca-border)] px-3 py-2 text-sm
                           focus:border-[var(--ca-focus)] focus:outline-none"
              >
                {ADDABLE_TYPES.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="node-name" className="text-sm font-medium text-[var(--ca-text)]">
                Nombre
                <span className="text-[var(--ca-text-muted)] font-normal ml-1">(opcional para intersecciones)</span>
              </label>
              <input
                id="node-name"
                type="text"
                value={nodeName}
                onChange={e => setNodeName(e.target.value)}
                placeholder="Ej: Ascensor Edificio M1"
                className="rounded-lg border-2 border-[var(--ca-border)] px-3 py-2 text-sm
                           focus:border-[var(--ca-focus)] focus:outline-none"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setNodeModal(null)}
                className="px-4 py-2 rounded-lg border-2 border-[var(--ca-border)] text-sm
                           font-medium hover:bg-[var(--ca-surface)] transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={submitNode}
                className="px-4 py-2 rounded-lg bg-[var(--ca-blue)] text-white text-sm
                           font-semibold hover:bg-[var(--ca-blue-dark)] transition-colors"
              >
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edge Modal ──────────────────────────────────────────────────────── */}
      {edgeModal && (
        <div className="fixed inset-0 bg-black/40 z-[9998] flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edge-modal-title"
            className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm flex flex-col gap-4"
          >
            <h3 id="edge-modal-title" className="font-bold text-[var(--ca-text)] text-lg">
              Agregar camino
            </h3>
            <p className="text-sm text-[var(--ca-text-muted)]">
              Distancia calculada: <strong className="text-[var(--ca-text)]">{pendingDist} m</strong>
            </p>

            <label className="flex items-center gap-2 cursor-pointer text-sm text-[var(--ca-text)]">
              <input
                type="checkbox"
                checked={edgeHasStairs}
                onChange={e => setEdgeHasStairs(e.target.checked)}
                className="w-4 h-4 accent-[var(--ca-blue)]"
              />
              Tiene escaleras
            </label>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="edge-slope" className="text-sm font-medium text-[var(--ca-text)]">
                Pendiente <span className="text-[var(--ca-text-muted)] font-normal">(%)</span>
              </label>
              <input
                id="edge-slope"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={edgeSlope}
                onChange={e => setEdgeSlope(Number(e.target.value))}
                className="rounded-lg border-2 border-[var(--ca-border)] px-3 py-2 text-sm
                           focus:border-[var(--ca-focus)] focus:outline-none"
              />
              {edgeSlope > 8 && (
                <p className="text-xs text-amber-600">
                  ⚠️ Pendiente mayor al 8% — recibirá penalización en el cálculo de rutas.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="edge-surface" className="text-sm font-medium text-[var(--ca-text)]">
                Tipo de superficie
              </label>
              <select
                id="edge-surface"
                value={edgeSurface}
                onChange={e => setEdgeSurface(e.target.value)}
                className="rounded-lg border-2 border-[var(--ca-border)] px-3 py-2 text-sm
                           focus:border-[var(--ca-focus)] focus:outline-none"
              >
                {SURFACE_TYPES.map(({ value, label }) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => {
                  setEdgeModal(null);
                  firstNodeRef.current = null;
                  setFirstNodeId(null);
                }}
                className="px-4 py-2 rounded-lg border-2 border-[var(--ca-border)] text-sm
                           font-medium hover:bg-[var(--ca-surface)] transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={submitEdge}
                className="px-4 py-2 rounded-lg bg-[var(--ca-blue)] text-white text-sm
                           font-semibold hover:bg-[var(--ca-blue-dark)] transition-colors"
              >
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
