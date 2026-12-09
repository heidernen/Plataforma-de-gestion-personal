# Astrolabio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir *Astrolabio*, una app web local de gestión personal con temática de observatorio, módulos interconectados, motor de análisis e informes.

**Architecture:** Módulos ES sin compilación. Un `store` central (estado + persistencia en localStorage + suscripciones). El motor de análisis son funciones puras en `js/analytics/` que reciben el estado y devuelven datos; las vistas solo pintan. Gráficos propios en SVG y un canvas para el cielo.

**Tech Stack:** HTML/CSS/JS (ES modules), `node --test` para pruebas, Playwright (ya instalado) para verificación visual. Sin dependencias de runtime.

**Spec:** `docs/superpowers/specs/2026-12-09-astrolabio-design.md`

## Global Constraints

- UI en español; moneda configurable, por defecto `$`.
- Datos solo en `localStorage`, clave `astrolabio.v1`, con campo `version` en el estado; exportar/importar JSON y restablecer datos de ejemplo.
- Sin IA externa, sin backend, sin cuentas, sin dependencias de runtime.
- Fechas como cadenas ISO locales `YYYY-MM-DD`; nunca `toISOString()` para fechas de día (evita desfases de zona horaria).
- Respetar `prefers-reduced-motion`; contraste suficiente; foco visible; no usar solo color para distinguir series.
- Funciona en móvil (≥360px) y escritorio. "Hoy" muestra pendientes y finanzas antes que cualquier otro bloque.
- La lógica de análisis no vive en las vistas.

## Review Focus

1. Usuario nuevo sin datos (estado vacío): ninguna vista rompe; informes dicen "aún no hay datos suficientes".
2. Series constantes o con menos de 7 puntos en correlaciones/tendencias: sin `NaN`, devuelven `null`.
3. Límites de fecha: fin de mes, año bisiesto, cambio de semana (lunes como inicio).
4. localStorage corrupto o de versión antigua/desconocida, e importación de JSON inválido: no borra datos válidos, muestra error legible.
5. Textos muy largos y montos de 7+ dígitos no desbordan tarjetas.

---

## File Structure

```
index.html                 shell: nav, <canvas id=sky>, <main id=view>
package.json               {"type":"module","scripts":{"test":"node --test tests/"}}
css/tokens.css             colores, tipografía, espaciado, easing, duraciones
css/base.css               reset, layout shell, nav, utilidades
css/components.css         tarjetas, botones, chips, formularios, gráficos
js/main.js                 arranque, router por hash, transiciones de vista
js/store.js                estado, persistencia, migración, acciones, subscribe
js/seed.js                 generador determinista de ≈90 días de datos de ejemplo
js/dates.js                helpers de fecha ISO locales
js/analytics/streaks.js    rachas
js/analytics/stats.js      pendiente de tendencia, pearson, media móvil
js/analytics/scores.js     brillo 0–100 por área y semana
js/analytics/insights.js   correlaciones entre áreas + anomalías → lista de insights
js/analytics/report.js     informe narrativo diario/semanal/mensual
js/ui/dom.js               h(tag, attrs, ...children)
js/ui/sky.js               campo de estrellas animado (canvas)
js/ui/charts.js            sparkline, heatmap, anillo, río de flujo, rueda, barras
js/ui/motion.js            contador animado, entrada escalonada, reduced-motion
js/views/{today,calendar,projects,ideas,finance,habits,constellation,reports,settings}.js
tests/*.test.js
```

## Modelo de datos (compartido por todas las tareas)

```js
State = {
  version: 1,
  settings: { currency: '$', monthlyBudget: number, name: string },
  projects: [{ id, name, area, color, status: 'active'|'paused'|'done' }],
  tasks:    [{ id, title, projectId|null, due: 'YYYY-MM-DD'|null, done: boolean,
               doneOn: 'YYYY-MM-DD'|null, estMin: number, priority: 1|2|3, habitId|null }],
  events:   [{ id, title, date, start: 'HH:MM', end: 'HH:MM', projectId|null, kind: 'focus'|'meeting'|'personal' }],
  ideas:    [{ id, text, createdOn, tags: string[], status: 'inbox'|'promoted'|'archived' }],
  habits:   [{ id, name, icon, target: 'daily'|number /*días por semana*/ }],
  habitLogs:[{ habitId, date }],
  transactions: [{ id, date, amount: number /*gasto>0, ingreso<0 no; usar type*/, type: 'expense'|'income',
                   category, note, projectId|null, recurring: boolean }],
  upcoming: [{ id, title, amount, due }],            // pagos próximos
  reviews:  [{ id, period: 'week'|'month', start, answers: {wins, lessons, focus}, createdOn }]
}
AreaId = 'tiempo'|'proyectos'|'ideas'|'finanzas'|'habitos'
```

---

### Task 1: Base del proyecto, fechas, store y datos de ejemplo

**Files:** Create `package.json`, `js/dates.js`, `js/store.js`, `js/seed.js`; Test `tests/dates.test.js`, `tests/store.test.js`, `tests/seed.test.js`.

**Interfaces — Produces:**
- `dates.js`: `today(): string`, `addDays(iso: string, n: number): string`, `range(startIso, endIso): string[]` (inclusive), `weekStart(iso): string` (lunes), `monthStart(iso): string`, `daysInMonth(iso): number`, `fmtLong(iso): string` ("martes 9 de diciembre").
- `store.js`: `createStore(storage = localStorage): { get(): State, subscribe(fn): () => void, dispatch(action): void, reset(): void, exportJson(): string, importJson(text): {ok: boolean, error?: string} }`. Acciones: `{type:'task/add'|'task/toggle'|'task/update'|'task/remove', ...}`, equivalentes `project/*`, `event/*`, `idea/add|promote|archive|remove`, `habit/toggle {habitId,date}`, `habit/add`, `tx/add|remove`, `upcoming/add|pay`, `review/add`, `settings/update`. Cada `dispatch` persiste y notifica.
- `seed.js`: `makeSeed(todayIso: string): State` determinista (PRNG con semilla fija), ≈90 días hacia atrás, 4 proyectos, 3 hábitos con adherencia distinta, gastos con una correlación plantada (más gasto "ocio" los días sin hábito de ejercicio) para que los insights tengan qué descubrir.

- [ ] **Step 1: Tests de fechas** — `weekStart('2026-12-09') === '2026-12-07'`; `addDays('2028-02-28',1) === '2028-02-29'`; `addDays('2026-12-31',1) === '2027-01-01'`; `daysInMonth('2028-02-10') === 29`; `range('2026-12-30','2027-01-02').length === 4`.
- [ ] **Step 2: Ejecutar** `npm test` — FAIL (módulo no existe).
- [ ] **Step 3: Implementar `dates.js`** construyendo fechas con `new Date(y, m-1, d)` y formateando con getters locales.
- [ ] **Step 4: Tests de store** con storage en memoria (objeto con `getItem/setItem`): arranca con semilla si está vacío; `task/toggle` fija `doneOn` a hoy y persiste; JSON corrupto en storage → arranca con semilla sin lanzar; `importJson('{no json')` devuelve `{ok:false}` y no cambia el estado; `importJson` con `version` desconocida devuelve `{ok:false}`; `exportJson` → `importJson` es identidad; `subscribe` se llama una vez por `dispatch`.
- [ ] **Step 5: Implementar `store.js`**; validar forma mínima en `importJson` (arrays presentes, `version === 1`).
- [ ] **Step 6: Tests de seed** — misma semilla ⇒ mismo resultado (`deepEqual`); cubre ≥ 85 días; todo `habitLogs.habitId` existe en `habits`; todo `task.projectId` existe o es null.
- [ ] **Step 7: Implementar `seed.js`**; **Step 8:** `npm test` — PASS.
- [ ] **Step 9: Commit** `feat: base del proyecto, fechas, store y datos de ejemplo`.

---

### Task 2: Estadística y puntuaciones

**Files:** Create `js/analytics/streaks.js`, `js/analytics/stats.js`, `js/analytics/scores.js`; Test `tests/streaks.test.js`, `tests/stats.test.js`, `tests/scores.test.js`.

**Interfaces — Consumes:** `dates.js`, `State`. **Produces:**
- `streaks.js`: `currentStreak(dates: string[], todayIso): number` (si hoy aún no está marcado, la racha de ayer sigue viva), `longestStreak(dates: string[]): number`, `adherence(dates: string[], startIso, endIso): number` (0–1).
- `stats.js`: `slope(values: number[]): number|null` (regresión lineal por índice; `null` si <7 puntos), `pearson(a: number[], b: number[]): number|null` (`null` si <7 pares o desviación 0), `movingAvg(values, window): number[]`, `pctChange(prev, curr): number|null` (`null` si prev=0).
- `scores.js`: `areaScores(state, endIso): Record<AreaId, number>` (0–100, ventana de 7 días): tiempo = % de bloques `focus` cumplidos vs. semana previa y horas planificadas; proyectos = tareas hechas / vencidas+hechas; ideas = ideas procesadas (promovidas/archivadas) / total; finanzas = 100 − sobreuso de presupuesto proporcional (tope 0); hábitos = adherencia media. `weeklyScoreSeries(state, endIso, weeks): {weekStart, scores}[]`.

- [ ] **Step 1: Tests de rachas** — `[hoy-2,hoy-1,hoy]` ⇒ 3; `[hoy-2,hoy-1]` (hoy sin marcar) ⇒ 2; `[hoy-3,hoy-1]` ⇒ 1; `longestStreak` en huecos; `adherence` con 3 de 7 ⇒ ≈0.4286; entrada vacía ⇒ 0.
- [ ] **Step 2: Tests de stats** — `slope([1..10]) === 1`; `slope` con 6 puntos ⇒ `null`; `pearson` de series idénticas ⇒ 1, opuestas ⇒ −1, constante ⇒ `null`; `pctChange(0,5) === null`; `movingAvg([1,2,3,4],2)` ⇒ `[1,1.5,2.5,3.5]`.
- [ ] **Step 3: Tests de scores** — estado vacío ⇒ todas las áreas `0` sin `NaN`; todo cumplido ⇒ `100`; presupuesto excedido 2× ⇒ finanzas `0`; todas las salidas en [0,100] y enteros.
- [ ] **Step 4: Ejecutar** `npm test` — FAIL. **Step 5: Implementar** los tres módulos. **Step 6:** `npm test` — PASS.
- [ ] **Step 7: Commit** `feat: motor de rachas, estadística y puntuaciones`.

---

### Task 3: Insights e informes narrativos

**Files:** Create `js/analytics/insights.js`, `js/analytics/report.js`; Test `tests/insights.test.js`, `tests/report.test.js`.

**Interfaces — Consumes:** Task 1–2. **Produces:**
- `insights.js`: `buildInsights(state, todayIso): Insight[]` con `Insight = { id, area: AreaId|'cruce', tone: 'positivo'|'atencion'|'neutro', title: string, detail: string, strength: number /*0–1*/ }`, ordenados por `strength` desc. Debe incluir: correlación hábito↔gasto discrecional por día (|r| ≥ 0.3 y ≥ 14 días), tendencia de gasto semanal (pendiente), racha activa ≥ 5, tareas vencidas acumuladas, proyecto sin actividad ≥ 10 días, categoría que más creció vs. mes anterior (solo si el anterior > 0).
- `report.js`: `buildReport(state, period: 'day'|'week'|'month', todayIso): Report` con `Report = { period, start, end, headline: string, kpis: {label, value: string, delta: number|null}[], sections: {area, title, body: string}[], insights: Insight[], suggestions: string[] }`. Texto en español, sin números `NaN`/`undefined`; con datos insuficientes, `headline` = "Aún no hay datos suficientes para este periodo".

- [ ] **Step 1: Tests de insights** — con `makeSeed('2026-12-09')` aparece un insight `area:'cruce'` que menciona el hábito de ejercicio y el gasto (la correlación plantada); con estado vacío ⇒ `[]`; con gasto previo 0 en una categoría no genera "creció ∞%"; ordenado por `strength` desc.
- [ ] **Step 2: Tests de report** — semana del seed ⇒ `kpis.length ≥ 4` y ninguna cadena contiene `NaN` o `undefined`; estado vacío ⇒ headline de datos insuficientes y `sections` vacío; `period:'month'` en 2028-02 cubre 29 días.
- [ ] **Step 3: Ejecutar** — FAIL. **Step 4: Implementar** ambos (plantillas de texto, funciones puras). **Step 5:** PASS.
- [ ] **Step 6: Commit** `feat: insights cruzados e informes narrativos`.

---

### Task 4: Fundamentos de UI (tema, shell, cielo, gráficos, movimiento)

**Files:** Create `index.html`, `css/tokens.css`, `css/base.css`, `css/components.css`, `js/main.js`, `js/ui/dom.js`, `js/ui/sky.js`, `js/ui/charts.js`, `js/ui/motion.js`.

**Interfaces — Produces:**
- `dom.js`: `h(tag: string, attrs?: object, ...children): HTMLElement` (`class`, `on*`, `aria-*`, `style` objeto).
- `motion.js`: `countUp(el, to: number, {format?: (n:number)=>string, ms?: number}): void` (salta directo si reduced-motion); `stagger(container: HTMLElement): void` (entrada escalonada de hijos); `reduced(): boolean`.
- `sky.js`: `startSky(canvas): {stop(), setGlow(areaId|null)}` (≈120 estrellas con parpadeo y parallax suave con el puntero; pausa en `visibilitychange`; estático si reduced-motion).
- `charts.js` (todas devuelven un `SVGElement`, animan trazado al entrar, aceptan `title` para `<title>` accesible): `sparkline(values, {color}), heatmap(dates: Set<string>, endIso, weeks=26), ring(pct, {label}), flowRiver(series: {date, income, expense}[]), wheel(scores: Record<AreaId,number>), bars(items: {label, value}[])`.
- `main.js`: router por `location.hash` (`#/hoy` por defecto, `#/calendario`, `#/proyectos`, `#/ideas`, `#/finanzas`, `#/habitos`, `#/constelacion`, `#/informes`, `#/ajustes`); cada vista exporta `render(ctx): HTMLElement` con `ctx = {store, state, navigate}`; transición con `document.startViewTransition` si existe, si no fundido CSS; se vuelve a renderizar al cambiar el store.

Identidad visual (decisión del constructor dentro de la temática): fondo azul tinta casi negro con gradiente nebulosa; acento oro "astrolabio" (#E9C46A) + cian estelar; cada área con su color y forma de icono distintos (no solo color). Tipografía: Fraunces (títulos) + Inter (texto) cargadas con `@font-face` local o respaldo `serif`/`system-ui` si no hay red. Usar las skills `frontend-design` y `dataviz` para paleta, contraste y estilo de gráficos antes de escribir CSS.

- [ ] **Step 1:** Invocar skills `frontend-design` y `dataviz`; registrar en `css/tokens.css` la paleta y escalas resultantes.
- [ ] **Step 2:** Implementar `index.html` (nav lateral en escritorio / barra inferior en móvil, `<canvas id="sky" aria-hidden="true">`, `<main id="view" tabindex="-1">`) y los tres CSS.
- [ ] **Step 3:** Implementar `dom.js`, `motion.js`, `sky.js`, `charts.js`, `main.js` con una vista provisional "Hoy" que solo muestre el título.
- [ ] **Step 4: Verificar** — `python3 -m http.server 8000` y captura con Playwright de `#/hoy` en 1280×800 y 390×844: nav visible, cielo animado, sin errores en consola. Expected: 0 errores de consola.
- [ ] **Step 5: Commit** `feat: shell visual, cielo animado, gráficos y router`.

---

### Task 5: Vista Hoy (pendientes y finanzas primero)

**Files:** Create `js/views/today.js`; Modify `css/components.css`.

**Interfaces — Consumes:** `store`, `buildInsights`, `areaScores`, `charts`, `motion`. **Produces:** `render(ctx)`.

Orden fijo del contenido: (1) saludo + fecha + brillo del día (anillo); (2) **Pendientes de hoy** (vencidas arriba marcadas, luego de hoy, por prioridad; marcar hecho con animación, añadir rápido con Enter; muestra proyecto y minutos estimados; total de minutos del día); (3) **Finanzas** (saldo del mes, gasto del mes vs. presupuesto con barra, gasto de hoy, próximos 3 pagos con días restantes, sparkline 14 días); (4) agenda de hoy en línea de tiempo; (5) hábitos de hoy (toggle); (6) insight destacado (el de mayor `strength`) con enlace a Informes.

- [ ] **Step 1:** Implementar la vista; marcar una tarea llama `dispatch({type:'task/toggle', id})` y actualiza contadores sin recargar.
- [ ] **Step 2: Verificar** con Playwright sobre el seed: la sección de pendientes y la de finanzas aparecen antes que agenda/hábitos (orden en el DOM); marcar una tarea reduce el contador de pendientes en 1; estado vacío (limpiar storage y cargar con `?empty=1`) muestra mensajes de "sin pendientes" y no rompe. Capturas escritorio y móvil.
- [ ] **Step 3: Commit** `feat: vista Hoy con pendientes y finanzas`.

---

### Task 6: Finanzas

**Files:** Create `js/views/finance.js`.

Contenido: resumen del mes (ingresos, gastos, ahorro, % presupuesto) con `countUp`; río de flujo diario del mes (`flowRiver`); gasto por categoría (`bars`) con variación vs. mes anterior (`pctChange`, "—" si `null`); lista de transacciones con filtro por categoría y mes; formulario de alta (monto > 0, validado; tipo, categoría, proyecto opcional); pagos próximos con botón "Pagar" (`upcoming/pay` crea la transacción); editar presupuesto mensual.

- [ ] **Step 1:** Implementar. **Step 2: Verificar** — alta de gasto de `1234567.89` no desborda la tarjeta (medir `scrollWidth <= clientWidth`); monto `0` o vacío muestra error y no crea nada; "Pagar" mueve el pago a transacciones. Captura.
- [ ] **Step 3: Commit** `feat: vista Finanzas`.

---

### Task 7: Proyectos, tareas e ideas

**Files:** Create `js/views/projects.js`, `js/views/ideas.js`.

Proyectos: tarjetas con progreso (anillo), tareas abiertas, horas planificadas, gasto asociado, días desde la última actividad (alerta ≥ 10); detalle con lista de tareas (alta, editar fecha/prioridad/estimado, completar). Ideas: bandeja con captura rápida y etiquetas; acciones **Convertir en proyecto**, **Convertir en tarea** (con selector de proyecto), **Archivar**; la idea promovida conserva enlace al origen.

- [ ] **Step 1:** Implementar. **Step 2: Verificar** — convertir idea en tarea la crea con `projectId` elegido y marca la idea `promoted`; título de 300 caracteres se recorta con elipsis sin romper layout.
- [ ] **Step 3: Commit** `feat: vistas Proyectos e Ideas`.

---

### Task 8: Hábitos y Calendario/tiempo

**Files:** Create `js/views/habits.js`, `js/views/calendar.js`.

Hábitos: lista con toggle de hoy, racha actual/mejor, adherencia 30 días, heatmap anual por hábito, alta de hábito. Calendario: vistas Semana (lunes a domingo, bloques por hora, indicador de "ahora") y Mes; alta de evento/bloque con tipo; barra lateral "Tiempo": horas por tipo y por proyecto de la semana, anillos de cumplimiento; tareas con fecha aparecen en el día.

- [ ] **Step 1:** Implementar. **Step 2: Verificar** — semana que cruza fin de mes/año (navegar a 2026-12-28) muestra días correctos y lunes como primer día; evento con `end <= start` se rechaza con mensaje.
- [ ] **Step 3: Commit** `feat: vistas Hábitos y Calendario`.

---

### Task 9: Constelación (interconexiones)

**Files:** Create `js/views/constellation.js`.

Grafo SVG: 5 nodos de área (tamaño y brillo = `areaScores`), nodos secundarios (proyectos, hábitos) y aristas reales entre entidades (tarea↔proyecto, gasto↔proyecto, hábito↔tarea) con grosor por cantidad de vínculos; los insights de tipo `cruce` se dibujan como arista punteada entre las áreas implicadas. Hover/foco resalta vecinos y muestra el detalle; al hacer clic navega a la vista del área. Rueda semanal (`wheel`) y serie de brillo de 8 semanas.

- [ ] **Step 1:** Implementar. **Step 2: Verificar** — con el seed existe ≥1 arista punteada de cruce; con estado vacío se muestran 5 nodos sin aristas y el texto guía; navegable con teclado (Tab/Enter). Captura.
- [ ] **Step 3: Commit** `feat: vista Constelación`.

---

### Task 10: Informes y revisiones periódicas

**Files:** Create `js/views/reports.js`.

Selector Día/Semana/Mes con `buildReport`; muestra headline, KPIs con delta (▲▼ + texto, no solo color), secciones por área, insights, sugerencias. **Revisión semanal guiada**: pasos (logros, lecciones, foco de la próxima semana) que se guardan con `review/add`; historial de revisiones; indicador "revisión pendiente" en la nav si pasó el domingo sin revisión. Botón "Imprimir / guardar PDF" (`window.print()` con CSS de impresión).

- [ ] **Step 1:** Implementar. **Step 2: Verificar** — completar la revisión añade una entrada al historial y apaga el indicador; con estado vacío se ve el mensaje de datos insuficientes.
- [ ] **Step 3: Commit** `feat: informes y revisiones periódicas`.

---

### Task 11: Ajustes y pulido de accesibilidad/movimiento

**Files:** Create `js/views/settings.js`; Modify `css/*.css`, `js/main.js`.

Ajustes: nombre, moneda, presupuesto, exportar JSON (descarga), importar (muestra error legible si es inválido), restablecer datos de ejemplo, empezar en blanco (`?empty=1` equivalente desde UI, con confirmación). Pulido: foco visible, `aria-live` para toasts, `prefers-reduced-motion` desactiva cielo animado/contadores/transiciones, etiquetas accesibles en gráficos, navegación completa por teclado.

- [ ] **Step 1:** Implementar. **Step 2: Verificar** — importar archivo inválido muestra error y conserva los datos; con `emulateMedia({reducedMotion:'reduce'})` no hay animaciones en curso (`document.getAnimations().length === 0`); recorrido por Tab llega a todos los controles de "Hoy".
- [ ] **Step 3: Commit** `feat: ajustes, accesibilidad y reducción de movimiento`.

---

### Task 12: Verificación final y entrega

- [ ] **Step 1:** `npm test` — todo PASS (pegar la salida).
- [ ] **Step 2:** Recorrer con Playwright las 9 rutas en 1280×800 y 390×844: 0 errores de consola, 0 desbordes horizontales (`document.documentElement.scrollWidth <= innerWidth`), capturas guardadas en el scratchpad y revisadas.
- [ ] **Step 3:** Skill `design-superpowers:design-review` sobre las capturas; corregir hallazgos importantes.
- [ ] **Step 4:** Skill `superpowers:verification-before-completion`; escribir `README.md` (qué es, cómo abrirlo con `python3 -m http.server`, cómo correr tests, estructura).
- [ ] **Step 5: Commit, push y actualizar el PR** con resumen y capturas descritas.

## Self-review

- Cobertura del spec: Hoy (T5), módulos (T6–T8), constelación (T9), informes/revisiones (T3, T10), motor de análisis (T2–T3), datos de ejemplo/exportar/importar/restablecer (T1, T11), movimiento y reduced-motion (T4, T11), skills y verificación (T4, T12).
- Consistencia de tipos: `State`, `AreaId`, `Insight`, `Report` definidos una vez arriba y usados igual en T2–T10.
- Proporción: las tareas dan firmas, valores y pruebas; los cuerpos los escribe el implementador.
