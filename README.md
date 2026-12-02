# Orbital Scrap

> Proyecto GitHub: `orbitalScrap`.

Videojuego incremental espacial para escritorio. Pilota con el ratón, deja que el gancho automático desmonte satélites y lleva cada pieza a la base para mejorar la nave.

## Versión 0.5.5

Incluye logros y cosméticos, un Archivo narrativo con textos ES/EN, modo infinito de oleadas, ajustes de música/ambiente/efectos, etiquetas principales en inglés, interfaz adaptable y Taller para comprar/equipar cinco piezas de nave en seis tiers. Consulta el [estado de las pruebas](docs/STATUS.md): la automatización queda separada de la comprobación visual en navegador real.

El guardado v6 migra automáticamente a v7. La reanudación del modo infinito recupera la última frontera de oleada; no restaura el estado exacto a mitad de oleada.

## Jugar

Abre [release/index.html](release/index.html) en tu navegador después de descargar el proyecto, o extrae [el ZIP](release/orbital-scrap-itch.zip) y abre el HTML. En el menú elige **Nueva partida** o **Cargar partida…** y pulsa **Preparar expedición** en la cabecera de la base. Cada expedición dura un día lunar. Al atardecer, abre **Tasación** y pulsa **Tasar la carga** para ver la cotización y cobrar. En la pestaña del árbol, selecciona un nodo para ver su requisito y su precio.

El tasador paga en **créditos orbitales**. Empieza por Cable reforzado. Al comprarlo se revelan cuatro rutas. Las habilidades con rombo pueden necesitar dos compras distintas. Arrastra el árbol, usa la rueda para ampliar y pulsa **Centrar** para volver al núcleo. En **Mundos** puedes elegir el destino de la próxima expedición y consultar cómo desbloquear el siguiente.

La base se adapta al alto de la ventana. El detalle y los botones de compra permanecen visibles; en pantallas estrechas, el detalle pasa a una hoja inferior. En el árbol, pulsa **0** o **Centrar** para ajustar la vista a las habilidades reveladas.

La versión 0.3.9 mantiene el zoom del árbol al comprar mejoras. La versión 0.3.8 evita que el texto de los niveles se seleccione al arrastrarlo. La versión 0.3.7 centra la base en fullscreen y en pantallas anchas. La versión 0.3.6 corrigió el orden de carga del juego autocontenido para que los botones respondan también dentro del visor de itch.io; la smoke comprueba el artefacto empaquetado. La versión 0.3.5 añadió un pulso manual, cadenas de rayos, chatarra dorada y reliquias temporales. El jefe avisa de sus embestidas y el pulso puede interrumpir el aviso.

## Guardar y cargar

Usa **Guardar partida** en la base o en Opciones. Si el navegador permite elegir un archivo, el juego seguirá escribiendo ahí durante la sesión. En los demás navegadores se descarga un JSON. También puedes copiar o pegar un código de partida, revisar su resumen y deshacer una importación.

El arranque es limpio. Activa **Recordar mi partida en este navegador** en Opciones si quieres que aparezca **Continuar** al volver. Si hay una partida anterior, el menú permite exportarla, cargarla o descartarla con copia de seguridad.

## Desarrollo en local

```bash
npm install
npm run dev
```

Mueve el ratón dentro de la ventana para guiar la nave. Desbloquea Pulso de energía en el árbol y usa clic izquierdo; también puedes activar Espacio en Opciones. Al terminar, tasa la carga, compra mejoras y prepara otra expedición. El jefe entra durante la expedición al alcanzar el umbral que indica la cabecera de la base.

## Controles y opciones

- Ratón: pilotar la nave durante una ronda.
- Clic izquierdo: activar el pulso (después de desbloquearlo). Espacio: alternativa opcional en Opciones.
- Botones de la base: tasar la carga, comprar mejoras y cambiar de sector.
- Mayús + clic en Comprar: comprar todos los niveles asequibles.
- Opciones: controlar el sonido procedural y el temblor.
- La base permite exportar e importar una partida en JSON.

## Desarrollo

```bash
npm run build
npm run lint
npm test
```

Canvas 2D, TypeScript estricto y Vite. Los menús usan HTML/CSS; los fondos, naves, piezas, ganchos y efectos se dibujan de forma procedural. No se usan assets externos.

## Despliegue estático

`npm run build` genera `dist/`, que se puede publicar como sitio estático. Para GitHub Pages, habilita Pages desde la rama principal y configura una acción de despliegue de Vite; `base: './'` permite servirlo desde una ruta de proyecto.

Consulta [docs/DECISIONS.md](docs/DECISIONS.md) para las decisiones de implementación, [docs/BALANCE.md](docs/BALANCE.md) para los valores iniciales y [docs/ORBITAL_SCRAP_BRIEF.md](docs/ORBITAL_SCRAP_BRIEF.md) para la especificación original.

El estado de aceptación de la v0.3.7 y las verificaciones visuales pendientes se registran en [STATUS.md](docs/STATUS.md).

## Versión 0.4.1

La campaña completa ahora se puede terminar con el jefe del Cinturón de Escarcha ajustado según cuatro simulaciones integrales. La duración media de la muestra es de 1 h 41 min 59 s; detalles y límites de la medición en [docs/BALANCE.md](docs/BALANCE.md).

## Versión 0.5.0

La base incluye prestigio, encargos, visitantes, evolución visual y al robot Tuerca. El árbol de automatización activa cinco tipos de drones con mejoras de capacidad, ataque, atracción, reparación y escudo. Los eventos lunares se reproducen por día y se consultan en **Almanaque**. Partidas anteriores migran automáticamente; exporta una copia antes de importar una partida antigua manualmente.
