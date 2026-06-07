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

/** POST /api/admin/nodes — Crea un nuevo nodo */
export async function POST(req: NextRequest) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const body = await req.json().catch(() => null);
  const { name, type, lat, lng } = body ?? {};

  if (!type || lat === undefined || lng === undefined) {
    return NextResponse.json(
      { error: "Los campos type, lat y lng son obligatorios." },
      { status: 400 }
    );
  }

  const node = await db.mapNode.create({
    data: { name: name?.trim() || null, type, lat, lng, active: true },
  });

  return NextResponse.json({ node }, { status: 201 });
}

/** GET /api/admin/nodes — Lista todos los nodos */
export async function GET() {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const nodes = await db.mapNode.findMany({
    orderBy: [{ type: "asc" }, { name: "asc" }],
    include: {
      reports: {
        where:   { status: { in: ["UNVERIFIED", "ACTIVE"] } },
        select:  { id: true, type: true, status: true },
      },
    },
  });

  return NextResponse.json({ nodes });
}
