/**
 * Lógica del grafo del campus para cálculo de rutas accesibles.
 *
 * El grafo se representa con nodos (MapNode) y aristas (MapEdge).
 * El algoritmo Dijkstra encuentra la ruta de menor costo entre dos nodos
 * aplicando filtros de accesibilidad según las preferencias del usuario.
 */

export interface GraphNode {
  id: string;
  lat: number;
  lng: number;
  name?: string | null;
  type: string;
  active: boolean;
}

export interface GraphEdge {
  id: string;
  fromId: string;
  toId: string;
  hasStairs: boolean;
  slope: number;
  distance: number;
  active: boolean;
}

export interface AccessibilityPreferences {
  avoidStairs?: boolean;
  preferElevators?: boolean;
  lowStimulus?: boolean;
}

export interface RouteResult {
  path: string[]; // lista de node IDs en orden
  totalDistance: number;
  found: boolean;
}

/**
 * Construye un mapa de adyacencia a partir de nodos y aristas.
 */
function buildAdjacencyMap(
  edges: GraphEdge[],
  prefs: AccessibilityPreferences
): Map<string, { toId: string; cost: number; edgeId: string }[]> {
  const map = new Map<
    string,
    { toId: string; cost: number; edgeId: string }[]
  >();

  for (const edge of edges) {
    if (!edge.active) continue;
    if (prefs.avoidStairs && edge.hasStairs) continue;

    // Costo base: distancia en metros
    // Penalización por pendiente alta (> 8% no es accesible para sillas de ruedas)
    const slopePenalty = edge.slope > 8 ? edge.distance * 2 : 0;
    const cost = edge.distance + slopePenalty;

    if (!map.has(edge.fromId)) map.set(edge.fromId, []);
    map.get(edge.fromId)!.push({ toId: edge.toId, cost, edgeId: edge.id });

    // El grafo es no dirigido: la arista funciona en ambas direcciones
    if (!map.has(edge.toId)) map.set(edge.toId, []);
    map.get(edge.toId)!.push({ toId: edge.fromId, cost, edgeId: edge.id });
  }

  return map;
}

/**
 * Dijkstra — calcula la ruta de menor costo entre `startId` y `endId`.
 */
export function calculateRoute(
  nodes: GraphNode[],
  edges: GraphEdge[],
  startId: string,
  endId: string,
  prefs: AccessibilityPreferences = {}
): RouteResult {
  const adjacency = buildAdjacencyMap(edges, prefs);

  const distances = new Map<string, number>();
  const previous = new Map<string, string | null>();
  const visited = new Set<string>();

  // Inicializar distancias
  for (const node of nodes) {
    distances.set(node.id, Infinity);
    previous.set(node.id, null);
  }
  distances.set(startId, 0);

  // Cola de prioridad simple (para MVP; reemplazar con heap si el campus crece)
  const queue = new Set<string>(nodes.map((n) => n.id));

  while (queue.size > 0) {
    // Nodo con menor distancia no visitado
    let current: string | null = null;
    let minDist = Infinity;
    for (const nodeId of queue) {
      const d = distances.get(nodeId) ?? Infinity;
      if (d < minDist) {
        minDist = d;
        current = nodeId;
      }
    }

    if (current === null || minDist === Infinity) break;
    if (current === endId) break;

    queue.delete(current);
    visited.add(current);

    const neighbors = adjacency.get(current) ?? [];
    for (const { toId, cost } of neighbors) {
      if (visited.has(toId)) continue;
      const alt = (distances.get(current) ?? Infinity) + cost;
      if (alt < (distances.get(toId) ?? Infinity)) {
        distances.set(toId, alt);
        previous.set(toId, current);
      }
    }
  }

  // Reconstruir el camino
  const path: string[] = [];
  let step: string | null = endId;

  while (step !== null) {
    path.unshift(step);
    step = previous.get(step) ?? null;
    if (step === startId) {
      path.unshift(startId);
      break;
    }
  }

  const found =
    path.length > 0 && path[0] === startId && path[path.length - 1] === endId;

  return {
    path: found ? path : [],
    totalDistance: found ? (distances.get(endId) ?? 0) : 0,
    found,
  };
}
