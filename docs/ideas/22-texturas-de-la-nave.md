# 22 · Texturas de la nave (diseño y uso)

> **Resumen:** paquete de **texturas vectoriales** para el sistema de modelado (`21`): **5 piezas × 6 tiers = 30 piezas**, 6 naves completas, **4 naves especiales** por logros, paletas y anclajes. Están dibujadas en el **estilo vectorial suave** del juego y pensadas para **apilarse** en una sola caja.

Todo está en la carpeta **`ship-textures/`** (generada con `generate_textures.py`). La hoja **`preview-sheet.svg`** muestra todos los diseños.

## 1. Contenido del paquete
| Ruta | Qué es |
|---|---|
| `preview-sheet.svg` | Vista previa: 6 tiers, 4 especiales y matriz de piezas |
| `parts/<pieza>_t<N>.svg` | 30 piezas sueltas (`wings`, `engine`, `hull`, `cockpit`, `hook` × T1–T6), todas en la **misma caja** para apilar |
| `ships/ship_t<N>_<nombre>.svg` | 6 naves completas del mismo tier |
| `ships/special_*.svg` | 4 naves especiales: Luna llena, Cometa, Chatarrero, Nebulosa |
| `ship-parts.json` | **Fuente de verdad para el juego:** paletas, trazados `d` (compatibles con `Path2D`), orden de apilado y anclajes |
| `generate_textures.py` | Generador (`python3 generate_textures.py <carpeta>`) para añadir tiers o piezas |

## 2. Los seis tiers (identidad visual)
| Tier | Nombre | Idea | Colores clave |
|---:|---|---|---|
| 1 | **Chatarra** | Pieza remendada, remaches, parches | Marrón arena, óxido naranja |
| 2 | **Aluminio** | Cápsula pulida, el aspecto de la nave actual | Gris lavanda, salmón |
| 3 | **Titanio** | Angular, paneles y franja ámbar | Azul acero, amarillo |
| 4 | **Cristal** | Facetada y translúcida | Menta, crema, cian |
| 5 | **Núcleo** | Dorada con anillo y gema | Oro, coral |
| 6 | **Eclipse** | Esbelta, alas en creciente | Violeta profundo, lavanda |
- Cada tier cambia **silueta** (no solo color): las alas pasan de rectángulos a deltas, hojas, aletas y medias lunas; así se distinguen en **daltonismo** y de un vistazo.
- La **llama del motor** crece y cambia de color con el tier; T3–T6 usan 2 o 3 toberas.

## 3. Especiales (logros)
| Skin | Cómo se ve | Base |
|---|---|---|
| **Luna llena** | Crema y plata con cráteres | T5 con paleta propia |
| **Cometa** | Azul hielo y blanco con estela de rayas | T4 con paleta propia |
| **Chatarrero** | Mezcla de piezas T1–T3–T5 con parches | Composición mixta |
| **Nebulosa** | Violeta con puntos de estrella y rosa | T6 con paleta propia |
- Las skins son **paleta + decoración**: se pueden aplicar sobre **cualquier composición** de piezas sin cambiar estadísticas (doc 14).

## 4. Cómo usarlo en el juego
1. Copia `ship-parts.json` a `src/render/ship/` (o conviértelo a un módulo TS con tipos).
2. Tipos mínimos:
```ts
interface ShipArt {
  viewBox: string; order: PartId[];
  palettes: Record<`t${Tier}`, Record<PaletteToken, string>>;
  parts: Record<PartId, Record<`t${Tier}`, ArtElement[]>>;
  anchors: { center: [number, number]; hook: [number, number];
             engines: Record<`t${Tier}`, [number, number][]>;
             wingTips: Record<`t${Tier}`, [number, number][]> };
  specials: Record<string, { label: string; tiers: Record<PartId, Tier>; palette: Partial<Palette> | null }>;
}
interface ArtElement { d: string; fill: PaletteToken | null; stroke: PaletteToken | null; sw: number; op: number; }
```
3. Para dibujar una pieza: para cada elemento, `const p = new Path2D(el.d); ctx.fillStyle = palette[el.fill]; ctx.globalAlpha = el.op; ctx.fill(p); ctx.strokeStyle = palette[el.stroke]; ctx.lineWidth = el.sw; ctx.stroke(p);` (con `lineJoin = 'round'` y `lineCap = 'round'`).
4. **Orden de apilado:** `wings → engine → hull → cockpit → hook`.
5. **Prerrenderizado:** dibuja la nave completa en un canvas pequeño fuera de pantalla y reutilízalo (ver doc 21, sección 8).
6. **Tokens de paleta:** `main`, `shade`, `accent`, `glow`, `line`, `light`, `window`, `flame1`, `flame2`, `dark`.
7. **Anclajes:** `hook` es el origen del cable; `engines[tier]` es de donde sale la llama y la estela; `wingTips[tier]` para estelas laterales. Coordenadas en la caja 100×120 (el `viewBox` visible es `-6 -8 112 132`).

## 5. Accesibilidad
- **Forma distinta por tier** y número de tier en la interfaz.
- Las paletas tienen que tener **variantes seguras para daltonismo**: parte de Okabe-Ito (`#E69F00`, `#56B4E9`, `#009E73`, `#F0E442`, `#0072B2`, `#D55E00`, `#CC79A7`) manteniendo el contraste de borde (`line`) con el fondo del juego ≥ 3:1.
- El contorno de cada pieza (`line`) garantiza legibilidad sobre fondos claros y oscuros.

## 6. Extender el paquete
- **Nuevo tier:** añadir una entrada a `TIERS` y una variante a cada función de pieza en `generate_textures.py`; regenerar y copiar `ship-parts.json`.
- **Nueva pieza** (por ejemplo, torretas): añadir su función, su lugar en `ORDER` y sus anclajes.
- **Nueva skin:** una paleta de sustitución más una función de decoración.

## 7. Pruebas
- Validación del JSON: 5 piezas × 6 tiers, paletas con todos los tokens, anclajes definidos y `order` correcto.
- Prueba de dibujo (sin errores) para cada pieza/tier y para las 4 skins.
- Prueba visual manual con la hoja `preview-sheet.svg` en cada modo de daltonismo.

## 8. Notas
- El estilo coincide con el del juego (formas redondeadas, paleta pastel sobre azules); los tiers altos son más **ornamentales** a propósito, para premiar la progresión.
- Si prefieres otra dirección (más pixel art, más realista), el generador permite rehacer las piezas sin tocar el sistema.
