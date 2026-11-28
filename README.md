# Orbital Scrap

> Proyecto GitHub: `orbitalScrap`.

Videojuego incremental espacial para escritorio. Pilota con el ratón, deja que el gancho automático desmonte satélites y lleva cada pieza a la base para mejorar la nave.

## Jugar

Abre [release/index.html](release/index.html) en tu navegador después de descargar el proyecto, o extrae [el ZIP](release/orbital-scrap-itch.zip) y abre el HTML. En el menú elige **Jugar** y pulsa **Preparar expedición** en la cabecera de la base. Cada expedición dura un día lunar. Al atardecer, abre **Tasación** y pulsa **Tasar la carga** para ver la cotización y cobrar. En la pestaña del árbol, selecciona un nodo para ver su requisito y su precio.

El tasador paga en **créditos orbitales**. Las habilidades lejanas aparecen con **?** hasta que avances por su rama. En **Mundos** puedes elegir el destino de la próxima expedición y consultar cómo desbloquear el siguiente.

## Desarrollo en local

```bash
npm install
npm run dev
```

Mueve el ratón dentro de la ventana para guiar la nave. No se necesitan clics durante la ronda. Al terminar, tasa la carga, compra mejoras y prepara otra expedición. El progreso se guarda en `localStorage`.

## Controles y opciones

- Ratón: pilotar la nave durante una ronda.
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

El desarrollo de la v0.2 comienza con la [auditoría de la v0.1](docs/STATUS.md).
