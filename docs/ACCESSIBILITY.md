# Accesibilidad visual y de peligros

## H1.4 · Integridad y asteroides

- La integridad se muestra como número y barra, con rol `progressbar`, valores accesibles y un estado crítico cuando baja del 30 %.
- La invulnerabilidad parpadea la nave; el feedback de golpe usa destello breve y temblor ya regulable. `prefers-reduced-motion` elimina el pulso y el destello de pantalla.
- Los asteroides hostiles usan una silueta puntiaguda, borde discontinuo y `!`; el aviso de entrada se dibuja como una flecha periférica y `!`. No se distinguen solo por color.
- La opción de daño ofrece Normal, Reducido (−50 %) y Desactivado.
- El carbón usa una marca diagonal y borde propio para diferenciarse de los fragmentos mint.

## Comprobación manual

En el navegador, usar DevTools → Rendering → **Emulate vision deficiencies** y probar protanopía, deuteranopía, tritanopía y acromatopsia. Verificar la barra de integridad a plena vida, bajo 30 % y durante invulnerabilidad; distinguir por forma los tres tamaños de hostil, las advertencias de borde y el carbón. Revisar texto y bordes con alto contraste y verificar que los indicadores no dependen de color. La simulación automatizada no reemplaza esta comprobación visual.
