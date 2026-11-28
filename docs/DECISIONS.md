# Decisiones de implementación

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
