# Orbital Scrap

> Proyecto GitHub: `orbitalScrap`.

Videojuego incremental espacial para escritorio. Pilota con el ratón, deja que el gancho automático desmonte satélites y lleva cada pieza a la base para mejorar la nave.

## Jugar en local

```bash
npm install
npm run dev
```

Mueve el ratón dentro de la ventana para guiar la nave. No se necesitan clics durante la ronda. Al terminar, gira el gachapón, compra mejoras y prepara otra expedición. El progreso se guarda en `localStorage`.

## Controles y opciones

- Ratón: pilotar la nave durante una ronda.
- Botones de la base: girar el gachapón, comprar mejoras y cambiar de sector.
- Mayús + clic en una mejora: comprar todos los niveles asequibles.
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

El desarrollo de la v0.2 comienza con la [auditoría de la v0.1](docs/STATUS.md).
