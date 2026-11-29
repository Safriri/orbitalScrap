# Balance de Tasación lunar

## Versión 0.3.3

Simulación a 60 pasos por segundo, con tres semillas por estrategia y la misma regla de compra del nivel más barato. La primera estrategia mejora daño, recarga, propulsores, duración e imán. La segunda añade área y crítico. La densidad por megapíxel es 18 y la ráfaga inicial es 1,0. La tabla indica el tiempo activo desde una partida nueva hasta la primera victoria.

| Semilla | Vuelo y gancho | Con área y crítico | Día del satélite (A/B) |
| ---: | ---: | ---: | ---: |
| 7 | 20 min 31 s | 21 min 44 s | 2 / 2 |
| 21 | 19 min 14 s | 18 min 51 s | 2 / 2 |
| 42 | 21 min 33 s | 19 min 21 s | 3 / 3 |

Con alcance base 150 px, +16 px por nivel de Línea larga y +22 px por Cable telescópico, los seis recorridos con alcance reducido duraron entre 1131 s y 1304 s (18 min 51 s–21 min 44 s). El primer satélite cayó en los días 2 o 3. En una prueba adicional a 1280 × 720, un bot que persigue el objeto más cercano rompió su primer fragmento antes de 3 s y recogió seis o más piezas durante el primer día.

En el día de la victoria, el jefe aparece entre el 37 % y el 63 % del tiempo de ronda transcurrido en estos recorridos. Ambas estrategias completan la primera zona entre 18 min 51 s y 21 min 44 s; la muestra es pequeña y solo representa estas semillas y reglas de compra.

El umbral inicial es 37 unidades en el primer mundo y 60 en el segundo. Sonda lo reduce un 5 % por nivel hasta el 40 %. El jefe concede diez segundos adicionales al aparecer. La recompensa repetida es el 40 % de la primera. Cable reforzado cuesta inicialmente 3 créditos y crece por un factor de 1,67. Bobina rápida comienza en 10. El resto de precios se encuentra en la tabla de habilidades activa.

## Referencia histórica de la 0.3.0


Valores de partida; todos los que afectan a la curva viven en `src/game/config.ts` y `src/game/data/upgrades.ts`.

| Sistema | Base | Progresión |
| --- | ---: | --- |
| Ronda normal | 15 s | +2 s por nivel de Reserva de oxígeno |
| Ronda de boss | 2× duración actual | Cambios de fase al 67 % y al 34 % de vida |
| Daño del gancho | 4 | +38 % del daño base por nivel |
| Cooldown | 2 s | ×0,93 por nivel; suelo de 0,3 s |
| Daño en área | 50 % | +2,5 puntos porcentuales por nivel |
| Probabilidad crítica | 5 % | +3,5 puntos porcentuales por nivel; máximo 60 % |
| Gancho | 150 px | +16 px por nivel de Línea larga; +22 px por Cable telescópico |
| Imán | 85 px | +15 px por nivel |
| Densidad de chatarra | 12 objetos | Máximo global de 32 entidades |
| Tasación | ×1 / ×1,5 / ×2 / ×3 / ×5 / ×10 | Probabilidades ponderadas; la mejora inclina el peso a cotizaciones altas |

Tipos del primer sector: fragmento (3 de vida, 1 de valor), trozo (10, 5) y satélite (40, 24). El segundo sector aplica ×1,8 a la vida y ×1,6 al valor. Los precios crecen exponencialmente usando el factor individual de cada mejora.

## Referencia histórica de la 0.3.0 · Primer sector

La prueba usa la simulación real a 60 pasos por segundo. El piloto recoge fragmentos, persigue un satélite después de mejorar el daño y prioriza al jefe durante un eclipse. Tras cada tasación intenta comprar un nivel de daño y uno de recarga.

| Semilla | Día del primer satélite | Tiempo activo hasta derrotar al jefe |
| ---: | ---: | ---: |
| 7 | 3 | 18 min |
| 21 | 3 | 16 min 30 s |
| 42 | 2 | 24 min 58 s |

Cable reforzado cuesta 5 créditos al principio y crece por un factor de 1,33. Bobina rápida comienza en 10 créditos. Con los precios anteriores la estrategia podía agotar los 30 minutos de simulación sin derrotar al jefe. Estas medidas excluyen el tiempo de menú.
