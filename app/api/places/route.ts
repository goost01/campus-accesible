import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

/** GET /api/places?q=texto — busca lugares por nombre */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";

  const places = await db.place.findMany({
    where: q.length >= 2
      ? { name: { contains: q, mode: "insensitive" } }
      : undefined,
    include: {
      node: {
        select: { id: true, lat: true, lng: true, type: true, name: true },
      },
    },
    orderBy: { name: "asc" },
    take: 20,
  });

  return NextResponse.json({ places });
}
