# 20 · Interfaz adaptable a pantallas pequeñas

> **Resumen:** ajustar la interfaz para que el juego se vea y se use bien en **ventanas y pantallas pequeñas** (portátiles, ventanas reducidas, el visor de itch.io, tabletas con ratón). **No** se añaden controles táctiles ni mando: el juego sigue siendo de ratón.

## 1. Decisión del autor
- **Solo ajustar la interfaz a pantallas pequeñas** (sin controles táctiles completos ni mando).

## 2. Objetivo y sensaciones
- Que **nada se corte ni se solape** en ventanas pequeñas.
- Que la base y el HUD sigan siendo **legibles** y que los textos no desborden (incluido el inglés).

## 3. Diseño detallado

### 3.1 Puntos de ruptura
| Rango de ancho | Nombre | Cambios |
|---|---|---|
| ≥ 1280 | Amplio | Diseño de dos columnas, tipografía base |
| 1024–1279 | Normal | Igual, paneles laterales algo más estrechos |
| 800–1023 | Compacto | Detalle del árbol como **hoja inferior**; chips abreviados |
| 640–799 | Pequeño | HUD en una fila con iconos; etiquetas ocultas; panel único por pestaña |
| < 640 | Mínimo | Una sola columna, botones a ancho completo, textos clave solamente |
- Altura mínima soportada: **480 px**. Por debajo se muestra un **aviso discreto** ("Amplía la ventana").

### 3.2 Reglas de maquetación
- **Sin scroll de la estructura** en ≥ 1024×600 (ya definido en `UI_BASE_0.3.2.md`); en tamaños menores solo hacen scroll **zonas de contenido concretas**, nunca la cabecera ni el botón de comprar.
- **Tipografía fluida** con `clamp()` y respeto del ajuste de tamaño de texto (90–130 %).
- **Objetivos de clic** ≥ 40×40 px incluso con ratón.
- **Chips abreviables:** icono + cifra; el texto completo en `title` y `aria-label`.
- **HUD de la expedición** adapta capas: en pequeño agrupa tiempo, jefe y chatarra en una barra superior de una fila.
- **Zonas seguras:** la esquina inferior derecha libre para el botón de pantalla completa de itch.io y la versión abajo a la izquierda.
- **Canvas:** resolución lógica escalada con `devicePixelRatio` y límite mínimo de 640×360 lógicos; los **radios** del juego (rango del gancho, pulso, imán) se **escalan** por `min(1, min(ancho, alto) / 720)` para que mantengan proporción en pantallas pequeñas.
- **Orientación vertical:** se muestra el juego igualmente, con aviso opcional de girar o ampliar.

### 3.3 Componentes con reglas propias
- **Árbol:** zoom/desplazamiento con ajuste automático; filtros de rama en una sola fila con scroll horizontal.
- **Taller y encargos:** listas con tarjetas que pasan de 2–3 columnas a 1.
- **Diálogos del robot y clientes:** cuadro con altura máxima y scroll interno.
- **Tasación:** el cuadro y la animación escalan; los botones se apilan.

## 4. Datos y valores iniciales
```ts
config.layout = { breakpoints: [1280, 1024, 800, 640], minHeight: 480, minTarget: 40,
                  radiusScaleBase: 720, safeCorner: 64 };
```
- Variables CSS: `--ui-scale`, `--chip-gap`, `--sheet-height`, calculadas a partir del tamaño de la ventana.

## 5. Integración con el código existente
- Revisar `src/style.css` y `src/ui/station.css`: añadir **consultas de contenedor/medios** por punto de ruptura y variables.
- `Simulation` recibe el **factor de escala de radios** al empezar y al redimensionar.
- El **contrato HTML-código** (`dom-contract.test.ts`) se amplía: cada contenedor con scroll declarado debe ser uno de los **permitidos**.

## 6. Interfaz y feedback
- Aviso de ventana pequeña con texto localizado y botón para **continuar igualmente**.
- Todo lo esencial (comprar, tasar, salir) siempre visible.

## 7. Accesibilidad
- Navegación por teclado completa y foco visible en todos los tamaños.
- Texto escalable y contraste; con "alto contraste" se aumentan los bordes también en pequeño.

## 8. Pruebas y verificación
- **Matriz de tamaños:** 1920×1080, 1280×720, 1366×768, 1024×600, 800×600, 640×480, 480×800 (vertical).
- Comprobación manual (o automática si el autor aprueba Playwright) de que `scrollHeight <= clientHeight` en el contenedor principal y de que los botones críticos están dentro del viewport en cada tamaño.
- Prueba de **longitud de textos** en ES/EN (doc 19) por componente.
- Prueba unitaria del factor de escala de radios y de las variables CSS derivadas.

## 9. Hitos
1. Variables y puntos de ruptura. 2. Base y árbol responsivos. 3. HUD y tasación. 4. Escalado de radios. 5. Matriz de pruebas y ajustes finos.

## 10. Riesgos y decisiones abiertas
- Escalar los radios altera el **equilibrio** en pantallas pequeñas: dejar el factor **desactivable** en depuración y medir con la simulación de economía.
- Lo táctil queda **fuera de alcance**; si se quiere en el futuro, se abre un documento aparte.
