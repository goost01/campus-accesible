import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

/** GET /api/reports — Lista reportes visibles en el mapa (UNVERIFIED + ACTIVE) */
export async function GET() {
  const reports = await db.report.findMany({
    where: { status: { in: ["UNVERIFIED", "ACTIVE"] } },
    include: {
      node: { select: { id: true, lat: true, lng: true, name: true, type: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ reports });
}

/** POST /api/reports — Crea un reporte de barrera (requiere sesión) */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json(
      { error: "Debes iniciar sesión para reportar una barrera." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => null);
  const { nodeId, type, description } = body ?? {};

  if (!nodeId || !type) {
    return NextResponse.json(
      { error: "El nodo y el tipo de problema son obligatorios." },
      { status: 400 }
    );
  }

  // Verificar que el nodo existe
  const node = await db.mapNode.findUnique({ where: { id: nodeId } });
  if (!node) {
    return NextResponse.json({ error: "Ubicación no encontrada." }, { status: 404 });
  }

  const report = await db.report.create({
    data: {
      nodeId,
      type,
      description: description?.trim() || null,
      status: "UNVERIFIED",
      userId: session.user.id!,
    },
    include: {
      node: { select: { id: true, lat: true, lng: true, name: true, type: true } },
    },
  });

  return NextResponse.json({ report }, { status: 201 });
}
