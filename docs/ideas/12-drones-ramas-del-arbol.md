# 12 · Drones: todos los tipos como ramas del árbol

> **Resumen:** cinco tipos de **drones** (recolector, artillero, imantador, reparador y escudo), cada uno con su **rama de mejoras** en el árbol. Dan automatización, defensa y curación, y refuerzan las nuevas mecánicas de peligros.

## 1. Decisión del autor
- Todos los tipos como **ramas del árbol**: recolector, artillero, imantador, reparador y escudo.

## 2. Objetivo y sensaciones
- Que el jugador construya **su propio enjambre** y sienta que la nave "trabaja sola" cada vez más.
- Dar **respuestas** al nuevo daño por choques (reparador y escudo) y a la densidad de chatarra (recolector e imantador).

## 3. Diseño detallado

### 3.1 Entidad dron
- Sigue a la nave en **órbita** a distancia `r` con ligero retraso; en `SEEK` se desplaza a un objetivo propio y vuelve.
- **Máximo total** de drones: 1 al desbloquear el primero; el árbol sube el tope hasta **6** (suma de todos los tipos).
- Cada dron tiene color y **forma** distintivos (no solo color): recolector (triángulo con garra), artillero (rombo con cañón), imantador (círculo con arcos), reparador (cruz), escudo (hexágono).

### 3.2 Tipos
| Tipo | Comportamiento | Mejoras (rama) |
|---|---|---|
| **Recolector** | Recoge piezas sueltas dentro de su radio y las lleva a la nave | Velocidad, radio, capacidad (lleva 2 piezas a la vez) |
| **Artillero** | Dispara/golpea objetos cercanos con el 15 % del daño del gancho | Daño, cadencia, "dron en cadena" (genera arcos, doc 03) |
| **Imantador** | Lanza un pulso imantado cada 10 s que atrae piezas | Frecuencia, radio, atracción a hostiles pequeños (los aparta) |
| **Reparador** | Cura **4 de integridad cada 6 s** a la nave si está cerca (radio 90 px) | Cura por pulso, frecuencia, "reparación de emergencia" (cura 15 al bajar del 25 %, una vez por expedición) |
| **Escudo** | Se interpone y **absorbe 1 golpe** de hostil (regenera en 14 s) | Cargas (hasta 3), regeneración, escudo reflectante (devuelve 30 % de daño) |

### 3.3 Reglas de coordinación
- **Reserva de objetivos:** un objeto solo puede estar asignado a un dron a la vez (evita amontonarse).
- **Prioridad** de los drones recolectores: piezas más cercanas a la nave primero; de los artilleros: objetos con menos vida.
- Los drones **no reciben daño** (el escudo absorbe un golpe a la nave, no a sí mismo).
- **Progreso offline** (doc del roadmap): solo cuentan los **recolectores** y artilleros en la fórmula offline.

### 3.4 Nodos nuevos (se añaden a los de `SKILL_TREE.md`)
| Nodo | Rama | Requiere | Efecto |
|---|---|---|---|
| `drone_repair` ⛓ | Automatización | `drone_1` + `hull_plating` | Desbloquea el dron reparador |
| `drone_repair_2` | Automatización | `drone_repair` | +25 % de cura por nivel |
| `drone_shield` ⛓ | Automatización | `drone_1` + `soft_landing` | Desbloquea el dron escudo |
| `drone_shield_2` | Automatización | `drone_shield` | +1 carga por nivel (máx 3) |
| `drone_cap` | Automatización | `drone_2` | +1 al máximo de drones (hasta 6) |

## 4. Datos y valores iniciales
```ts
interface DroneDef {
  id: 'collector' | 'gunner' | 'magnet' | 'repair' | 'shield';
  radius: number; speed: number; orbit: number; ai: 'collect' | 'attack' | 'pulse' | 'heal' | 'guard';
  stats: Record<string, number>; shape: string;
}
config.drones = { baseCap: 1, hardCap: 6, targetReserveSeconds: 1.2 };
```

## 5. Integración con el código existente
- `src/game/systems/drones.ts` (lógica pura con RNG sembrado) y entidad `Drone` en el estado.
- `deriveStats`: `droneCap`, y estadísticas por tipo (`droneSpeed`, `repairAmount`, `shieldCharges`…).
- Los eventos `hit_taken` y `pickup` se emiten también por drones, con `source: 'drone'` para estadísticas.
- Render: sprites vectoriales pequeños con estela corta (desactivable).

## 6. Interfaz y feedback
- Drones visibles con **cola de luz** y sonido discreto; el escudo muestra **aros** que desaparecen al absorber.
- Panel "Flota" en la base: lista de drones activos y su estado.
- Aviso "Dron escudo absorbió un golpe" como texto flotante.

## 7. Accesibilidad
- Cada dron se identifica por **forma** y por la **etiqueta** al pulsar en el panel; los efectos de curación y escudo tienen texto flotante.
- "Reducir efectos" elimina las estelas, no la lógica.

## 8. Pruebas
- Reserva de objetivos: dos drones nunca persiguen el mismo.
- Cura periódica exacta (4 cada 6 s) y la reparación de emergencia una sola vez.
- Escudo: absorbe un golpe, se regenera, respeta el máximo de cargas.
- Tope total de drones y orden de desbloqueo por requisitos.
- Rendimiento: 6 drones con 40 objetos mantienen 60 FPS en la prueba de humo (o dentro del presupuesto medido).

## 9. Hitos
1. Entidad y dron recolector. 2. Artillero e imantador. 3. Reparador y escudo (tras el doc 01). 4. Nodos y panel de flota. 5. Equilibrado.

## 10. Riesgos y decisiones abiertas
- Que los drones **reemplacen** la acción del jugador: mantener sus tasas por debajo del gancho + pulso.
- La reparación puede hacer inútil el daño por choque: topes de cura por expedición (**máx 60 de cura total**).
