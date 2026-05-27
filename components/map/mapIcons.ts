/**
 * Íconos de marcadores para cada tipo de nodo del campus.
 * Usamos DivIcon de Leaflet con colores y emojis para evitar
 * el problema de rutas rotas de los íconos por defecto de Leaflet.
 */

export type NodeType =
  | "ENTRANCE"
  | "INTERSECTION"
  | "ELEVATOR"
  | "RAMP"
  | "ACCESSIBLE_BATHROOM"
  | "QUIET_ZONE"
  | "BUILDING"
  | "REPORT";

interface NodeIconConfig {
  emoji: string;
  color: string;  // color de fondo del marcador
  label: string;  // etiqueta accesible
  showOnMap: boolean; // false = solo visible en zoom alto (intersecciones)
}

export const NODE_ICON_CONFIG: Record<NodeType, NodeIconConfig> = {
  ENTRANCE:            { emoji: "🚪", color: "#1d4ed8", label: "Entrada",          showOnMap: true },
  ELEVATOR:            { emoji: "🛗", color: "#6d28d9", label: "Ascensor",          showOnMap: true },
  RAMP:                { emoji: "♿", color: "#15803d", label: "Rampa accesible",   showOnMap: true },
  ACCESSIBLE_BATHROOM: { emoji: "🚻", color: "#0e7490", label: "Baño accesible",   showOnMap: true },
  QUIET_ZONE:          { emoji: "🔕", color: "#b45309", label: "Zona tranquila",    showOnMap: true },
  BUILDING:            { emoji: "🏛️", color: "#374151", label: "Edificio",          showOnMap: true },
  INTERSECTION:        { emoji: "•",  color: "#9ca3af", label: "Intersección",      showOnMap: false },
  REPORT:              { emoji: "⚠️", color: "#dc2626", label: "Barrera reportada",  showOnMap: true  },
};

/**
 * Genera el HTML del ícono para Leaflet DivIcon.
 */
export function createMarkerHtml(type: NodeType): string {
  const config = NODE_ICON_CONFIG[type];
  return `
    <div
      class="campus-marker"
      style="background:${config.color}"
      role="img"
      aria-label="${config.label}"
    >
      <span aria-hidden="true">${config.emoji}</span>
    </div>
  `;
}
