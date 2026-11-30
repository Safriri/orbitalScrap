# 08 · Prestigio: Reciclar la estación

> **Resumen:** tras cierto progreso, el jugador puede **reciclar la estación**: reinicia créditos y mejoras a cambio de **Núcleos reciclados**, un bonus **permanente** que multiplica la economía y desbloquea mejoras exclusivas. Es el motor de rejugabilidad a largo plazo.

## 1. Decisión del autor
- **Reciclar la estación:** reinicio con **puntos permanentes**.

## 2. Objetivo y sensaciones
- Dar sentido a **repetir** el progreso con más fuerza y nuevas opciones.
- Que se sienta como una **decisión con recompensa clara**, no una penalización.

## 3. Diseño detallado

### 3.1 Requisitos y flujo
- Disponible tras **derrotar al jefe del mundo 2** (primer prestigio) y con **ganancia mínima** de 1 núcleo.
- Pantalla **Reciclar la estación** (nueva pestaña de la base): muestra
  - **Núcleos que ganarías ahora** y los que daría esperar,
  - **Qué se reinicia** y **qué se conserva**,
  - El multiplicador resultante.
- **Confirmación en dos pasos** ("Mantén pulsado 2 s" o doble confirmación) y animación breve de reciclaje.

### 3.2 Fórmula
`núcleos = floor( ((créditosGanadosEnEsteCiclo / 50 000) ^ 0,5) × (1 + 0,15 × jefesDerrotadosEnElCiclo) )`
- Rendimientos **decrecientes** (raíz cuadrada) para que esperar mucho no triplique el premio.
- **Bonus permanente:** cada núcleo da **+4 % a los créditos** (multiplicador total `1 + 0,04 × núcleos`, con rendimiento decreciente a partir de 100 núcleos).

### 3.3 Qué se reinicia y qué se conserva
| Se reinicia | Se conserva |
|---|---|
| Créditos y chatarra | Núcleos reciclados y sus mejoras |
| Niveles del árbol de habilidades | Logros, cosméticos y naves especiales |
| Progreso de mundos y jefes derrotados del ciclo | Enciclopedia, registros y colección de reliquias |
| Consumibles en inventario (se devuelven como créditos al 50 %) | Piezas de nave compradas y su equipamiento (doc 21) |
| Contratos activos | Confianza con clientes (doc 09) y robot compañero |
- **Hitos de prestigio** (acumulados): se desbloquean al llegar a 1, 3, 6 y 10 reciclajes: ranura de consumible extra, ranura de reliquia extra, drones iniciales, mejoras exclusivas.

### 3.4 Tienda de núcleos (mejoras exclusivas)
Árbol corto (12–15 nodos) comprado con **núcleos**: inicio con créditos, `+1 s` de expedición permanente, drones iniciales, más probabilidad de reliquia, recompensa de jefe, bonus de offline, cosméticos de estación. Costes crecientes en núcleos, sin reinicio.

### 3.5 Integración con el resto
- **Modo infinito** (doc 15): da núcleos extra por oleadas superadas (con tope).
- **Eventos lunares** y **contratos** continúan entre ciclos.
- El **robot** comenta el reciclaje con humor (doc 11).

## 4. Datos y valores iniciales
```ts
config.prestige = {
  unlockWorld: 1, // índice del mundo cuyo jefe desbloquea el prestigio (mundo 2)
  baseDivisor: 50_000, exponent: 0.5, bossBonus: 0.15,
  bonusPerCore: 0.04, softCapCores: 100, refundConsumables: 0.5,
  milestones: [1, 3, 6, 10],
};
// save.prestige = { cores, spentCores, resets, creditsThisCycle, bossesThisCycle, shop: Record<string, number> }
```

## 5. Integración con el código existente
- `deriveStats`: nueva capa `prestige` (multiplicador de créditos y ajustes de la tienda).
- `save/`: **migración** a un esquema con `prestige`. Backup automático antes de reciclar.
- La acción de reciclar es **atómica** (todo o nada) y con idempotencia, igual que el cobro de la tasación (id único).

## 6. Interfaz y feedback
- Previsualización clara: "Ganas **12 núcleos** · +48 % créditos".
- Animación de reciclaje: la estación se desmonta en piezas que vuelan al centro y se reconstruyen.
- Música y sonido de transición suaves; texto corto del robot.

## 7. Accesibilidad
- Doble confirmación accesible por teclado y por ratón; texto claro de lo que se pierde y se conserva.
- Posibilidad de **cancelar** en cualquier momento antes del último paso.

## 8. Pruebas
- Fórmula de núcleos con casos límite (0 créditos, valores enormes, jefes derrotados).
- Reinicio exacto de lo que corresponde y conservación de lo demás.
- Idempotencia: ejecutar dos veces con el mismo `id` no duplica núcleos.
- Rendimientos decrecientes por encima del tope de 100.
- Migración de guardados sin `prestige`.
- Simulación de economía: tiempo del segundo ciclo claramente **menor** que el primero (objetivo −35 %).

## 9. Hitos
1. Esquema y contador de créditos del ciclo. 2. Fórmula y vista previa. 3. Reinicio y conservación. 4. Tienda de núcleos. 5. Hitos de prestigio y animación.

## 10. Riesgos y decisiones abiertas
- **Equilibrio:** el segundo ciclo no debe sentirse trivial; los multiplicadores de mundo y jefe se calibran juntos.
- ¿Las **piezas de nave** deben conservarse? Se propone que sí; si el autor prefiere un reinicio más duro, se puede dejar solo la colección cosmética.
