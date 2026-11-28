# Balance de Tasación lunar

Valores de partida; todos los que afectan a la curva viven en `src/game/config.ts` y `src/game/data/upgrades.ts`.

| Sistema | Base | Progresión |
| --- | ---: | --- |
| Ronda normal | 15 s | +2 s por nivel de Reserva de oxígeno |
| Ronda de boss | 2× duración actual | Cambios de fase al 67 % y al 34 % de vida |
| Daño del gancho | 4 | +38 % del daño base por nivel |
| Cooldown | 2 s | ×0,93 por nivel; suelo de 0,3 s |
| Daño en área | 50 % | +2,5 puntos porcentuales por nivel |
| Probabilidad crítica | 5 % | +3,5 puntos porcentuales por nivel; máximo 60 % |
| Gancho | 260 px | +18 px por nivel |
| Imán | 85 px | +15 px por nivel |
| Densidad de chatarra | 12 objetos | Máximo global de 32 entidades |
| Tasación | ×1 / ×1,5 / ×2 / ×3 / ×5 / ×10 | Probabilidades ponderadas; la mejora inclina el peso a cotizaciones altas |

Tipos del primer sector: fragmento (3 de vida, 1 de valor), trozo (10, 5) y satélite (40, 24). El segundo sector aplica ×1,8 a la vida y ×1,6 al valor. Los precios crecen exponencialmente usando el factor individual de cada mejora.

## Primer sector

La prueba usa la simulación real a 60 pasos por segundo. El piloto recoge fragmentos, persigue un satélite después de mejorar el daño y prioriza al jefe durante un eclipse. Tras cada tasación intenta comprar un nivel de daño y uno de recarga.

| Semilla | Día del primer satélite | Tiempo activo hasta derrotar al jefe |
| ---: | ---: | ---: |
| 7 | 3 | 18 min |
| 21 | 3 | 16 min 30 s |
| 42 | 2 | 24 min 58 s |

Cable reforzado cuesta 5 créditos al principio y crece por un factor de 1,33. Bobina rápida comienza en 10 créditos. Con los precios anteriores la estrategia podía agotar los 30 minutos de simulación sin derrotar al jefe. Estas medidas excluyen el tiempo de menú.
