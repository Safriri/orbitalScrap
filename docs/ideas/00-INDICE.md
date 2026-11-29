# Orbital Scrap · Índice de ideas, sistema de nave y texturas

Contiene **20 documentos de ideas** (uno por cada decisión tomada con el autor), las **instrucciones del sistema de modelado de nave** (21) y el **diseño de texturas** (22). Cada documento es autónomo y sigue la misma estructura: decisión, objetivo, diseño, datos, integración con el código, interfaz, accesibilidad, pruebas, hitos y riesgos.

## 1. Decisiones del autor

|   # | Idea             | Decisión                                                                                | Documento               |
| --: | ---------------- | --------------------------------------------------------------------------------------- | ----------------------- |
|   1 | Peligros         | Asteroides hostiles desde el mundo 2 que quitan vida; los pacíficos también dañan       | `01`                    |
|   2 | Habilidad activa | Clic izquierdo: pulso de energía                                                        | `02`                    |
|   3 | Combos           | Cadena de rayos (chain lightning)                                                       | `03`                    |
|   4 | Reliquias        | Raras, caen de chatarra dorada                                                          | `04`                    |
|   5 | Consumibles      | Cebos y mejoras temporales antes de salir                                               | `05`                    |
|   6 | Mundo nuevo      | Cinturón de asteroides helado                                                           | `06`                    |
|   7 | Jefes            | Orbitan, hacen dash con línea visible y despliegan asteroides; cada jefe suma mecánicas | `07`                    |
|   8 | Prestigio        | Reciclar la estación (puntos permanentes)                                               | `08`                    |
|   9 | Contratos        | Encargos de clientes con personalidad y diálogos                                        | `09`                    |
|  10 | Vida en la base  | Visitantes/mercaderes y evolución visual de la base                                     | `10`                    |
|  11 | Compañero        | Robot que reacciona a las compras y aconseja                                            | `11`                    |
|  12 | Drones           | Todos los tipos como ramas del árbol                                                    | `12`                    |
|  13 | Ciclo lunar      | Eventos aleatorios y acumulables                                                        | `13`                    |
|  14 | Logros           | Colores, estelas, pegatinas, aspectos del gancho y naves especiales                     | `14`                    |
|  15 | Modo extra       | Modo infinito con dificultad creciente                                                  | `15`                    |
|  16 | Historia         | Registros de salvamento, robot y cartas de clientes                                     | `16`                    |
|  17 | Sonido           | Tema lo-fi por mundo, música reactiva y ambiente de la base                             | `17`                    |
|  18 | Efectos          | Estelas, chispas, cámara y parallax, todos desactivables                                | `18`                    |
|  19 | Idiomas          | Español e inglés                                                                        | `19`                    |
|  20 | Plataforma       | Solo adaptar la interfaz a pantallas pequeñas                                           | `20`                    |
|   + | Modelado de nave | Piezas con tiers (mejores piezas = mejor nave)                                          | `21`                    |
|   + | Texturas         | 5 piezas × 6 tiers + 4 skins especiales                                                 | `22` y `ship-textures/` |

## 2. Dependencias entre ideas

```
01 Vida y peligros ──► 07 Jefes ──► 15 Modo infinito
        │                  │
        ├──► 12 Drones (reparador/escudo)     04 Reliquias ◄── 06 Mundo helado (comet_core)
        │
21 Modelado de nave ◄── 22 Texturas ◄── 14 Logros/cosméticos
        │
        └──► 01 (casco = integridad), 02 (motor = recarga del pulso), 03 (cabezal = saltos de rayo)

08 Prestigio ◄── 09 Encargos, 10 Base, 15 Infinito (núcleos)
19 Idiomas ◄── 09, 11, 16 (todo el texto)
17 Sonido ◄── 03, 07, 10, 13   18 Efectos ◄── 02, 03, 07
```

## 3. Orden de implementación recomendado

1. **Base técnica ya prevista** en `AGENTS.md`: guardado en archivo, RNG sembrado, datos en tablas, `deriveStats` por capas, eventos de la simulación y audio desacoplado.
2. **v0.4 · "Riesgo y respuesta":** `01` (vida y hostiles), `02` (pulso), `03` (rayos), `18` (efectos con ajustes) y `20` (interfaz pequeña).
3. **v0.5 · "Nave a medida":** `21` + `22` (taller por tiers), `12` (drones), `14` (cosméticos y logros).
4. **v0.6 · "Mundo y jefes":** `07` (jefes con dash), `06` (mundo helado), `04` (reliquias), `05` (cebos), `13` (eventos lunares).
5. **v0.7 · "Alma":** `09` (encargos), `10` (vida en la base), `11` (robot), `16` (historia), `19` (idiomas), `17` (sonido ampliado).
6. **v0.8 · "Rejugabilidad":** `08` (prestigio), `15` (modo infinito) y equilibrado final.

> Los números de versión son orientativos; ajústalos al ritmo real. Cada versión debe cerrarse con el juego **abierto y jugado** en un navegador real, la prueba de humo en verde y el ZIP de itch.io regenerado.

## 4. Puntos que conviene confirmar

- **Fragmentos libres con daño (2):** coherente con tu decisión sobre los pacíficos, pero fácil de poner a 0 (doc 01).
- **El clic izquierdo rompe la idea original "solo ratón sin clics":** queda como excepción deliberada (doc 02).
- **Piezas de nave y prestigio:** se conservan al reciclar (docs 08 y 21).
- **Nombre del robot:** Tuerca / Nut (doc 11).
- **Desenlace de la historia (acto 3) y mundo 4:** diseño futuro (docs 07 y 16).

## 5. Cómo pasarlo a Codex

- Pasa **un documento por tarea** (por ejemplo, "implementa `01-…` hito 1"), junto con `AGENTS.md`.
- Los documentos `21` y `22` van **siempre juntos** y con la carpeta `ship-textures/`.
- Pídele que cada hito termine con lint, tests, prueba de humo y comprobación jugando antes de pasar al siguiente.
