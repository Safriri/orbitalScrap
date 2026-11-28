# Orbital Scrap — reglas del proyecto

- UI y documentación en español; los nombres de API y código pueden seguir en inglés.
- Mantén el balance en `src/game/config.ts` y la paleta en `src/render/palette.ts`.
- Separa simulación, UI, audio y dibujo. La lógica de juego no debe tocar el DOM.
- No añadas imágenes, fuentes ni audio externos, motores de juego pesados, controles táctiles, multijugador ni armas adicionales en la v1.
- Todo cálculo nuevo de economía, daño o progresión debe tener pruebas unitarias.
- Antes de cerrar cambios funcionales ejecuta `npm run build`, `npm run lint` y `npm test`.
- Agrupa cambios en commits pequeños con mensajes descriptivos. Nunca guardes secretos en el repositorio.

La especificación de diseño completa está en `docs/ORBITAL_SCRAP_BRIEF.md`.
