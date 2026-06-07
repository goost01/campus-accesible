import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma  = new PrismaClient({ adapter });

async function main() {
  console.log("Limpiando datos existentes...");
  await prisma.savedDestination.deleteMany();
  await prisma.report.deleteMany();
  await prisma.place.deleteMany();
  await prisma.mapEdge.deleteMany();
  await prisma.mapNode.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // ── Usuarios ─────────────────────────────────────────────────────────────
  console.log("Creando usuarios...");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const bcrypt = require("bcryptjs");

  await prisma.user.create({
    data: {
      name:     "Administrador Campus",
      email:    "admin@utem.cl",
      password: await bcrypt.hash("admin1234", 12),
      role:     "ADMIN",
    },
  });
  await prisma.user.create({
    data: {
      name:     "Usuario Demo",
      email:    "demo@utem.cl",
      password: await bcrypt.hash("demo1234", 12),
      role:     "USER",
    },
  });

  // ── Nodos del campus UTEM Macul ───────────────────────────────────────────
  // Coordenadas reales obtenidas desde OpenStreetMap (Overpass API)
  console.log("Creando nodos del campus UTEM Macul...");

  await prisma.mapNode.create({
    data: { name: "Entrada Principal", type: "ENTRANCE", lat: -33.466412, lng: -70.598249, active: true },
  });

  const buildings: { name: string; lat: number; lng: number; placeName: string | null }[] = [
    {
      name:      "UTEM M1",
      lat:       -33.46605,
      lng:       -70.59801,
      placeName: "UTEM M1 - Departamento de Física e Informática y Computación",
    },
    {
      name:      "UTEM M2",
      lat:       -33.46600,
      lng:       -70.59769,
      placeName: "UTEM M2 - Casino y Salas de Clases",
    },
    {
      name:      "UTEM M3",
      lat:       -33.46609,
      lng:       -70.59738,
      placeName: "UTEM M3 - Salas de Clases y Laboratorio de Computación",
    },
    {
      name:      "UTEM M5",
      lat:       -33.46663,
      lng:       -70.59679,
      placeName: "UTEM M5 - Departamento de Matemática, Química y Biotecnología",
    },
    {
      name:      "UTEM M6",
      lat:       -33.46630,
      lng:       -70.59659,
      placeName: "UTEM M6 - Departamento de Electricidad y Mecánica",
    },
    {
      name:      "UTEM M7",
      lat:       -33.46589,
      lng:       -70.59715,
      placeName: "UTEM M7 - Departamento de Industria",
    },
    {
      name:      "UTEM Bodegas",
      lat:       -33.46584,
      lng:       -70.59739,
      placeName: null,
    },
    {
      name:      "UTEM Gimnasio",
      lat:       -33.46659,
      lng:       -70.59777,
      placeName: "UTEM Gimnasio",
    },
  ];

  for (const b of buildings) {
    const node = await prisma.mapNode.create({
      data: { name: b.name, type: "BUILDING", lat: b.lat, lng: b.lng, active: true },
    });
    if (b.placeName) {
      await prisma.place.create({ data: { name: b.placeName, nodeId: node.id } });
    }
  }

  const nodes  = await prisma.mapNode.count();
  const places = await prisma.place.count();

  console.log(`\n✓ Seed completado — ${nodes} nodos, ${places} lugares buscables`);
  console.log("─────────────────────────────────────────────");
  console.log("  Usuario:       demo@utem.cl   /  demo1234");
  console.log("  Administrador: admin@utem.cl  /  admin1234");
  console.log("─────────────────────────────────────────────");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
