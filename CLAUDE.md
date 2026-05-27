# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

**Campus Accesible** — Sitio web de navegación accesible dentro de un campus universitario. Permite calcular rutas evitando barreras arquitectónicas, reportar problemas de infraestructura y configurar preferencias de accesibilidad persistentes por usuario.

La especificación completa del proyecto está en `devspec.md`.

---

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend + Backend | Next.js 16 (App Router) con React 19 |
| Base de datos | PostgreSQL vía Prisma 7 |
| Mapa | Leaflet.js + OpenStreetMap + capas GeoJSON |
| Autenticación | NextAuth.js v5 (email/contraseña con bcryptjs) |
| Estilos | Tailwind CSS v4 |
| Hosting | Vercel |

---

## Comandos de desarrollo

```bash
# Servidor de desarrollo
npm run dev

# Build de producción
npm run build

# Linting
npm run lint

# Base de datos (Docker)
npm run db:start      # levanta el contenedor PostgreSQL
npm run db:stop       # detiene el contenedor
npm run db:studio     # abre Prisma Studio (explorador visual)
npm run db:migrate    # crea y aplica una nueva migración
npm run db:reset      # resetea la BD y re-aplica todas las migraciones

# Prisma directo
npx prisma migrate deploy     # aplica migraciones en producción (sin prompt)
npx prisma generate           # regenera cliente tras cambiar schema.prisma
```

### Base de datos local (Docker)

El proyecto usa `docker-compose.yml` para levantar PostgreSQL localmente:

```
contenedor: campus_accesible_db
usuario:    campus
password:   campus_dev_2024
base:       campus_accesible
puerto:     5432
```

El cliente Prisma se genera en `app/generated/prisma/` (no editar manualmente). Siempre importar desde `@/lib/db`.

---

## Arquitectura

### Estructura de carpetas

```
/app
  /api
    /auth/[...nextauth]   → Handler de NextAuth (GET + POST)
    /routes               → Cálculo de rutas accesibles
    /reports              → CRUD de reportes de barreras
    /places               → Búsqueda de edificios y nodos
    /admin                → Endpoints protegidos (rol: ADMIN)
  /(auth)
    /login                → Página de inicio de sesión
    /register             → Página de registro
  /(protected)
    /profile              → Perfil y preferencias del usuario (requiere sesión)
  /admin                  → Panel de administración (requiere rol ADMIN)
  /generated/prisma       → Cliente Prisma autogenerado (no editar)
/components
  /map                    → Componentes de Leaflet (importar con next/dynamic + ssr:false)
  /ui                     → Componentes reutilizables accesibles
  /forms                  → Formularios con validación
/lib
  /db.ts                  → Singleton del cliente Prisma
  /graph.ts               → Lógica del grafo del campus (Dijkstra)
  /speech.ts              → Wrapper de Web Speech API (solo cliente)
  /auth.ts                → Configuración de NextAuth (handlers, auth, signIn, signOut)
/prisma
  schema.prisma           → Modelos de BD
  /migrations             → Historial de migraciones
/public
  /geojson                → Capas GeoJSON del campus (edificios, rutas, elementos)
```

### Modelo de datos clave

El campus se representa como un **grafo dirigido** en PostgreSQL:

- **`MapNode`** — punto de decisión en el campus. `type`: `ENTRANCE`, `INTERSECTION`, `ELEVATOR`, `RAMP`, `ACCESSIBLE_BATHROOM`, `QUIET_ZONE`, `BUILDING`.
- **`MapEdge`** — tramo entre dos nodos. Propiedades críticas: `hasStairs` (boolean), `slope` (%), `distance` (metros), `active` (boolean). Las aristas con `hasStairs: true` se excluyen para usuarios con `avoidStairs: true` en sus preferencias.
- **`Place`** — edificio o espacio buscable por nombre, vinculado 1:1 a un `MapNode`.
- **`Report`** — barrera reportada por un usuario. Estado inicial: `UNVERIFIED`. El admin puede cambiarlo a `ACTIVE` o `INACTIVE`.
- **`User`** — incluye `accessibilityPreferences` (JSON: `{ avoidStairs, preferElevators, lowStimulus }`). Estas preferencias se aplican automáticamente al calcular rutas.
- **`SavedDestination`** — destino frecuente guardado por el usuario, referencia a un `Place`.

### Cálculo de rutas (`/lib/graph.ts`)

1. Se cargan nodos y aristas activas desde la BD
2. Se filtra el grafo según `AccessibilityPreferences` del usuario (ej. excluir `hasStairs: true`)
3. Dijkstra calcula la ruta de menor costo (distancia + penalización por pendiente > 8%)
4. Si un nodo de tipo `ELEVATOR` tiene un `Report` activo, se excluye del grafo y se recalcula

### Mapa (`/components/map/`)

Los componentes de Leaflet **deben importarse con `next/dynamic` y `ssr: false`** para evitar errores de hidratación (Leaflet requiere `window`):

```ts
const MapView = dynamic(() => import("@/components/map/MapView"), { ssr: false });
```

Las capas GeoJSON del campus se almacenan en `/public/geojson/` y se superponen sobre OpenStreetMap.

### Autenticación y roles

- `lib/auth.ts` exporta `{ handlers, auth, signIn, signOut }` de NextAuth v5
- Los roles son `USER` y `ADMIN` (definidos en el enum `Role` del schema Prisma)
- Para proteger rutas de servidor: usar `auth()` de `lib/auth.ts`
- Las funciones disponibles **sin autenticación**: ver mapa, buscar lugares, calcular rutas

### Generación del cliente Prisma

Prisma 7 usa `prisma.config.ts` para la URL de conexión (no en `schema.prisma`). El cliente se genera en `app/generated/prisma/`. Importar siempre desde `@/lib/db` (singleton), nunca instanciar `PrismaClient` directamente.

---

## Requisitos de accesibilidad (WCAG 2.1 AA)

- HTML semántico siempre. ARIA solo cuando el HTML semántico no sea suficiente.
- Todos los elementos interactivos deben ser navegables con teclado y tener foco visible.
- Contraste mínimo: 4.5:1 para texto normal, 3:1 para texto grande.
- Imágenes e íconos sin texto visible: requieren `alt` o `aria-label` descriptivo.
- **Modo de baja sobrecarga visual**: desactiva animaciones (respetar `prefers-reduced-motion`) y reduce densidad de la interfaz.
- Audio (`/lib/speech.ts`): el control de reproducción debe ser siempre visible y permitir pausar/detener. No importar en Server Components.

---

## Variables de entorno

```env
DATABASE_URL=        # Conexión PostgreSQL
NEXTAUTH_SECRET=     # Generar con: openssl rand -base64 32
NEXTAUTH_URL=        # URL base (ej. http://localhost:3000)
```
