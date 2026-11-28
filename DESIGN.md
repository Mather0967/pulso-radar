---
name: Portal RIVECT
description: Vitrina de medianoche: cada pantalla es un escenario oscuro donde un solo dato queda iluminado.
colors:
  stage: "#0A151C"
  surface-1: "#0F1D26"
  surface-2: "#11222C"
  ink: "#F7F5EF"
  ink-2: "#C4D0D7"
  ink-3: "#8AA2B0"
  mandarin: "#FF762E"
  mandarin-hover: "#E6621B"
  pizarra: "#405C6B"
  destructive: "#D93226"
  hairline: "rgba(247, 245, 239, 0.08)"
  hairline-strong: "rgba(247, 245, 239, 0.14)"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Geist Variable\", \"Segoe UI Variable\", system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5vw, 3.5rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Geist Variable\", \"Segoe UI Variable\", system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.14
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Geist Variable\", \"Segoe UI Variable\", system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 600
    lineHeight: 1.38
    letterSpacing: "-0.012em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Geist Variable\", \"Segoe UI Variable\", system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.47
    letterSpacing: "-0.01em"
  caption:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Geist Variable\", \"Segoe UI Variable\", system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
rounded:
  card: "22px"
  control: "12px"
  material: "18px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.mandarin}"
    textColor: "{colors.stage}"
    rounded: "{rounded.pill}"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.mandarin-hover}"
    textColor: "{colors.stage}"
    rounded: "{rounded.pill}"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "44px"
  card-surface:
    backgroundColor: "{colors.surface-1}"
    rounded: "{rounded.card}"
  input-field:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
---

<!-- Documentado tras la primera construcción del mundo. Los valores provienen de globals.css, tailwind.config.js y los primitivos en src/components/ui. Lo no canonizado está al final, en el comentario de «Sin canonizar». -->

# Design System: Portal RIVECT

## Overview

**Creative North Star: "Escenario de medianoche"**

El portal es un escenario oscuro y silencioso. Cada pantalla tiene un único dato iluminado y el resto queda en un negro azulado que no compite. La luz viene de una sola fuente, la mandarina, y se reserva para lo que el usuario debe activar o mirar primero. La forma separa los planos: tarjetas planas con filete de 1 px y radios generosos, sin sombras.

La densidad es moderada y ordenada. La cifra importante va arriba, en tipografía de titular; los datos secundarios se apoyan en tinta gris azulada. El movimiento es breve y con resorte: las pestañas, la navegación y los selectores deslizan una píldora, y las cifras entran contando. Nada parpadea ni orbita.

Lo que el sistema rechaza: dashboards de tarjetas con brillos, bordes cónicos, orbes de color y sombras de elevación. El resplandor ambiental es un único radial mandarina estático, a 900 px, y no se anima.

**Key Characteristics:**
- Fondo casi negro azulado (#0A151C) con superficies en escalón de un tono.
- Una sola luz de color: la mandarina (#FF762E), limitada a primario, activo y foco.
- Planos separados por filetes y forma, no por sombra.
- Indicador deslizante con resorte como firma de estado activo.
- Cifras que entran contando, con cifras tabulares.
- Vidrio solo en la barra superior y en superficies flotantes.

## Colors

Paleta de medianoche con una única acento cálido. Los neutros azulados sostienen casi toda la pantalla.

### Primary
- **Mandarina** (#FF762E): acción primaria (botón de relleno), pestaña y navegación activas, anillo de foco (2 px, desplazamiento 3 px). Un solo primario por vista.
- **Mandarina Profunda** (#E6621B): estado hover del botón primario.

### Secondary
- **Medianoche Superficie 2** (#11222C): fondo del botón secundario, de la barra superior de vidrio y del estado hover de filas y menús.

### Neutral
- **Escenario Medianoche** (#0A151C): fondo de `html` y texto sobre la mandarina.
- **Superficie 1** (#0F1D26): tarjetas, campos de entrada, contenedor de pestañas y paneles.
- **Crema** (#F7F5EF): texto principal y títulos.
- **Tinta 2** (#C4D0D7): texto de apoyo de tono medio.
- **Tinta 3** (#8AA2B0): texto secundario, marcadores de posición y etiquetas de campo.
- **Pizarra** (#405C6B): tono de marca de uso puntual; no tiene rol de interfaz fijo.
- **Filete** (rgba(247, 245, 239, 0.08)) y **Filete Fuerte** (rgba(247, 245, 239, 0.14)): bordes de tarjetas y controles.
- **Destructivo** (#D93226): acciones de borrado; siempre acompañado de texto.

### Named Rules
**The Mandarín Escaso Rule.** La mandarina aparece solo en la acción primaria, en el indicador activo y en el foco. Una vista tiene como mucho una acción mandarina. Su rareza es el mensaje.

## Typography

**Display Font:** Geist Variable (con SF Pro Text delante en Apple, Segoe UI Variable y system-ui como respaldo)
**Body Font:** la misma familia
**Label/Mono Font:** JetBrains Mono (pesos 500 y 600), reservada para datos técnicos.

**Character:** una sans geométrica y sobria, con tracking negativo en los títulos para que la cifra y el título se lean como un bloque compacto. La mono aparece solo cuando el dato es técnico.

### Hierarchy
- **Display** (600, clamp(2.5rem, 5vw, 3.5rem), line-height 1.05, tracking -0.03em): título de página, una vez por vista (`text-display`). Móvil, 40 px.
- **Headline** (600, 1.3125rem, line-height 1.38, tracking -0.012em): títulos de tarjeta (`text-headline`).
- **Title** (600, 1.75rem, line-height 1.14, tracking -0.02em): títulos de sección cuando no hay display.
- **Body** (400, 0.9375rem = 15 px, line-height 1.47, tracking -0.01em): texto base del `body`. Medida de lectura de hasta 65–75 caracteres en párrafos.
- **Caption** (400, 0.75rem, line-height 1.33): descripciones, badges, tooltips y encabezados de menú (`text-caption`).

### Named Rules
**The Cifra Iluminada Rule.** Los números de las métricas usan cifras tabulares (`tabular-nums`) y entran contando. El número es el primer elemento leído en su tarjeta.

## Layout

- **Barra superior**: vidrio sticky de 52 px de alto, con filete inferior. Es la única capa de encabezado global.
- **Encabezado de página**: título display, línea de descripción y acción primaria alineada a la derecha. Debajo, la fila de cifras y el área de trabajo.
- **Tarjetas**: padding de 20 px (`p-5`); la cabecera y el contenido comparten ese margen.
- **Densidad**: controles de 44 px en móvil (zona táctil) y de 36 px en escritorio (desde 768 px, `md`). Los campos siguen la misma regla.
- **Móvil**: no hay desbordamiento horizontal de la página (`overflow-x: hidden` en `body`); las tablas y barras de herramientas se contienen dentro de su propio contenedor.
- **Espaciado**: no hay escala de tokens de espaciado; los valores son los de Tailwind usados en los componentes (4, 8, 12, 16, 20 px).

## Elevation & Depth

Sistema plano con profundidad por tono y filete. Las tarjetas no llevan sombra: se separan por el escalón de superficie (`surface-1` sobre `stage`) y un filete de 1 px. Los tokens `--shadow-sm` y `--shadow-hover` existen en `globals.css`, pero no los usa ningún componente.

El vidrio es el único material translúcido, y se usa en dos casos:
- **Barra superior**: `rgba(10, 21, 28, 0.72)` con `blur(20px) saturate(160%)`.
- **Superficies flotantes** (clase `material`): `rgba(15, 29, 38, 0.78)` con `blur(24px) saturate(180%)`, filete fuerte y radio de 18 px. Lo usan menús, selectores, popovers y tooltips.

El fondo de los diálogos y hojas es `rgba(6, 12, 16, 0.6)` con `blur(6px)`.

### Named Rules
**The Forma Sin Sombra Rule.** Las superficies están planas en reposo. La separación la dan el filete y el escalón de tono, no una sombra.

## Shapes

- **Tarjetas y hojas**: radio de 22 px (`rounded-card`).
- **Controles** (campos, botones `outline` y `ghost`, cajas de selección): radio de 12 px (`rounded-control`).
- **Píldoras**: botones primarios y secundarios, contenedor de pestañas y selectores segmentados, badges, interruptores: radio completo (999 px).
- **Flotantes** (`material`): radio de 18 px; tooltips de 8 px.
- **Bordes**: 1 px, color filete. El borde fuerte solo aparece en campos y flotantes.

## Components

### Buttons
Un botón de relleno por vista; el resto son secundarios.
- **Shape:** píldora (999 px); altura 44 px en móvil y 36 px desde `md`.
- **Primary:** fondo mandarina (#FF762E), texto medianoche (#0A151C), sin sombra ni brillo. Hover a #E6621B.
- **Hover / Focus:** transición de color de 200 ms con curva de resorte; al pulsar escala a 0,97. El foco visible es un anillo mandarina de 2 px con desplazamiento de 3 px.
- **Secondary:** fondo Superficie 2 con filete fuerte y texto crema; hover a `#172d39` (ver Sin canonizar).
- **Ghost / Outline:** radio de 12 px, sin fondo en reposo; el hover usa Superficie 2.

### Indicador deslizante (firma)
- **Pestañas, selectores segmentados y navegación de la barra superior** comparten la misma píldora, con `layoutId` y resorte `{ stiffness: 380, damping: 32, mass: 0.8 }`.
- La píldora activa usa Superficie 2 o mandarina según el contexto; el texto activo pasa a crema y el inactivo a Tinta 3.
- Las listas segmentadas son contenedores de píldora con filete, fondo Superficie 1 y padding de 4 px.

### Cards / Containers
- **Corner Style:** 22 px.
- **Background:** Superficie 1 (#0F1D26).
- **Shadow Strategy:** ninguna en reposo (ver Elevation).
- **Border:** 1 px, color filete.
- **Internal Padding:** 20 px.
- **Interactive:** al pasar el puntero con precisión fina sube 2 px con resorte. Con reducción de movimiento no hay desplazamiento.

### Inputs / Fields
- **Style:** fondo Superficie 1, filete fuerte, radio de 12 px, altura 44 px (36 px desde `md`), texto crema y marcador en Tinta 3.
- **Focus:** borde mandarina y anillo de 2 px al 30 % de mandarina.
- **Error / Disabled:** error con destructivo y texto; deshabilitado a 50 % de opacidad.

### Navigation
- **Barra superior de vidrio** de 52 px, texto de 15 px, la píldora deslizante marca la sección activa.
- En móvil la navegación se contiene en la barra; los menús de usuario usan el material flotante.

### Motion (presets)
- **Entrada de elementos (`riseIn`)**: opacidad de 0 a 1 y desplazamiento vertical de 8 px, 240 ms, curva `[0.22, 1, 0.36, 1]`, retardo de 0,04 s por índice, con tope de 7 pasos.
- **Conteo de cifras (`CountUp`)**: 12 pasos con curva cúbica de salida; termina exacto en el valor final.
- **Reducción de movimiento**: la hoja de estilos anula animaciones y transiciones; `riseIn` y `CountUp` devuelven el valor final al instante.

## Do's and Don'ts

### Do:
- **Do** usar la mandarina solo para primario, activo y foco, con una acción primaria por vista.
- **Do** separar tarjetas con filete de 1 px y escalón de tono (`surface-1` sobre `stage`).
- **Do** usar píldoras para botones, pestañas y etiquetas, y tarjetas de 22 px para contenedores.
- **Do** usar cifras tabulares en métricas y dejar que la cifra sea lo primero que se lea.
- **Do** mantener el indicador deslizante para el estado activo de pestañas, navegación y selectores.

### Don't:
- **Don't** añadir `box-shadow` a tarjetas ni a botones en reposo.
- **Don't** usar la mandarina como fondo de paneles, bordes decorativos o iconos sin función.
- **Don't** usar degradados, orbes o brillos de color sobre tarjetas.
- **Don't** animar el fondo ambiental; el resplandor es estático.
- **Don't** dejar `outline: none`; el foco es siempre el anillo mandarina.

<!-- Sin canonizar (defectos o deriva que la construcción conserva; no son reglas del sistema):
- Etiqueta mono de sección (`.eyebrow` y `text-eyebrow`, 6 archivos) y mayúsculas con tracking (10 archivos): la dirección visual la pide para el encabezado de página, pero el craft floor las prohíbe como kicker; no se documenta como regla.
- Resplandor mandarina de 8 % en `spotlight-glow` de las tarjetas interactivas: contradice la regla de mandarina escasa y el rechazo de brillos de la tesis.
- Dos valores para «surface-2»: #11222C (token) y #172d39 (`rivect-surface-2`, usado en el hover del botón secundario). Radios fuera de escala (`rounded-md` de 10 px en 9 usos, 8 px y 14 px puntuales). Color hex literal repetido (#8AA2B0 en 52 lugares) en vez de token. Iconos de lucide-react (19 archivos) en primitivos y su uso decorativo no está canonizado.
-->
