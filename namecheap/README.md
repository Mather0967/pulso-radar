# Adaptación para Passenger

Esta carpeta contiene la integración del servidor de Pulso con un portal autenticado existente. No es una instalación completa: las páginas del portal y el módulo `site.mjs` se conservan en el entorno de destino.

## Sesión

Passenger sirve el directorio `public/` directamente. Por ese motivo, el bootstrap de sesión se solicita por `/auth/pulso-session.js`, una ruta autenticada fuera del directorio estático, que incorpora el usuario y CSRF. Se conservan las comprobaciones de origen y permisos.

## Gemini compartido

Configurar `GEMINI_API_KEY` en las variables de entorno del proceso Node. También se admite `GOOGLE_API_KEY`. `GEMINI_MODEL` es opcional; su predeterminado es `gemini-3.8-flash`.

La clave se utiliza sólo en el servidor y nunca se incluye en las respuestas de estado, código cliente, registros del proyecto o respaldos de datos. Los usuarios autorizados comparten la conexión y su cuota. Los usuarios viewer pueden consultar IA sin obtener permisos para guardar, importar ni modificar registros.

## Actualización

Ejecutar `npm test`. Aplicar `server/main.mjs` y `server/access.mjs` a la adaptación del portal, junto con los módulos modificados de `src/` y sus equivalentes compilados de `dist/server/`. Preservar los recursos existentes que no forman parte de este cambio: estilos, marca y laboratorios. El directorio de datos no forma parte de la actualización. Conservar un respaldo previo siguiendo el procedimiento habitual del entorno.

Reiniciar el proceso Node después de actualizar sus archivos o variables. Verificar acceso, guardado y persistencia después de recargar; luego probar radar y consultas de IA con perfiles editor y viewer.

Las pruebas automatizadas usan un proveedor simulado. La activación requiere una clave real y una consulta de prueba para comprobar disponibilidad, cuota y permisos. Esta entrega no acredita un despliegue ni una validación en producción.

## Groq compartido

Configurar `GROQ_API_KEY` en el entorno Node; `GROQ_MODEL` es opcional y usa `openai/gpt-oss-120b`. Groq tiene prioridad sobre Gemini del servidor; una clave temporal de Gemini sigue seleccionando Gemini. Las credenciales sólo viajan en encabezados desde el servidor. Las consultas de evidencia conservan esquema estricto y validación literal de citas.

La conexión Groq analiza únicamente datos aportados, sin búsqueda web automática. Cada consulta tiene un presupuesto de salida de 2200 tokens y rechaza entradas superiores a 10000 caracteres antes de llamar al proveedor; el límite real de tokens del proveedor sigue aplicándose. No hay reintentos automáticos ni compras de cuota. Las pruebas usan respuestas simuladas; la conexión requiere una prueba real tras configurar la clave.

## Informe con investigación web

`POST /api/ai/research` inicia una búsqueda de empresa/redes y casos internacionales con `browser_search` de Groq. `GET /api/ai/research/:id` consulta el trabajo persistido, aislado por proyecto. Una sola investigación por proceso/proyecto evita consultas simultáneas repetidas. El informe se conserva en la cartera al completar la consulta. Los trabajos pueden consultarse durante siete días. Las llamadas fallidas no reemplazan el informe anterior.

La interfaz calcula escenarios deterministas a partir de supuestos editables. El valor del tiempo liberado se muestra como capacidad; sólo la fracción que reduce gasto efectivo entra al cambio operativo. La contribución adicional requiere tasa de conversión, ticket y margen; se descuentan costos recurrentes y pago inicial. Desconocido permanece `null`, incluyendo la ganancia de partida. Se exportan JSON y CSV con fórmulas, unidades, supuestos y fuentes.

Los canales encontrados son candidatos para revisión humana. El informe indica si la respuesta trae metadatos de ejecución web y distingue URLs presentes en herramientas de referencias reportadas por el modelo. Se rechazan esquemas malformados, hechos/casos sin referencias y protocolos no web. Las referencias aún requieren comprobación de contenido, autoría, fecha y homónimos; la herramienta no verifica estados financieros ni garantiza ahorro. No se reutilizan porcentajes de multinacionales como datos de la empresa local.

Pruebas con proveedor simulado: `npm test`. La entrega exige también prueba de búsqueda y persistencia con la clave del servidor y la sesión de producción.

## Despliegue automático desde GitHub

cPanel mantiene un clon público de `Mather0967/pulso-radar` en `~/repositories/pulso-radar`, rama `main`. Un cron cada cinco minutos ejecuta `~/pulso-deploy/sync.sh`, copia instalada de `scripts/cpanel-sync.sh`. Hace fetch y avance rápido; nunca fuerza ni descarta cambios locales. Sólo ejecuta el despliegue si cambió el commit respecto de `~/pulso-deploy/status.json`.

Antes de publicar se compila y se ejecuta toda la suite con el Node 22 de Passenger. `scripts/cpanel-deploy.mjs` sustituye únicamente las rutas de código enumeradas en `managedPaths`, conserva un respaldo previo en `~/pulso-deploy/backups`, conserva datos, credenciales, landing y módulo de sitio, y solicita reinicio de Passenger mediante `tmp/restart.txt`. Un fallo de copia restaura el código anterior. `.cpanel.yml` permite ejecutar el mismo despliegue desde Git Version Control. Los bloqueos evitan ejecuciones simultáneas.

Registro: `~/pulso-deploy/deploy.log`; commit publicado y respaldo: `~/pulso-deploy/status.json`. Para pausar la actualización, desactivar el cron. Para revertir una versión, hacer `git revert` del commit en GitHub y publicar a `main`; la automatización desplegará ese nuevo commit. Una rama de trabajo o PR sin integrar no modifica producción. Si el repositorio se vuelve privado habrá que configurar acceso de sólo lectura antes de reactivar el cron.

### Permisos de los estáticos (403 en `/portal` sin estilos)

LiteSpeed sirve `public/` sin pasar por Node y necesita poder leer cada archivo. El cron corre con `umask 077` y `cpSync` conserva el modo del origen, de modo que un estático que Git reescribía (`projects.css`, `landur-brand.png`…) quedaba en 600 y respondía **403**: el portal perdía estilos y logos. `scripts/cpanel-deploy.mjs` ahora deja cada archivo de `public/` en 644 (carpetas 755) al instalarlo; lo que sirve Node no cambia. Hay una prueba de regresión en `tests/cpanel-deploy.test.mjs`.

## NVIDIA para el prototipo

El proveedor preferido pasa a NVIDIA cuando existe `NVIDIA_API_KEY` en el entorno de Passenger. Modelo predeterminado: `deepseek-ai/deepseek-v4.1-flash`; `NVIDIA_MODEL` permite cambiarlo. Sin esa clave se conserva Groq. Las claves se configuran únicamente en el servidor y quedan fuera de Git, respaldos de cartera y respuestas de estado.

La investigación NVIDIA utiliza una API de búsqueda independiente: `TAVILY_API_KEY`. Hace exactamente dos búsquedas `basic` (empresa/redes y casos/problemas del sector), sin respuestas generadas de Tavily, parámetros automáticos ni extracción adicional. Sólo envía consultas públicas; los supuestos financieros no viajan al modelo ni al buscador. El informe sólo admite fuentes devueltas por Tavily y conserva sus extractos originales. Las coincidencias, referencias y perfiles siguen sujetos a revisión humana. Si faltan fuentes o casos se declara el faltante. Una búsqueda fallida no inicia inferencia NVIDIA.

La opción **Analizar datos aportados** funciona sin Tavily. Declara que no consultó internet y no admite hechos públicos, perfiles ni casos internacionales inventados. Las consultas de evidencia también usan NVIDIA, conservando validación de citas literales.

Presupuesto máximo de salida del informe: 24.576 tokens; entrada de inferencia limitada a 60.000 caracteres para el prototipo. Ese presupuesto es una configuración de Pulso, no una garantía de cuota o disponibilidad de NVIDIA. El informe se ejecuta como trabajo asincrónico con timeout de inferencia de 150 segundos y ventana de consulta de cinco minutos. No hay reintentos, compras de cuota ni fallback automático a otro proveedor tras errores.

Activación: configurar ambas claves, reiniciar Passenger, actualizar el estado de IA y generar un informe real. `GET /api/ai/status` anuncia `nvidiaReady`, `webResearchReady`, modelo y proveedor, nunca secretos. Las pruebas de integración simulan ambos proveedores; no reemplazan esa prueba real.

Documentación de referencia:
- https://docs.api.nvidia.com/nim/reference/nvidia-deepseek-v4_1-flash-infer
- https://docs.tavily.com/documentation/api-reference/endpoint/search

## LANDUR en el selector de proyectos

Por solicitud del usuario, `/portal` sirve un catálogo con Pulso y LANDUR según permisos. LANDUR se monta en `/landur/` y guarda sus datos separados en `DATA_DIR/landur/landur.sqlite`; no requiere otra contraseña ni otra aplicación Passenger. Entrar directo en `/landur` sin sesión abre el **acceso propio de LANDUR** (`/landur/login`): mismo correo y contraseña de la cuenta, formulario servido por `server/landur.mjs`, sin selector de proyectos ni login del portal y sin retorno al ecosistema desde el panel. Administradores gestionan permisos por proyecto desde el selector; tener Pulso no habilita LANDUR automáticamente.

Se mantiene la landing, el módulo `site.mjs`, la administración y las páginas de acceso del hosting. El HTML previo de `portal.html` se conserva en disco, pero `/portal` pasa a usar la vista versionada de `server/projects.mjs`. No se afirma que los archivos del hosting hayan sido inspeccionados.

El despliegue controlado incluye los módulos de catálogo/adaptador, los recursos del selector y las carpetas runtime de LANDUR; no copia su base ni una demo. Se ejecutan también las pruebas de LANDUR antes de publicar. El cron continúa siguiendo `main`, sin cambios ni activaciones desde esta rama.

Ver [integración y publicación de LANDUR](../projects/landur/docs/PORTAL-RIVECT.md). La guía anterior de subdominio/Node independiente aplica solo a instalaciones aisladas, no a este acceso compartido.

## RIVECT Studio en el selector de proyectos

Demo comercial interna (`projects/studio/`, React + Vite). Se compila con `npm run build:portal` dentro de esa carpeta, que deja el resultado estático en `projects/studio/public/` (versionado: el servidor no instala dependencias). `server/studio.mjs` lo monta en `/studio/` **detrás de la sesión**: sin sesión redirige a `/login`, y solo los administradores lo ven y lo abren (no se asigna por usuario). Los archivos quedan fuera de `public/` porque LiteSpeed entrega sin sesión todo lo que esté ahí; Node sirve únicamente los archivos listados al arrancar. Cumple la CSP del portal: sin scripts en línea, sin CDN, fuentes propias, sin WebAssembly. Las visitas guardadas quedan en el navegador de cada administrador (localStorage), no en el servidor.

Para actualizar el Studio: cambiar el código en `projects/studio/`, `npm test` y `npm run build:portal` ahí, y publicar a `main` con el resto del repositorio.

### Demo de gestión para restaurantes (`/studio/restaurantes/`)

La tarjeta de Restaurante del Studio tiene el botón **Abrir demo de gestión**, que abre el sistema completo de Brasero (reservas, pedidos, fidelización, campañas, estudio de contenido, inventario, finanzas y automatizaciones). Es un build estático de React en `projects/studio/public/restaurantes/`, así que viaja con el resto del Studio: mismo permiso (solo administradores), misma CSP y mismo despliegue. `server/studio.mjs` abre `index.html` de esa carpeta y entrega también `.jpg`. Las rutas internas van por hash (`/studio/restaurantes/#/fidelizacion`) para que recargar nunca dependa de reglas de reescritura. Los datos viven en el navegador de cada administrador (localStorage, clave `rivect-brasero-v1`); la pantalla de ajustes tiene "Restaurar escenario inicial". La cámara para escanear tarjetas queda bloqueada por la política del portal; el código también se ingresa a mano.

Las vistas del cliente (`#/m/unirse`, `#/m/carta`, `#/m/tarjeta/<código>`) también están detrás de la sesión: para probarlas en un celular hay que iniciar sesión como administrador en ese celular.

El código fuente está en el proyecto `demo-restaurantes` (fuera de este repositorio). Para actualizar: en ese proyecto, `npm run publish:studio` compila con `--mode portal` y copia el resultado a `projects/studio/public/restaurantes/`; después `npm test` y publicar a `main`. Recompilar el Studio (`npm run build:portal`) ya no toca esa carpeta: solo reemplaza su propio `index.html` y `assets/`, así que las demos copiadas en `public/` (restaurantes, odontología) se conservan.

### Demo de gestión para clínicas odontológicas (`/studio/odontologia/`)

La tarjeta de Clínica odontológica tiene el mismo botón **Abrir demo de gestión**, que abre el sistema de Bahía Odontología (agenda, pacientes, odontograma, presupuestos, finanzas, mensajes, automatizaciones, inventario, laboratorio, equipo e informes). Funciona igual que la de restaurantes: build estático en `projects/studio/public/odontologia/`, solo administradores, rutas por hash, datos en localStorage (clave `rivect-bahia`) y "Restaurar" en *Recorridos* o *Ajustes → Datos*. El código está en el proyecto `Demo-dentistas`; para actualizar, ahí `npm run publish:studio`, después `npm test` y publicar a `main`. Recompilar el Studio también vacía esta carpeta.

### Demo de gestión para automotoras (`/studio/automotora/`)

La tarjeta de Automotora del Studio tiene el mismo botón **Abrir demo de gestión**, que abre el sistema de Costanera Autos (patio visto desde arriba, stock, consultas, bandeja, pruebas de manejo, tasaciones, taller, financiación, números del mes, automatizaciones y recorridos). Funciona igual que las otras dos: build estático en `projects/studio/public/automotora/`, solo administradores, misma CSP, rutas por hash y datos en localStorage (clave `rivect-costanera-v1`), con "Restaurar escenario inicial" en *Recorridos* o *Ajustes*. A diferencia de las otras demos, el código fuente está en este repositorio, en [`projects/automotora/`](../projects/automotora/): para actualizar, ahí `npm run publish:studio` (compila con `--mode portal` y copia el resultado), después `npm test` en la raíz y publicar a `main`.

## Portal (`/portal`)

**Qué es.** La portada del portal RIVECT y su cuenta: la lista de proyectos a los que la persona tiene acceso, avisos de trabajos próximos (hoy y los siete días siguientes), un buscador con Ctrl+K (o ⌘+K), el calendario, la cuenta propia y, solo para administradores, la administración de usuarios, permisos y mensajes. Es una aplicación React (Vite + TypeScript + Tailwind, componentes al estilo shadcn/ui) que vive en `projects/portal-ui/`.

**Rutas del cliente** (todas bajo `/portal/`):
- `/portal/` inicio, con proyectos y avisos.
- `/portal/calendario` calendario de trabajos (vistas mes, semana y agenda).
- `/portal/cuenta` cambio de contraseña y sesiones abiertas.
- `/portal/administracion` solo administradores; si no lo sos, vuelve a `/portal/` con un aviso.

**Servidor.** `namecheap/server/main.mjs` monta la SPA con `createProjectSite` en `/portal/` (el mismo montaje que Studio y Retail: rutas sin extensión devuelven `index.html`, rutas con punto u ocultas dan 404, y `assets/` lleva caché inmutable). Antes del portón de sesión, `GET /portal` sigue la lógica de siempre: con un solo proyecto habilitado redirige a su URL (`/pulso`, `/landur/`); con varios redirige a `/portal/`. `GET /calendario` redirige a `/portal/calendario`. Las rutas y los estáticos viejos siguen en el servidor hasta la etapa de limpieza.

**API nueva** (todas JSON, `Cache-Control: no-store`, errores `{error:'...'}` en español, escrituras con `x-csrf-token`):
- `POST /auth/password` con `{current, next}`: 200 `{changed:true, revoked:n}`; 400 si la nueva no cumple 12–200 caracteres o es igual a la actual; 403 si la actual no es correcta; 429 tras 5 fallos seguidos por cuenta (15 minutos). Cierra las otras sesiones del usuario y conserva la actual.
- `GET /auth/sessions`: las sesiones propias, más nuevas primero, con un `id` opaco de 16 caracteres, la fecha de inicio, el vencimiento, una etiqueta corta del navegador (por ejemplo «Chrome en macOS», nunca el User-Agent crudo) y `current`. Nunca devuelve el hash, el CSRF ni el token.
- `POST /auth/sessions/revoke` con `{id}` cierra una sesión propia: 400 si es la actual, 404 si no existe o es de otra persona.
- `POST /auth/sessions/revoke-others` cierra todas las demás sesiones propias: 200 `{revoked:n}`.
- `GET /api/notices`: `{upcoming, unreadMessages, generatedAt}`. `upcoming` son hasta 20 trabajos de hoy a +7 días (fecha de Montevideo), solo de los proyectos que la persona puede ver. `unreadMessages` cuenta mensajes sin leer entre administradores (0 para quien no es administrador).

**Límites.** Todavía no hay doble factor (2FA). Motivo: el acceso (`/login`) y la activación (`/activate`) los sirve `account.html` del hosting, que no está en este repositorio; cambiar el flujo de entrada requiere tocar ese HTML en producción primero. Las sesiones viejas sin fecha de inicio aparecen como «Sesión anterior».

**Cómo construir.** Desde la raíz del repositorio:

```bash
cd projects/portal-ui && npm run build:portal
```

Esto compila (`tsc --noEmit`), genera el build de Vite con `base: '/portal/'` en `dist-portal/` y lo copia a `projects/portal-ui/public/` con `scripts/publish-portal.mjs`. Ese `public/` queda versionado, como en Retail: el despliegue (`scripts/cpanel-deploy.mjs`) lo copia tal cual y no hay build en el servidor. Si cambiás el código de la SPA, volvé a construir y commiteá también `public/`.

## Calendario del portal (`/calendario`)

**Qué es.** Un calendario compartido para los trabajos del equipo con fecha: contactos, entrevistas, entregas, vencimientos y otros pendientes, asociados a Pulso, LANDUR, Studio, Retail o General. Tiene vistas de mes, semana y agenda; se navega con ← → y «Hoy», y se puede arrastrar un trabajo a otro día para cambiar su fecha. En pantallas angostas (menos de 700 px) se muestra siempre la agenda.

**Permisos.** Igual que en el resto del portal:
- **Ver**: administradores y usuarios con acceso de lectura o edición en algún proyecto.
- **Escribir** (crear y editar): administradores y usuarios con edición en algún proyecto. Quien sólo tiene lectura ve la etiqueta «solo lectura» y el botón «Nuevo trabajo» deshabilitado.
- **Borrar**: administradores, o quien puede escribir y es el autor del trabajo.

**Dónde se guardan los datos.** En `DATA_DIR/calendar/jobs.json`, con `{version:1, jobs:[...]}`. Cada escritura es atómica y usa ETag: si dos personas editan el mismo trabajo a la vez, la segunda recibe un aviso de conflicto con la versión actual en lugar de pisar el cambio.

**API.** Cinco rutas, todas en JSON:
- `GET /api/calendar/jobs?from=YYYY-MM-DD&to=YYYY-MM-DD`: lista los trabajos del rango (ambos extremos opcionales) y devuelve `me` con los permisos de quien consulta.
- `POST /api/calendar/jobs`: crea un trabajo.
- `PUT /api/calendar/jobs/:id`: edita un trabajo; hay que enviar la `version` actual (si no coincide, 409).
- `DELETE /api/calendar/jobs/:id`: borra un trabajo.
- `GET /api/calendar/people`: lista las personas activas para el campo «Responsable».

**Límites.** Hasta 2000 trabajos en total y 16 KB por solicitud.

**Despliegue.** `scripts/cpanel-deploy.mjs` copia el calendario con el resto del portal: `server/calendar.mjs`, `public/calendario.html`, `public/calendario.css` y `public/calendario.mjs` están en `managedPaths`.

**Lo que no hace (por ahora).** No envía recordatorios, no se sincroniza con otros calendarios (Google, Outlook, iCal) y no tiene trabajos recurrentes.
