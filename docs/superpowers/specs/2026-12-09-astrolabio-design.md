# Astrolabio — observatorio de gestión personal (diseño)

Fecha: 2026-12-09 · Estado: pendiente de aprobación

## Intención y por qué
Una sola plataforma para gestionar tiempo, proyectos, ideas, finanzas, calendario y hábitos, donde las áreas estén conectadas y la app **entienda los patrones** del usuario y se los explique en informes y revisiones periódicas. Cada mañana el usuario quiere ver, ante todo, **sus pendientes y sus finanzas**. Ninguna app existente cruza tiempo, dinero y hábitos con una lectura propia (Exist cruza datos pero no gestiona; Notion gestiona pero no analiza).

## Temática central: "Observatorio"
Cielo nocturno. Cada área de la vida es una **constelación**; las conexiones entre áreas son las líneas entre estrellas; la salud de cada área es su **brillo** (0–100). Nombre: *Astrolabio*. Es propuesta de diseño mía, aceptada por el usuario.

## Metas
- Pantalla **Hoy** (inicio): pendientes del día + situación financiera (saldo, gasto del mes vs. presupuesto, próximos pagos), agenda del día, hábitos del día, un insight destacado.
- Módulos: Calendario y tiempo, Proyectos y tareas, Ideas, Finanzas, Hábitos, Constelación (mapa de interconexiones), Informes y revisiones (diaria, semanal, mensual), Ajustes.
- Interconexión real: tareas ↔ proyectos ↔ eventos/bloques de tiempo; gastos ↔ proyectos/categorías/hábitos; ideas → proyecto o tarea; hábitos generan pendientes diarios.
- Motor de análisis: rachas, tendencias, correlaciones entre áreas (p. ej. días con hábito X vs. gasto o foco), anomalías, puntuación semanal por área, informe narrativo en español.
- Diseño moderno y elegante con movimiento: cielo animado, transiciones entre vistas, contadores animados, gráficos que se dibujan al entrar. Respeta `prefers-reduced-motion`.
- Funciona sin instalar nada, con datos de ejemplo (≈90 días) para ver los análisis desde el primer uso.

## No-metas / anti-metas
- Sin IA externa ni APIs: los informes los genera un motor de reglas local.
- Sin cuentas, sin backend, sin sincronización multi-dispositivo, sin conexión bancaria.
- Anti-meta: una app bonita que no analiza, o que obliga a configurar mucho antes de ser útil.

## Restricciones
- Datos en `localStorage`, esquema versionado, exportar/importar JSON y "restablecer datos de ejemplo".
- UI en español. Móvil y escritorio.
- Accesibilidad: contraste suficiente, foco visible, no depender solo del color en gráficos.

## Enfoques considerados
- **A. Web estática, JS moderno (módulos ES) sin compilación, SVG/canvas propios.** Elegido: cero instalación, fácil de verificar y publicar, control total de los visuales.
- B. React + Vite + librerías de gráficos: más estándar para crecer, pero más dependencias y gráficos menos distintivos.
- C. Con backend/base de datos: sincronización, pero fuera del alcance pedido.

## Decisiones del usuario
Temática Observatorio, "Hoy" con pendientes y finanzas primero, uso de skills y plugins del entorno, diseño con efectos y movimiento.

## Calls míos (revisables)
- Nombre *Astrolabio*; moneda configurable, por defecto `$` genérico (se desconoce el país).
- Motor de análisis como funciones puras con tests (`node --test`); la UI no contiene lógica de análisis.
- Gráficos: heatmap anual de hábitos, sparklines, anillos de "órbita" del día, río de flujo de caja, rueda semanal de áreas, grafo de constelación.
- Transiciones con View Transitions API y respaldo CSS.

## Flujo de trabajo previsto (skills)
brainstorming → writing-plans → diseño visual (frontend-design, dataviz) → TDD del motor de análisis → verificación con navegador (Playwright, capturas escritorio y móvil) → verification-before-completion → commit, push y PR.

## Queda al constructor
Estructura exacta de archivos, paleta y tipografías concretas dentro de la temática, textos de los informes, datos de ejemplo.
