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

/** PATCH /api/admin/reports/[id] — Cambia el estado de un reporte */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const { id } = await params;
  const body   = await req.json().catch(() => ({}));
  const { status } = body;

  const VALID_STATUSES = ["UNVERIFIED", "ACTIVE", "INACTIVE"] as const;
  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json(
      { error: `Estado inválido. Valores permitidos: ${VALID_STATUSES.join(", ")}` },
      { status: 400 }
    );
  }

  const report = await db.report.update({
    where: { id },
    data:  { status },
    include: {
      node: { select: { id: true, name: true, type: true } },
    },
  });

  return NextResponse.json({ report });
}
