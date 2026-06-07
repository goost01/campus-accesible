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

/** PATCH /api/admin/edges/[id] — Actualiza propiedades de una arista */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const { hasStairs, slope, surface, active } = body;

  const edge = await db.mapEdge.update({
    where: { id },
    data: {
      ...(hasStairs !== undefined && { hasStairs }),
      ...(slope     !== undefined && { slope     }),
      ...(surface   !== undefined && { surface   }),
      ...(active    !== undefined && { active    }),
    },
    include: {
      from: { select: { id: true, lat: true, lng: true, name: true, type: true } },
      to:   { select: { id: true, lat: true, lng: true, name: true, type: true } },
    },
  });

  return NextResponse.json({ edge });
}

/** DELETE /api/admin/edges/[id] — Elimina una arista */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const { id } = await params;
  await db.mapEdge.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
