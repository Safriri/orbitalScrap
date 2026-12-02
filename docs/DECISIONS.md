# Decisiones de implementación

## v0.5.5 · Ola de contenido 14–22

- Se conserva la versión solicitada como `0.5.5` y se migra el guardado v6→v7. Los campos nuevos toman valores vacíos al migrar; los valores externos se limitan antes de entrar al juego.
- `ship-parts.json` es el arte vectorial fuente, se guarda dentro del código y se dibuja con `Path2D`; `preview-sheet.svg` queda en `docs/ideas/` como referencia, sin cargarse en runtime.
- El bonus de conjunto se activa desde T2 para conservar las estadísticas de una nave inicial T1 y no conceder un +10 % inesperado desde el primer minuto.
- El modo infinito guarda semilla y última frontera de oleada. No persiste entidades ni el estado exacto del generador, así que la reproducción exacta dentro de una oleada queda pendiente; créditos y núcleos sí tienen topes.
- La música v0.5.5 es un motivo procedural ligero por escena y un zumbido de base. No se implementó aún el motor de acordes, capas reactivas cuantizadas, ducking ni subtítulos del documento 17.
- Los preajustes FX y varias categorías son configurables. No hay todavía degradación automática por tiempo de fotograma ni vista previa de efectos.
- La selección de idioma cambia el idioma del documento, botones principales y el Archivo. Muchos textos dinámicos siguen en español; la traducción integral y la prueba de paridad se mantienen pendientes.
- El diseño responsive adapta cabecera, HUD, paneles y objetivos de interacción en CSS. La matriz de tamaños exige comprobación visual real y no se marca como aprobada por el build.

## v0.5.0 · Prestigio, encargos, visitantes, robot, drones y eventos lunares

- El guardado pasa de v5 a v6. Las partidas anteriores reciben valores vacíos por defecto; los datos v6 importados pasan por límites de rango, tipos y listas conocidas.
- La moneda permanente se llama núcleo de prestigio. La fórmula de recompensa usa créditos cobrados durante el ciclo y primeras derrotas de jefe; la repetición del reciclaje se bloquea por un id transaccional y por tasación pendiente.
- La tienda de prestigio empieza con 12 efectos directos sobre créditos iniciales, duración, capacidad/drones, reliquias, jefes, chatarra inicial, casco, daño, imán, recarga, tasación y probabilidad de visitantes. La rama offline no existe todavía, así que no se vende un bono offline.
- Las plantillas iniciales rotan de forma reproducible entre seis clientes y seis objetivos. Los textos están en español hasta entregar el catálogo bilingüe. Los encargos completados pagan de inmediato y la confianza se limita a cinco.
- Los visitantes usan una probabilidad determinista por día lunar y una sola plaza. El mercader ofrece tres consumibles; el coleccionista paga por una copia registrada, el mecánico rebaja las mejoras, el inspector sustituye el encargo menos avanzado y el fantasma regala una pegatina persistente.
- Tuerca guarda hasta veinte reacciones recientes y no da consejos más de una vez cada tres expediciones (seis con frecuencia baja). El ajuste «Silenciar pitidos» evita reacciones; no se generan pitidos hasta integrar el sistema de audio del compañero.
- Los eventos lunares se calculan con semilla del día y se regeneran igual al reintentar ese día. Luna Nueva y Luna Llena no coinciden; Luna de Sangre no se sortea con daño de colisión apagado; se limita a tres eventos. Luna Azul duplica intensidades antes de aplicar topes.
- Los drones seleccionados se guardan y solo se despliegan si la mejora correspondiente está comprada. El recolector asigna piezas, los drones no reciben daño, la reparación tiene tope de 60 por expedición y el escudo absorbe contactos hostiles.
- El árbol pasa a 82 nodos y activa los 11 nodos de automatización para que todas las clases de dron se puedan desbloquear. Cada clase usa una forma vectorial distinta.

## H1.7 · Centrado de la base en fullscreen (v0.3.7)

- La captura de 1920 × 1080 mostraba el panel de base de 1440 px pegado a la izquierda: `#base-screen` forzaba `place-items: stretch`, anulando el centrado del overlay compartido. Se mantiene el estiramiento vertical y se centra solo el eje horizontal con `justify-items: center`.
- A 1280 px o menos el panel sigue ocupando el ancho disponible entre sus márgenes; al superar el máximo de 1440 px, los márgenes laterales se reparten por igual.
- Se agrega una prueba de contrato CSS para que el panel no vuelva a quedar anclado a la izquierda. La aceptación visual se verifica en Chrome a fullscreen y se registra por separado.

## H1.6 · Arranque del release autocontenido (v0.3.6)

- La revisión de la página de itch.io encontró que el menú se dibujaba, pero ningún control respondía. La consola mostraba `Falta el elemento #app-version`.
- El HTML publicado sí contenía el elemento; la causa era el empaquetador: reemplazaba el módulo externo por un `<script>` clásico en el `<head>`, eliminando `type="module"` y ejecutándolo antes de que el parser alcanzase el `<body>`.
- El empaquetador conserva ahora `type="module"`, por lo que el módulo diferido accede al DOM ya construido. La smoke lee `release/index.html`, exige el tipo de script y el indicador de versión, y simula las dos expediciones sobre el mismo paquete.
- Esta corrección produce un ZIP nuevo. Itch.io no se actualiza automáticamente al hacer push a GitHub; hay que sustituir en la página el archivo por `release/orbital-scrap-itch.zip` de v0.3.6.

## H1.5 · Pulso, combos y reliquias (v0.3.5)

- Se añaden 11 nodos de Ola 2 para pulso, conducción eléctrica y botín dorado; el catálogo queda en 77 nodos. Los nodos nuevos están ocultos hasta desbloquear sus requisitos.
- La habilidad activa se dispara con clic izquierdo durante la expedición; Espacio es una alternativa configurable. Su radio se limita al 20 % del lado menor de la ventana para evitar que vacíe el campo en pantallas grandes. Las cargas se recargan por tiempo.
- La cadena de rayos consume un RNG sembrado, elige objetivos cercanos sin repetir y reduce el daño por salto. La tormenta y las piezas conductoras requieren las mejoras de Ola 2.
- El inventario admite tres reliquias. Al completarlo, la simulación se pausa y el jugador elige reemplazar o descartar; no hay temporizador de decisión para evitar perder una recompensa. Los efectos temporales terminan con la expedición.
- El guardado sube a v4 para conservar reliquias vistas y asignación del control alternativo; la migración conserva el progreso anterior y el sanitizador solo acepta ids conocidos.
- El dash de jefe usa aviso de 1,1 s, avance de 0,45 s a 520 px/s y enfriamiento de 6 s. El pulso puede interrumpirlo una vez, con pausa de 0,4 s. Son valores provisionales porque no se entregó una especificación de jefe.
- El umbral de jefe del primer mapa sube a 44 unidades para compensar la aportación de chatarra dorada. La prueba de balance automatizada verifica los objetivos de tiempo.
- Algunos efectos de reliquia usan ganchos compactos sobre sistemas existentes. El audio del pulso y los rayos usa eventos procedurales ya disponibles; no se añaden recursos ni dependencias.
- La inspección jugada en navegador real continúa pendiente por el permiso local. Smoke en jsdom no sustituye la revisión visual.

## H1.4 · Integridad y peligros (v0.3.4)

- El documento de tiers de nave (21) no venía en la entrega. Como base temporal se fija casco T1 en 100 de integridad; cada nivel de Blindaje reforzado añade 15 (máximo 250 con nivel 10). Aterrizaje suave suma 5 puntos porcentuales de resistencia por nivel, limitada globalmente al 60 %. Propulsores evasivos añade 0,05 s de invulnerabilidad y 8 % de resistencia al empuje por nivel (tope 80 %).
- El ajuste guardado `collisionDamage` admite `normal`, `reduced` (×0,5) y `off` (×0). Los valores por contacto, la invulnerabilidad de 0,8 s, empujes y retención de carga (60 %) están en `CONFIG.collision`. Se excluyen piezas recogidas y jefes; el dash de jefe espera al diseño 07.
- `reduceEffects` se guarda como preferencia v3. Se combina con `prefers-reduced-motion`: desactiva temblor, destello y parpadeo, y acorta la tasación. La opción del sistema no se escribe ni puede anularse desde el juego.
- No se especificó HP de los hostiles, así que se usa 24/48/84 para pequeño/mediano/grande. Velocidades y daños siguen la tabla 01. Los pesos de aparición se reparten por tamaño y suman 8/14/20 % en mundos 2/3/4; la versión tiene dos mundos y solo puede activar el 8 %. El mundo 2 multiplica daño de colisión por 1,25; el factor pertenece a los datos del mapa.
- Las trayectorias entrantes son rectas y no se orientan al piloto. `entryDelay` de 1 s mantiene el asteroide fuera del campo mientras aparece el indicador periférico; la generación rechaza trayectorias que se aproximen a la posición futura estimada de la nave en 1,2 s. La prueba usa RNG sembrado.
- La avería guarda el 60 % de la carga base y su valor tasado, con un redondeo en cada contador; el récord conserva el total bruto recogido. La ronda avanza y un jefe en curso se retira. No se pierde progreso permanente.
- Las partidas suben de esquema v2 a v3. `collisionDamage` inicia en `normal`; las estadísticas nuevas inician en cero. El id de ranura local existente se conserva. Antes de que un autoguardado reemplace un archivo local viejo, se copia literalmente a `orbital-scrap/save/migration-backup`. No se añade dependencia.
- Cable reforzado pasa de 3 a 4 créditos. La simulación con seis semillas sitúa la primera victoria entre 1049 y 1420 s (17:29–23:40), mantiene el primer satélite en el día 2 o 3 y valida que la integridad no es una barrera económica temprana.
- Los tres nodos defensivos son H1.4 activos: `hull_plating` (35/1,45/10), `soft_landing` (70/1,50/12) y `evasive_thrusters` (120/1,55/10). Se conectan bajo Agilidad para evitar solapamientos en el grafo radial.

La inspección visual real está pendiente por el permiso local guardado del navegador. Smoke y tests no certifican la barra de vida ni los indicadores de borde a distintos tamaños.

## H1.3 · Estabilidad y ajustes (v0.3.3)

- El alcance base pasa a 150 px; Línea larga suma 16 px por nivel y Cable telescópico 22 px. El tope teórico queda en 800 px. El imán de recogida conserva su radio. Se adelantó `deep_salvage` justo después de Imán de rescate: coste 60, crecimiento 1,42, máximo 15 y expectativa de 0,1 piezas hijas adicionales por nivel. La tirada fraccionaria usa el RNG de la simulación y todas las fuentes adicionales comparten tope 4.
- La densidad de aparición por megapíxel se ajustó a 18 y la ráfaga inicial a 1,0 para que un piloto automatizado alcance al menos seis recogidas en la primera expedición con el alcance acortado. El primer nivel de Cable reforzado cuesta 3; la simulación de seis recorridos valida tiempos de jefe entre 1131 y 1304 segundos.
- La versión se muestra abajo a la izquierda y el área inferior derecha queda reservada para la interfaz de itch.io. El indicador de cambios pendientes vive junto al día lunar en la base.
- Se instala `jsdom` 29.1.1 solo como dependencia de desarrollo para simular el DOM de `dist/` y comprobar regresiones de la interfaz y la continuidad de dos expediciones. El paquete tiene unos 7,0 MB desempaquetados, sin entrar en el build del juego. Alternativa sin dependencia: abrir y jugar manualmente en navegador, pero eso no permite ejecutar el smoke de forma repetible. El autor autorizó la instalación el 29-11-2026.
- La comprobación visual en un navegador real sigue siendo una puerta separada del smoke automatizado; un smoke en jsdom no certifica maquetación visual.

## H1.2 · Base compacta (v0.3.2)

- La base reserva el espacio superior que ocupa la barra del juego y usa una rejilla CSS con filas fijas para cabecera, pestañas y pie. El contenido central toma el espacio restante; la estructura no se desplaza.
- En pantallas de 900 px o más, el lienzo del árbol comparte la fila con el detalle lateral de compra. En pantallas menores, el detalle queda en una hoja inferior fija; su texto puede desplazarse y los botones permanecen pegados abajo.
- Los chips de estado permanecen en una sola línea, muestran cifras compactas con la API `core/bignum` existente y conservan el texto completo en `title` y `aria-label`.
- `fitView` es una función pura. Ajusta el grafo por su contenido al abrir la pestaña, al cambiar el tamaño y al revelarse nodos; la interacción manual conserva la vista hasta que aparece contenido nuevo o se pulsa Centrar.
- No se añade Playwright: el documento propone esa dependencia como prueba opcional sujeta a aprobación. Se conservan pruebas unitarias y una lista de comprobación manual; la revisión visual está pendiente si no hay acceso autorizado al navegador local.

## Hito 0–5 — Versión 0.1

- Canvas con resolución lógica igual al tamaño visible y escalado por `devicePixelRatio` (máximo 2) para mantener nitidez.
- Nebulosas, estrellas y planeta con parallax ambiental; escombros cruzan el área y desaparecen fuera del borde, y el spawner repone densidad.
- El gancho busca el objeto más cercano dentro del alcance; sin objetivo permanece cargado. Usa impacto principal y daño radial al 50 % inicial.
- Un fragmento recoge al ser golpeado; las piezas pequeñas sueltas son atraídas por el imán. Lo que no llega a la nave antes del fin de ronda se pierde.
- La base y el árbol de mejoras usan HTML/CSS; la expedición y la ruleta se presentan con Canvas/UI superpuesta.
- El resultado de ruleta se decide al comenzar la animación; puede omitirse con movimiento reducido, y en la base hay un botón para resolverlo sin esperar.
- La primera expedición comienza desde la base. Tras una ronda, hay que resolver el gachapón antes de salir de nuevo.
- El progreso de boss se conserva entre rondas; al alcanzar el umbral, la siguiente expedición es el combate. La derrota no reduce la barra.
- La nave conserva ranuras vacías y el gancho es una única arma implícita de la ronda. El futuro sistema de armas puede introducir una interfaz común sin tocar la fragmentación.
- La economía usa `number` tras `src/core/bignum.ts`; el guardado es local, versionado y con respaldo ante JSON dañado.
- Los controles se limitan a escritorio con ratón. El volumen, temblor, importación/exportación y reinicio se guardan localmente.
- No se cargan recursos externos; se usan fuentes del sistema y síntesis con Web Audio tras interacción.

- La moneda se presenta como «créditos orbitales». El saldo sigue usando el campo `coins` para conservar las partidas guardadas.

## Propuestas

- Añadir ranuras de torreta y una pestaña de Taller en una versión posterior; no se implementan en 0.1.

## H0 de la v0.2

Se conserva la v0.1 como referencia de comportamiento. El formato se revisa en su propio commit. La simulación automatizada cubre recogida, fin de ronda y reintento de jefe. La prueba en navegador queda registrada por separado porque también comprueba controles, dibujo y cobro desde la interfaz.

## H1 de Tasación lunar

- La base muestra la fase y el número del día que va a comenzar. La tasación identifica el día de la carga. El nombre y el multiplicador del mercado se revelan al terminar la animación.
- Cable reforzado empieza en 5 créditos y Bobina rápida en 10. Las pruebas de expedición y los resultados figuran en [BALANCE.md](BALANCE.md). Se conserva el umbral de señal de las partidas existentes.
- El archivo del autor se conserva íntegro en [SKILL_TREE.md](SKILL_TREE.md). Las filas describen 10 nodos existentes, 14 marcados «Ola 1» y 19 «Ola 2». El resumen anuncia 16 y 17. Para H5 habrá que acordar qué dos nodos se adelantan con su sistema si se mantiene el objetivo de 26.
- Un permiso guardado del navegador local impide la prueba jugada de H1. La comprobación manual se describe en [STATUS.md](STATUS.md).

## H1.1 · Partidas portátiles y vuelo

El arranque ofrece Nueva partida y Cargar partida. El archivo JSON v2 contiene los niveles, el saldo, los récords y la carga pendiente de tasación. Recordar la partida en el navegador es opcional. Las escrituras al archivo elegido se ordenan para que una escritura lenta no sobrescriba una compra posterior. Al responder al aviso de partida v1 se conserva el original y se crea otra copia bajo la clave de respaldo.

La velocidad inicial es 240 px/s, la ganancia 3,2 y la aceleración 900 px/s². Propulsores añade 34 px/s por nivel. El HUD deja pasar los eventos de puntero y la última posición válida sigue siendo el objetivo al abandonar la ventana.

La primera prueba del mundo inicial usó 30 unidades por expedición. Tras medir seis recorridos se fijó el umbral en 37. El segundo mundo comienza en 60. El eclipse añade 10 s, más 4 s por nivel de Cebo, una sola vez por expedición. El primer nivel de Cable reforzado cuesta un crédito para que baste la primera pieza recuperada. La curva posterior usa el factor 1,67. La muestra y los tiempos figuran en BALANCE.md.

## H1.8 · Arrastre del árbol (v0.3.8)

El lienzo del árbol desactiva la selección de texto mediante `user-select: none`; la selección accidental de números de nivel interrumpía el gesto de arrastre en navegadores de escritorio. Se conserva la interacción de botones y la prueba smoke asegura que la regla llega al HTML autocontenido.

## H1.9 · Zoom persistente del árbol (v0.3.9)

El autoencuadre se aplica al primer render del árbol y cuando solo queda visible el nodo inicial. Revelar nodos tras una compra ya no desplaza ni cambia el zoom de la cámara; los controles de zoom manual cuentan como interacción del jugador. Esto evita que el árbol salte atrás a una escala más pequeña durante la progresión.## v0.4.0 · Expediciones preparadas y Cinturón de Escarcha

- La base abre una pantalla de preparación con once consumibles de campaña, hasta dos equipados, almacén hasta nueve unidades y precios que escalan con la media de las últimas cinco cargas.
- Los consumibles se descuentan al despegar; sus efectos de duración limitada y de spawn se ejecutan en la expedición. La partida v4 migra a v5 conservando niveles, mundos, tasaciones y reliquias.
- Se incorpora el tercer mundo, Cinturón de Escarcha: piezas de hielo que se fragmentan, núcleos cometarios, pinchos hostiles, inercia configurable y ráfagas que desvían los restos.
- Los jefes tienen órbita, avisos y embestidas, recuperación e invocaciones con fases definidas por datos. El primer triunfo desbloquea un plano del taller y una reliquia épica garantizada.
- Verificado en Chrome el flujo menú → base → preparación → expedición → tasación → selector de mundos; la revisión de mundo 3 y combate final queda pendiente de desbloquear manualmente.

## Decisiones de implementación

Los precios de catálogo son porcentajes del coste base (100 equivale al coste base, el resto escala proporcionalmente); el coste base es el 20 % de la media de las cinco cargas recientes, con suelo de 20 créditos. Solo se puede equipar una unidad de cada clase y el equipo se vacía al iniciar la ronda. La avería también cuenta como una carga en el promedio. El esquema de guardado sube de v4 a v5; los campos nuevos se inicializan vacíos al migrar partidas existentes.

El coste inicial del jefe del Cementerio baja de 44 a 42 unidades. Los patrones nuevos de órbita y fase alargaban algunos combates de la estrategia automatizada; esta reducción conserva el objetivo de 15–25 minutos y deja margen para los nuevos avisos y recuperación. En los jefes, el daño no crítico se reduce por datos (×0,75 en el núcleo del Chatarrero y ×0,65 con el escudo zonal de la Reina Óxido); los críticos atraviesan la mitigación.

## v0.4.1 · Balance de campaña

La primera medición de tres mundos encontró un bloqueo: el umbral 120 del Cinturón de Escarcha excedía la carga máxima de una expedición observada (30,8), y la carga se reinicia entre expediciones. Se fija el umbral en 15 para que el eclipse se active durante las partidas medidas y se reduce la vida base del jefe de 1100 a 200 (680 con el multiplicador del mundo). Cuatro recorridos con dos semillas y dos órdenes de compra completan la campaña en 1:21:27–2:02:11, promedio 1:41:59. Es telemetría de bots de balance, no una garantía de tiempo humano; ver [BALANCE.md](BALANCE.md).
