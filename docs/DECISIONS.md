# Decisiones de implementación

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
