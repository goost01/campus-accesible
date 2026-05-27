import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { calculateRoute, type AccessibilityPreferences } from "@/lib/graph";

/**
 * POST /api/routes
 * Body: { startNodeId: string, endNodeId: string, preferences?: AccessibilityPreferences }
 * Devuelve la ruta calculada con los nodos en orden.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  if (!body?.startNodeId || !body?.endNodeId) {
    return NextResponse.json(
      { error: "Se requieren startNodeId y endNodeId." },
      { status: 400 }
    );
  }

  const { startNodeId, endNodeId, preferences = {} } = body as {
    startNodeId: string;
    endNodeId: string;
    preferences?: AccessibilityPreferences;
  };

  // Cargar todos los nodos y aristas activos
  const [nodes, edges] = await Promise.all([
    db.mapNode.findMany({ where: { active: true } }),
    db.mapEdge.findMany({ where: { active: true } }),
  ]);

  // Identificar nodos de ascensores averiados (reportes activos)
  const brokenElevatorReports = await db.report.findMany({
    where: {
      status: "ACTIVE",
      type: "BROKEN_ELEVATOR",
    },
    select: { nodeId: true },
  });
  const brokenNodeIds = new Set(brokenElevatorReports.map((r) => r.nodeId));

  // Filtrar nodos y aristas con ascensores averiados
  const filteredNodes = nodes.filter((n) => !brokenNodeIds.has(n.id));
  const filteredEdges = edges.filter(
    (e) => !brokenNodeIds.has(e.fromId) && !brokenNodeIds.has(e.toId)
  );

  const result = calculateRoute(
    filteredNodes,
    filteredEdges,
    startNodeId,
    endNodeId,
    preferences
  );

  if (!result.found) {
    return NextResponse.json(
      { error: "No se encontró una ruta accesible entre los puntos seleccionados." },
      { status: 404 }
    );
  }

  // Enriquecer el path con coordenadas para el mapa
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const pathNodes = result.path.map((id) => nodeMap.get(id)).filter(Boolean);

  return NextResponse.json({
    path: pathNodes,
    totalDistance: Math.round(result.totalDistance),
    nodeCount: result.path.length,
  });
}
