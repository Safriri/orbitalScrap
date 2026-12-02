# Auditoría H0 de Orbital Scrap

## v0.5.5 · Ola de contenido 14–22 — automatizado; verificación visual pendiente

Se copiaron los documentos 14–22 a `docs/ideas/` y los assets fuente a `src/render/ship/ship-parts.json` y `docs/ideas/preview-sheet.svg`. El guardado migra v6→v7 con sanitización de preferencias, logros, archivo, modo infinito y piezas. Se añadieron 40 logros, 60 relatos bilingües con desbloqueo por chatarra especial/jefes, modo infinito con récord por mundo y recompensas limitadas, música procedural por escena con sliders separados, preajustes FX y controles por categoría, selector ES/EN para controles principales, estilos adaptables y Taller de piezas/tier con estadísticas y render vectorial.

La automatización valida fórmula de oleadas/topes, catálogo y desbloqueo de logros, paridad/longitud de los 60 registros, datos de las cinco piezas y seis tiers, bonus de conjunto, migración (incluida la persistencia de cosméticos/equipo) y el contrato de la interfaz. `npm run release` pasó ESLint, 169 pruebas en 30 archivos, build y smoke del HTML autocontenido (20 comprobaciones, dos expediciones y cero errores de consola).

Limitaciones abiertas: el cambio a inglés no cubre todos los textos dinámicos; el motor musical no tiene todavía acordes/capas reactivas completas; no hay degradación FX automática por tiempo de fotograma; el modo infinito reanuda desde la última frontera de oleada pero no restaura entidades ni RNG a mitad de oleada; faltan modificadores del infinito; los loadouts existen pero su uso visual requiere revisión; la vista previa/cosméticos son la primera versión del renderer; no se ha medido el balance alto del infinito ni el rendimiento de todas las combinaciones de nave. La comprobación de Chrome en tamaños 1920×1080 a 480×800 queda pendiente por la denegación de la política local del navegador al localhost. No se considera verificado visualmente.

Pasos manuales pendientes: (1) abre `release/index.html`, cambia Español/English y revisa menú, opciones, base, encargos y Archivo; (2) recorre las siete resoluciones del doc 20 y verifica controles y scroll; (3) desbloquea el modo infinito, alcanza varias oleadas, pausa, cierra y retoma; (4) compra/equipa tiers y skins, guarda/carga los tres loadouts y recicla la estación; (5) prueba música y cada ajuste FX; (6) revisa la nave en daltonismo y rendimiento.

## v0.5.0 · Prestigio, vida de base y drones — automatizado; falta recorrido visual manual

## v0.5.0 · Prestigio, vida de base y drones — automatizado; falta recorrido visual manual

Implementados en orden los sistemas solicitados en los documentos 08–12, con los eventos del documento 13 como base: reciclaje de estación con núcleos y 12 mejoras permanentes; contratos de tres clientes activos con confianza y progreso por resultados de expedición; visitantes con llegada sembrada, estancia y ofertas; seis etapas visuales vectoriales, Tuerca con reacciones/consejos configurables; cinco clases de drones con límites de flota, recolección, ataque, imán, reparación limitada y escudo; previsión de tres días lunares con eventos deterministas. El guardado migra v5 → v6 y sanea los campos nuevos.

Pruebas nuevas para cálculo/idempotencia de prestigio, eventos lunares, visitantes/etapas/contratos/robot, capacidad/curación/escudos de drones y estadísticas. El juego incluye 160 pruebas en 26 archivos; `npm run release` pasó lint, tests, build y smoke de dos expediciones, pestañas de encargos/Almanaque/flota y ausencia de errores en consola. Los textos están en español; no se entregó el catálogo bilingüe del doc 19. Los visitantes tienen ofertas de mercader, pago del coleccionista, descuento del mecánico, encargo del inspector y cosmético del fantasma. La tienda de prestigio tiene 12 mejoras; los hitos 1/3/6/10 aparecen en el panel, sin escenas narrativas dedicadas.

La política del navegador denegó acceso a `http://127.0.0.1:5173`, así que la revisión visual jugada en Chrome y el test de rendimiento de seis drones quedan pendientes. La simulación actual registra 21:45 promedio hasta el primer jefe y 1:28:19 para completar los tres mundos; ver [BALANCE.md](BALANCE.md) para rango y límites de la muestra. Estas cifras no incluyen el tiempo de decisión humana ni el ciclo de prestigio.

## v0.4.1 · Balance de campaña — automatizado, pendiente de jugar manualmente

La fase incisiva halló que el jefe del Cinturón de Escarcha no era alcanzable con el umbral de 120: la carga máxima observada fue 30,8 unidades y se perdía al terminar la expedición. Se ajustó el umbral a 15 y la vida base de 1100 a 200 (680 efectivos con el multiplicador ×3,4). Se añadió `campaign-sim.test.ts`, que ejecuta cuatro campañas completas con dos semillas y dos prioridades de compra; todas vencen a los tres jefes.

Promedio simulado: 1 h 41 min 59 s; rango: 1 h 21 min 27 s–2 h 2 min 11 s. El reloj suma expediciones activas a 60 pasos por segundo y excluye menús, pausas y tiempo de decisión humana. No equivale a una medición de jugadores. La variación de 41 minutos entre órdenes de compra indica que aún conviene observar telemetría real antes de nuevos cambios de balance.

`npm run release` pasó: ESLint, **135 pruebas en 22 archivos**, TypeScript/Vite, empaquetado Node y smoke de dos expediciones sin errores. En el navegador local verifiqué menú → partida → preparación → expedición → atardecer → tasación y saldo, además del selector con nombres de mundos bloqueados ocultos. El jefe final se venció en los cuatro recorridos simulados. La revisión manual de su combate todavía queda pendiente.

## H1.9 · Zoom persistente del árbol (v0.3.9) — verificado

El autoencuadre deja de ejecutarse al revelarse nodos por una compra; solo encuadra en el primer render. Zoom con rueda y botones se conserva al redibujar. `tree-layout.test.ts` valida el ajuste inicial y que compras posteriores no reajusten la vista. `npm run release` pasó ESLint, **130 pruebas en 20 archivos**, build, smoke y empaquetado Node. En Chrome, con una partida limpia, reuní créditos, ajusté el zoom, compré Cable reforzado y comprobé que el nodo conservó el mismo tamaño y posición mientras aparecían cuatro mejoras nuevas. El ZIP contiene el HTML autocontenido v0.3.9.

## H1.8 · Arrastre del árbol (v0.3.8) — verificado

El lienzo del árbol desactiva la selección de texto, incluida la regla prefijada para WebKit. La smoke verifica el CSS en el HTML autocontenido. `npm run release` pasó ESLint, **127 pruebas en 20 archivos**, build, smoke y empaquetado Node. Abrí el HTML publicado en Chrome, inicié una partida y arrastré el lienzo cruzando la etiqueta Cable reforzado: el árbol se desplazó sin resaltar el texto y el nodo mantuvo su interacción. El ZIP contiene el HTML autocontenido v0.3.8.

## H1.7 · Centrado de fullscreen (v0.3.7) — verificado

La captura del autor mostraba el panel máximo de 1440 px pegado al borde izquierdo, con el espacio sobrante entero a la derecha. `#base-screen` anulaba el centrado heredado con `place-items: stretch`. Se conserva el estiramiento vertical y se centra el panel horizontalmente. El smoke comprueba también que el CSS de centrado llega al HTML autocontenido.

`npm run release` pasó ESLint, **127 pruebas en 20 archivos**, build, smoke y empaquetado Node. El smoke recorrió dos expediciones, tasó la carga y no registró errores. Abrí `release/index.html` en Chrome, inicié una partida y revisé la base en pantalla completa: el panel de 1440 px queda centrado con márgenes simétricos. El ZIP contiene el HTML autocontenido actualizado a v0.3.7. Queda reemplazarlo en itch.io para publicar allí el arreglo.

## H1.6 · Hotfix de empaquetado (v0.3.6) — corregido, pendiente de subir a itch.io

Reproduje que el menú de itch.io no respondía. La consola identificó `Falta el elemento #app-version`; comprobé que el HTML publicado sí incluye el nodo, pero el empaquetador había convertido el script de módulo en un script clásico síncrono dentro de `<head>`. Al ejecutarse antes de parsear el body, el arranque abortaba antes de asociar los botones. El empaquetador conserva `type="module"` y valida el nodo en el release. Probé `release/index.html` en Chrome: «Nueva partida» abrió la base y «Tasación» cambió de pestaña correctamente.

`npm run release` pasó ESLint, **127 pruebas en 20 archivos**, TypeScript/Vite build y smoke del HTML autocontenido: inició la base, avanzó y terminó dos expediciones, tasó la carga y no registró errores. La página pública todavía sirve el build 0.3.5; queda pendiente reemplazar allí el ZIP y confirmar los controles después de la actualización. El archivo nuevo debe subirse manualmente a itch.io.

## H1.5 · Pulso, combos y reliquias (v0.3.5) — pendiente de verificación visual

Implementados Pulso de energía, cadenas de rayos con combos/tormenta y un catálogo de 24 reliquias doradas. El inventario tiene tres espacios y permite reemplazar o descartar con la simulación pausada. Se añadieron 11 nodos de Ola 2 (77 nodos en total), el dash telegrafiado del jefe, dibujos y avisos accesibles, migración de guardado v3 → v4, datos y pruebas. La versión del paquete es 0.3.5.

Verificación automatizada: `npm run release` pasó ESLint, **127 pruebas en 20 archivos**, build, smoke de dos expediciones y empaquetado Node. La simulación de seis recorridos valida que todas las partidas vencen al jefe y que el promedio queda entre 15 y 25 minutos; la variación individual permitida es 12–30 minutos por las cotizaciones doradas. El ZIP contiene un único `index.html` en la raíz, idéntico a `release/index.html` y con versión 0.3.5.

La revisión visual jugada sigue pendiente por el permiso local del navegador. Pasos sugeridos: recorrer menú/base, disparar el pulso con clic y Espacio, comprobar cadenas y combo, recoger reliquias, llenar los tres espacios y elegir reemplazar/descartar, verificar el dash y cancelarlo con pulso; repetir con movimiento reducido y en 1280 × 720 y 1024 × 600.

## H1.3 · Estabilidad y ajustes (v0.3.3) — pendiente de verificación visual

Corregido el contrato de `credits-chip` entre el HTML y `main.ts`, el bucle de render ahora registra errores, muestra un aviso con opción de guardar y conserva el siguiente fotograma. La base reserva la esquina inferior derecha, muestra la versión abajo a la izquierda y coloca “Sin guardar” en la cabecera. Se redujo el alcance inicial del gancho, se ajustó la densidad para conservar la primera expedición y se incorporó Desguace profundo al árbol.

Verificación automatizada: `npm run release` pasa ESLint, **98 pruebas en 15 archivos**, build y smoke en jsdom. El smoke comprobó que se dibuja el árbol, avanzan dos expediciones, la tasación termina y no se producen errores. El ZIP contiene únicamente `index.html` en la raíz, idéntico a `release/index.html`. El smoke no verifica el diseño visual en un navegador real.

Pendiente: inspección manual a 1280 × 720, 1920 × 1080, 1366 × 768 y 1024 × 600 en Árbol, Tasación y Mundos. El acceso al navegador local mantiene un permiso denegado; por eso H1.3 no se cierra. Pasos: abrir `release/index.html`, iniciar partida, probar las tres pestañas, iniciar y completar una expedición con tasación y entrar en una segunda; comprobar que no hay solapamientos, que la esquina inferior derecha queda libre y que el error ofrece guardar la partida.

## H1.4 · Integridad y peligros (v0.3.4) — pendiente de verificación visual

La nave empieza con 100 de integridad, se repara al volver a base y muestra una barra accesible durante la ronda. Los choques pacíficos causan daño; desde el segundo mundo aparecen hostiles con entrada recta telegráfica, silueta puntiaguda y recompensa de carbón ×2. Al llegar a cero la expedición termina como Avería, cuenta el día lunar y conserva el 60 % de carga. Opciones añade daño normal/reducido/desactivado y reducción de movimiento/efectos. Se añadieron tres mejoras defensivas y la migración v2 → v3 con copia previa del guardado local.

La simulación económica con coste inicial de Cable reforzado en 4 derrota al primer jefe en 17:29–23:40; el primer satélite cae en día 2–3. `npm run release` pasó ESLint, **116 pruebas en 17 archivos**, build, smoke de dos expediciones y empaquetado Node. La comprobación en jsdom no certifica la legibilidad de la barra ni de los avisos periféricos. Verifiqué que el ZIP contiene un único `index.html` en la raíz, idéntico a `release/index.html` y con versión v0.3.4.

Pendiente de jugar en navegador real: 1280 × 720, 1920 × 1080, 1366 × 768 y 1024 × 600. Revisar la barra, daño con cada ajuste, invulnerabilidad, entrada telegrafiada en mundo 2, destrucción/recompensa hostil, avería con jefe en pantalla y reparación completa en base. Probar «Reducir movimiento y efectos» y la preferencia `prefers-reduced-motion`. El permiso local de navegador sigue denegado, así que no se cierra H1.4.

## H1.2 · Base compacta (v0.3.2)

Implementado el rediseño de la base: rejilla que reserva la barra superior, cabecera con tres chips de una línea, pestañas fijas y área central adaptable. El árbol coloca controles flotantes dentro del lienzo, usa `fitView` para centrar y ampliar el contenido, oculta etiquetas a zoom bajo y muestra una ayuda al inicio. El panel de detalle se mantiene visible con requisitos, motivo de bloqueo, Comprar y Comprar máx.; en ventanas estrechas baja a una hoja fija. Tasación y Mundos usan la misma zona central. No se añadieron dependencias.

Verificación automática: `npm run lint`, `npm test` (13 archivos, 86 pruebas), `npm run build` y `npm run release` pasan. Se comprobó que `release/orbital-scrap-itch.zip` contiene un solo archivo `index.html`, idéntico a `release/index.html`; también se verificó que los IDs del documento no se repiten.

La revisión manual de 1280 × 720, 1920 × 1080, 1366 × 768, 1024 × 600 y 800 × 600, en las pestañas Árbol, Tasación y Mundos y con texto al 100 %/130 %, está pendiente: el navegador local mantiene denegado el permiso guardado para abrir la vista de juego. No se declara el criterio visual completado. En este entorno no se instala Playwright porque el propio documento condiciona esa dependencia a aprobación.

## H1.1 · Entrega 0.3.1

Se implementaron las nueve peticiones del hotfix. Pasaron 82 pruebas, TypeScript, Vite y ESLint. El ZIP contiene en su raíz el mismo HTML autocontenido de la entrega. Las pruebas automáticas cubren migración v1, validación del archivo, escritura en serie, código portable, catálogo de 62 nodos, efectos de las 37 habilidades activas, vuelo, puntero, densidad por resolución, primera y segunda victoria y retirada del jefe. El diseño radial es determinista y tiene espacio suficiente para los 62 nodos. Se simularon seis partidas completas del primer mundo.

La aceptación jugada y la apertura por doble clic quedan pendientes. La herramienta de navegador denegó el acceso al origen local por un permiso guardado. Para verificarlas:

1. Abrir el HTML de la carpeta de entrega, iniciar Nueva partida, recoger una pieza, tasarla y comprar Cable reforzado. Comprobar las cuatro rutas nuevas y el movimiento por el grafo.
2. Entrar en otra expedición, pasar el puntero por el reloj y el botín y observar el seguimiento continuo, la mira y el alcance. Alternar Mostrar alcance en Opciones.
3. Guardar en archivo, cerrar, abrir una partida nueva y cargar el archivo. Comparar día, saldo y árbol. Comprobar el resumen, el código de partida, deshacer importación y el aviso de cambios pendientes.
4. Alcanzar el umbral de un mundo en una sola expedición. Verificar la entrada por el lateral, el aviso Eclipse, los segundos extra y la retirada o recompensa.

## v0.3 · H1 implementado, pendiente de prueba jugada

Pasaron la compilación, ESLint y las 42 pruebas de H1. Las 15 pruebas añadidas cubren los efectos del primer nivel de las diez mejoras, las referencias y costes del catálogo, las cotizaciones con semilla y las fases del jefe hasta el desbloqueo del segundo mundo. La tasación de 10 unidades a valor 1,18 y cotización ×2 paga 23 créditos.

Tres partidas simuladas con las reglas reales sitúan la derrota del primer jefe entre 16 min 30 s y 24 min 58 s. Se regeneró la distribución y se verificó que el ZIP contiene únicamente el mismo HTML autocontenido que la carpeta de entrega. El título es Orbital Scrap y se eliminaron los nombres anteriores del mercado.

### Comprobación en el navegador

1. Abrir `release/index.html` con doble clic. Comprobar que figura v0.3.0 en el menú, en Opciones y en la base.
2. Elegir Jugar y Preparar expedición. Comprobar el día en la cabecera, recoger al menos una unidad y esperar al atardecer.
3. En Tasación, anotar el día, las unidades y la estimación. Pulsar Tasar la carga y después Saltar animación. Comprobar que el recibo coincide con el aumento del saldo y que se puede salir a la siguiente expedición.
4. Comprobar el avance de día y la fase lunar. En una partida con jefe disponible, la expedición debe indicar Eclipse.

El acceso de la herramienta de navegador al origen local fue rechazado por un permiso guardado. Está pendiente registrar una prueba humana o una prueba jugada con acceso autorizado. La persistencia de cargas al recargar pertenece a H2. La revisión de Claude sigue abierta hasta completar esas correcciones.

**28 de noviembre de 2026.** Versión evaluada: 0.1.0, commit inicial de la auditoría `2d1be1f`. H0 está abierto hasta completar la comprobación jugada.

| Área del brief              | Estado                                   | Evidencia                                                                                                                                                                                                                                 |
| --------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daño y compras              | Verificado con Vitest                    | Daño principal y crítico, proporción de área, precios crecientes, compra máxima y suelo de recarga.                                                                                                                                       |
| Expedición y progreso       | Verificado en simulación                 | Un fragmento llega a la nave, suma una unidad al sector y la ronda termina una vez. Al perder contra el jefe, la siguiente ronda permite reintentarlo con toda la vida.                                                                   |
| Base y ruleta               | Parcial                                  | Hay selección ponderada y conversión a monedas. Falta saltar la animación con un botón. La mejora de valor se aplica en recogida y cobro.                                                                                                 |
| Persistencia                | Parcial                                  | Hay pruebas de partida nueva y copia de JSON corrupto. La carga sin cobrar no está en el guardado. La importación admite campos de progreso sin validar rangos o índices y el acceso a almacenamiento bloqueado puede fallar al arrancar. |
| Contenido                   | Implementado, pendiente de prueba visual | Dos sectores, tres tamaños de chatarra, fragmentación, dos jefes con umbrales compartidos y diez mejoras planas. Faltan las dependencias del árbol y la pantalla de victoria.                                                             |
| Control y presentación      | Parcial                                  | La selección de objetivo prioriza la distancia a la nave. El brief pide prioridad al cursor dentro del alcance. La clase de ocultación solo tiene regla para las superposiciones, aunque se aplica también a la barra del jefe.           |
| Arquitectura y distribución | Pendiente                                | La simulación invoca audio. El punto de entrada reúne HUD, taller y dibujo. El build genera HTML, JS y CSS separados. No existe la hoja de ruta previa mencionada en la guía adjunta.                                                     |

### Verificación

ESLint y build de producción pasan. Vitest pasa 11 casos en 5 archivos. Los dos casos añadidos para H0 avanzan la simulación con pasos de 1/60 s, audio silenciado y fuente de azar controlada. El formato se aplicó en el commit separado `a179c0b`.

### Prueba jugada pendiente

Vite arrancó. Un permiso guardado del navegador bloqueó el acceso a la vista previa. Quedan sin verificar el seguimiento del puntero en pantalla, la legibilidad del gancho y el cobro desde la UI. Para cerrar H0, iniciar una expedición, recoger al menos un fragmento, girar el gachapón en la base y empezar otra ronda. Registrar navegador, chatarra, monedas antes y después y cualquier fallo visible.

La revisión de economía y recuperación de carga está abierta en [chat.md](../chat.md). La siguiente intervención técnica prevista es H1, después de cerrar esta prueba.

## Entrega 0.2.1

El menú principal, la cabecera de expedición, las pestañas y el árbol con requisitos corresponden a las tres correcciones de interfaz solicitadas. Pasan el build, ESLint y 14 pruebas. Se verificaron las referencias entre controles y paneles y el contenido del ZIP. La revisión visual interactiva sigue pendiente por el permiso del navegador local.

### Ajustes posteriores de la base

El árbol anticipa una mejora por rama y oculta los nodos más lejanos. La pestaña Mundos muestra los dos destinos, el requisito del segundo y la selección actual. El saldo se presenta en créditos orbitales. Pasan la compilación, ESLint y 18 pruebas. El HTML del ZIP coincide con el descargable y se comprobaron las asociaciones entre las tres pestañas y sus paneles. La revisión visual de estos ajustes sigue pendiente.

## v0.4.0

La preparación de campaña incorpora 11 consumibles, dos ranuras y una economía vinculada a las cargas recientes. El tercer destino, Cinturón de Escarcha, trae chatarra helada, ráfagas y nuevos movimientos de jefe. Las partidas v4 migran a v5 sin perder el progreso. La opción de inercia del hielo se guarda por partida.

Para jugar: ejecutar `npm run dev`, crear partida, abrir Preparar expedición y salir sin consumibles o equipar un objeto del almacén. Terminar una ronda, tasar y volver a la preparación. Comprar consumibles requiere saldo de créditos. Desbloquear los mundos requiere derrotar al jefe del mapa anterior.

### Validación

La suite automatizada comprueba la migración, consumo al despegar, fragmentación y catálogo de fases. Chrome verificó el flujo de una expedición y la tasación; la revisión manual del tercer mundo y sus patrones sigue pendiente de una partida que lo haya desbloqueado.
