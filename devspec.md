# DevSpec — Campus Accesible

## SECCIÓN 1 — Visión del producto

Un sitio web llamado **Campus Accesible** diseñado para orientar a estudiantes, docentes, funcionarios y visitantes dentro del campus universitario, mostrando rutas accesibles, espacios relevantes y condiciones de infraestructura para personas con distintas necesidades de movilidad, orientación o accesibilidad. El sistema es **responsivo** y está optimizado para uso desde dispositivos móviles durante la navegación en el campus.

---

## SECCIÓN 2 — Usuarios y casos de uso

### Usuario anónimo (sin cuenta)
Puede acceder sin registrarse a: ver el mapa del campus, buscar edificios y salas por nombre, y calcular rutas accesibles.

### Estudiante con movilidad reducida / Adulto mayor
Busca rutas sin escaleras, identifica ascensores disponibles y requiere rutas que exijan menor esfuerzo físico.

### Persona con baja visión
Utiliza el sistema para recibir instrucciones de orientación por audio y necesita alto contraste.

### Estudiante neurodivergente
Utiliza la aplicación para anticipar cambios, encontrar rutas claras y ubicar zonas tranquilas con baja sobrecarga visual para descansar.

### Visitante nuevo
Busca edificios por su nombre para saber cómo llegar desde la entrada principal y ubica baños accesibles cercanos a su ruta.

### Usuario general registrado (estudiantes, docentes, funcionarios)
Reporta barreras arquitectónicas (como rampas bloqueadas), guarda sus destinos frecuentes y configura preferencias de accesibilidad persistentes.

### Administrador
Actualiza en tiempo real el estado de la infraestructura (ascensores, accesos) y gestiona los reportes de barreras enviados por usuarios.

---

## SECCIÓN 3 — Funcionalidades

### Módulo de Mapa y Navegación
- El usuario puede ver un mapa interactivo del campus renderizado con **Leaflet.js** sobre **OpenStreetMap**, con capas GeoJSON para edificios, rutas y elementos de accesibilidad.
- El usuario puede buscar salas y edificios por nombre.
- El sistema calcula rutas accesibles mediante un **grafo de nodos y aristas** (ver Sección 5). El algoritmo excluye tramos con escaleras y prioriza ascensores según las preferencias del usuario.
- El sistema entrega instrucciones de orientación por audio utilizando la **Web Speech API** (text-to-speech nativo del navegador, sin costo ni archivos adicionales).
- El usuario puede identificar en el mapa elementos clave: rampas, baños accesibles, ascensores y zonas tranquilas.

### Módulo de Usuario
- El usuario puede crear un perfil con correo, contraseña y **preferencias de accesibilidad persistentes** (ej. "siempre evitar escaleras", "modo bajo estímulo"), que se aplican automáticamente al calcular rutas sin necesidad de activar filtros en cada sesión.
- El usuario registrado puede guardar destinos frecuentes con nombre personalizado.
- El usuario registrado puede crear un reporte de barrera (ej. rampa bloqueada). El reporte se publica inmediatamente con estado **"no verificado"**, visible para todos los usuarios con esa indicación. El administrador puede desactivarlo si es incorrecto o falso.

### Módulo de Administración
- El administrador puede actualizar el estado de ascensores (disponible / fuera de servicio) e informar cambios en accesos o infraestructura. El cambio se refleja en tiempo real en el mapa.
- El administrador puede activar o desactivar reportes de barreras enviados por usuarios.

---

## SECCIÓN 4 — Flujos de usuario

### HU01 — Encontrar una ruta accesible
El usuario (autenticado o anónimo) ingresa a la aplicación y selecciona su destino. Si tiene preferencias de accesibilidad guardadas en su perfil, el sistema las aplica automáticamente; si no, puede activar el filtro de "movilidad reducida" manualmente. El sistema calcula la ruta sobre el grafo del campus, la traza en el mapa y ofrece instrucciones de audio opcionales.

**Error**: Si un ascensor de la ruta fue reportado como averiado, el sistema muestra una alerta y recalcula la ruta automáticamente.

### HU02 / HU06 — Búsqueda para visitantes
El visitante (anónimo) entra a la web, busca un edificio por nombre y el sistema muestra cómo llegar desde la entrada principal. Durante el trayecto, puede seleccionar "baños accesibles" y el sistema muestra los más cercanos a su ruta.

### HU03 — Registro y configuración de perfil
El usuario crea una cuenta con correo y contraseña. Configura sus preferencias de accesibilidad. El sistema guarda estas preferencias y las aplica en futuros usos sin necesidad de reconfigurarlas.

### HU04 — Reportar una barrera
El usuario registrado selecciona "Reportar barrera", elige el tipo de problema y marca su ubicación en el mapa, luego envía el formulario. El reporte aparece en el mapa de inmediato con estado "no verificado". El administrador puede desactivarlo posteriormente si corresponde.

**Error**: Si el usuario no completa un campo obligatorio, el sistema muestra un mensaje de validación claro junto al campo correspondiente.

### HU05 — Guardar destino frecuente
El usuario registrado, tras calcular una ruta, puede guardar el destino con un nombre personalizado y acceder a él rápidamente desde su perfil en futuras sesiones.

### HU07 — Administración de infraestructura
El administrador inicia sesión en el panel de administración, selecciona un elemento del campus (ej. ascensor) y actualiza su estado. El cambio se refleja inmediatamente en el mapa para todos los usuarios activos.

---

## SECCIÓN 5 — Arquitectura

### Stack tecnológico (gratuito y open source)

| Capa | Tecnología | Justificación |
|------|-----------|---------------|
| Frontend | **Next.js (React)** | Gratuito, SSR para accesibilidad y SEO, ecosistema amplio |
| Backend | **Next.js API Routes** | Incluido en Next.js, sin infraestructura adicional para el MVP |
| Base de datos | **PostgreSQL** | Gratuito, relacional, extensible con PostGIS para datos geoespaciales |
| Mapa | **Leaflet.js + OpenStreetMap** | Gratuito, sin límites de API, soporta capas GeoJSON personalizadas |
| Hosting | **Vercel** (tier gratuito) | Deploy automático desde Git, HTTPS incluido, ideal para Next.js |
| Autenticación | **NextAuth.js** | Gratuito, integrado con Next.js, soporta email/contraseña |

### Modelo de datos geoespaciales — Grafo del campus

El campus se modela como un **grafo dirigido** para permitir el cálculo de rutas accesibles:

- **Nodos**: puntos de decisión — entradas, intersecciones, ascensores, rampas, baños accesibles, zonas tranquilas, edificios.
- **Aristas**: tramos entre nodos con las siguientes propiedades:
  - `tiene_escaleras` (boolean) — si es `true`, la arista se excluye para usuarios con movilidad reducida
  - `tipo_superficie` (enum: pavimento, adoquín, tierra, rampa)
  - `pendiente` (%) — porcentaje de inclinación
  - `distancia` (metros)
  - `activo` (boolean) — permite desactivar tramos temporalmente

El algoritmo de ruteo (Dijkstra o A*) aplica los filtros de accesibilidad del usuario para encontrar la ruta óptima entre dos nodos.

---

## SECCIÓN 6 — Requisitos no funcionales

### Accesibilidad (Crucial)
- Estándar objetivo: **WCAG 2.1 nivel AA**.
- HTML semántico y atributos ARIA solo cuando sean estrictamente necesarios.
- Alto contraste de colores en la interfaz principal.
- Navegación completa mediante teclado.
- Compatibilidad con lectores de pantalla (ej. NVDA, VoiceOver).
- Instrucciones de audio vía Web Speech API.

### Responsividad
- Diseño **mobile-first**: los usuarios navegarán desde el celular mientras recorren el campus.
- La interfaz debe adaptarse correctamente a pantallas de escritorio, tablet y móvil.

### Usabilidad
- Textos con letra grande e instrucciones simples.
- Formularios con validación de campos obligatorios y mensajes de error claros ubicados junto al campo correspondiente.

### Sensorial
- **Modo de baja sobrecarga visual** para estudiantes neurodivergentes: paleta de colores reducida, sin animaciones, tipografía de mayor tamaño y menor densidad de elementos en pantalla.

### Privacidad
- Los datos de ubicación no se almacenan en el servidor; las rutas se calculan de forma efímera sin persistencia.
- Se debe incluir una política de privacidad básica sobre los datos de perfil almacenados (nombre, correo, preferencias).

### Rendimiento
- El mapa debe cargar en menos de **3 segundos** en una conexión móvil estándar (4G).
