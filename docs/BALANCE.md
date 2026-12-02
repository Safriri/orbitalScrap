# Balance de Tasación lunar

## v0.4.1 · Campaña completa

La simulación recorre los tres mundos a 60 pasos por segundo, tasando cada carga y comprando las mejoras disponibles más baratas dentro de dos órdenes de prioridad. Se probaron las semillas 7 y 42 con cada orden, a 1280 × 720. El piloto bot persigue piezas de valor en los mundos helados y al jefe cuando aparece. El reloj cuenta el tiempo de expedición activo; no incluye menús, decisiones humanas ni pausas.

| Orden   | Semilla | Cementerio | Campo de naufragios | Victoria final | Campaña |
| ------- | ------: | ---------: | ------------------: | -------------: | ------: |
| Combate |       7 |      22:04 |               73:52 |         106:58 | 1:46:58 |
| Combate |      42 |      22:45 |               81:50 |         122:11 | 2:02:11 |
| Eclipse |       7 |      25:27 |               71:56 |          81:27 | 1:21:27 |
| Eclipse |      42 |      19:27 |               90:32 |          97:23 | 1:37:23 |

El promedio de estas cuatro partidas completas es **1 h 41 min 59 s**; el rango observado es 1 h 21 min 27 s–2 h 2 min 11 s. Es una muestra de balance automatizada, no telemetría de personas: sirve como referencia para iterar, no como tiempo garantizado para cada jugador. La diferencia de hasta 41 minutos entre órdenes confirma que la prioridad de compra afecta mucho al ritmo.

La prueba encontró que el jefe helado no aparecía con el umbral de 120: en una campaña de control la carga por expedición llegó a 30,8 unidades y se reiniciaba al volver a base. El umbral se reduce a 15 y la vida base del jefe de 1100 a 200. Con el multiplicador de vida ×3,4, su vida efectiva queda en 680; los cuatro recorridos vencen al jefe final. La simulación integral está en `src/game/systems/campaign-sim.test.ts`.

## Pulso, cadenas y reliquias · v0.3.5

Los cambios de combate y recompensas se configuran en `src/game/config.ts` y `src/game/data/relics.ts`. El pulso usa cargas recargables, radio limitado por el tamaño de la ventana y niveles para daño, radio, recarga y atracción. La cadena de rayos aplica caída de daño por salto; la tormenta añade saltos y reduce la recarga. El oro otorga diez veces el valor base y puede ofrecer una reliquia.

El inventario temporal se limita a tres reliquias para que reemplazar sea una decisión significativa. La pieza dorada suma una unidad base al progreso del jefe y su valor ×10 se aplica a la tasación, para que una cotización no acelere el jefe de forma desproporcionada. El umbral de señal del primer jefe se mantiene en 44 unidades; `balance.test.ts` simula seis recorridos sembrados, verifica que todos vencen, que el tiempo promedio queda entre 900 y 1500 segundos y que el primer satélite aparece antes del día 4. Por la cotización y recompensas doradas, cada recorrido puede variar entre 720 y 1800 segundos. Los efectos temporales terminan al acabar la expedición; el descubrimiento se conserva en el guardado.

## Versión 0.3.4

Simulación a 60 pasos por segundo, con tres semillas por estrategia y la misma regla de compra del nivel más barato. La primera estrategia mejora daño, recarga, propulsores, duración e imán. La segunda añade área y crítico. La densidad por megapíxel es 18 y la ráfaga inicial es 1,0. La tabla indica el tiempo activo desde una partida nueva hasta la primera victoria.

| Semilla | Vuelo y gancho | Con área y crítico | Día del satélite (A/B) |
| ------: | -------------: | -----------------: | ---------------------: |
|       7 |    22 min 10 s |        19 min 39 s |                  2 / 2 |
|      21 |    17 min 29 s |        19 min 26 s |                  2 / 2 |
|      42 |    23 min 40 s |        20 min 25 s |                  3 / 3 |

Con alcance base 150 px, +16 px por nivel de Línea larga y +22 px por Cable telescópico, los seis recorridos duraron entre 1049 s y 1420 s (17 min 29 s–23 min 40 s). El primer satélite cayó en los días 2 o 3. En una prueba adicional a 1280 × 720, un bot que persigue el objeto más cercano rompió su primer fragmento antes de 3 s y recogió seis o más piezas durante el primer día.

En el día de la victoria, el jefe aparece entre el 34 % y el 55 % del tiempo de ronda transcurrido en estos recorridos. Ambas estrategias completan la primera zona entre 17 min 29 s y 23 min 40 s; la muestra es pequeña y solo representa estas semillas y reglas de compra.

El umbral inicial es 37 unidades en el primer mundo y 60 en el segundo. Sonda lo reduce un 5 % por nivel hasta el 40 %. El jefe concede diez segundos adicionales al aparecer. La recompensa repetida es el 40 % de la primera. Cable reforzado cuesta inicialmente 4 créditos y crece por un factor de 1,67. Bobina rápida comienza en 10. El resto de precios se encuentra en la tabla de habilidades activa.

### Integridad y peligros · v0.3.4

La nave empieza con 100 puntos de integridad; cada nivel de Blindaje reforzado añade 15. Aterrizaje suave suma 5 puntos porcentuales de resistencia por nivel (tope total 60 %). Propulsores evasivos añaden 0,05 s de invulnerabilidad y 8 % de resistencia al empuje por nivel. El contacto aplica 0,8 s de invulnerabilidad base y separa el objeto de la nave.

Daño de contacto: fragmento 2, trozo 6, satélite 10; asteroides pequeños/medianos/grandes 12/20/35. El segundo mundo multiplica el daño por 1,25. Al llegar a cero, la avería redondea una vez la carga retenida (60 %); el mejor botín registra la cantidad bruta antes de la retención. La tabla de aparición totaliza 8 % en el mundo 2, 14 % en el 3 y 20 % en el 4. En la versión actual solo está disponible el 8 % del segundo mundo.

## Referencia histórica de la 0.3.0

Valores de partida; todos los que afectan a la curva viven en `src/game/config.ts` y `src/game/data/upgrades.ts`.

| Sistema              |                           Base | Progresión                                                                |
| -------------------- | -----------------------------: | ------------------------------------------------------------------------- |
| Ronda normal         |                           15 s | +2 s por nivel de Reserva de oxígeno                                      |
| Ronda de boss        |             2× duración actual | Cambios de fase al 67 % y al 34 % de vida                                 |
| Daño del gancho      |                              4 | +38 % del daño base por nivel                                             |
| Cooldown             |                            2 s | ×0,93 por nivel; suelo de 0,3 s                                           |
| Daño en área         |                           50 % | +2,5 puntos porcentuales por nivel                                        |
| Probabilidad crítica |                            5 % | +3,5 puntos porcentuales por nivel; máximo 60 %                           |
| Gancho               |                         150 px | +16 px por nivel de Línea larga; +22 px por Cable telescópico             |
| Imán                 |                          85 px | +15 px por nivel                                                          |
| Densidad de chatarra |                     12 objetos | Máximo global de 32 entidades                                             |
| Tasación             | ×1 / ×1,5 / ×2 / ×3 / ×5 / ×10 | Probabilidades ponderadas; la mejora inclina el peso a cotizaciones altas |

Tipos del primer sector: fragmento (3 de vida, 1 de valor), trozo (10, 5) y satélite (40, 24). El segundo sector aplica ×1,8 a la vida y ×1,6 al valor. Los precios crecen exponencialmente usando el factor individual de cada mejora.

## Referencia histórica de la 0.3.0 · Primer sector

La prueba usa la simulación real a 60 pasos por segundo. El piloto recoge fragmentos, persigue un satélite después de mejorar el daño y prioriza al jefe durante un eclipse. Tras cada tasación intenta comprar un nivel de daño y uno de recarga.

| Semilla | Día del primer satélite | Tiempo activo hasta derrotar al jefe |
| ------: | ----------------------: | -----------------------------------: |
|       7 |                       3 |                               18 min |
|      21 |                       3 |                          16 min 30 s |
|      42 |                       2 |                          24 min 58 s |

Cable reforzado cuesta 5 créditos al principio y crece por un factor de 1,33. Bobina rápida comienza en 10 créditos. Con los precios anteriores la estrategia podía agotar los 30 minutos de simulación sin derrotar al jefe. Estas medidas excluyen el tiempo de menú.

## Mundo 3 · Cinturón de Escarcha

Multiplicadores del prototipo: vida ×3,4, valor ×2,8, umbral de eclipse 120 unidades base. Trozo helado 14/10; satélite helado 70/50 y fragmento helado 3/2 (vida/valor). El parámetro de fricción es 0,9965; las ráfagas se producen cada 18–28 s, duran 4 s y empujan los restos a 60 px/s². Estos valores son iniciales y requieren ajustar con telemetría de partidas completas del mapa.

Los consumibles cuestan un porcentaje de una base equivalente al 20 % de la media de las últimas cinco cargas, con mínimo de 20 créditos y máximo de nueve unidades de cada tipo.

El umbral de jefe inicial se fija ahora en 42 unidades tras simular seis estrategias con tres semillas; los resultados vuelven a respetar el criterio temporal del primer eclipse. Los nuevos jefes reducen el daño de impactos normales en las fases indicadas por su tabla y conservan los críticos sin reducción.
## v0.5.5 · Economía del modo infinito

Los créditos del modo infinito son la mitad de la chatarra recogida, limitados a tres veces la media de las últimas cinco cargas (100 unidades si todavía no hay historial). Los núcleos son `floor(oleadas completadas / 5)` y se limitan a seis por partida. Se cubren fórmulas y topes con pruebas unitarias; no se ha ejecutado aún un bot de 50 oleadas ni se midió una partida humana, por lo que la curva alta y las recompensas necesitan una prueba jugada.

## v0.5.0 · Eventos lunares y campaña completa

La simulación de seis partidas para el primer jefe dura en promedio **21 min 45 s**, con un rango de **15 min 24 s–29 min 01 s**. En las seis semillas se rompe el primer satélite en la ronda 2 y se derrota al jefe. El criterio del hito pide que el promedio esté entre 15 y 25 minutos; se cumple, aunque dos recorridos se alargan hasta cerca de media hora.

Cuatro simulaciones de campaña completa con dos semillas y dos órdenes de compra vencen a los jefes de los tres mundos. El tiempo activo medio es **1 h 28 min 19 s**, con rango de **1 h 21 min 03 s–1 h 39 min 00 s**. El reloj avanza solo con pasos de simulación; no incluye menús, lectura, decisiones ni pausas humanas. La campaña del bot no hace compras de prestigio, encargos o visitantes, por lo que su cifra sirve para comparar balance de expediciones, no la progresión completa de un jugador.

