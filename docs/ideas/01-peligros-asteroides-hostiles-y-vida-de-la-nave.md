# 01 · Peligros: asteroides hostiles y vida de la nave

> **Resumen:** a partir del mundo 2 aparecen **asteroides hostiles** que quitan vida a la nave. Chocar con la chatarra pacífica también hace daño (menos). Por primera vez la nave tiene **integridad (vida)**, lo que da sentido a los cascos por tiers, a los drones escudo/reparación y a los jefes con dash.

## 1. Decisión del autor

- Asteroides hostiles **desde el mundo 2**, que **quitan vida**.
- Chocar con los objetos **pacíficos** también causa daño.
- Se conserva el resto del juego: gancho automático y nave que sigue al ratón con retraso.

## 2. Objetivo y sensaciones

- Añadir **tensión y decisiones** (esquivar, priorizar) sin romper el tono acogedor.
- El jugador debe sentir que el riesgo se **compensa** (los hostiles dan recompensa extra) y que mejorar casco, alas y motor tiene un efecto claro.
- Nada de muertes "injustas": todo peligro se **anuncia** antes de golpear.

## 3. Diseño detallado

### 3.1 Integridad de la nave

- Nuevo valor `hull` (vida actual) y `maxHull` (máxima). Base **100** con casco T1; el casco por tiers la sube (ver `21-sistema-de-modelado-de-nave-por-tiers.md`).
- Se muestra en el HUD como **barra de integridad** (icono de casco + barra + número), junto al reloj.
- Se **repara por completo** al volver a la base. Durante la expedición solo se cura con drones reparadores, reliquias o cebos (documentos 04, 05 y 12).

### 3.2 Daño por choque

Daño base por contacto (se aplica **una vez por objeto y contacto**), escalado por el tamaño del objeto:

| Objeto                   | Daño base | Notas                               |
| ------------------------ | --------: | ----------------------------------- |
| Fragmento                |         2 | Casi un roce; nunca debe matar solo |
| Trozo (`chunk`)          |         6 |                                     |
| Satélite                 |        10 |                                     |
| Asteroide hostil pequeño |        12 | Rápido                              |
| Asteroide hostil mediano |        20 |                                     |
| Asteroide hostil grande  |        35 | Lento, telegrafiado                 |
| Embestida de jefe (dash) |        30 | Ver `07-jefes-dash-y-asteroides.md` |

- Daño final = `base × (1 − resistenciaChoque) × multiplicadorMundo`. La **resistencia** viene del casco y de nodos del árbol, con tope del **60 %**.
- **Empuje:** la nave recibe un impulso en sentido contrario al objeto (reducido por las alas) y el objeto sale desplazado.
- **Invulnerabilidad breve:** 0,8 s tras un golpe (parpadeo de la nave) para evitar encadenar daño. Un nodo del árbol puede ampliarla.
- Los **fragmentos recogibles** que viajan hacia la nave **no hacen daño** (solo los que flotan libres).

### 3.3 Asteroides hostiles

- Entidad `hostile` con vida propia: el gancho y el pulso pueden **destruirlos**. Al romperse sueltan fragmentos "de carbón" de **valor ×2** (riesgo/recompensa).
- **Aparición desde el mundo 2**, con frecuencia creciente por mundo y por día lunar. Peso inicial bajo (≈ 8 % de las apariciones) que sube con el mundo.
- **Telegrafiado:** aparece una **marca de aviso** en el borde de la pantalla ~1,0 s antes de entrar (triángulo con flecha, parpadeo lento). Trayectoria **recta y predecible**, no teledirigida.
- Aspecto distintivo en **forma y patrón** (silueta con púas y borde discontinuo), no solo color, para accesibilidad.
- Velocidad: 90–140 px/s pequeños, 60–90 medianos, 35–55 grandes.
- Nunca aparecen **encima** de la nave: distancia mínima 220 px y nunca con trayectoria que cruce la nave en menos de 1,2 s desde la marca.

### 3.4 Avería (vida a cero)

- La expedición termina como **"Avería"**: la nave vuelve remolcada.
- Se conserva el **60 %** de la chatarra recogida (`config.breakdownKeep`). Sin pérdidas permanentes.
- La ronda cuenta como un día lunar. Un jefe vivo "se retira" como si se agotara el tiempo.
- El texto y el robot compañero lo comentan con humor (documento 11).

### 3.5 Opciones de comodidad

- Ajuste **"Daño por choque": Normal / Reducido (−50 %) / Desactivado**. Con "Desactivado" no hay avería, para quien prefiera la versión relajada. Por defecto: Normal.
- Los logros que dependan de no recibir daño se **desactivan** o se marcan según el ajuste (documento 14).

## 4. Datos y valores iniciales

```ts
interface HazardDef {
  id: 'hostile_small' | 'hostile_medium' | 'hostile_large';
  hp: number;
  damage: number;
  speed: [number, number];
  radius: number;
  weightByWorld: number[]; // peso de aparición por mundo (0 en el mundo 1)
  bountyMultiplier: number; // 2 = valor doble de sus fragmentos
  telegraphSeconds: number; // 1.0
}
```

- Mundo 1: `weightByWorld[0] = 0`. Mundo 2: 8 %. Mundo 3: 14 %. Mundo 4: 20 %.
- `config.collision`: `invulnerableSeconds 0.8`, `peacefulDamage {fragment 2, chunk 6, satellite 10}`, `damageCapResist 0.6`, `breakdownKeep 0.6`.

## 5. Integración con el código existente

- `Simulation.tick`: añadir paso de colisiones nave–objeto (círculos) después del movimiento. Reutiliza la rejilla/barrido de objetivos si ya existe.
- `state.ship` gana `hull`, `maxHull`, `invulnerable`.
- `deriveStats`: nuevas claves `maxHull`, `collisionResist`, `invulnerableSeconds`, `knockbackResist`.
- Sistema de eventos de la simulación: `hit_taken`, `breakdown`, `hostile_destroyed` para audio y UI.
- Guardado: añadir el ajuste `collisionDamage` y contadores de estadísticas (daño recibido, averías).

## 6. Interfaz y feedback

- Barra de integridad en el HUD; al bajar del 30 % pulsa suavemente.
- Golpe: temblor (si está activado), destello rojo suave en los bordes (limitado en intensidad y frecuencia), parpadeo de la nave y sonido grave corto.
- Marca de aviso en el borde para cada hostil entrante, con distinta forma según tamaño.
- Pantalla de **Avería** al terminar: resumen, chatarra conservada y el comentario del robot.

## 7. Accesibilidad

- Todo peligro se identifica por forma y patrón, y además tiene aviso sonoro con subtítulo opcional ("Asteroide entrante").
- Opción de daño reducido o desactivado. Los destellos respetan el límite de 3 por segundo y se atenúan con "Reducir efectos".
- Contraste mínimo 4,5:1 de la barra de integridad en todos los temas de daltonismo.

## 8. Pruebas

- Colisión: un contacto aplica el daño **una sola vez**; la invulnerabilidad lo bloquea 0,8 s.
- Fórmula de daño con resistencia (incluido el tope del 60 %).
- Mundo 1 no genera hostiles; mundos 2+ sí, con RNG sembrado y distancia mínima respetada.
- Avería: se conserva exactamente el 60 % (redondeo una sola vez).
- Ajuste "Desactivado" nunca reduce la vida.
- Telegrafiado: ningún hostil entra en pantalla sin su marca previa de al menos 1 s.

## 9. Hitos

1. Vida de la nave, barra y avería (sin hostiles). 2. Daño por choque con pacíficos y ajuste de comodidad. 3. Hostiles y telegrafiado en el mundo 2. 4. Nodos del árbol (`hull_plating`, `soft_landing`, `evasive_thrusters`). 5. Equilibrado con la simulación de economía (sin que el daño sea la barrera principal).

## 10. Riesgos y decisiones abiertas

- **Frustración** con la nave lenta: vigilar con pruebas de juego y ajustar velocidad base o telegrafiado antes que quitar peligro.
- La **vida y el casco por tiers** deben acordarse con el documento 21 para no duplicar bonificaciones.
- ¿Los fragmentos libres deben hacer daño (2)? Se propone que sí por coherencia con tu decisión; ponlo en `0` si resulta molesto.
