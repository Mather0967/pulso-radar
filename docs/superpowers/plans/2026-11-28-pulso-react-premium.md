# Pulso en React: rediseño premium · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar la interfaz vanilla de Pulso (`src/index.html`, `app.mjs`, `workspace.mjs`, `analysis-client.mjs`, `operations.mjs`, `sync.mjs`, `evidence-assistant.mjs`, la parte de UI de `lab.mjs` y los tres CSS) por una app React con el sistema visual del portal (`DESIGN.md`), conservando todas las funciones, la API del Worker, la persistencia y los datos.

**Architecture:** La app nueva vive en `projects/pulso-ui` (Vite + React + TS + Tailwind) y compila con base `/pulso-app/`. `scripts/build.mjs` agrega ese build al mapa explícito de assets del Worker, y `namecheap/server/main.mjs` sirve en `/pulso` el `index.html` compilado (con el `pulso-session.js` inyectado igual que hoy). La lógica pura que ya comparte el servidor (`core.mjs`, `evidence.mjs`, `analysis-core.mjs`, `lab.mjs` y `snapshot.json`) se importa sin copiar, mediante el alias `@pulso-core/*` → `../../src/*`. Cada vista vieja pasa a una feature de React que reproduce su comportamiento leyendo el módulo viejo.

**Tech Stack:** React 18, Vite 5, TypeScript, Tailwind 3, Radix/shadcn (copiados del portal), `motion`, Motion Primitives (MIT, copiados), Skiper UI gratuitos (registro shadcn), `gsap` + `@gsap/react` (ScrollTrigger), `lenis`, Vitest y Playwright (`scripts/qa-browser.cjs`, `scripts/qa-labs.cjs`).

**Spec:** Pedidos del usuario del 28-11-2026:
- Migrar Pulso a React.
- Funciones: «está bien así». Se conservan todas; la UX se reorganiza.
- Motion Primitives y Skiper UI solo en Pulso.
- GSAP y Lenis para que el scroll se sienta fino.

Sistema visual: `DESIGN.md` (vitrina de medianoche).

## Global Constraints

- Ninguna función se pierde: todo lo que lista `PRODUCT.md` sigue funcionando con la misma API (`/api/workspace`, `/api/ai/*`, `/api/agent/*`, `/api/businesses`, `/api/signals`, `/api/health`).
- Persistencia compatible:
  - Mismas claves de navegador: `pulso-workspace`, `pulso-evidence-v1`, `pulso-intelligence`, `pulso-theme` y el evento `pulso:changed`.
  - Mismo formato de respaldo `pulso-respaldo-v1.json`.
  - El control de conflictos por ETag no cambia: un conflicto nunca se sobrescribe en silencio.
- Seguridad:
  - Sin `dangerouslySetInnerHTML` con datos.
  - CSV con fórmulas neutralizadas (se reutiliza `labCSV`).
  - Clave de Gemini solo en memoria.
  - La CSP actual de `/pulso` no se relaja. `script-src` solo admite `'self'` y nonce, así que nada de scripts inline: Vite debe emitir solo `<script type="module" src>`.
- Ids del DOM que usan los QA y que se conservan tal cual: `add-company`, `company-form`, `company-name`, `company-sector`, `company-process`, `company-owner`, `workspace-view`, `v1-record` (con `name=title|source|body|type|reviewed`), `task-form`, `lab-create`, `lab-frame`, `entry`, `list`, `search`. También los botones accesibles «Empresas» y «Demo Lab».
- Sistema visual de `DESIGN.md`:
  - Mandarina `#FF762E` solo para la acción primaria, lo activo y el foco.
  - Medianoche `#0A151C` / `#11222C`.
  - Superficies sin sombra.
  - Radios de 22, 12 y 999 px.
  - Se mantiene el modo claro (`pulso-theme`), con tokens claros propios.
- Movimiento:
  - Todo respeta `prefers-reduced-motion`. Lenis y GSAP se apagan.
  - Sin animaciones de fondo en bucle.
  - Lenis no debe romper el scroll de diálogos, `iframe` ni listas internas (`data-lenis-prevent`).
- Textos en español rioplatense, iguales a los actuales salvo donde la reorganización exige etiquetas nuevas.
- Node ≥ 22. Al final de cada tarea pasan `npm test` en la raíz y `npm run build && npm test` en `projects/pulso-ui`.

## Dirección

- **THESIS:** Pulso es el cuaderno de campo de una consultora. Cada empresa es un expediente que se abre en su lugar (MorphingDialog), y las cifras de oportunidad se encienden al entrar en vista.
- **Navegación:** sidebar con un indicador que se desliza (AnimatedBackground) y páginas que cambian con TransitionPanel. El título de cada vista entra con TextEffect por palabra; el encabezado tiene ProgressiveBlur cuando hay scroll.
- **Reorganización de UX** (mismas funciones):
  - **Inicio:** cifras, prioridades y próximos contactos.
  - **Empresas:** grilla. Cada tarjeta se transforma en el expediente con MorphingDialog, que reúne en pestañas Evidencia, Investigación, Benchmark y Demo. Esa es la vista `workspace` de hoy.
  - **Radar.**
  - **Laboratorios.**
  - **Agente IA.**
  - Las vistas sueltas de hoy (`research`, `benchmark`, `demos`) siguen accesibles desde la sidebar, pero abren con la empresa elegida.
- **Scroll:** Lenis global y GSAP ScrollTrigger solo en Inicio (mapa de cartera y cifras) y en el Radar (lista larga).

## Review Focus

1. **Conflicto de sincronización:** dos pestañas editan, guardan y aparece el panel de conflicto con descargar, reintentar o cargar el servidor; no se pierde nada. Lo cubre Task 3 (test del reducer) y Task 11 (QA).
2. **Migración de datos del navegador:** con datos viejos en `localStorage` y el servidor vacío, el primer guardado los sube. Task 3.
3. **Modo solo lectura** (`access=viewer` en `window.RIVECT`): no aparece ningún botón que escriba y el servidor responde 403 si se intenta. Task 2 (hook `useAccess`) y Task 11.
4. **iframe de la demo y del laboratorio con Lenis activo:** el scroll interno funciona y la rueda no queda atrapada. Task 9 y Task 11.
5. **Reduced motion y 375 px:** sin Lenis ni GSAP y sin desborde horizontal en ninguna vista. Task 11 con capturas.

---

### Task 1: Esqueleto de `projects/pulso-ui`

**Files:**
- Create: `projects/pulso-ui/{package.json,vite.config.ts,tsconfig.json,tailwind.config.js,postcss.config.js,index.html}`
- Create: `projects/pulso-ui/src/{main.tsx,App.tsx,styles/globals.css}`
- Create: `projects/pulso-ui/src/components/ui/*`, copiado del portal sin cambios.
- Create: `projects/pulso-ui/src/lib/{utils.ts,motion.ts}`, también copiado del portal.
- Create: `projects/pulso-ui/src/components/motion-primitives/{animated-background,animated-number,sliding-number,transition-panel,morphing-dialog,text-effect,in-view,animated-group,progressive-blur,magnetic}.tsx` más `LICENSE.md`, copiados de `ibelick/motion-primitives@120f64f`. Cada archivo lleva una cabecera de atribución y el import cambia de `framer-motion` a `motion/react` si hace falta.
- Create: `projects/pulso-ui/src/lib/smooth-scroll.tsx` con `SmoothScroll`, que inicializa Lenis, lo integra con el ticker de GSAP y respeta reduced motion.

**Interfaces:**
- Produces:
  - alias `@` → `src`;
  - alias `@pulso-core` → `../../src`, con `allowJs` y `declarations.d.ts` para los `.mjs`;
  - `<SmoothScroll>{children}</SmoothScroll>`;
  - `useLenis(): Lenis | null`.

- [ ] **Step 1:** Crear el proyecto.
  - Dependencias: react 18, react-dom, motion, gsap, @gsap/react, lenis, lucide-react, las mismas de Radix que el portal, clsx, tailwind-merge, cva, sonner.
  - Dependencias de desarrollo: las mismas del portal.
  - `vite.config.ts`: `base: '/pulso-app/'`, `build.outDir: 'dist'`, `assetsInlineLimit: 0` y `build.modulePreload.polyfill: false` (sin script inline).
- [ ] **Step 2:** Test `src/lib/smooth-scroll.test.tsx`: con `matchMedia('(prefers-reduced-motion: reduce)')` en true no se crea la instancia de Lenis (mock del módulo). Correrlo y ver que falla.
- [ ] **Step 3:** Implementar `SmoothScroll`.
  - `new Lenis({ lerp: 0.1, smoothWheel: true })`.
  - `gsap.ticker.add(t => lenis.raf(t * 1000))`, `gsap.ticker.lagSmoothing(0)` y `lenis.on('scroll', ScrollTrigger.update)`.
  - `destroy` al desmontar.
- [ ] **Step 4:** Ejecutar `npm i && npm test && npm run build`. Esperado: verde y `dist/index.html` sin `<script>` inline (`grep -c "<script>" dist/index.html` = 0).
- [ ] **Step 5:** Commit `feat(pulso-ui): esqueleto React con sistema visual, motion-primitives, gsap y lenis`.

### Task 2: Entrega por Worker y servidor

**Files:**
- Modify: `scripts/build.mjs`: además de los assets viejos, recorrer `projects/pulso-ui/dist` y agregar cada archivo como `'/pulso-app/<ruta>'` con su content-type. `/index.html` pasa a ser el de `projects/pulso-ui/dist/index.html`.
- Modify: `namecheap/server/main.mjs:113-116`: `/pulso` lee `projects/pulso-ui/dist/index.html` (y si falta, `src/index.html` como respaldo hasta Task 12).
- Modify: `scripts/dev.mjs`, solo si hace falta.
- Create: `projects/pulso-ui/src/lib/{api.ts,access.ts}`
- Test: `tests/server-config.test.mjs` (agregar un caso).

**Interfaces:**
- Produces:
  - `api<T>(path: string, init?: { method?: string; body?: unknown; etag?: string }): Promise<{ data: T; etag: string | null; status: number }>`. Usa el CSRF de `window.RIVECT.csrf` y el mismo formato de headers que `sync.mjs`.
  - `useAccess(): { canEdit: boolean; access: 'viewer' | 'editor' }`.

- [ ] **Step 1:** Test en `tests/server-config.test.mjs`: `/pulso` sirve un HTML con `/pulso-app/assets/` y con `pulso-session.js` inyectado. Esperado: FAIL.
- [ ] **Step 2:** Implementar los cambios en `build.mjs` y `main.mjs`. Correr `node scripts/build.mjs && node --test tests/*.test.mjs`. Esperado: verde.
- [ ] **Step 3:** Implementar `api.ts` y `access.ts` leyendo cómo lo hace hoy `src/sync.mjs`, con codegraph primero.
- [ ] **Step 4:** Commit `feat(pulso): servir la app React desde el Worker`.

### Task 3: Capa de datos: workspace, sincronización y conflictos

**Files:**
- Create: `projects/pulso-ui/src/data/{store.tsx,workspace.ts,sync.ts,backup.ts}`
- Test: `projects/pulso-ui/src/data/{workspace.test.ts,sync.test.ts}`

**Interfaces:**
- Consumes: `api` (Task 2) y `@pulso-core/core.mjs` / `evidence.mjs`.
- Produces:
  - `<PulsoStoreProvider>`;
  - `usePulso(): { state: Workspace; dispatch: (a: Action) => void; sync: SyncState; resolveConflict: (choice: 'download' | 'retry' | 'server') => Promise<void> }`;
  - `Workspace` con exactamente la forma que valida `src/cloud.mjs` (`validateWorkspace`);
  - `exportBackup(): Blob` con el formato `pulso-respaldo-v1.json`.

- [ ] **Step 1:** Tests:
  - el reducer agrega, edita y archiva una empresa y la deja válida para `validateWorkspace`;
  - un 412 del servidor deja `sync.status === 'conflict'` con las dos versiones y sin escribir;
  - con datos viejos en `localStorage` y el servidor vacío, el primer guardado los sube.
- [ ] **Step 2:** Implementar portando `src/sync.mjs` y la parte de estado de `src/app.mjs` / `src/workspace.mjs`. Las claves de `localStorage` no cambian.
- [ ] **Step 3:** Correr `npx vitest run src/data`. Esperado: PASS. Commit.

### Task 4: Shell: sidebar, encabezado, navegación y tema

**Files:** `projects/pulso-ui/src/app/{Shell.tsx,Sidebar.tsx,Header.tsx,routes.tsx,theme.ts}` y `src/components/SyncIndicator.tsx`

- [ ] **Step 1:** Rutas con hash, compatibles con el comportamiento actual: `command`, `companies`, `workspace`, `radar`, `research`, `benchmark`, `demos`, `agent` y `labs`.
- [ ] **Step 2:** La sidebar usa AnimatedBackground para el ítem activo (píldora `surface-2`) y el contador de empresas usa SlidingNumber. El botón «Empresas» conserva su nombre accesible.
- [ ] **Step 3:** El encabezado incluye:
  - breadcrumb;
  - el chip de IA;
  - el toggle de tema, que guarda `pulso-theme` y aplica `data-theme`;
  - acción rápida;
  - ProgressiveBlur bajo la barra cuando `scrollY > 8`.
- [ ] **Step 4:** Las vistas cambian con TransitionPanel. El título de página (kicker, título y copy actuales) entra con TextEffect `per="word"` y `preset="fade-in-blur"`.
- [ ] **Step 5:** El panel de conflicto y el indicador de guardado salen de `usePulso().sync`. Commit.

### Tasks 5 a 10: Vistas

Las tareas 5 a 10 siguen el mismo patrón:
1. Leer el módulo viejo con codegraph (`codegraph context "<vista>"`) y el HTML de su sección en `src/index.html`.
2. Reproducir todas sus acciones con `usePulso` y `api`.
3. Escribir un test de componente para cada acción que escribe datos.
4. Aplicar el sistema visual y los primitives indicados.
5. Conservar los ids de las Global Constraints.

| Task | Vista | Fuente vieja | Primitives |
|---|---|---|---|
| 5 | Inicio (`command`): cifras de oportunidad, empresas, listas y demos; prioridades; mapa de cartera | `app.mjs` (render de command), `core.mjs` | AnimatedNumber en las cifras; GSAP ScrollTrigger que dibuja el mapa de cartera al entrar; InView + AnimatedGroup en prioridades |
| 6 | Empresas: búsqueda, filtro, alta (`company-dialog` → `company-form`), grilla y archivo | `app.mjs` | Grilla con AnimatedGroup; cada tarjeta es un MorphingDialog que se abre como expediente (Task 7) |
| 7 | Expediente (`workspace-view`): evidencia (`v1-record`), asistente de evidencia con Gemini, casos, informes con versiones, tareas (`task-form`) | `workspace.mjs`, `evidence-assistant.mjs`, `operations.mjs` | Tabs con indicador deslizante; lista de evidencia con InView |
| 8 | Investigación y Benchmark: `research-form` y huella digital; `economics-form` con escenarios; exportación CSV/JSON | `analysis-client.mjs`, `analysis-core.mjs` | Escenarios con SlidingNumber; Magnetic solo en el botón primario «Investigar» |
| 9 | Demos y Laboratorios: `demo-form`, `demo-frame`, `lab-create`, `lab-frame`, descarga de la app HTML, el botón «Demo Lab» | `lab.mjs` (UI), `operations.mjs` | El iframe lleva `data-lenis-prevent`; `labDocument` / `labCSV` se importan de `@pulso-core/lab.mjs` |
| 10 | Radar y Agente IA: `refresh-radar`, `radar-search`, `import-selected`; estado de IA, clave Gemini en memoria, `run-ai`, `ai-output` | `app.mjs`, `src/monitor.mjs` (API) | Lista larga con reveal de GSAP por lote; salida de IA con TextEffect solo en el título |

Cada tarea termina con `npx vitest run src/features/<vista>` en verde y un commit `feat(pulso-ui): <vista>`.

### Task 11: QA de aceptación

**Files:** Modify `scripts/qa-browser.cjs` y `scripts/qa-labs.cjs`, solo donde la navegación cambió (por ejemplo, abrir el expediente desde la tarjeta). Los ids y los nombres accesibles no cambian.

- [ ] **Step 1:** Ejecutar `node scripts/build.mjs && node scripts/qa-browser.cjs && node scripts/qa-labs.cjs`. Esperado: terminan sin errores del navegador.
- [ ] **Step 2:** Capturas a 1440, 768 y 375 de cada vista, más una pasada con `reducedMotion: 'reduce'` y con `access=viewer`.
- [ ] **Step 3:** Revisores Haiku: pentester (CSP, XSS, CSV, clave), cliente escéptico (funciones contra `PRODUCT.md`) y director de diseño (contra `DESIGN.md`). Arreglos por dueño.

### Task 12: Retiro de la UI vieja y documentación

- [ ] **Step 1:** Borrar `src/index.html`, `app.mjs`, `workspace.mjs`, `analysis-client.mjs`, `operations.mjs`, `sync.mjs`, `evidence-assistant.mjs`, `styles.css`, `product.css` y `analysis.css`, solo si `codegraph callers` y `grep` confirman que ningún archivo del servidor ni los tests los importan. `lab.mjs`, `core.mjs`, `evidence.mjs` y `analysis-core.mjs` se quedan porque son lógica compartida.
- [ ] **Step 2:** Quitar el respaldo a `src/index.html` en `main.mjs` y sus entradas en `build.mjs`.
- [ ] **Step 3:** Actualizar `README.md` y `PRODUCT.md` (sección Desarrollo) con el build nuevo. Ampliar `DESIGN.md` con el modo claro de Pulso a través del documentador de Impeccable.
- [ ] **Step 4:** `npm test` en la raíz, los dos QA y commit.
