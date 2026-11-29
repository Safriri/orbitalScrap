# Historial de cambios

## 0.3.9

- Comprar una mejora ya no reajusta automáticamente el zoom ni la posición del árbol al revelar nuevos nodos; la vista conserva el encuadre actual.
- Los botones de zoom también cuentan como ajuste manual y no se sobrescriben al redibujar.
- Añadidas pruebas para el autoencuadre inicial y la conservación de la vista durante la progresión.

## 0.3.8
- El arrastre del árbol ya no selecciona el texto de niveles e iconos; se puede seguir desplazando el lienzo sin que la selección del navegador interfiera.
- La smoke comprueba que el artefacto publicado conserva esta regla.

## 0.3.7
- Centrada horizontalmente la base en pantallas anchas y fullscreen. Antes el panel llegaba al ancho máximo y quedaba pegado al borde izquierdo, dejando el espacio libre solo a la derecha.
- Añadida una comprobación del layout que conserva el centrado del panel al cambiar los estilos.

## 0.3.6

- Corregido el empaquetado autocontenido para conservar `<script type="module">`; el JavaScript espera a que el navegador haya leído el HTML antes de buscar los controles y registrar sus eventos.
- `npm run smoke` ahora prueba el mismo HTML autocontenido que se publica en itch.io y falla si el módulo, el indicador de versión o la interacción de los botones no están disponibles.

## 0.3.5

- Añadido el pulso de energía con clic izquierdo, anillo de recarga, buffer de 150 ms, empuje y opción de Espacio.
- Los golpes activan rayos en cadena; la racha decae por pasos y al llegar a 20 puede desatar una Tormenta.
- Añadidas chatarra dorada ×10 y reliquias aleatorias en 3 rarezas, con 24 objetos, 3 espacios por expedición y reemplazo pausado al llenarlos.
- El jefe telegrafía una embestida; un pulso la pausa 0,4 s una vez por ataque.
- El guardado sube a v4 y conserva la colección de reliquias descubiertas; los efectos de reliquia solo duran un día lunar.
- Ampliado el árbol a 77 nodos y ajustado el umbral inicial de señal a 44 para mantener el ritmo con el valor de la chatarra dorada.

## 0.3.4

- Añadida la barra de integridad; la nave se repara al regresar a la base y las mejoras defensivas aumentan casco, resistencia y tiempo de invulnerabilidad.
- Los contactos con piezas pacíficas causan daño. La nueva opción permite daño normal, reducido o desactivado.
- Añadido «Reducir movimiento y efectos», guardado y combinado con la preferencia del sistema operativo.
- Desde el segundo mundo aparecen asteroides hostiles telegrafiados; se pueden destruir y sueltan carbón de doble valor.
- La integridad a cero provoca una avería: termina el día lunar y se conserva el 60 % de la carga.
- El guardado sube a v3, migra partidas v2 y conserva una copia antes de reemplazar un guardado local.
- Cable reforzado cuesta 4 créditos al inicio; la simulación mantiene el primer jefe dentro del intervalo de 15–25 minutos.

## 0.3.3

- Corregido el contrato entre el HTML de la base y los elementos que espera el código; ahora el bucle de dibujo se recupera de errores y muestra un aviso con acceso para guardar.
- La cabecera integra el estado y el indicador «Sin guardar»; la versión pasa a la esquina inferior izquierda y se reserva la esquina inferior derecha para itch.io.
- Alcance del gancho ajustado a 150 px de base y +16/+22 px por mejora de alcance.
- Añadida Desguace profundo, con piezas extra del mismo tipo hijo y tope combinado de cuatro piezas.
- Añadidos contrato DOM/HTML y smoke con jsdom; `npm run release` ejecuta verificaciones antes de empaquetar.

## 0.3.2

- La base usa una rejilla adaptada al alto disponible, con estado en chips de una línea y navegación fija.
- El árbol ajusta automáticamente la vista a las habilidades reveladas y coloca zoom, filtros y centrado sobre el lienzo.
- El detalle de habilidades queda junto al árbol en ventanas anchas y en una hoja inferior en pantallas estrechas; ahora incluye Comprar máx. y el motivo del bloqueo.
- Las pestañas Tasación y Mundos se adaptan al mismo espacio central.
- Se añadió la prueba de ajuste del árbol y se regeneró la entrega en `release/`.

## 0.3.1

- Nueva partida, guardado en archivo, códigos portátiles, importación reversible y autoguardado del navegador opcional.
- Árbol radial con zoom, filtros y 37 habilidades activas. Comprar el núcleo abre cuatro caminos.
- Vuelo con aceleración, mira y alcance visible. La chatarra inicial y la reposición se adaptan al tamaño de la pantalla.
- Eclipse dentro de la expedición, tiempo adicional y premios distintos por primera victoria y repetición.

## 0.3.0 en desarrollo · Tasación lunar

- La base anticipa la fase lunar y el valor de la carga. El tasador registra la cotización del día y paga créditos con un único redondeo.
- El primer mundo tiene fragmentos de 3 de vida, trozos de 10, satélites de 40 y un jefe de 350.
- La versión se toma del paquete y aparece en la esquina inferior derecha.

## Cambios desde 0.2.1

- El árbol oculta con un interrogante las habilidades que quedan más allá de la próxima mejora de cada rama.
- El gachapón paga en créditos orbitales.
- La pestaña Mundos permite elegir el destino y consultar el requisito de los mapas pendientes.

## 0.2.1

- Menú inicial con Jugar, Opciones, GitHub y Salir.
- Botón de expedición en la cabecera de la base y pestaña de gachapón para cobrar la carga.
- Diez habilidades conectadas en tres ramas. La primera compra de cada predecesora abre el siguiente nodo. Las partidas anteriores conservan sus niveles.
- Juego descargable en HTML y ZIP dentro de `release/`.

## En desarrollo · preparación de la v0.2

- Se auditó la v0.1, se aplicó Prettier y se añadieron pruebas para el regreso a la base y el reintento de jefe. El estado de la prueba jugada está en [STATUS.md](docs/STATUS.md).

## 0.1.0

- Primera versión con rondas de salvamento, gancho automático, gachapón, mejoras, dos sectores y guardado local.
