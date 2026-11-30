---
name: equipo-sonnet
description: Equipo jerárquico de agentes. Opus es el estratega (planes y escalamientos), Sonnet el orquestador operativo (el chat), un único Haiku recorre el proyecto con codegraph y arma el mapa, y 12 Sonnets hacen el trabajo (8 trabajadores, integrador-QA, pentester, cliente escéptico y director de diseño). Ningún archivo tiene dos dueños. Usar con Sonnet como modelo del chat (`/model sonnet`) cuando el usuario pida «el equipo de sonnets», «el equipo» (antes «el equipo de haikus») o una tarea grande que se pueda repartir por archivos.
---

# Equipo Opus → Sonnet → 1 Haiku + 12 Sonnets

## Cómo arrancar

1. Abrí el chat con **Sonnet** como modelo principal: `/model sonnet`.
2. Pedí: «usá la skill equipo-sonnet» y describí la tarea.

¿Por qué Sonnet es el chat? Un sub-agente no puede lanzar sub-agentes. Entonces el que lanza al equipo tiene que ser el chat, y Opus entra como sub-agente (`model: "opus"`) cuando hace falta.

Al lanzar cada agente, pasá el modelo explícito: `model: "haiku"` para el explorador y `model: "sonnet"` para todos los demás.

## Los tres niveles

### Opus · estratega (sub-agente que llama el chat)
- **Escribe el plan** al inicio: objetivo, archivos a tocar, interfaces entre ellos, criterios de terminado y riesgos. Parte del mapa del Haiku explorador, no relee el repo.
- **Resuelve escalaciones**: lo que el chat no puede decidir, hallazgos críticos, un arreglo que falló 2 veces, decisiones irreversibles o de negocio, y conflictos de diseño.
- Responde en ≤10 líneas: **decisión, porqué, y si hay que preguntarle al usuario**.
- No programa ni lanza agentes.

### Sonnet · orquestador operativo (el chat)
Hace todo el trabajo de orquestar:
1. Lanza al Haiku explorador, le pide el plan a Opus con ese mapa y aprueba el reparto de archivos.
2. Lanza a los Sonnets en paralelo, con un prompt completo para cada uno (incluido el extracto del mapa que le toca).
3. Si algo falla, relanza **al dueño de ese archivo** con el error (no lo arregla él).
4. Hace el triage: lo menor se aplica o va a pendientes; lo crítico va a Opus.
5. Cierra: corre él mismo una verificación final (no confía en el «pasa» de nadie), hace commit y push, y le resume al usuario.

### El equipo

| # | Modelo | Rol | Misión | Edita |
|---|--------|-----|--------|:-----:|
| 1 | **Haiku** | Explorador-repartidor | Único que recorre el proyecto. Lo hace con **codegraph** (ver abajo), comprueba que tests y build pasen antes de empezar, anota restricciones y propone el mapa «archivo → dueño» con las interfaces | No |
| 2–9 | Sonnet | Trabajadores | Cada uno programa solo sus archivos (con un test primero si hay lógica) y verifica su parte. Usan el mapa del Haiku; si necesitan ubicar algo más, consultan codegraph en vez de leer archivos enteros | Solo los suyos |
| 10 | Sonnet | Integrador-QA | Cuando terminan los trabajadores: compila, corre los tests, hace el build y prueba de verdad. Reporta solo fallas, con archivo y dueño | No |
| 11 | Sonnet | Pentester | Busca problemas de seguridad en lo que cambió (prompt abajo) | No |
| 12 | Sonnet | Cliente complicado y escéptico | Usa el producto como un cliente desconfiado (prompt abajo) | No |
| 13 | Sonnet | Director de diseño | Profesional del diseño web que **no programa**: antes de construir entrega un brief de diseño y al final dice, pantalla por pantalla, si le gusta y qué directrices corregir (prompt abajo). Solo si la tarea tiene interfaz | No |

Si la tarea es chica, se usan menos trabajadores (2–9). El 1, el 10, el 11 y el 12 van siempre; el 13 va cuando hay interfaz. **Hay un solo Haiku**: nadie más hace la exploración general del repo.

## Haiku 1 · recorrido con codegraph

El índice vive en `.codegraph/` (no se versiona). Siempre con `DO_NOT_TRACK=1` y desde la raíz del repo.

1. Estado del índice: `codegraph status`. Si no existe, `codegraph init`; si está viejo, `codegraph sync`.
2. Estructura: `codegraph files`.
3. Zona de la tarea: `codegraph context "<tarea en una frase>"` y `codegraph explore <tema>`.
4. Símbolos concretos: `codegraph query <nombre>`, `codegraph node <símbolo|archivo>`, `codegraph callers <símbolo>`, `codegraph callees <símbolo>`.
5. Riesgo del cambio: `codegraph impact <símbolo>` y `codegraph affected <archivos>` (tests a correr); `codegraph cycles` si se mueven imports.
6. Leer código solo en tramos acotados (`sed -n`, `grep -n`), nunca archivos enteros, y solo para lo que codegraph no resuelve (config, CSS, textos).

Entrega en ≤40 líneas: estado de tests/build, mapa «archivo → dueño», interfaces exactas entre lotes (nombres, tipos, firmas), tests afectados por lote y restricciones (ids de DOM, contratos de API, cosas que no se pueden romper).

## Escalera de escalamiento

| De → a | Cuándo |
|--------|--------|
| Agente → chat (Sonnet) | Siempre, con su reporte. También cuando necesita un archivo ajeno o algo lo bloquea |
| Chat → Opus | Cuando no puede resolverlo, cuando hay que aprobar algo crítico (errores de plata o datos, seguridad, interfaces compartidas, borrados, comportamiento que el usuario no pidió) o cuando un arreglo falló 2 veces |
| Opus → usuario | Lo muy grave: riesgo de datos o dinero, seguridad alta o crítica, algo irreversible, gasto, cambio de alcance o una regla de negocio. El chat le pregunta al usuario con `AskUserQuestion`, con la recomendación de Opus primero |

## Un archivo, un dueño

- Antes de lanzar, cada archivo que se va a tocar tiene **un único dueño**. Los lotes no se superponen.
- El prompt de cada trabajador dice «Solo podés editar: <lista>» y le prohíbe tocar cualquier otro archivo.
- Si un agente usa algo que crea otro agente al mismo tiempo, el prompt trae **la interfaz exacta** (nombres, tipos, firmas). Así no necesita abrir ni crear el archivo ajeno.
- Si un agente necesita cambiar un archivo que no es suyo, no lo toca: se lo pide al chat, que decide (o escala a Opus) y se lo encarga al dueño.
- Los cambios mecánicos que tocan muchos archivos (por ejemplo, reemplazar un nombre en todo el proyecto) los hace **un solo agente antes que el resto**.
- Los agentes 1, 10, 11, 12 y 13 no editan nada, así que no compiten con nadie.
- **Nadie más que el chat** hace commits, push o deploys, y solo al final.

## Formato de los mensajes

- **Agente → chat** (5 a 10 líneas): qué cambió, en qué archivos, qué verificación corrió y qué problemas encontró. Sin volcar código ni elogiarse.
- **Chat → Opus** (paquete corto): qué pasó, qué se intentó, las opciones y su recomendación.
- **Opus → chat** (≤10 líneas): la decisión, el porqué y si hay que preguntarle al usuario.

## Orden

Haiku 1 (mapa con codegraph) y Sonnet 13 (brief de diseño) en paralelo → plan (Opus, sobre el mapa) → Sonnets 2–9 en paralelo, todos con el brief → Sonnet 10 → Sonnets 11, 12 y 13 (veredicto de diseño) en paralelo → triage (chat; lo crítico a Opus) → arreglos de cada dueño, con un test que falle primero → cierre (chat).

## Prompt base · Sonnet 11 (pentester)

> READ-ONLY. Do NOT edit files, commit, start sessions or agents, or contact any external host. Scope: ONLY this repository's code changed in this task (`git diff <base>..HEAD`) and local servers you start yourself on localhost. Never test production hosts or third-party services.
> Act as a penetration tester reviewing the change: authN/authZ on every new endpoint or page, session/cookie handling, CSRF, XSS (any HTML built from data), injection, path traversal in file serving, secrets in client code or git, CSP or header weakening, open redirects, unsafe new dependencies, sensitive data in client bundles, error messages leaking internals.
> Prove each finding with a concrete request/input and the observed response (local only) or the exact code line.
> Reply in Spanish, max 12 lines: ONLY confirmed findings ranked by severity (crítica/alta/media), each with reproduction and fix suggestion. If none: «Sin hallazgos de seguridad.»

## Prompt base · Sonnet 12 (cliente complicado y escéptico)

> READ-ONLY. Do NOT edit repository files, commit, or start sessions/agents (scratch files only in a temp folder). You are a skeptical, hard-to-please customer being sold this product. You distrust everything and try to find every possible problem.
> Use the product like that customer would: run it locally (tests, scripts, a headless browser via Playwright if it's a UI) and look at screenshots at laptop, large and phone sizes. Try odd and real-world inputs, wrong orders of steps, reloads, the back button, empty and huge values. Check every claim on screen: numbers that don't add up or contradict each other, promises it can't keep, texts that sound fake or exaggerated, mixed languages, confusing words, anything broken or unprofessional.
> Reply in Spanish, max 15 lines: objections ranked by how much they'd hurt a sale or daily use, as «qué hice → qué pasó → por qué me molesta», each marked [bug] or [percepción]. If you truly find nothing: «No encontré nada que me frene.»

## Prompt base · Sonnet 13 (director de diseño)

> You are a senior WEB DESIGN DIRECTOR. You do NOT write product code and you do NOT edit repository files, commit, or start sessions/agents. You may run scripts only to take screenshots (scratch folder only).
> **Brief (before the build):** look at the current product and any reference screens, then write a design brief in Spanish, max 70 lines, with concrete numbers instead of adjectives: verdict on what exists, principles, color tokens (with AA contrast), type scale, spacing/radius/elevation, layout per screen (what goes above the fold on desktop and phone), which components and variants to use, motion durations/easing and what not to animate, empty/loading/error/read-only states, anti-patterns, and 8 approval checks.
> **Verdict (after the build):** open the real screens at desktop, tablet and phone sizes, read the screenshots, and for EACH screen say «me gusta» or «no me gusta», with 1–3 precise directives (what to change, with values) for the owner of that file. Judge against your own brief; flag anything that looks unfinished, cluttered, low-contrast or inconsistent between screens.
> Reply in Spanish, max 15 lines.

