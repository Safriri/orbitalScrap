# 21 · Sistema de modelado de nave por piezas y tiers (instrucciones para Codex)

> **Resumen:** la nave se construye con **5 piezas** (casco, alas, motor, cabina y cabezal del gancho). Cada pieza existe en **6 tiers**: mejores piezas, mejor nave y mejor aspecto. Las piezas se **apilan** visualmente en una misma caja, así que se pueden **mezclar** libremente. Los **cosméticos** (pintura, pegatinas, estelas, aspectos del gancho y naves especiales) van en una capa aparte y **nunca cambian estadísticas**.

**Dependencias:** `01` (vida de la nave), `02` (pulso), `03` (rayos), `07` (planos de jefes), `08` (prestigio), `14` (cosméticos) y `22` (texturas). Los archivos de arte están en `ship-textures/` (`ship-parts.json`, SVG por pieza y tier).

---

## 1. Decisión del autor
- Sistema de modelado **por piezas con tiers** (mejores piezas = mejor nave).
- Las texturas de cada tier las diseña Claude (ver `22-texturas-de-la-nave.md`).

## 2. Objetivo y reglas de diseño
1. **Progresión visible:** cada mejora de pieza cambia **forma y color**, no solo números.
2. **Decisiones, no solo subida:** mezclar tiers y los bonus de **conjunto** dan elección.
3. **El árbol sigue importando:** las piezas aportan una **base** y el árbol multiplica encima.
4. **Cosmético ≠ poder:** nada de lo estético altera estadísticas.
5. **Sin pérdidas:** las piezas compradas **no se venden ni se pierden** (se conservan en el prestigio).

## 3. Piezas, tiers y estadísticas

### 3.1 Las cinco piezas
| Pieza | Rol | Estadísticas que aporta |
|---|---|---|
| **Casco** | Aguante | Integridad máxima, resistencia a choques, **tamaño del hitbox** |
| **Alas** | Maniobra | Velocidad de seguimiento, aceleración, resistencia al empuje |
| **Motor** | Propulsión | Velocidad máxima, reducción de recarga del pulso |
| **Cabina** | Sensores | Alcance del gancho, probabilidad crítica base |
| **Cabezal** | Gancho | Daño base, área, saltos extra de rayo |

### 3.2 Tabla de estadísticas por tier (valores iniciales, en datos)
| Tier | Nombre | Casco: integridad | Casco: resist. choque | Casco: hitbox (px) |
|---:|---|---:|---:|---:|
| 1 | Chatarra | 100 | 0 % | 15 |
| 2 | Aluminio | 130 | 5 % | 15 |
| 3 | Titanio | 165 | 10 % | 14 |
| 4 | Cristal | 205 | 15 % | 14 |
| 5 | Núcleo | 250 | 20 % | 13 |
| 6 | Eclipse | 300 | 25 % | 13 |

| Tier | Alas: velocidad (px/s) | Alas: aceleración | Alas: res. empuje | Motor: vel. máx (px/s) | Motor: recarga pulso |
|---:|---:|---:|---:|---:|---:|
| 1 | +0 | +0 % | 0 % | +0 | 0 % |
| 2 | +20 | +5 % | 10 % | +15 | −4 % |
| 3 | +45 | +10 % | 20 % | +35 | −8 % |
| 4 | +75 | +16 % | 30 % | +60 | −13 % |
| 5 | +110 | +22 % | 40 % | +90 | −18 % |
| 6 | +150 | +30 % | 50 % | +125 | −25 % |

| Tier | Cabina: alcance (px) | Cabina: crítico (pp) | Cabezal: daño | Cabezal: área | Cabezal: saltos de rayo |
|---:|---:|---:|---:|---:|---:|
| 1 | +0 | +0 | +0 % | +0 % | +0 |
| 2 | +8 | +1 | +8 % | +4 % | +0 |
| 3 | +18 | +2 | +18 % | +8 % | +1 |
| 4 | +30 | +3,5 | +30 % | +13 % | +1 |
| 5 | +45 | +5 | +45 % | +18 % | +2 |
| 6 | +65 | +7 | +65 % | +25 % | +3 |

- Todas las cifras se leen de **`data/ship-parts.ts`**, no están en la lógica.
- Topes de seguridad (en `config.shipCaps`): resistencia a choques total 60 % (con árbol), alcance +260 px, saltos de rayo +6.

### 3.3 Bonus de conjunto
| Condición | Bonus |
|---|---|
| 3 piezas del **mismo tier** | +4 % de créditos |
| 5 piezas del **mismo tier** (nave completa) | +10 % de créditos y **aura** visual del tier |
- Se calcula con la pieza de **menor tier** si hay mezcla de 4 iguales + 1 diferente (no cuenta como conjunto de 5).

## 4. Desbloqueo y compra
| Tier | Requisito de progreso | Coste por pieza (créditos) | Planos |
|---:|---|---:|---:|
| 1 | Inicial (gratis) | — | — |
| 2 | Derrotar al jefe del mundo 1 | 800 | 0 |
| 3 | Derrotar al jefe del mundo 2 | 6 000 | 1 |
| 4 | Derrotar al jefe del mundo 3 | 45 000 | 2 |
| 5 | Primer reciclaje de la estación | 350 000 | 3 |
| 6 | Tercer reciclaje de la estación | 2 800 000 | 5 |
- **Planos:** recurso que da cada jefe la **primera vez** (1) y, en repeticiones, 1 de cada 3 victorias (tope por ciclo). También se consiguen por **encargos** (doc 09) y visitantes (doc 10).
- Los costes se **ajustan** con la simulación de economía; descuento del mecánico visitante (−25 %).
- **No se pueden bajar** de tier una pieza equipada sin cambiarla por otra poseída (todas las piezas compradas se conservan).

## 5. Cosméticos (capa aparte)
Orden de dibujado de arriba abajo del apilado:
1. **Skin especial** (nave completa por logro, ver doc 14) — si está equipada, **sustituye la paleta** de todas las piezas y añade decoraciones.
2. **Pegatinas** (decals) sobre el casco, recortadas por la silueta.
3. **Pintura** (tinte de paleta aplicado a las piezas).
4. **Estela** (se emite desde los anclajes de motor y puntas de ala).
5. **Aspecto del gancho:** cable y cabezal.
- Todo se guarda en `save.ship.cosmetics`, con vista previa y sin coste.

## 6. Datos
```ts
type PartId = 'hull' | 'wings' | 'engine' | 'cockpit' | 'hook';
interface ShipPartDef {
  part: PartId; tier: 1 | 2 | 3 | 4 | 5 | 6; name: string; // clave de texto
  stats: Partial<Record<StatKey, number>>;                 // aporte aditivo/porcentual
  cost: number; blueprints: number; unlock: UnlockRule;
}
interface ShipBuild { hull: Tier; wings: Tier; engine: Tier; cockpit: Tier; hook: Tier; }
interface ShipCosmetics { skin?: string; paint?: string; decal?: string; trail?: string; cable?: string; hookHead?: string; }
save.ship = { owned: Record<PartId, Tier[]>, equipped: ShipBuild, loadouts: ShipBuild[] /* 3 */, cosmetics: ShipCosmetics, blueprints: number };
```
- **Arte:** `ship-parts.json` (en `src/render/ship/ship-parts.json` o embebido como módulo TS) con paletas por tier, **elementos de trazo en formato `d` de `Path2D`**, el orden de apilado y los **anclajes**:
  - `anchors.hook`: origen del cable.
  - `anchors.engines[tier]`: salida de la llama y de la estela.
  - `anchors.wingTips[tier]`: puntos de las estelas laterales.
- El JSON se **versiona** con el código; no se cargan imágenes externas (regla del proyecto).

## 7. Cálculo de estadísticas (orden de capas)
`deriveStats` aplica, en este orden: **base** → **piezas de la nave** (suma) → **árbol** → **prestigio** → **consumibles** → **eventos lunares** → **reliquias** → **topes finales**.
- Las piezas modifican la **base** (como "mejor equipo de serie"); el árbol multiplica sobre ese valor.
- Nuevas claves: `maxHull`, `collisionResist`, `hitboxRadius`, `knockbackResist`, `pulseCooldownMult`, `arcJumpsBonus`, `shipPartCredits` (bonus de conjunto).
- Una función pura `shipPartStats(build)` devuelve el aporte total para tests.

## 8. Dibujo de la nave
- Función `drawShip(ctx, build, cosmetics, state)` que, para cada pieza en orden `wings → engine → hull → cockpit → hook`, rellena y traza los `Path2D` con la **paleta del tier** (o la del skin/pintura).
- **Caché:** se **prerrenderiza la nave** en un canvas fuera de pantalla cuando cambia `build` o `cosmetics` (clave de caché `hash(build+cosmetics)`), y en cada fotograma solo se rota/traslada. El motor (llama) y la estela se animan **aparte**.
- Escala: la caja de las piezas es 100×120; el **tamaño en juego** se fija en `config.ship.drawScale` (por defecto 0,36 → ~36×43 px) y respeta el **hitbox** del casco.
- La nave **apunta en la dirección de movimiento** con giro suavizado, como ahora.
- **Modo daltónico:** la forma de cada tier ya difiere (alas, casco); además se muestra el **número de tier** en la UI. Las paletas de tier tienen **variantes seguras** (Okabe-Ito) que activa el modo daltónico.

## 9. Interfaz: pestaña "Taller"
- Layout en dos columnas (ver `UI_BASE_0.3.2.md`): **vista previa grande** de la nave a la izquierda con **5 puntos interactivos**, y a la derecha la lista de piezas.
- Al elegir una pieza se muestran las **tarjetas de tier**: nombre, **estadísticas con la diferencia** respecto a la equipada (`+30 → +45`), coste, planos y requisito. Estados: equipada, poseída, disponible, bloqueada (con motivo).
- Botones: **Comprar**, **Equipar**, **Comparar** (alterna entre dos builds en la vista previa).
- **3 configuraciones guardadas** (loadouts) y un botón "Mejor para daño / aguante / velocidad" (**sugerencia**, no automático).
- Pestaña **Aspecto** con pintura, pegatinas, estelas, aspectos del gancho y skins (desbloqueados por logros).
- Todo accesible por teclado; las tarjetas no dependen solo del color.

## 10. Integración con el código existente
- `src/game/data/ship-parts.ts` (tablas), `src/game/ship.ts` (lógica pura: compra, equipamiento, bonus, validación).
- `src/render/ship/` (`drawShip`, caché, estelas) y `src/ui/workshop.ts`.
- Migración de guardado: `save.ship` se crea con todo en **tier 1**, build igual y sin cosméticos. El nodo `speed` del árbol y la velocidad base se mantienen; la **velocidad base** pasa a ser la del tier 1.
- Eventos: `part_bought`, `part_equipped`, `loadout_saved`.
- Estadísticas de logros: `maxTierEquipped`, `fullSetsEquipped`.

## 11. Pruebas obligatorias
- **Estadísticas:** `shipPartStats` para los 6 tiers de cada pieza coincide con las tablas; topes aplicados.
- **Bonus de conjunto:** 2, 3, 4 y 5 piezas iguales y mezclas.
- **Desbloqueo:** cada tier exige su requisito, coste y planos; imposible equipar una pieza no poseída.
- **Persistencia:** compra/equipar/loadouts y **conservación en el prestigio**.
- **Capas de `deriveStats`:** orden correcto y sin duplicar bonificaciones.
- **Render:** cada combinación 6⁵ no se prueba entera; se prueban todas las piezas por tier y 20 combinaciones aleatorias sembradas sin errores de dibujo; la caché se invalida al cambiar `build` o `cosmetics`.
- **Validación del JSON de arte:** 5 piezas × 6 tiers existen, paletas completas y anclajes presentes.
- **Contrato HTML-código:** los ids nuevos del Taller existen en `index.html`.

## 12. Hitos de implementación
1. **Datos y lógica pura** (`ship-parts.ts`, `ship.ts`) con pruebas, sin interfaz.
2. **Capa `ship` en `deriveStats`** y migración de guardado (todo T1: el juego se comporta **igual** que antes).
3. **Dibujo por piezas** con `ship-parts.json` y caché; sustituye a la nave actual.
4. **Pestaña Taller** (compra y equipar, 3 loadouts).
5. **Planos y desbloqueos** por jefes, encargos y prestigio.
6. **Cosméticos** (pintura, pegatinas, estelas, cable/cabezal, skins).
7. **Equilibrado** con la simulación de economía y revisión visual en navegador real.

## 13. Criterios de aceptación
- Con todo en T1 el juego es **equivalente** al actual (misma velocidad, alcance, vida 100).
- Equipar una pieza de tier superior cambia visiblemente la nave y sus estadísticas en la vista previa y en juego.
- El conjunto completo de un tier da el bonus indicado y el aura.
- Guardar, recargar y reciclar la estación conservan piezas y cosméticos.
- Sin fallos al dibujar ninguna combinación; 60 FPS con la nave prerrenderizada.

## 14. Lo que NO hay que hacer
- No cargar imágenes ni fuentes externas; usar `ship-parts.json` embebido.
- No meter números en la lógica; todo en `ship-parts.ts` y `config`.
- No hacer que un cosmético cambie una estadística.
- No vender ni perder piezas; no implementar torretas aún (el "taller" actual ya deja ranuras para la futura v-armas, ver `AGENTS.md`).

## 15. Riesgos y decisiones abiertas
- **Doble bonificación** con el árbol: topes y simulación de economía.
- **Coste de arte** de nuevos tiers: el generador (`generate_textures.py`) permite añadir tiers y piezas por datos.
- ¿Los **planos** son suficientes como freno o prefieres además un coste en recursos raros? (propuesto: planos + créditos).
