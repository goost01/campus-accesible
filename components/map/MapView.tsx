"use client";

import { useEffect, useRef, useCallback } from "react";
import type { Map as LeafletMap, Marker, Polyline } from "leaflet";
import { createMarkerHtml, NODE_ICON_CONFIG, type NodeType } from "./mapIcons";

export interface MapNodeData {
  id: string;
  name: string | null;
  type: NodeType;
  lat: number;
  lng: number;
}

interface Props {
  nodes: MapNodeData[];
  /** IDs de nodos en orden que forman la ruta calculada */
  routePath?: MapNodeData[];
  center?: [number, number];
  zoom?: number;
  onNodeClick?: (node: MapNodeData) => void;
}

export default function MapView({
  nodes,
  routePath,
  center,
  zoom = 17,
  onNodeClick,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef       = useRef<LeafletMap | null>(null);
  const markersRef   = useRef<Marker[]>([]);
  const routeLineRef = useRef<Polyline | null>(null);

  // Inicializar el mapa una sola vez
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Importación dinámica de Leaflet (requiere window — solo cliente)
    import("leaflet").then((L) => {
      if (!containerRef.current || mapRef.current) return;

      const defaultCenter: [number, number] = center ?? [-33.4372, -70.6506];

      const map = L.map(containerRef.current, {
        center: defaultCenter,
        zoom,
        // Accesibilidad: el mapa tiene un teclado
        keyboard: true,
        zoomControl: true,
      });

      // Capa base OpenStreetMap
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 20,
      }).addTo(map);

      mapRef.current = map;
    });

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Actualizar marcadores cuando cambian los nodos
  useEffect(() => {
    if (!mapRef.current) return;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (!map) return;

      // Limpiar marcadores anteriores
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      nodes.forEach((node) => {
        const config = NODE_ICON_CONFIG[node.type];
        if (!config.showOnMap) return;

        const icon = L.divIcon({
          html: createMarkerHtml(node.type),
          className: "",
          iconSize: [36, 36],
          iconAnchor: [18, 18],
          popupAnchor: [0, -20],
        });

        const marker = L.marker([node.lat, node.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<strong>${node.name ?? config.label}</strong><br/><span>${config.label}</span>`
          );

        if (onNodeClick) {
          marker.on("click", () => onNodeClick(node));
        }

        markersRef.current.push(marker);
      });
    });
  }, [nodes, onNodeClick]);

  // Dibujar / actualizar la línea de ruta
  useEffect(() => {
    if (!mapRef.current) return;

    import("leaflet").then((L) => {
      const map = mapRef.current;
      if (!map) return;

      // Limpiar ruta anterior
      routeLineRef.current?.remove();
      routeLineRef.current = null;

      if (!routePath || routePath.length < 2) return;

      const latlngs = routePath.map(
        (n) => [n.lat, n.lng] as [number, number]
      );

      const polyline = L.polyline(latlngs, {
        color: "#1d4ed8",
        weight: 6,
        opacity: 0.85,
        dashArray: undefined,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(map);

      routeLineRef.current = polyline;

      // Centrar la vista en la ruta
      map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
    });
  }, [routePath]);

  return (
    <div
      ref={containerRef}
      className="map-container rounded-lg"
      role="application"
      aria-label="Mapa interactivo del campus. Use las teclas de flecha para navegar y los botones + y - para hacer zoom."
    />
  );
}
