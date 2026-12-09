# Astrolabio — tu observatorio personal

Plataforma de gestión personal con temática de observatorio: cada área de tu vida es una constelación, las conexiones entre áreas son las líneas entre estrellas y la salud de cada área es su **brillo** (0–100).

Gestiona **tiempo, proyectos, ideas, finanzas, calendario y hábitos** en un solo lugar, interconectados, con un motor de análisis que detecta patrones (rachas, tendencias, correlaciones entre áreas) y los explica en informes diarios, semanales y mensuales, más una revisión semanal guiada.

## Qué incluye

| Vista | Para qué sirve |
|---|---|
| **Hoy** | Lo primero de cada mañana: pendientes del día y finanzas (gasto vs. presupuesto, próximos pagos), agenda, hábitos y un insight destacado |
| **Calendario** | Semana y mes, bloques de foco/reuniones, horas por tipo y por proyecto |
| **Proyectos** | Avance, tareas, horas planificadas, gasto asociado y alertas de proyectos sin actividad |
| **Ideas** | Bandeja de captura; convierte una idea en proyecto o tarea |
| **Finanzas** | Flujo del mes, categorías con variación, movimientos, pagos próximos, presupuesto |
| **Hábitos** | Rachas, constancia a 30 días y mapa de 26 semanas (clic para marcar) |
| **Constelación** | Mapa de interconexiones reales y patrones descubiertos entre áreas |
| **Informes** | Informe narrativo por periodo + revisión semanal guiada con historial |
| **Ajustes** | Nombre, moneda, presupuesto, exportar/importar JSON, reiniciar datos |

## Cómo usarlo

No necesita instalación ni servidor de datos: los datos viven en el `localStorage` de tu navegador. Sirve la carpeta con cualquier servidor estático:

```bash
python3 -m http.server 8000
```

y abre <http://localhost:8000>. Al primer uso carga ≈90 días de datos de ejemplo; usa `?empty=1` (o *Ajustes → Empezar en blanco*) para empezar con tu información.

## Pruebas

```bash
npm test
```

Prueba la lógica pura (fechas, almacenamiento, rachas, estadística, puntuaciones, insights, informes, finanzas, grafo, revisiones). Las vistas se verificaron en navegador (Playwright) en escritorio y móvil.

## Estructura

```
index.html · css/ (tokens, base, components, views)
js/main.js            router y arranque
js/store.js           estado, persistencia, acciones
js/seed.js            datos de ejemplo deterministas
js/analytics/         lógica pura de análisis (sin UI)
js/ui/                cielo animado, gráficos SVG, movimiento
js/views/             una vista por sección
docs/superpowers/     diseño y plan de implementación
```

Respeta `prefers-reduced-motion`, es navegable por teclado y funciona en móvil.

## Especialización por sección
- **Finanzas:** presupuesto mensual y por categoría (con avisos en Patrones), movimientos recurrentes, importación de estados de cuenta en CSV (detecta columnas, categoriza y omite duplicados).
- **Calendario:** eventos recurrentes, exportar/importar `.ics` (Google, Outlook, Apple).
- **Hoy:** pendientes repetibles, cierre del día (pasar abiertos a mañana, nota del día) y recordatorio de copia de seguridad.
- **Hábitos:** metas de cantidad (p. ej. 8 vasos), pausas que no rompen la racha, metas semanales en constancia y racha.
- **Sincronización:** no hay servidor; usa Ajustes → Exportar copia (el recordatorio avisa a las dos semanas).

## Instalar en el teléfono (PWA)

Astrolabio es una app instalable y funciona sin conexión. Para instalarla hay que servirla por **https** (por ejemplo GitHub Pages o Vercel):

- **Android (Chrome):** abre la URL → menú ⋮ → *Instalar app* (o el botón en Ajustes → "Instalar en tu teléfono").
- **iPhone (Safari):** Compartir → *Añadir a pantalla de inicio*.

**Datos:** se guardan en el dispositivo (localStorage) con un espejo en IndexedDB y almacenamiento persistente solicitado (Ajustes → "Proteger mis datos"). Si el navegador borra localStorage, se restauran desde el espejo. No hay servidor ni cuenta: usa *Exportar* en Ajustes para respaldos. Para local, `python3 -m http.server` y `?sw=1` activa el service worker.
