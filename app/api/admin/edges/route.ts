import { NextRequest, NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

function requireAdmin(session: Session | null) {
  if (!session?.user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  if ((session.user as { role?: string }).role !== "ADMIN")
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  return null;
}

/** GET /api/admin/edges — Lista todas las aristas con coordenadas de sus nodos */
export async function GET() {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const edges = await db.mapEdge.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      from: { select: { id: true, lat: true, lng: true, name: true, type: true } },
      to:   { select: { id: true, lat: true, lng: true, name: true, type: true } },
    },
  });

  return NextResponse.json({ edges });
}

/** POST /api/admin/edges — Crea una arista entre dos nodos */
export async function POST(req: NextRequest) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const body = await req.json().catch(() => null);
  const { fromId, toId, hasStairs, slope, surface, distance } = body ?? {};

  if (!fromId || !toId || distance === undefined) {
    return NextResponse.json(
      { error: "fromId, toId y distance son obligatorios." },
      { status: 400 }
    );
  }

  const [fromNode, toNode] = await Promise.all([
    db.mapNode.findUnique({ where: { id: fromId } }),
    db.mapNode.findUnique({ where: { id: toId   } }),
  ]);

  if (!fromNode || !toNode) {
    return NextResponse.json({ error: "Uno o ambos nodos no existen." }, { status: 404 });
  }

  const edge = await db.mapEdge.create({
    data: {
      fromId,
      toId,
      hasStairs: hasStairs ?? false,
      slope:     slope     ?? 0,
      surface:   surface   ?? "PAVEMENT",
      distance,
      active:    true,
    },
    include: {
      from: { select: { id: true, lat: true, lng: true, name: true, type: true } },
      to:   { select: { id: true, lat: true, lng: true, name: true, type: true } },
    },
  });

  return NextResponse.json({ edge }, { status: 201 });
}
