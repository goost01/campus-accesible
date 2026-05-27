import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

function requireAdmin(session: Awaited<ReturnType<typeof auth>>) {
  if (!session?.user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  if ((session.user as { role?: string }).role !== "ADMIN")
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  return null;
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
