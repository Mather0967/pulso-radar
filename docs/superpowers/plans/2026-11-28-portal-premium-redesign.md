# Rediseño premium del Portal RIVECT · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rehacer el apartado visual de todo `projects/portal-ui` (Layout, Inicio, Calendario, Cuenta, Administración, paleta de comandos, 404) para que se sienta como una página de producto Apple carísima, en oscuro refinado, sin perder los colores ni la marca RIVECT, y con un movimiento sutil y físico que haga satisfactorio navegar.

**Architecture:** Primero se reemplaza la capa de sistema (tokens CSS, Tailwind, tipografía, presets de movimiento y primitivas `components/ui/*`); después cada feature adopta ese sistema sin cambiar comportamiento ni `data-testid`. El movimiento vive en un solo módulo (`src/lib/motion.ts`) consumido con `motion/react`, con `MotionConfig reducedMotion="user"` en la raíz.

**Mapa de código:** codegraph 1.6.4 (índice local `.codegraph/`, fuera de git). `Card` es el único consumidor de `useSpotlight`; `interactive` solo lo usa `ProjectCard`; `glass-panel` aparece en 13 archivos y `card-surface` en 4.

**Tech Stack:** React 18, Vite 5, Tailwind 3 + shadcn/Radix, `motion` (nuevo), `@fontsource-variable/geist` (nuevo), Vitest, Playwright (QA manual `scripts/qa-portal-ui.cjs`).

**Spec:** Este documento + decisiones confirmadas por el usuario (28-11-2026): todo el portal · oscuro refinado · movimiento sutil y físico · tipografía puede cambiar · Motion permitido · regenerar `public/` con `build:portal`. Referencias: Refero «Apple iPhone 18 Pro — Midnight hardware gallery» y «Linear — midnight precision instrument» (styles.refero.design). Dirección fijada por el usuario: *«que se vea de manera de una página carísima como la de iPhone … sin perder lo que es la marca ni los colores»*.

## Global Constraints

- Colores de marca exactos: mandarina `#FF762E` (hover `#E6621B`), medianoche `#0A151C` / `#11222C`, pizarra `#405C6B`, crema `#F7F5EF`. No se agregan tonos de acento nuevos; los colores de proyecto y de estado actuales se conservan.
- Mandarina es el único acento y tiene tres trabajos: acción primaria, estado activo/selección y foco. Nunca como fondo de sección ni decoración.
- CSP del portal: fuentes solo desde `'self'` → todo tipo vía `@fontsource*`; `assetsInlineLimit: 0` se mantiene.
- Ningún `data-testid`, `aria-*`, ruta, texto de interfaz ni lógica cambia. El copy en español rioplatense queda igual.
- Sin animación de fondo constante (se eliminan orbes flotantes y grilla que respira). Todo movimiento respeta `prefers-reduced-motion`.
- Objetivos táctiles ≥ 44 px en móvil (convención actual `h-11 md:h-9`).
- Node ≥ 22. `npm run build` y `npm test` en `projects/portal-ui` y `npm test` en la raíz deben pasar al final de cada tarea.

## Dirección visual (contrato)

- **THESIS:** El portal es una vitrina de medianoche: cada pantalla es un escenario oscuro y silencioso donde un solo dato está iluminado. Rechaza el dashboard de tarjetas con brillos, bordes cónicos y orbes.
- **OWN-WORLD:** Suelo `#0A151C`, superficies `#0F1D26` → `#11222C`, filetes `rgba(247,245,239,.08)`, sin sombras en tarjetas (la forma separa). Texto crema `#F7F5EF`, secundario `#8AA2B0`. Mandarina solo en primario, activo y foco. Radios: tarjetas 22 px, controles 12 px, botones e indicadores en píldora (999 px). Vidrio solo en la barra superior y en las superficies flotantes.
- **STORY:** El usuario sabe dónde está antes de notar el estilo, lee primero la cifra que importa y actúa con una sola acción mandarina por vista.
- **FIRST VIEWPORT:** Barra superior de vidrio de 52 px. Encabezado de página con eyebrow mono, título display de 44–56 px (600, tracking −0,03 em) y una línea de descripción. Debajo, la fila de cifras (feature metrics) en tarjetas de 22 px y el área de trabajo. La acción primaria va arriba a la derecha del encabezado.
- **FORM:** Firma: **el indicador que se desliza**. Una píldora iluminada con resorte (`layoutId`) marca la sección activa en la navegación, las pestañas y los toggle groups, y las cifras entran contando. `seed: none (pinned)`, con la cita de la dirección del Spec.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Review Focus

1. **Reduced motion:** con `prefers-reduced-motion: reduce` no hay desplazamiento, resorte ni conteo; los valores aparecen finales y al instante. Se prueba en Task 2 (`motion.test.ts`).
2. **Móvil 375 px:** ninguna vista desborda en horizontal (tabla de usuarios, toolbar de calendario, pestañas). Se verifica en Task 9 con QA y capturas a 375.
3. **Foco de teclado:** las píldoras con `layoutId` no tapan el anillo de foco y el foco visible sigue siendo mandarina de 2 px. Se verifica en Task 3 (tabs) y en Task 4 (nav).
4. **Contenido largo:** nombres y correos de 60 o más caracteres se truncan sin romper filas (UsersTab, menú de usuario, MessagesTab). Se verifica en Task 5 y Task 9.
5. **Estados de carga, error y vacío:** los skeletons, los `role="alert"` con «Reintentar» y los EmptyState adoptan el nuevo sistema y siguen visibles en cada pestaña. Se verifica en Task 9 con QA.

---

### Task 1: Sistema base: tokens, tipografía y escenario

**Files:**
- Modify: `projects/portal-ui/src/styles/globals.css` (tokens `:root`, base y capas de componentes)
- Modify: `projects/portal-ui/tailwind.config.js`
- Modify: `projects/portal-ui/src/main.tsx` (imports de fuentes)
- Modify: `projects/portal-ui/src/app/AmbientBackground.tsx` → escenario estático
- Modify: `projects/portal-ui/package.json` (+ `@fontsource-variable/geist`)

**Interfaces:**
- Produces: variables CSS `--stage`, `--surface-1`, `--surface-2`, `--hairline`, `--hairline-strong`, `--radius-card: 22px`, `--radius-control: 12px`. Clases `.surface` (tarjeta sin sombra con filete), `.material` (vidrio flotante), `.glass` (barra) y `.eyebrow` (mono 12 px, mayúsculas, tracking .08 em, `#FF9A63`). Clases Tailwind `text-display`, `text-title`, `text-headline`, `text-body`, `text-caption` vía `fontSize`. `rounded-card` y `rounded-control`.
- Las clases viejas `.card-surface`, `.glass-panel` e `.interactive-card` quedan como alias de `.surface` / `.material` hasta Task 8 (las consumen 13 o más archivos). `.btn-shine`, `.card-glare`, `.title-underline`, `.ambient-orb` y `.ambient-grid` se vacían.

- [ ] **Step 1:** `npm i @fontsource-variable/geist` en `projects/portal-ui`. Familia sans: `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Geist Variable", "Segoe UI Variable", system-ui, sans-serif` (SF de verdad en Apple y Geist en el resto). Mono: JetBrains Mono, se mantiene. Se quita Plus Jakarta Sans.
- [ ] **Step 2:** Escala en `tailwind.config.js > fontSize`: display `[clamp(2.25rem,4.5vw,3.5rem), {lineHeight:'1.05', letterSpacing:'-0.03em', fontWeight:'600'}]`, title `['1.75rem', {lineHeight:'1.14', letterSpacing:'-0.02em', fontWeight:'600'}]`, headline `['1.3125rem', {lineHeight:'1.38', letterSpacing:'-0.012em', fontWeight:'600'}]`, body `['0.9375rem', {lineHeight:'1.47', letterSpacing:'-0.01em'}]`, caption `['0.75rem', {lineHeight:'1.33'}]`. Body base a 15 px.
- [ ] **Step 3:** Tokens en `globals.css`: `--stage:#0A151C`, `--surface-1:#0F1D26`, `--surface-2:#11222C`, `--hairline:rgba(247,245,239,.08)`, `--hairline-strong:rgba(247,245,239,.14)`. Se mapean `--card` / `--popover` HSL a `#0F1D26`. `--radius: 0.75rem`. Se quita `--shadow-card` de las tarjetas (queda solo un `inset 0 1px 0 rgba(255,255,255,.04)`). `.material`: `rgba(15,29,38,.78)` + `blur(24px) saturate(180%)` + filete fuerte + radio 18 px.
- [ ] **Step 4:** `AmbientBackground` pasa a renderizar un único resplandor estático: radial mandarina `rgba(255,118,46,.10)` a 900 px, centrado arriba, sin animación. Mismo export y mismo `aria-hidden`.
- [ ] **Step 5:** Verificar: `cd projects/portal-ui && npm run build && npm test`. Esperado: compila y Vitest en verde.
- [ ] **Step 6:** Commit `feat(portal): sistema base premium (tokens, tipo, escenario)`.

### Task 2: Movimiento: presets y transición de página

**Files:**
- Create: `projects/portal-ui/src/lib/motion.ts`
- Test: `projects/portal-ui/src/lib/motion.test.ts`
- Create: `projects/portal-ui/src/components/motion/PageTransition.tsx`, `CountUp.tsx`
- Modify: `projects/portal-ui/src/app/App.tsx` (envolver en `MotionConfig reducedMotion="user"`)
- Modify: `projects/portal-ui/package.json` (+ `motion`)

**Interfaces:**
- Produces: `SPRING = { type:'spring', stiffness:380, damping:32, mass:0.8 } as const`, `EASE_OUT = [0.22,1,0.36,1] as const`, `riseIn(index:number, reduced:boolean): { initial, animate, transition }` (fade + `y: 8`, 240 ms, retardo `min(index,7)*0.04` s; con `reduced` → `initial:false`), `countFrames(target:number, reduced:boolean): number[]` (valores intermedios de 0 a target en 12 pasos; con `reduced` → `[target]`).
- Produces: `<PageTransition>` (AnimatePresence `mode="wait"` con clave `location.pathname`, que no remonta en cambios de query) y `<CountUp value={number} className?>` (usa `useReducedMotion` y `countFrames`, con `tabular-nums`).

- [ ] **Step 1: Test que falla**

```ts
import { describe, expect, it } from 'vitest'
import { countFrames, riseIn } from './motion'
describe('motion', () => {
  it('reduced motion no anima', () => {
    expect(riseIn(3, true).initial).toBe(false)
    expect(countFrames(42, true)).toEqual([42])
  })
  it('el retardo se topa en 7 pasos', () => {
    expect(riseIn(20, false).transition.delay).toBeCloseTo(0.28)
  })
  it('el conteo termina exacto y es monótono', () => {
    const f = countFrames(137, false)
    expect(f.at(-1)).toBe(137)
    expect(f.every((v, i) => i === 0 || v >= f[i - 1])).toBe(true)
  })
})
```

- [ ] **Step 2:** `npx vitest run src/lib/motion.test.ts`. Esperado: FAIL (módulo inexistente).
- [ ] **Step 3:** `npm i motion` e implementar `motion.ts`, `PageTransition` y `CountUp`. Envolver la app en `MotionConfig`.
- [ ] **Step 4:** `npx vitest run src/lib/motion.test.ts`. Esperado: PASS.
- [ ] **Step 5:** Commit `feat(portal): presets de movimiento con reduced-motion`.

### Task 3: Primitivas UI

**Files:** Modify `projects/portal-ui/src/components/ui/{button,input,textarea,select,card,badge,tabs,toggle-group,dialog,sheet,popover,dropdown-menu,command,table,skeleton,empty-state,switch,checkbox,tooltip,sonner,avatar}.tsx`

**Interfaces:**
- Consumes: tokens de Task 1 y `SPRING` de Task 2.
- Produces: mismas exportaciones y props que hoy. Agregados opcionales: `TabsList` acepta `indicatorId?: string` (por defecto `'tabs-pill'`) y `ToggleGroup` acepta `indicatorId?: string`; dibujan una píldora `motion.span layoutId={indicatorId}` detrás del trigger activo.

- [ ] **Step 1:** Button. `default` = píldora mandarina, sin `btn-shine` ni glow; hover `#E6621B`; press `scale(.97)`. `secondary` = píldora `surface-2` con filete. `outline` / `ghost` en radio control. Se conservan los tamaños `h-11 md:h-9`.
- [ ] **Step 2:** Input, Textarea y Select trigger: fondo `surface-1`, filete, radio 12 px; foco con filete mandarina más anillo de 2 px.
- [ ] **Step 3:** Tabs: lista sin borde inferior, triggers en píldora y un indicador `layoutId` con `SPRING`. Toggle-group: lo mismo, en modo segmentado.
- [ ] **Step 4:** Dialog, Sheet, Popover, Dropdown y Command adoptan `.material`; entrada `scale .96→1 + fade` de 200 ms (las clases `animate-in` de tailwindcss-animate se conservan, solo cambian sus valores).
- [ ] **Step 5:** Card = `.surface` con radio 22 px. Se mantiene la prop `interactive` (la usa `ProjectCard`): deja de pintar `interactive-card`/`card-glare` y pasa a hover con `y:-2` y `SPRING` solo con puntero fino, más `spotlight-glow` al 8 % vía `useSpotlight` (misma API). Table con filas de 52 px, filete entre filas y hover `surface-2`. Badge en píldora tenue. Skeleton con shimmer lento (no se agrega otro loop). EmptyState centrado con ícono en círculo de filete.
- [ ] **Step 6:** Verificar: `npm run build && npm test`. Esperado: verde. Revisar con teclado que el foco de las tabs sea visible por encima del indicador (Review Focus 3): en el DOM, el indicador va con `z-0` y el texto del trigger con `relative z-10`.
- [ ] **Step 7:** Commit `feat(portal): primitivas UI en el sistema premium`.

### Task 4: Layout y navegación

**Files:** Modify `projects/portal-ui/src/app/Layout.tsx`, `projects/portal-ui/src/app/NotFound.tsx`

**Interfaces:** Consumes `SPRING` y `PageTransition` (Task 2) y `.glass` (Task 1).

- [ ] **Step 1:** Barra `.glass` de 52 px (`h-[52px]`) con logo a la izquierda y nav centrada. El enlace activo lleva una píldora `motion.span layoutId="nav-pill"` en `surface-2` con un punto mandarina de 4 px debajo; se elimina la barra con glow `after:`. Búsqueda: píldora `w-56` con `⌘K` en mono.
- [ ] **Step 2:** `<main>` envuelve `<Outlet/>` en `<PageTransition>`. Se mantienen `id="main"`, `tabIndex=-1` y el skip-link.
- [ ] **Step 3:** El Sheet móvil adopta `.material` y sus enlaces aparecen escalonados con `riseIn`.
- [ ] **Step 4:** NotFound: título display «404», una línea y un botón primario.
- [ ] **Step 5:** Verificar build y tests. Commit `feat(portal): navegación con indicador deslizante`.

### Task 5: Administración

**Files:** Modify `projects/portal-ui/src/features/admin/{AdminPage,UsersTab,GrantsTab,GrantSelect,MessagesTab,InviteDialog}.tsx` y `projects/portal-ui/src/features/admin/styles.ts`

**Interfaces:** Consumes `CountUp`, `riseIn` (Task 2) y `TabsList` (Task 3). `staggerStyle` en `styles.ts` se conserva (lo usan las filas); `AVATAR_STYLE` pasa a un círculo `surface-2` con iniciales crema y aro mandarina de 1 px solo en administradores.

- [ ] **Step 1:** Encabezado: `.eyebrow` «Solo administradores», `text-display` «Administración del portal» y descripción `text-body` en `#8AA2B0`. El botón de invitar, que hoy vive en UsersTab, no se mueve.
- [ ] **Step 2:** `Stat` se convierte en feature metric: tarjeta `.surface` con radio 22 px y padding 20 px, etiqueta `text-caption` y valor `CountUp` en 40 px/600 mono tabular. «Sin leer» > 0 pinta su valor en mandarina. Se mantiene `data-testid="admin-stats"` y el texto `–` mientras carga (CountUp no se monta sin dato).
- [ ] **Step 3:** UsersTab tiene dos vistas: tarjetas `UserCard` en móvil (`data-testid="users-cards"`, `md:hidden`) y tabla en escritorio (`users-table`). Ambas adoptan el sistema y la `UserCard` pierde la clase `card-surface` redundante. La tabla va dentro de una `.surface` y las filas entran con `riseIn(i)`. La celda de nombre y correo usa `min-w-0 truncate` (Review Focus 4). Los menús de acción usan Dropdown `.material`.
- [ ] **Step 4:** GrantsTab, MessagesTab e InviteDialog: formularios en `.surface`, mensajes como lista con filete y punto mandarina de no leído. Se mantienen todos los `data-testid` listados en el comentario de `AdminPage.tsx`.
- [ ] **Step 5:** Verificar: `npm run build && npm test` (incluye `helpers.test.ts`). Commit `feat(portal): administración premium`.

### Task 6: Inicio

**Files:** Modify `projects/portal-ui/src/features/home/{HomePage,ProjectCard,NoticesCard}.tsx`, `projects/portal-ui/src/lib/useSpotlight.ts` (sin cambios de API)

- [ ] **Step 1:** HomePage con encabezado display (saludo) y grilla de proyectos con gap de 16 px.
- [ ] **Step 2:** ProjectCard sigue usando `<Card interactive>`: el efecto nuevo lo da Task 3, así que acá solo se ajustan contenido y jerarquía. El punto de color del proyecto se mantiene. Botón «Abrir» primario en píldora.
- [ ] **Step 3:** NoticesCard: lista con filete y fecha/hora en mono tabular.
- [ ] **Step 4:** Verificar build y tests (`useSpotlight.test.ts`). Commit `feat(portal): inicio premium`.

### Task 7: Calendario

**Files:** Modify `projects/portal-ui/src/features/calendar/{CalendarPage,Toolbar,MonthView,WeekView,AgendaView,DayCell,JobChip,JobDialog}.tsx`

- [ ] **Step 1:** Toolbar: el selector de vista usa ToggleGroup con `indicatorId="cal-view"`, los botones prev/next van en píldora y el título del mes en `text-title`.
- [ ] **Step 2:** MonthView y WeekView: grilla con filetes `--hairline`, el día actual en un círculo mandarina con número oscuro y los días de otro mes al 40 %.
- [ ] **Step 3:** JobChip en píldora tenue con el punto del proyecto; el estado se marca con el color de estado existente. JobDialog en `.material`.
- [ ] **Step 4:** Verificar build y tests (`dates`, `jobs`, `hash`). Comprobar que la toolbar a 375 px no desborda (Review Focus 2). Commit `feat(portal): calendario premium`.

### Task 8: Cuenta, paleta de comandos y limpieza

**Files:** Modify `projects/portal-ui/src/features/account/{AccountPage,PasswordForm,SessionsCard}.tsx`, `projects/portal-ui/src/features/search/CommandPalette.tsx`, `projects/portal-ui/src/styles/globals.css`, `projects/portal-ui/src/app/router.tsx` (skeleton de carga)

- [ ] **Step 1:** AccountPage usa tres `<Card className="glass-panel animate-panel-in …">`: reemplazar por `<Card>` con `riseIn`. Cuenta con estructura de ajustes tipo Apple: grupos `.surface` con filas de 52 px y etiqueta y valor alineados. SessionsCard marca la sesión actual con una badge mandarina tenue.
- [ ] **Step 2:** CommandPalette `.material` de 640 px, input de 52 px y fila seleccionada con píldora `surface-2`.
- [ ] **Step 3:** En `globals.css`, borrar alias y restos: `.card-surface`, `.glass-panel`, `.interactive-card`, `.btn-shine`, `.card-glare`, `.title-underline` y keyframes `orbFloat`, `gridBreath`, `borderSpin`, `titleUp`, `underlineDraw`, si `grep -r` no encuentra usos. Antes, migrar los usos que queden.
- [ ] **Step 4:** Verificar: `grep -rnE "card-surface|glass-panel|interactive-card|btn-shine|card-glare" src` sin resultados, y `npm run build && npm test` en verde. Commit `refactor(portal): limpieza del sistema anterior`.

### Task 9: Verificación, revisión y publicación

**Files:** `projects/portal-ui/public/**` (regenerado), `DESIGN.md` y `.impeccable/design.json` (documentador), capturas en `.impeccable/review/` (no se commitean)

- [ ] **Step 1:** `cd projects/portal-ui && npm run build:portal`. Esperado: «Portal RIVECT publicado en projects/portal-ui/public/». Borrar de `public/assets` los bundles huérfanos de builds anteriores (el script ya reemplaza la carpeta).
- [ ] **Step 2:** `node scripts/qa-portal-ui.cjs` desde la raíz, con `SHOTS` apuntando al scratchpad de esta sesión. Esperado: termina sin `QA portal:` en errores. Capturas de escritorio (1440) y móvil (375) de Inicio, Calendario, Cuenta y Administración en sus tres pestañas, más una pasada con `reducedMotion: 'reduce'`.
- [ ] **Step 3:** `npm test` en la raíz. Esperado: verde.
- [ ] **Step 4:** `.claude/skills/impeccable/scripts/impeccable detect --json --changed`: corregir lo mecánico y pasar el resto al revisor.
- [ ] **Step 5:** Lanzar `impeccable-finish-reviewer` con el pedido, las respuestas, este contrato, las capturas y `craft-floor.md`, y actuar según su disposición.
- [ ] **Step 6:** Lanzar `impeccable-documenter` para escribir `DESIGN.md` y `.impeccable/design.json` desde lo construido.
- [ ] **Step 7:** Commit `chore(portal): publicar build y DESIGN.md`, push y actualizar el PR.
