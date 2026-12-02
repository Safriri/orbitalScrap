# 16 · Historia y registros de salvamento

> **Resumen:** una historia **suave y melancólica con humor** se cuenta de tres formas: **registros de salvamento** que se desbloquean al romper objetos raros, el **robot** de la base y **cartas** de los clientes. Aporta alma al juego sin pausar la acción.

## 1. Decisión del autor
- Historia contada con **registros de salvamento**, el **robot** y las **cartas de clientes** (opciones 1 a 3).

## 2. Objetivo y sensaciones
- Dar **contexto emocional** a la chatarra: cada objeto fue de alguien.
- **Descubrimiento voluntario:** quien no quiera leer, puede ignorarlo.
- Tono: **acogedor, nostálgico, con humor tierno**.

## 3. Diseño detallado

### 3.1 Marco narrativo
- Tras la **Guerra de la Cadena Orbital**, el cielo está lleno de restos. El jugador dirige una pequeña estación de **salvamento y reciclaje** que devuelve objetos a quien los perdió y da nueva vida al resto.
- **Tres actos** (uno por bloque de mundos):
  1. **Cementerio y naufragios:** descubrimiento de lo que se perdió.
  2. **Escarcha:** secretos y la verdad sobre la Cadena.
  3. **Más allá (futuro):** reconstrucción y decisión final.
- El robot es un **antiguo ayudante de mantenimiento** de una estación hermana; sus recuerdos se desbloquean con la **afinidad** (doc 11).

### 3.2 Registros de salvamento
- Cada **tipo de objeto raro** o especial tiene **entre 1 y 3 registros**: etiqueta (diario, manual, carta, nota técnica), título y texto breve (**máx. 480 caracteres**).
- **Desbloqueo:** al **romper por primera vez** un objeto raro (dorada, núcleo de cometa, satélite concreto…) se descubre un registro aleatorio no leído de ese objeto; los jefes dan registros garantizados.
- Se leen en el **Archivo** (fusión con la enciclopedia): pestaña con filtros por mundo y por etiqueta, marca de "nuevo" y buscador sencillo.
- **60 registros** iniciales (20 por mundo), progresivos.

### 3.3 Robot y cartas
- El robot cuenta **mini-historias** en hitos (nivel de afinidad, prestigio, etapa de la base).
- Las **cartas** llegan al subir la **confianza** de un cliente (doc 09): breves, emotivas y con firma.
- Los **jefes** tienen una pequeña **viñeta** al derrotarlos (2–3 líneas) que explica quién era.

### 3.4 Guía de escritura
- Voz: cálida, concreta, con detalles cotidianos (una taza, una foto, una canción). **Máx. 3 frases por párrafo.**
- Humor tierno, sin burlas. Evitar tragedias gráficas.
- Cada registro debe poder **leerse solo**; las referencias cruzadas son opcionales.
- Todos los textos con **clave** y traducción ES/EN (doc 19).

### 3.5 Muestras (ES)
- **Diario del Cementerio #3 — "Café frío":** "Día 212. El café se me enfría con las alarmas. Dejé una taza en el panel solar 4. Si alguien la encuentra: sigue tibia, o eso me gusta pensar."
- **Nota técnica — Núcleo de cometa:** "Núcleo estable. No lo laves con agua. Aunque, ahora que lo pienso, a la Dra. Vega le encantaría verlo."
- **Carta de Doña Aurora (nivel 5):** "Querido salvador de recuerdos: el panel llegó a mis manos. Brilla igual que el primer día. Gracias por la tarde más bonita del año."

## 4. Datos y valores iniciales
```ts
interface LogDef { id: string; world: string; source: string /* debrisId o bossId */; tag: 'diary'|'manual'|'letter'|'note'; titleKey: string; textKey: string; order: number; }
save.logsRead: string[]; save.logsUnlocked: string[];
config.story = { maxLogChars: 480, bossGuaranteedLogs: 1 };
```

## 5. Integración con el código existente
- Un listener del evento `break` (primera rotura de tipo raro) desbloquea registros.
- Archivo en `src/ui/archive.ts`; datos en `data/logs.ts` y textos en `strings.*.ts`.
- Reutiliza el sistema de **claves de texto** y la validación de ES/EN.

## 6. Interfaz y feedback
- Aviso discreto "Nuevo registro" con sonido suave; no interrumpe la expedición, se muestra en la base.
- Lectura con **fuente legible**, tamaño ajustable y opción de ver el siguiente con teclado.

## 7. Accesibilidad
- Texto escalable y buen contraste; opción de **sin avisos de nuevos registros**.
- Los textos no son necesarios para progresar.

## 8. Pruebas
- Desbloqueo único por registro; los jefes dan el garantizado.
- Validación: todas las claves existen en ES y EN, longitud máxima y orden único.
- Filtros del Archivo y marca de "nuevo" correcta tras leer.

## 9. Hitos
1. Datos y Archivo con 10 registros. 2. Desbloqueo por rotura. 3. Cartas y viñetas de jefe. 4. 60 registros ES/EN. 5. Historias del robot.

## 10. Riesgos y decisiones abiertas
- **Cantidad de texto** para traducir y mantener: crecer en tandas de 20.
- Definir con el autor el **desenlace del acto 3** (queda como diseño futuro).
