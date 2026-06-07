import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

function requireAdmin(session: Session | null) {
  if (!session?.user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  if ((session.user as { role?: string }).role !== "ADMIN")
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  return null;
}

/** GET /api/admin/reports — Lista todos los reportes con detalle */
export async function GET() {
  const session = await auth();
  const err = requireAdmin(session);
  if (err) return err;

  const reports = await db.report.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      node: { select: { id: true, name: true, type: true } },
      user: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ reports });
}
