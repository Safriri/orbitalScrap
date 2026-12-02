# Accesibilidad visual y de peligros

## H1.4 · Integridad y asteroides

- La integridad se muestra como número y barra, con rol `progressbar`, valores accesibles y un estado crítico cuando baja del 30 %.
- La invulnerabilidad parpadea la nave; el feedback de golpe usa destello breve y temblor ya regulable. `prefers-reduced-motion` elimina el pulso y el destello de pantalla.
- Los asteroides hostiles usan una silueta puntiaguda, borde discontinuo y `!`; el aviso de entrada se dibuja como una flecha periférica y `!`. No se distinguen solo por color.
- La opción de daño ofrece Normal, Reducido (−50 %) y Desactivado.
- El carbón usa una marca diagonal y borde propio para diferenciarse de los fragmentos mint.

## Comprobación manual

En el navegador, usar DevTools → Rendering → **Emulate vision deficiencies** y probar protanopía, deuteranopía, tritanopía y acromatopsia. Verificar la barra de integridad a plena vida, bajo 30 % y durante invulnerabilidad; distinguir por forma los tres tamaños de hostil, las advertencias de borde y el carbón. Revisar texto y bordes con alto contraste y verificar que los indicadores no dependen de color. La simulación automatizada no reemplaza esta comprobación visual.

## H1.5 · Pulso y reliquias (v0.3.5)

- El pulso indica su estado en texto («LISTO» o cuenta atrás) y con un anillo discontinuo alrededor de la nave.
- La opción Espacio es voluntaria y aparece en Ajustes. El clic solo responde durante una expedición y fuera de los controles.
- La racha incluye un contador textual; los rayos usan trazo quebrado y brillo, además de color.
- Las reliquias se anuncian por nombre y rareza escrita. Si los tres espacios están llenos, el juego pausa mientras se elige un reemplazo o se descarta el hallazgo.
- «Reducir movimiento y efectos» conserva el pulso y el daño, pero reduce el brillo y evita el temblor del pulso.

## Mundo helado y lectura sin color (v0.4.0)

La chatarra de hielo usa siluetas cristalinas con facetas y líneas interiores; las piezas explosivas tienen contorno discontinuo y `!`; los pinchos helados comparten contorno radial discontinuo y `!` con la familia hostil. Las ráfagas muestran una flecha de dirección y también anuncian el cambio con texto. El ajuste «Inercia del hielo» permite reducir la inercia sin depender del color.
# Ajustes visuales v0.5.5

La v0.5.5 añade los preajustes Completo, Reducido y Mínimo; interruptores para estelas, chispas, rayos, cámara, fondos y destellos; intensidad de cámara, densidad de partículas y tamaño/desactivación de números. `prefers-reduced-motion` comienza en Mínimo. Los flashes están limitados a tres por segundo y alfa 0,14.

Los controles tienen foco visible y los paneles se adaptan desde 1920 px hasta ventanas estrechas. La comprobación de contraste por tema y la matriz visual en navegador real siguen pendientes. Para revisar, usa Chrome DevTools > Rendering > Emulate vision deficiencies y recorre cada tema con texto y piezas visibles.
