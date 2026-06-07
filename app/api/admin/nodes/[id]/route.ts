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

/** DELETE /api/admin/nodes/[id] — Elimina un nodo y sus aristas */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const { id } = await params;

  await db.mapEdge.deleteMany({ where: { OR: [{ fromId: id }, { toId: id }] } });
  await db.mapNode.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}

/** PATCH /api/admin/nodes/[id] — Actualiza estado activo/inactivo de un nodo */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const { id } = await params;
  const body   = await req.json().catch(() => ({}));
  const { active } = body;

  if (typeof active !== "boolean") {
    return NextResponse.json({ error: "El campo 'active' es obligatorio (boolean)." }, { status: 400 });
  }

  const node = await db.mapNode.update({
    where: { id },
    data:  { active },
  });

  return NextResponse.json({ node });
}
