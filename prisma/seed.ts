/**
 * Seed de datos de ejemplo para el campus.
 * Reemplazar las coordenadas con las reales del campus una vez disponibles.
 *
 * Ejecutar con:  npx prisma db seed
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma  = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Sembrando datos del campus…");

  // ── Limpiar datos existentes ─────────────────────────────────────────
  await prisma.savedDestination.deleteMany();
  await prisma.report.deleteMany();
  await prisma.place.deleteMany();
  await prisma.mapEdge.deleteMany();
  await prisma.mapNode.deleteMany();
  await prisma.user.deleteMany();

  // ── Crear usuarios de prueba ─────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const bcrypt = require("bcryptjs");
  await prisma.user.create({
    data: {
      name:     "Administrador",
      email:    "admin@campus.cl",
      password: await bcrypt.hash("admin1234", 12),
      role:     "ADMIN",
    },
  });
  await prisma.user.create({
    data: {
      name:     "Usuario Demo",
      email:    "demo@campus.cl",
      password: await bcrypt.hash("demo1234", 12),
      role:     "USER",
      accessibilityPreferences: { avoidStairs: true, preferElevators: true },
    },
  });
  console.log("   Usuarios creados: admin@campus.cl / admin1234 | demo@campus.cl / demo1234");

  // ── Crear nodos ──────────────────────────────────────────────────────
  const [
    entrance,
    intersectionMain,
    rampNorth,
    stairsNorth,
    buildingA,
    elevatorA,
    bathroomA,
    intersectionSouth,
    buildingB,
    bathroomB,
    quietZone,
  ] = await Promise.all([
    prisma.mapNode.create({ data: { name: "Entrada Principal", type: "ENTRANCE",            lat: -33.4372, lng: -70.6506 } }),
    prisma.mapNode.create({ data: { name: null,               type: "INTERSECTION",          lat: -33.4368, lng: -70.6504 } }),
    prisma.mapNode.create({ data: { name: "Rampa Norte",      type: "RAMP",                 lat: -33.4366, lng: -70.6504 } }),
    prisma.mapNode.create({ data: { name: null,               type: "INTERSECTION",          lat: -33.4366, lng: -70.6506 } }),
    prisma.mapNode.create({ data: { name: "Edificio A",       type: "BUILDING",             lat: -33.4363, lng: -70.6503 } }),
    prisma.mapNode.create({ data: { name: "Ascensor A",       type: "ELEVATOR",             lat: -33.4363, lng: -70.6500 } }),
    prisma.mapNode.create({ data: { name: "Baño Accesible A", type: "ACCESSIBLE_BATHROOM",  lat: -33.4363, lng: -70.6505 } }),
    prisma.mapNode.create({ data: { name: null,               type: "INTERSECTION",          lat: -33.4370, lng: -70.6502 } }),
    prisma.mapNode.create({ data: { name: "Edificio B",       type: "BUILDING",             lat: -33.4378, lng: -70.6500 } }),
    prisma.mapNode.create({ data: { name: "Baño Accesible B", type: "ACCESSIBLE_BATHROOM",  lat: -33.4378, lng: -70.6498 } }),
    prisma.mapNode.create({ data: { name: "Sala de Descanso", type: "QUIET_ZONE",           lat: -33.4375, lng: -70.6496 } }),
  ]);

  // ── Crear aristas (grafo bidireccional) ──────────────────────────────
  const edges = [
    // Rutas accesibles principales
    { fromId: entrance.id,          toId: intersectionMain.id,  hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 45 },
    { fromId: intersectionMain.id,  toId: rampNorth.id,         hasStairs: false, surface: "RAMP_SURFACE",  slope: 8,  distance: 25 },
    { fromId: rampNorth.id,         toId: buildingA.id,         hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 30 },
    // Atajo con escaleras (inaccessible para movilidad reducida)
    { fromId: intersectionMain.id,  toId: stairsNorth.id,       hasStairs: true,  surface: "PAVEMENT",      slope: 15, distance: 15 },
    { fromId: stairsNorth.id,       toId: buildingA.id,         hasStairs: true,  surface: "PAVEMENT",      slope: 15, distance: 20 },
    // Servicios de Edificio A
    { fromId: buildingA.id,         toId: elevatorA.id,         hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 10 },
    { fromId: buildingA.id,         toId: bathroomA.id,         hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 8  },
    // Ruta sur
    { fromId: intersectionMain.id,  toId: intersectionSouth.id, hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 40 },
    { fromId: intersectionSouth.id, toId: buildingB.id,         hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 60 },
    { fromId: buildingB.id,         toId: bathroomB.id,         hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 10 },
    { fromId: intersectionSouth.id, toId: quietZone.id,         hasStairs: false, surface: "PAVEMENT",      slope: 0,  distance: 35 },
  ] as const;

  for (const edge of edges) {
    // Crear arista en ambas direcciones
    await prisma.mapEdge.create({ data: { ...edge } });
    await prisma.mapEdge.create({
      data: {
        fromId:    edge.toId,
        toId:      edge.fromId,
        hasStairs: edge.hasStairs,
        surface:   edge.surface,
        slope:     edge.slope,
        distance:  edge.distance,
      },
    });
  }

  // ── Crear Places (buscables por nombre) ──────────────────────────────
  await Promise.all([
    prisma.place.create({ data: { name: "Entrada Principal",     nodeId: entrance.id          } }),
    prisma.place.create({ data: { name: "Edificio A",            nodeId: buildingA.id         } }),
    prisma.place.create({ data: { name: "Edificio B",            nodeId: buildingB.id         } }),
    prisma.place.create({ data: { name: "Ascensor Edificio A",   nodeId: elevatorA.id         } }),
    prisma.place.create({ data: { name: "Rampa Norte",           nodeId: rampNorth.id         } }),
    prisma.place.create({ data: { name: "Baño Accesible A",      nodeId: bathroomA.id         } }),
    prisma.place.create({ data: { name: "Baño Accesible B",      nodeId: bathroomB.id         } }),
    prisma.place.create({ data: { name: "Sala de Descanso",      nodeId: quietZone.id         } }),
  ]);

  console.log("✅ Seed completado:");
  console.log(`   ${await prisma.mapNode.count()} nodos`);
  console.log(`   ${await prisma.mapEdge.count()} aristas`);
  console.log(`   ${await prisma.place.count()} lugares`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
