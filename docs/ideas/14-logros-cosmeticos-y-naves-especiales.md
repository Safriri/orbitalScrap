# 14 · Logros, cosméticos y naves especiales

> **Resumen:** los **logros** desbloquean **colores y estelas** de la nave, **pegatinas y aspectos del gancho** y **diseños de nave especiales** (Luna llena, Cometa, Chatarrero, Nebulosa y más). Todo es **cosmético**: nunca cambia estadísticas.

## 1. Decisión del autor
- Logros que dan **colores y estelas**, **pegatinas y aspectos del gancho** y también **diseños de naves "especiales"**.

## 2. Objetivo y sensaciones
- Metas **personales y visibles** más allá de la economía, con recompensas que se **lucen**.
- Personalización con identidad propia sin crear ventajas de poder.

## 3. Diseño detallado

### 3.1 Categorías de logros (40 iniciales)
| Categoría | Ejemplos |
|---|---|
| **Primeros pasos** | Primera expedición, primera compra, primera tasación |
| **Chatarra** | Romper 100/1 000/10 000 objetos; recoger 5 000 de chatarra en total |
| **Combate** | Racha de 25/50; 10 asteroides hostiles destruidos; derrotar al jefe sin daño |
| **Exploración** | Desbloquear cada mundo; completar una ronda de cada evento lunar |
| **Colección** | Llenar páginas de la enciclopedia; 12/24 reliquias descubiertas |
| **Economía** | Alcanzar 1 M de créditos; reciclar la estación; un jackpot de tasación |
| **Taller** | Equipar un casco T4; set completo del mismo tier |
| **Curiosidades** | Perder una avería a 1 de vida; romper una dorada en el último segundo |

### 3.2 Recompensas (todas cosméticas)
- **Colores** de casco (tinte sobre la paleta del tier) y **estelas** de la nave (estilos: chispa, cometa, aurora, burbujas, monedas).
- **Pegatinas** (decals) para el casco: estrellas, lunas, cráteres, rayas, insignias de logros.
- **Aspectos del gancho:** cable (liso, trenzado, brillante, cadena) y cabezal (garra, anzuelo, imán).
- **Naves especiales** (skins completas, ver `22-texturas-de-la-nave.md`): **Luna llena**, **Cometa**, **Chatarrero** y **Nebulosa**, más 4 futuras (Aurora, Reliquia, Eclipse real, Dorada).
- Las naves especiales son **skins de paleta y decoración** aplicables a cualquier composición de piezas: no cambian las estadísticas del casco.

### 3.3 Reglas
- Los logros son **declarativos**: `{ stat: 'objectsBroken', gte: 1000 }`; se evalúan con eventos y contadores.
- Notificación breve al conseguirlos (no interrumpe la expedición; se muestra al volver a la base si se desbloquea en juego).
- **No retroactivos** en categorías de "sin daño" si el ajuste de daño está desactivado.
- Cada recompensa muestra en el catálogo **cómo se consigue** (insinuado si es secreta).

## 4. Datos y valores iniciales
```ts
interface AchievementDef {
  id: string; category: string; secret?: boolean;
  condition: { stat: string; gte?: number; eq?: number; flag?: string };
  reward: CosmeticId[]; points?: number;
}
interface CosmeticDef { id: string; kind: 'paint' | 'trail' | 'decal' | 'cable' | 'hookHead' | 'skin'; palette?: PaletteOverride; unlockedBy: string; }
save.stats = { objectsBroken, scrapTotal, maxCombo, hostilesDestroyed, bossesNoHit, ... }
save.cosmetics = { unlocked: string[], equipped: { paint, trail, decal, cable, hookHead, skin } }
```

## 5. Integración con el código existente
- `systems/achievements.ts` escucha los eventos y actualiza `save.stats`; evalúa condiciones al final de la expedición y de las compras.
- Render de la nave: capa de **cosméticos** sobre las piezas (ver doc 21): pintura → pegatina → estela → skin.
- UI: pestañas **Logros** y **Colección** en la base.

## 6. Interfaz y feedback
- Lista con barra de progreso, icono y descripción; filtros por categoría.
- **Vista previa** de cada cosmético sobre la nave antes de equipar.
- Notificación con sonido de campanilla al desbloquear.

## 7. Accesibilidad
- Los logros no requieren habilidades inaccesibles: siempre hay opciones alternativas para cada categoría.
- Los cosméticos respetan el **modo daltónico** (la forma identifica el elemento; los colores se ajustan con una paleta segura opcional).

## 8. Pruebas
- Cada condición de logro con contadores simulados (`gte`, `eq`, `flag`).
- Los logros se conceden **una sola vez** y las recompensas no se duplican.
- Cosméticos equipados persisten y no afectan a `deriveStats`.
- Validación de datos: toda recompensa existe, ningún cosmético queda sin logro asociado.

## 9. Hitos
1. Contadores y evaluación de logros. 2. Catálogo de 40 logros. 3. Pestañas Logros/Colección. 4. Cosméticos de color, estela y pegatinas. 5. Naves especiales y aspectos del gancho.

## 10. Riesgos y decisiones abiertas
- **Muchos cosméticos** requieren arte: se generan por código (paletas y decals); empezar con 8 colores, 5 estelas y 10 pegatinas.
- Qué logros son **secretos** (propuesto: 8 de 40).
