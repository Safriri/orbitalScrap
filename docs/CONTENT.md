# Catálogo de contenido

## v0.5.5 · Metas, archivo, infinito y taller

- 40 logros en ocho categorías con premios visuales en `src/game/data/achievements.ts`.
- Archivo de 60 relatos cortos (20 por mundo), todos con título y texto ES/EN; la chatarra especial y los jefes desbloquean entradas. Catálogo en `src/game/data/logs.ts`.
- Infinito: oleadas de 45 s; +7 % de vida por oleada; frecuencia, velocidad y daño hostil limitados; jefe cada cinco oleadas; reparación del 10 % y opción de reliquia cada tres. Las recompensas tienen topes.
- Nave: casco, alas, motor, cabina y cabezal, seis niveles. Las tablas de estadísticas viven en `src/game/data/ship-parts.ts`; trazados y anclajes en `src/render/ship/ship-parts.json`.
- Audio y opciones: música/ambiente procedural, idioma y preset de efectos guardados en la partida. La cobertura de contenido de sonido y localización sigue parcial, según `DECISIONS.md`.

## Contenido de base y progresión v0.5.0

- Clientes recurrentes: Doña Aurora, Capitán Bolt, Pip, Dra. Vega, Madame Nébula y El Mayorista. Sus encargos usan seis objetivos; hasta tres permanecen activos, dan créditos y elevan confianza hasta nivel 5.
- Visitantes: Mercader errante, Coleccionista, Mecánico viajero, Inspector y Chatarrero fantasma. La probabilidad por día lunar es reproducible, la estancia dura tres días y el mercader rota tres consumibles rebajados.
- Tuerca reacciona a compras, tasaciones, visitas, jefes y prestigio; los consejos tienen frecuencia configurable.
- Cinco clases de dron en automatización: recolector, artillero, imantador, reparador y escudo.
- Doce compras permanentes de prestigio y ocho eventos lunares con previsión de tres días.

## Chatarra y peligros actuales

| id               | Aparición    | Integridad |                   Daño de contacto | Recompensa                         |
| ---------------- | ------------ | ---------: | ---------------------------------: | ---------------------------------- |
| `fragment`       | Ambos mundos |          3 | 2 si flota libre; 0 al ser atraído | Valor base 1                       |
| `chunk`          | Ambos mundos |         10 |                                  6 | Se divide en 2–3 fragmentos        |
| `satellite`      | Ambos mundos |         40 |                                 10 | Se divide en 2–3 trozos            |
| `hostile_small`  | Mundo 2+     |         24 |                                 12 | 2–3 fragmentos de carbón, valor ×2 |
| `hostile_medium` | Mundo 2+     |         48 |                                 20 | 2–3 fragmentos de carbón, valor ×2 |
| `hostile_large`  | Mundo 2+     |         84 |                                 35 | 2–3 fragmentos de carbón, valor ×2 |

Los datos de aparición, velocidad, daño, pesos por mundo, tamaño de silueta y recompensa viven en `src/game/data/hazards.ts`; la vida, valor, radio y color se definen en `src/game/config.ts`. Para cambiar un hostil, modifica la fila de datos y añade cobertura RNG sembrada. Los pesos actuales suman 8 % en mundo 2, 14 % en mundo 3 y 20 % en mundo 4; hoy solo está desbloqueado el mundo 2.

## Recetas

- **Añadir chatarra:** definir vida, valor, radio, forma, color de `PALETTE` y tipo de pieza hija en `CONFIG.debris`; incorporar su peso a la tabla del mapa y probar fragmentación, colisión y render.
- **Añadir hostil:** añadir un id y datos a `HAZARDS`; registrar su forma y valores en la tabla de configuración. Debe tener trayectoria determinista a partir del RNG, aviso previo, límites de spawn, vida y recompensa.
- **Añadir una mejora:** agregar id, rama, requisitos, coste, máximo y efecto a `src/game/data/skills.ts`; derivar estadísticas en `deriveStats` y cubrir requisitos, coste y efecto con tests.
- **Añadir un mapa:** añadir multiplicadores, tabla de aparición, paleta, jefe y mecánica por parámetros. La ampliación a mapas 3–4 debe activar los pesos futuros de hostiles.
- **Añadir una reliquia:** agregar id estable, nombre, rareza, descripción, modificadores y hooks a `src/game/data/relics.ts`; aplicar los modificadores en `deriveStats` o en el sistema del hook, y añadir prueba de efecto/expiración.

El catálogo inicial de H1.5 contiene 25 reliquias. No se guardan como mejoras permanentes: `state.relics` se reinicia al comenzar un día lunar; `save.relicsSeen` conserva el registro de colección.

## Mundo 3 · Cinturón de Escarcha (v0.4.0)

| Id                 | Aparición          | Vida base | Valor base | Comportamiento                                 |
| ------------------ | ------------------ | --------: | ---------: | ---------------------------------------------- |
| `ice_fragment`     | Tabla helada       |         3 |          2 | Pieza pequeña recolectable.                    |
| `ice_chunk`        | Tabla helada       |        14 |         10 | Al romperse crea 3–4 fragmentos helados.       |
| `frozen_satellite` | Tabla helada       |        70 |         50 | Se divide en 2–3 trozos de hielo.              |
| `comet_core`       | Aparición rara     |        20 |         40 | Cruza rápido y puede soltar una reliquia.      |
| `ice_spike`        | Tabla helada       |        24 |          1 | Hostil con daño de contacto.                   |
| `explosive`        | Cebo de explosivos |        12 |         12 | Explosión encadenada con profundidad máxima 2. |

El mapa usa multiplicadores ×3,4 de vida y ×2,8 de valor, fricción 0,9965 y ráfagas periódicas parametrizadas. Primera victoria contra el Coloso de Escarcha desbloquea el siguiente destino (si lo hubiera), registra el plano del taller y genera una reliquia épica garantizada.

## Jefes con fases (v0.4.0)

Las tablas en `src/game/data/bosses.ts` determinan tiempos de órbita, número y velocidad de embestidas, invocaciones y patrón por fase. Se mantiene un aviso de al menos 0,9 s, bloqueo de objetivo en el último cuarto de segundo, evasión cercana y recuperación de 1,2 s. El pulso interrumpe el aviso una vez por embestida. Todas las fases conservan tres umbrales y cambian sus cantidades por mapa.
