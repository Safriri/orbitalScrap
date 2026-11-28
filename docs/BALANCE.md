# Balance inicial — versión 0.1

Valores de partida; todos los que afectan a la curva viven en `src/game/config.ts` y `src/game/data/upgrades.ts`.

| Sistema | Base | Progresión |
| --- | ---: | --- |
| Ronda normal | 15 s | +2 s por nivel de Reserva de oxígeno |
| Ronda de boss | 2× duración actual | Dos fases al 67 % y al 34 % de vida |
| Daño del gancho | 4 | +38 % del daño base por nivel |
| Cooldown | 2 s | ×0,93 por nivel; suelo de 0,3 s |
| Daño en área | 50 % | +2,5 puntos porcentuales por nivel |
| Probabilidad crítica | 5 % | +3,5 puntos porcentuales por nivel; máximo 60 % |
| Gancho | 260 px | +18 px por nivel |
| Imán | 85 px | +15 px por nivel |
| Densidad de chatarra | 12 objetos | Máximo global de 32 entidades |
| Gachapón | ×1 / ×1,5 / ×2 / ×3 / ×5 / ×10 | Probabilidades ponderadas; la mejora inclina el peso a premios altos |

Tipos del primer sector: fragmento (1 vida, 1 de valor), trozo (6, 4) y satélite (30, 20). El segundo sector aplica ×1,8 a la vida y ×1,6 al valor. Los precios crecen exponencialmente usando el factor individual de cada mejora.
