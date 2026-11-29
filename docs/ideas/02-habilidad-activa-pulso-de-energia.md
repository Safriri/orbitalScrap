# 02 · Habilidad activa: pulso de energía (clic izquierdo)

> **Resumen:** el clic izquierdo lanza un **pulso de energía** circular desde la nave: daña, empuja y repele chatarra y asteroides. Tiene recarga visible, mejoras propias y variantes por reliquias y mundos. Es la única acción manual; el gancho sigue siendo automático.

## 1. Decisión del autor

- Habilidad activa con **clic izquierdo** y **pulso de energía**.

## 2. Objetivo y sensaciones

- Dar al jugador **una acción propia** en momentos clave (rodeado, esquivar un hostil, rematar una tanda de piezas) sin convertir el juego en uno de reflejos.
- Debe ser **vistoso y satisfactorio** y útil sin ser obligatorio.

## 3. Diseño detallado

### 3.1 Funcionamiento

- **Entrada:** clic izquierdo en cualquier punto del área de juego (no sobre botones del HUD, que ya ignoran el puntero). Se acepta con **buffer de 150 ms** si la recarga termina justo después.
- **Efecto:** onda anular que se expande desde la nave hasta `radio` en `0,35 s`:
  - **Daño** a todo lo que toca: `40 %` del daño del gancho (sin críticos) por defecto.
  - **Empuje**: aleja los objetos y **desvía** los asteroides hostiles (cambia su trayectoria, no los destruye si tienen más vida que el daño).
  - **No** atrae ni recoge; eso queda para el imán y las variantes.
- **Recarga base:** `10 s`, mostrada como **anillo** alrededor de la nave (distinto del anillo del gancho: trazo grueso, color `cool`).
- **Si no está lista:** el anillo parpadea y suena un clic suave de "no disponible". No se pierde el clic buffer válido.
- **Sin cargas acumulables** al inicio; un nodo del árbol añade una segunda carga.

### 3.2 Interacciones

- **Cadena de rayos** (doc 03): cada objeto golpeado por el pulso genera **un arco** hacia el siguiente más cercano (1 salto).
- **Jefes:** el pulso interrumpe el **telegrafiado del dash** durante 0,4 s si lo toca (ventana de oportunidad), una sola vez por dash.
- **Hostiles:** es la herramienta principal para empujar fuera de la trayectoria a un asteroide grande.
- **Reliquias** (doc 04) pueden cambiar el pulso: "Pulso imán" (atrae), "Pulso gélido" (ralentiza), etc.

### 3.3 Mejoras

| Nodo (rama Impacto) | Efecto                                                                                                               | Máx |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- | --: |
| `pulse_power`       | +12 % de daño del pulso por nivel                                                                                    |  15 |
| `pulse_radius`      | +10 % de radio por nivel                                                                                             |  12 |
| `pulse_recharge`    | −5 % de recarga por nivel (suelo 4 s)                                                                                |  14 |
| `pulse_charge`      | +1 carga acumulable (requiere `pulse_recharge`≥5)                                                                    |   1 |
| `pulse_conductor` ⛓ | El pulso lanza +1 salto de rayo (requiere `pulse_power` y `crit_power`)                                              |   4 |
| `pulse_pull`        | El pulso atrae las piezas pequeñas hacia la nave (no confundir con `pulse_magnet`, el Pulso imantado de Recolección) |   6 |

## 4. Datos y valores iniciales

```ts
config.pulse = {
  radius: 150,
  expandSeconds: 0.35,
  damageRatio: 0.4,
  cooldown: 10,
  cooldownFloor: 4,
  buffer: 0.15,
  knockback: 220,
  bossInterrupt: 0.4,
};
```

- El radio se mide en píxeles lógicos; en pantallas pequeñas usa `min(150, 0.2 × min(ancho, alto))`.

## 5. Integración con el código existente

- Entrada: añadir `pointerdown` (botón 0) en `window`, ignorando eventos sobre controles del HUD. El HUD ya usa `pointer-events: none` en la expedición.
- Estado: `state.pulse = { cooldown, charges, active, radius }`. Actualización en `Simulation.tick` con `dt` fijo.
- `deriveStats`: `pulseDamage`, `pulseRadius`, `pulseCooldown`, `pulseCharges`.
- Eventos: `pulse` y `pulse_denied` para audio.
- El clic **no** debe interferir con: pantallas de base, menús, el selector de archivos ni la pausa.

## 6. Interfaz y feedback

- Anillo de recarga alrededor de la nave (segundo anillo, más ancho) y un pequeño **icono de ratón con clic** en el HUD de la expedición, con la cuenta atrás numérica.
- Onda: anillo brillante con degradado que se expande, chispas en cada objeto tocado, temblor leve (desactivable).
- Sonido: "whoomp" grave con barrido ascendente; clic de "no disponible" suave.
- Tutorial: pista "Clic: pulso de energía" la primera vez que haya objetos cerca, una sola vez.

## 7. Accesibilidad

- El pulso **no es obligatorio** para completar el juego.
- Opción de **tecla alternativa** (Espacio) en Ajustes para quien no pueda hacer clic con comodidad; **desactivada por defecto**, como se decidió usar solo el clic.
- Indicador visual y sonoro redundante para la disponibilidad; opción de "Reducir efectos" acorta la onda y quita el temblor.

## 8. Pruebas

- Recarga: se reinicia al lanzar, respeta el suelo y las cargas acumulables.
- Buffer: un clic 100 ms antes de terminar la recarga se ejecuta; uno a 300 ms no.
- Daño y radio con y sin mejoras; aplica una sola vez por objeto y pulso.
- Desvío de hostiles: la trayectoria cambia y no se destruye si su vida supera el daño.
- Interrupción del dash del jefe: una sola vez por dash.
- El clic sobre el HUD o fuera de la expedición no activa el pulso.

## 9. Hitos

1. Entrada, recarga, onda y daño base. 2. Empuje y desvío de hostiles. 3. Nodos del árbol. 4. Interacción con rayos y jefes. 5. Tecla alternativa opcional y tutorial.

## 10. Riesgos y decisiones abiertas

- Que el clic se sienta **imprescindible**: mantener recarga larga y daño moderado.
- Conflicto con la idea original de "solo ratón sin clics": queda como **excepción deliberada** del autor y debe reflejarse en el brief y el README.
- Nombre del nodo de atracción (`pulse_pull`) para no chocar con `pulse_magnet` (Pulso imantado de Recolección).
