# Orbital Scrap — Brief de proyecto para Codex

> **Cómo usar este documento:** este es el documento de diseño y especificación de **Orbital Scrap**. Léelo entero antes de escribir código. Las reglas de trabajo (estilo de código, comandos, convenciones, límites) están en `AGENTS.md`, en la raíz del repositorio. Si algo de este brief contradice a `AGENTS.md`, manda `AGENTS.md` en lo técnico y este brief en lo que tiene que ver con el diseño del juego. Si algo no está claro o falta, **elige la opción por defecto indicada**, anótala en `docs/DECISIONS.md` y sigue adelante; no te detengas a preguntar por cosas pequeñas.

---

## 1. Visión

**Orbital Scrap** es un juego web **incremental con toques roguelike**, basado en rondas cortas con tiempo límite. El jugador pilota una nave que **sigue al ratón** (sin hacer clic) y que dispone de un **gancho automático** con tiempo de recarga (*cooldown*). El gancho golpea y engancha la chatarra espacial que flota alrededor; la chatarra tiene **vida**, así que los objetos grandes hay que romperlos en piezas más pequeñas antes de recogerlas.

Al acabar el tiempo de la ronda, el jugador vuelve a la **base**: allí la chatarra recogida se convierte en monedas mediante un **gachapon** (una ruleta que multiplica la cantidad, y que se puede mejorar), se gastan las monedas en un **árbol de habilidades** y se empieza otra ronda. Cuando se acumula cierta cantidad de chatarra aparece un **boss**; vencerlo desbloquea el siguiente **mapa**, con chatarra más resistente y más valiosa.

Es, en esencia, **un incremental de los de toda la vida**: números que crecen, mejoras que se compran, bucles cortos y satisfactorios, y un cambio de escala cada vez que se desbloquea un mapa.

### Sensaciones que buscamos
- **Satisfacción inmediata:** cada golpe debe verse y sonar bien (números de daño, partículas, fragmentos que salen despedidos, monedas que vuelan hacia la nave).
- **Progresión notable:** entre la primera ronda y la décima, el jugador debe *sentir* que el gancho es otro (cooldown, área, daño, críticos).
- **Rondas cortas y legibles:** el jugador siempre entiende qué pasa y qué ha mejorado.
- **Ambiente acogedor:** estética vectorial suave y colorida, tipo "cozy", nada agresivo.

### Referencias
- **Graveyard Orbit** es la referencia de inspiración, sobre todo por su **paleta de colores** y su ambientación de recogida de chatarra espacial. No copiar assets, nombres ni diseño de pantallas; usarlo solo como guía de tono y color.
- La referencia de género son los incrementales clásicos (compra de mejoras, curvas exponenciales de coste, prestigio).

---

## 2. Alcance de la v1

### Entra en la v1
1. Ronda jugable: nave controlada con el ratón, gancho automático, chatarra con vida, fragmentación, monedas/chatarra recogida.
2. Fin de ronda y **base** con **gachapon** y **árbol de habilidades**.
3. **Mejoras v1** (ver sección 7).
4. **Boss** y **segundo mapa** (el mínimo que demuestra el ciclo de progresión).
5. **Guardado** en `localStorage`.
6. **Arte vectorial dibujado por código en Canvas 2D** (sin imágenes externas), con parallax, partículas y feedback visual.
7. **Sonido procedural** con Web Audio API.

### Queda fuera de la v1 (pero hay que dejar la puerta abierta)
- **Personalización de la nave con torretas y armamento diferente** (más daño, más formas de atacar). Es una versión posterior: la arquitectura de `Ship` y de las "armas" debe permitir añadirlo sin reescribir nada (ver sección 12).
- Soporte táctil/móvil. La v1 es **solo escritorio con ratón**.
- Multijugador, cuentas, servidor, ranking online.
- Más de 2 mapas (la estructura debe permitir añadir más con solo datos).

---

## 3. Bucle principal (core loop)

```
        ┌───────────────────────────────────────────────┐
        │                                               │
        ▼                                               │
  [Ronda con tiempo] ──► [Base: gachapon] ──► [Árbol de habilidades]
        │                                               │
        └─ si la barra de chatarra del mapa se llena ──►[Ronda de boss]
                                                        │
                                          victoria ──► [Mapa siguiente]
```

1. **Ronda:** el jugador tiene un tiempo base (**15 s** por defecto, mejorable). La nave sigue al ratón; el gancho se activa solo cuando está listo y hay un objetivo dentro de su alcance.
2. **Recogida:** los trozos pequeños se recogen al engancharlos; los grandes necesitan varios impactos y se rompen en piezas más pequeñas.
3. **Fin de ronda:** al llegar el tiempo a cero, se corta la acción y se pasa a la base con la chatarra recogida.
4. **Gachapon:** la chatarra se transforma en monedas; la ruleta aplica un multiplicador aleatorio (mejorable).
5. **Árbol de habilidades:** se gastan las monedas en mejoras permanentes.
6. **Nueva ronda:** se empieza otra vez con todo lo mejorado.
7. **Boss:** cada mapa tiene una **barra de progreso de chatarra**. Al llenarse, la siguiente ronda es una ronda de boss. Derrotarlo desbloquea el siguiente mapa.

---

## 4. Mecánicas en detalle

### 4.1 La nave y el control
- La nave **sigue al puntero del ratón** con movimiento suavizado (interpolación con velocidad máxima limitada por la estadística de velocidad de la nave). No es teletransporte: tiene inercia ligera para que se sienta "física" pero responsable.
- **No hay clics.** Todo el juego en ronda se maneja solo moviendo el ratón. Los clics se usan únicamente en menús, la base y botones.
- Si el ratón sale de la ventana, la nave se queda donde está (no se mueve a una esquina).
- La nave tiene un **radio de colisión pequeño** solo para recoger monedas/piezas (ver recogida). No recibe daño en la v1 (no hay vida del jugador): el reto es el tiempo y la eficiencia.

### 4.2 El gancho
El gancho es un **cable que sale de la nave** y se extiende hasta el objetivo.

**Estados:**
| Estado | Descripción |
|---|---|
| `READY` | Cooldown terminado. Busca objetivo cada frame. |
| `EXTENDING` | Se lanza hacia el objetivo (animación corta, ~80–120 ms). |
| `IMPACT` | Aplica el golpe (daño + área + crítico). Efectos visuales y sonoros. |
| `RETRACTING` | Vuelve a la nave (~80–120 ms), arrastrando lo que se haya enganchado. |
| `COOLDOWN` | Recarga. Se muestra el anillo de cooldown alrededor de la nave. |

**Selección de objetivo (por defecto):** el gancho se dispara **automáticamente** al estar `READY` y existir al menos un objeto de basura dentro de su **alcance** desde la nave. El objetivo elegido es el **más cercano al cursor** (que, como la nave sigue al cursor, es casi el más cercano a la nave). Si no hay objetivos en alcance, el gancho **queda cargado** (`READY`) y dispara en cuanto entre algo en alcance, sin penalización.

**Golpe (impacto):**
- Se aplica **daño** al objetivo principal.
- Existe un **área de impacto** (radio circular) alrededor del punto de impacto: los objetos dentro del área reciben un porcentaje del daño (por defecto **50 %** del daño principal; mejorable).
- Hay **probabilidad de crítico** (por defecto 5 %) y **multiplicador de crítico** (por defecto ×2). Un crítico se ve con número más grande y color distinto.
- Si el objetivo tiene **vida ≤ 0** tras el golpe, se rompe (fragmentos/recompensa). Si es una pieza **recogible** (pequeña) se engancha y vuelve a la nave con el cable.

**Reglas importantes:**
- Cada lanzamiento = 1 golpe principal. El número de golpes que necesita un objeto no está fijo: lo determina su **vida** frente al **daño** del gancho. Ese es el eje de progresión: *más daño → menos golpes → más chatarra por segundo*.
- El gancho nunca "falla": si hay objetivo en alcance, impacta.
- Debe verse **claramente** el área de impacto (círculo punteado) como feedback de la mejora de área.

### 4.3 Cooldown
- **Valor inicial: 2,0 s.** **Objetivo de progresión: 0,3 s** (valor mínimo por defecto; el suelo debe estar en `config`).
- La reducción debe **sentirse**: al principio cada lanzamiento es un evento ("pesado"); al final es un martilleo casi continuo. Para eso, cada nivel de mejora de cooldown multiplica el cooldown por un factor `< 1` (por ejemplo ×0,93 por nivel) con suelo en 0,3 s. Estos números son **provisionales** y están en `config` para poder tunearlos; el autor del juego los cambiará según cómo vea el juego.
- El cooldown **no avanza** durante la pausa ni en las pantallas de base.

### 4.4 La chatarra (basura espacial)
La chatarra son entidades con **vida**. Cada tipo está definido por **datos** (ver sección 8), no por código.

Tipos iniciales (mapa 1, "Cementerio de satélites" — nombre provisional):
| Tipo | Tamaño | Vida base | Valor base | Comportamiento |
|---|---|---|---|---|
| `fragment` | pequeño | 1 | 1 | Se recoge directamente al ser golpeado/enganchado. |
| `scrap_chunk` | mediano | 6 | 4 | Al romperse suelta 2–3 `fragment`. |
| `satellite` | grande | 30 | 20 | Al romperse suelta 2–3 `scrap_chunk`. Tiene paneles, antena y barra de vida visible. |

- Las entidades flotan con **deriva lenta** y **rotación suave**; algunas cruzan la pantalla de lado a lado. Aparecen en los bordes de la zona de juego y la abandonan por el lado contrario (o rebotan suavemente: elegir una y dejarla anotada en `DECISIONS.md`; por defecto, **cruzan y desaparecen**, y el sistema de *spawn* mantiene una densidad objetivo).
- La **barra de vida** se muestra solo en objetos con más de 1 de vida y **solo tras recibir daño** (o siempre en los grandes).
- Los **números de daño** flotan hacia arriba y se desvanecen; el crítico es más grande y de color cálido.

### 4.5 Fragmentación
- Al llegar a vida 0, un objeto **no pequeño** se rompe en **N piezas más pequeñas** (N definido por datos, por defecto 2–3).
- Las piezas salen **despedidas con impulso radial** (velocidad aleatoria en un rango) con **fricción** para frenarse, y rotación aleatoria. Esto da el "jugo" visual.
- Las piezas heredan **tipo inferior** según la tabla (satélite → trozos → fragmentos).
- Los fragmentos pequeños no se rompen más: al golpearlos se **recogen**.

### 4.6 Recogida
- Al romper o golpear un fragmento recogible, este (y las **monedas**/valor que suelte) viaja hacia la nave con una **curva de atracción** (aceleración hacia la nave) y se suma al contador al llegar.
- Hay una pequeña **zona de imán** alrededor de la nave que atrae las piezas sueltas cercanas (el radio es una mejora posible).
- Las piezas que **quedan sin recoger** al terminar la ronda se pierden (no hay recolección post-ronda en la v1).

### 4.7 Recursos
Hay dos "monedas" conceptuales; no mezclarlas en el código:
1. **Chatarra (`scrap`)**: lo que se recoge durante la ronda. Se acumula en el contador de ronda y alimenta la **barra de progreso hacia el boss** del mapa.
2. **Monedas (`coins`)**: lo que se obtiene al pasar la chatarra por el **gachapon** en la base. Con ellas se compran mejoras.

Cada mapa puede tener **tipos de chatarra distintos** con valores distintos. En la v1 basta con que cada mapa defina su "valor de chatarra" base y su multiplicador de dificultad.

---

## 5. La base: gachapon y árbol de habilidades

### 5.1 Gachapon (ruleta)
- Al terminar la ronda, el jugador entra en la base y ve la **chatarra recogida** (cantidad total).
- Una **ruleta** gira y se detiene en un **multiplicador** (por ejemplo ×1, ×1,5, ×2, ×3, ×5, ×10). La cantidad de monedas obtenida es `chatarra × valor_por_chatarra × multiplicador`.
- La ruleta se anima de forma satisfactoria (giro, desaceleración, "click" por casilla, destello al final). El resultado se **decide antes** de la animación (con un generador de números aleatorios con semilla opcional para tests); la animación solo lo muestra.
- **Mejorable:** cada mejora de ruleta puede (a) **desplazar probabilidades** hacia multiplicadores altos, (b) **añadir casillas** con multiplicadores mayores, (c) **garantizar un mínimo** (suelo de multiplicador). Definirlo todo por datos.
- Debe haber un **botón para saltar la animación** (importante en un incremental: tras muchas rondas el jugador no quiere esperar).

### 5.2 Árbol de habilidades
- Un **árbol de nodos** (con dependencias) donde se compran mejoras permanentes con monedas.
- Cada nodo: `id`, nombre, descripción, **coste base**, **factor de crecimiento del coste** (exponencial), **nivel máximo**, **efecto** y **requisitos** (otros nodos).
- Se muestran el coste del siguiente nivel, el efecto actual y el siguiente, y si no se puede comprar se ve **por qué** (monedas insuficientes / requisito).
- Compra con clic; botón de "comprar máximo" opcional (por defecto sí, es habitual en incrementales).
- Al terminar de comprar, botón **"Nueva ronda"**.

---

## 6. Boss y mapas

### 6.1 Barra de progreso del mapa
- Cada mapa tiene un contador `scrapProgress` de **chatarra acumulada** (persistente entre rondas del mismo mapa) y un umbral `bossThreshold`.
- **Decisión por defecto:** el progreso **persiste entre rondas y runs** hasta llenarse; al llenarse, **la siguiente ronda es de boss**. Si el jugador pierde el combate (el tiempo se agota sin derrotarlo), la barra **se mantiene llena** y puede reintentar al empezar otra ronda.
- Se muestra en el HUD de la ronda y en la base.

### 6.2 El boss
- Un objeto **muy grande** con **mucha vida**, con **fases** (por ejemplo 3 barras de vida o umbrales al 66 % / 33 %) en las que cambia de forma/color y suelta oleadas de piezas.
- Tiene una **barra de vida grande** arriba de la pantalla.
- La ronda de boss tiene un **temporizador más largo** (por defecto ×2 el tiempo de ronda actual) para que sea un reto de daño y no de reflejos.
- **Victoria:** se desbloquea el siguiente mapa y se otorga una **recompensa** (monedas y/o un multiplicador permanente). **Derrota:** sin penalización más allá del tiempo perdido.

### 6.3 Mapas
- Cada mapa define: nombre, paleta/fondo, **tipos de chatarra y sus tablas de vida/valor**, `bossThreshold`, definición del boss y multiplicador de dificultad.
- **Mapa 1** (provisional): "Cementerio de satélites" — chatarra de satélites y restos.
- **Mapa 2** (provisional): "Campo de naufragios" — chatarra con **más vida y más valor**; tonos distintos en el fondo.
- Añadir un mapa nuevo debe ser **solo añadir datos** (y, si hace falta, un fondo nuevo en `render/`).

---

## 7. Mejoras de la v1

Todas se compran en el árbol de habilidades con monedas. Los valores son **orientativos**, viven en `config` y se pueden tunear.

**Gancho**
- **Daño**: +X % de daño base por nivel.
- **Área de impacto**: aumenta el radio y/o el porcentaje de daño en área.
- **Probabilidad de crítico** y **multiplicador de crítico**.
- **Cooldown**: multiplica por un factor `< 1` por nivel (suelo 0,3 s).
- **Alcance**: aumenta el radio de búsqueda de objetivos.

**Nave**
- **Velocidad de movimiento** (y agilidad de seguimiento del ratón).
- **Imán de recogida**: radio de atracción de piezas sueltas.

**Ronda**
- **Duración de ronda**: +segundos por nivel.

**Economía**
- **Valor de la chatarra**: más valor por pieza.
- **Ruleta del gachapon**: mejoras de probabilidades, casillas y suelo (ver 5.1).

> Todas las estadísticas deben leerse **a través de un único módulo de "stats derivadas"** que combine base + mejoras (+ en el futuro, equipo/torretas), no leerse sueltas desde los nodos. Esto es esencial para la v2 (ver sección 12).

---

## 8. Diseño orientado a datos

Todo lo balanceable vive en **tablas de datos tipadas** en `src/game/data/` y/o `src/game/config.ts`. La lógica **no** contiene números mágicos.

Ejemplo orientativo de tipos (no es obligatorio seguir los nombres exactos, sí la idea):

```ts
// Tipo de basura
interface DebrisDef {
  id: string;
  size: 'small' | 'medium' | 'large';
  baseHp: number;
  baseValue: number;
  radius: number;
  breaksInto?: { id: string; min: number; max: number };
  collectable: boolean;
  render: 'fragment' | 'chunk' | 'satellite' | 'wreck' | string;
}

// Mapa
interface MapDef {
  id: string;
  name: string;
  hpMultiplier: number;
  valueMultiplier: number;
  bossThreshold: number;
  spawnTable: { id: string; weight: number }[];
  targetDensity: number;
  boss: BossDef;
  palette: string; // clave en el sistema de paletas
}

// Nodo de mejora
interface UpgradeDef {
  id: string;
  name: string;
  description: string;
  baseCost: number;
  costGrowth: number;     // coste(n) = baseCost * costGrowth^n
  maxLevel: number;
  requires?: string[];
  effect: { stat: StatKey; kind: 'add' | 'mult'; perLevel: number };
}

// Casilla de ruleta
interface RouletteSlot { multiplier: number; weight: number }
```

**Regla:** si para balancear hace falta tocar un `if` en una escena, el diseño está mal; sube el valor a `config`/datos.

---

## 9. Economía y números grandes

- Es un incremental: los números **crecerán mucho**. Crea desde el principio un módulo `core/bignum` (o similar) con una API pequeña (`add`, `mul`, `pow`, `cmp`, `format`) y úsalo para **monedas, chatarra acumulada, costes y valores**.
- **Por defecto**, impleméntalo sobre `number` de JavaScript detrás de esa API, de modo que pueda cambiarse más adelante por una librería de números grandes (por ejemplo `break_infinity.js`) **sin tocar el resto del código**. Si decides añadir esa dependencia, indícalo en `DECISIONS.md` (ver reglas de dependencias en `AGENTS.md`).
- **Formato** de números: `1.234`, `12,3K`, `4,56M`, `7,89B`, … y notación científica a partir de cierto umbral. Locale **español** por defecto para separadores en la UI.
- Curva de costes: `coste(n) = baseCost * costGrowth^n` (crecimiento típico entre 1,12 y 1,25 según la mejora). La vida de la chatarra por mapa debe crecer de forma que el jugador sienta que **debe** mejorar para avanzar (el boss es el "muro" suave).
- Las **mejoras comprables en bloque** ("comprar máx") deben calcularse con la fórmula cerrada de la suma geométrica o con un bucle seguro, sin congelar la UI.

---

## 10. Dirección de arte y audio

### 10.1 Estilo
**Vectorial suave**: formas redondeadas, colores pastel sobre fondo azul oscuro, **sin gradientes duros ni contornos agresivos**, todo dibujado por código con Canvas 2D (path, arcos, curvas). **No se usan imágenes externas** en la v1.

### 10.2 Paleta de partida
Paleta inspirada en la referencia (colores cálidos y pasteles sobre azules profundos). Es **orientativa**: el autor la ajustará después de verla en pantalla. Mantenerla centralizada en `render/palette.ts` y que **nunca** haya colores hex sueltos en entidades o escenas.

| Uso | Color |
|---|---|
| Fondo profundo | `#1c2650` |
| Nebulosas / capas lejanas | `#2b3a74`, `#34447f`, `#4a3d7e` |
| Planeta lejano | `#3c4d8c` (anillo `#6f80c4`) |
| HUD (píldoras) | `#121a38` |
| Texto claro | `#f3e9d2` |
| Chatarra salmón | `#f08a8a` (sombra `#d96f6f`) |
| Chatarra menta | `#7fd1b9` (sombra `#5fb59d`) |
| Chatarra lavanda | `#b9a6f0` |
| Metal / satélite | `#9aa8c7` (borde `#6d7ba0`, brillo `#c4cde6`) |
| Paneles solares | `#5f77c4` (borde `#44579a`) |
| Monedas / daño | `#ffd27a` (borde `#c9962f`) |
| Crítico | `#ff8a6b` |
| Cooldown / acento frío | `#8ec5ff` |
| Cable del gancho | `#f3e9d2` |

### 10.3 Capas de render (de atrás hacia delante)
1. Fondo plano + **nebulosas** (elipses translúcidas).
2. **Estrellas** con parpadeo suave.
3. **Planeta/anillo** y **siluetas lejanas** con **parallax** (se mueven poco respecto al movimiento de la nave).
4. **Chatarra** (sombra suave opcional, brillo/borde, grietas visibles según vida).
5. **Gancho (cable)** y **nave** (con llama del motor animada).
6. **Partículas** (chispas del impacto, polvo, estelas de monedas).
7. **Números de daño** y **efectos de crítico**.
8. **HUD** (siempre encima).

### 10.4 "Juice" (feedback) imprescindible
- Números de daño flotantes (crítico más grande y de otro color).
- Destello breve en el objeto golpeado y **barra de vida** animada.
- **Fragmentos** con impulso, rotación y fricción.
- **Monedas/piezas** que vuelan hacia la nave con trayectoria curva.
- **Pequeño temblor de pantalla** en críticos y en la rotura de objetos grandes (intensidad ajustable y desactivable).
- **Anillo de cooldown** alrededor de la nave que se rellena.
- **Círculo punteado de área** en el punto de impacto o alrededor del objetivo.
- Transiciones suaves entre ronda y base (fundido corto).

### 10.5 HUD de ronda
- **Píldora de tiempo** (arriba izquierda).
- **Barra de progreso de chatarra del mapa** con texto `Chatarra 62/100` (arriba centro).
- **Píldora de monedas o chatarra de la ronda** (arriba derecha).
- En boss: **barra de vida del boss** grande arriba.

### 10.6 Audio (Web Audio API, procedural)
Sin archivos de audio. Crear un módulo `audio/` con sintetizadores simples:
- Lanzamiento y retracción del gancho (barrido corto).
- Impacto (golpe seco, tono según tamaño del objeto) y **crítico** (más brillante).
- Rotura de objeto (ruido filtrado + tono descendente).
- Recogida de moneda (arpegio corto ascendente; el tono puede subir con las recogidas seguidas).
- Click de ruleta, fanfarria de resultado, compra de mejora.
- Ambiente muy suave opcional.
- **Mute** y volumen en un menú de opciones, guardados en `localStorage`. El `AudioContext` solo se activa tras la primera interacción del usuario (política de los navegadores).

---

## 11. Arquitectura técnica

### 11.1 Stack
- **TypeScript** en modo estricto.
- **Vite** como empaquetador y servidor de desarrollo.
- **HTML5 Canvas 2D** para el render (sin motor de juego pesado).
- **Web Audio API** para sonido procedural.
- **`localStorage`** para guardado.
- **Vitest** para pruebas unitarias de la lógica pura.
- **ESLint + Prettier** para estilo.
- **Despliegue**: estático (Vercel, Netlify o GitHub Pages). El proyecto debe poder construirse con `npm run build` y servirse desde una carpeta estática.

### 11.2 Estructura de carpetas propuesta
```
orbital-scrap/
├─ AGENTS.md
├─ README.md
├─ docs/
│  ├─ ORBITAL_SCRAP_BRIEF.md   (este documento)
│  ├─ DECISIONS.md             (decisiones tomadas y por qué)
│  └─ BALANCE.md               (notas de balance y curvas)
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
└─ src/
   ├─ main.ts                  // arranque
   ├─ core/                    // utilidades sin dependencias del juego
   │  ├─ loop.ts               // bucle de juego (dt fijo + render interpolado)
   │  ├─ input.ts              // ratón, teclas, estado del puntero
   │  ├─ rng.ts                // aleatorio con semilla
   │  ├─ math.ts               // vectores, lerp, clamp, easing
   │  └─ bignum.ts             // números grandes + formato
   ├─ game/
   │  ├─ config.ts             // constantes de balance
   │  ├─ data/                 // debris.ts, maps.ts, upgrades.ts, roulette.ts, bosses.ts
   │  ├─ state.ts              // estado global + acciones
   │  ├─ stats.ts              // stats derivadas = base + mejoras (+ armas en el futuro)
   │  ├─ entities/             // ship, hook, debris, coin, boss, particle
   │  ├─ systems/              // spawn, collision, damage, fragmentation, pickup, effects
   │  └─ scenes/               // menu, round, base, boss
   ├─ ui/                      // hud, gachapon, skilltree, botones, menús
   ├─ render/
   │  ├─ palette.ts
   │  ├─ layers/               // background, parallax, planets
   │  ├─ draw/                 // funciones para dibujar nave, satélite, chunks, etc.
   │  └─ fx/                   // partículas, screenshake, números flotantes
   ├─ audio/
   │  └─ synth.ts              // efectos procedurales
   └─ save/
      └─ storage.ts            // guardado versionado
```

### 11.3 Bucle de juego
- **Actualización con paso de tiempo fijo** (por ejemplo 60 Hz) y render a la frecuencia del navegador, con acumulador para evitar que la lógica dependa de los FPS.
- La lógica de juego (`game/`, `core/`) **no toca el DOM ni el canvas**; recibe `dt` y datos, y modifica el estado. El render lee ese estado.
- Manejar el **cambio de pestaña/pausa**: si la pestaña se oculta, **pausar** (el tiempo de ronda no debe avanzar). Limitar `dt` máximo para no dar saltos al volver.
- El **canvas** debe adaptarse al tamaño de la ventana (mantener relación de aspecto o resolución lógica fija escalada) y tener en cuenta `devicePixelRatio` para verse nítido.

### 11.4 Separación de capas
- **Lógica pura** (testeable): cálculo de daño/crítico/área, fragmentación, costes, ruleta, stats derivadas, progresión de boss.
- **Escenas**: orquestan sistemas y entidades.
- **Render/UI/Audio**: presentan, no deciden.
- La UI de la base (gachapon, árbol) puede hacerse en **Canvas** o con **elementos HTML/CSS superpuestos**; **por defecto HTML/CSS** para menús y árbol de habilidades (más fácil de hacer accesible y de mantener) y **Canvas** para la ronda y las animaciones de la ruleta si hace falta. Anotar en `DECISIONS.md` lo que se elija.

### 11.5 Rendimiento
- Objetivo: **60 FPS estables** con cientos de partículas y varias decenas de objetos.
- Usar **pools de objetos** (partículas, números flotantes, fragmentos) para evitar basura.
- Evitar crear objetos/arrays en el bucle caliente; reutilizar.
- Cachear en un canvas offscreen lo estático (por ejemplo, el fondo con nebulosas) y solo animar lo que se mueve.
- Búsqueda de objetivos del gancho: bastar con barrido lineal mientras haya pocas decenas de objetos; si crece, usar una rejilla espacial simple.

### 11.6 Guardado
- Guardar en `localStorage` con **clave versionada** (`orbital-scrap/save/v1`) y un campo `version` interno.
- Guardar: monedas, niveles de mejoras, progreso de chatarra por mapa, mapas desbloqueados, estado de la ruleta, ajustes (volumen, temblor de pantalla).
- **Migraciones:** una función por versión; si el guardado está corrupto o es de versión desconocida, **no romper el juego**: avisar y empezar limpio (haciendo copia del guardado antiguo con otra clave).
- **Autoguardado** al volver a la base y al comprar; botón para **reiniciar progreso** con confirmación.
- Exportar/importar guardado como texto (opcional, recomendado en incrementales).

---

## 12. Preparar la v2: torretas y armamento

La versión posterior permitirá **personalizar la nave** con **torretas y armas distintas** que aumentan el daño y añaden formas de atacar. Para que esto sea fácil, **ya en la v1**:

1. El **gancho** se modela como **un "arma" más** que implementa una interfaz común (por ejemplo `Weapon` con `update(dt, ctx)` y `getStats()`), aunque en la v1 solo haya una.
2. La nave tiene una lista de **ranuras (`slots`)** vacía en la v1 donde en el futuro se acoplarán armas/torretas.
3. Las **stats derivadas** (`stats.ts`) calculan por arma: base + mejoras globales + modificadores de la propia arma.
4. El **sistema de daño** recibe "fuente" (`source`) y "tipo" de daño para poder diferenciarlo más adelante (por ejemplo daño de gancho vs torreta).
5. La UI de la base reserva (aunque oculto en la v1) un lugar para una futura pestaña de **"Taller de nave"**.

> **No implementes torretas ni armas nuevas en la v1.** Solo deja la arquitectura preparada y documenta los puntos de extensión en `docs/DECISIONS.md`.

---

## 13. Plan de trabajo por hitos

Trabaja **por hitos**, en este orden. Cada hito debe terminar con el juego **compilando, ejecutándose y sin errores de lint**, con **commit(s) claros** y **la lista de verificación del hito cumplida**. No empieces el hito siguiente sin cerrar el anterior.

### Hito 0 — Esqueleto del proyecto
- Inicializar Vite + TypeScript estricto, ESLint, Prettier, Vitest.
- Crear la estructura de carpetas, `README.md` básico y `docs/DECISIONS.md` vacío con plantilla.
- Canvas a pantalla completa, bucle con `dt` fijo, lectura del ratón, un círculo siguiendo al cursor.
- **Criterio de aceptación:** `npm run dev` muestra el canvas con FPS estables; `npm run build`, `npm run lint` y `npm test` pasan.

### Hito 1 — Prototipo de ronda (el "primer paso")
- Nave con movimiento suavizado hacia el cursor.
- **Gancho automático** con estados, cooldown (2 s) y anillo de cooldown.
- **Un satélite** con vida, barra de vida y números de daño; área de impacto visible.
- Daño, crítico y área calculados en lógica pura **con tests**.
- Temporizador de ronda y fin de ronda (pantalla simple).
- **Criterio de aceptación:** se puede jugar una ronda de 15 s golpeando satélites; los números de daño y el anillo de cooldown funcionan; hay tests de la fórmula de daño.

### Hito 2 — Fragmentación, recogida y feedback
- Tipos `satellite` → `scrap_chunk` → `fragment` por **datos**.
- Fragmentos con impulso, fricción y rotación; recogida con vuelo hacia la nave e imán.
- Sistema de *spawn* con densidad objetivo y deriva de la chatarra.
- Partículas, temblor de pantalla (ajustable), sonidos básicos.
- Contador de chatarra de la ronda y HUD definitivo.
- **Criterio de aceptación:** una ronda completa con chatarra variada, recogida satisfactoria y 60 FPS.

### Hito 3 — Base: gachapon y árbol de habilidades
- Escena de base con la chatarra recogida → **ruleta** (resultado decidido antes de animar, **saltable**) → monedas.
- **Árbol de habilidades** con las mejoras de la sección 7, costes exponenciales, requisitos y "comprar máx".
- Módulo `stats.ts` que aplica las mejoras al gancho, la nave y la ronda.
- **Guardado** completo en `localStorage` con versión y migración.
- **Criterio de aceptación:** ciclo ronda → base → compra → nueva ronda funcionando; el cooldown, el daño, el área y la duración se notan al mejorar; recargar la página conserva el progreso; tests de costes, ruleta y stats.

### Hito 4 — Boss y mapas
- Barra de progreso del mapa y umbral de boss.
- **Ronda de boss** con vida alta, fases, barra de vida grande y tiempo extendido.
- **Mapa 2** desbloqueable con más vida/valor y fondo distinto; selector de mapa en la base.
- **Criterio de aceptación:** se puede llegar al boss del mapa 1, derrotarlo, desbloquear el mapa 2 y seguir progresando; todo definido por datos.

### Hito 5 — Pulido y despliegue
- Revisión de paleta y parallax, animaciones de transición, opciones (volumen, temblor, reiniciar progreso, exportar/importar).
- Revisión de rendimiento (pools, offscreen) y accesibilidad básica de los menús HTML (foco con teclado, contraste).
- Configuración de despliegue estático y `README.md` completo (cómo jugar, cómo ejecutar, cómo desplegar).
- **Criterio de aceptación:** build de producción jugable desde una URL estática, sin errores en consola, con una sesión de 15–20 minutos que se sienta fluida.

---

## 14. Criterios de calidad (definición de "hecho")

Un hito está **hecho** cuando:
- Compila sin errores ni *warnings* de TypeScript, y `npm run lint`, `npm test` y `npm run build` pasan.
- La funcionalidad cumple los **criterios de aceptación** del hito y se ha **comprobado jugando** (no solo compilando).
- La lógica nueva y no trivial tiene **tests unitarios**.
- No hay **números mágicos** ni colores hex sueltos fuera de `config`/`palette`.
- `docs/DECISIONS.md` recoge cualquier decisión tomada ante una ambigüedad.
- El código está comentado donde la intención no es obvia (por qué, no qué).

---

## 15. Decisiones abiertas (valores por defecto)

Si no se indica lo contrario, usar estos valores y registrarlos en `docs/DECISIONS.md`:

| Tema | Decisión por defecto |
|---|---|
| Selección de objetivo del gancho | El más cercano al cursor dentro del alcance. |
| Gancho sin objetivos | Queda cargado y dispara al entrar algo en alcance. |
| Tiempo de ronda base | 15 s (boss: ×2). |
| Cooldown | 2,0 s → 0,3 s (suelo en `config`). |
| Daño en área | 50 % del daño principal. |
| Crítico | 5 % de probabilidad, ×2 de multiplicador. |
| Chatarra no recogida al acabar la ronda | Se pierde. |
| Progreso de boss | Persistente; si se pierde el combate, la barra sigue llena. |
| Chatarra fuera de pantalla | Cruza y desaparece; el *spawn* mantiene la densidad. |
| Menús y árbol | HTML/CSS superpuesto; ronda y animaciones en Canvas. |
| Números grandes | `number` tras la API de `bignum`, sustituible. |
| Plataforma | Solo escritorio con ratón en la v1. |
| Idioma de la UI | Español (textos centralizados en un único módulo para poder traducir). |
| Nombres de mapas y jefes | Provisionales; centralizados en datos. |

---

## 16. Lo que NO hay que hacer

- No añadir **imágenes, fuentes ni audios externos** en la v1 (todo procedural o con fuentes del sistema).
- No introducir **frameworks de juego** (Phaser, Pixi, etc.) ni de UI pesados sin justificarlo en `DECISIONS.md` y sin aprobación explícita del autor.
- No mezclar lógica de juego con render/DOM.
- No implementar **torretas/armas nuevas, táctil ni multijugador** en la v1.
- No reescribir grandes partes del proyecto "porque sí": cambios acotados, con motivo.
- No dejar `console.log` de depuración ni código muerto en los commits finales de cada hito.
- No inventar mecánicas nuevas que no estén en este documento: si crees que algo mejora el juego, **proponlo en `docs/DECISIONS.md` en la sección "Propuestas"** y no lo implementes sin aprobación.

---

## 17. Cómo debe comunicarse Codex

- Al empezar cada hito, **resume en pocas líneas** qué vas a hacer.
- Al terminar, entrega: **qué se ha hecho**, **cómo probarlo** (comandos y pasos), **qué decisiones tomaste** y **qué queda pendiente**.
- Si bloquea algo importante (por ejemplo, una decisión de diseño sin valor por defecto), **para y pregunta**, dejando el proyecto en un estado que compile.
- Mantén los **commits pequeños y descriptivos** (ver `AGENTS.md`).

---

*Fin del brief. Empieza por el Hito 0 y avanza en orden.*
