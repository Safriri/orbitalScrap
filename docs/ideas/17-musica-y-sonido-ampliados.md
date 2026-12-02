# 17 · Música y sonido ampliados

> **Resumen:** ampliar el motor lo-fi procedural con **un tema propio por mundo**, **capas reactivas** (combos, jefe, poca vida) y **ambiente sonoro de la base** (máquinas, radio). Todo generado por código y con volúmenes separados.

## 1. Decisión del autor
- **Todo lo anterior:** un tema lo-fi propio por mundo, música que reacciona a combos y jefe, y sonidos ambientales de la base (máquinas, radio).

## 2. Objetivo y sensaciones
- Que cada mundo tenga **identidad sonora**.
- Que la música **responda** a lo que pasa sin saturar ni distraer.
- Una base **acogedora** que suene a taller espacial.

## 3. Diseño detallado

### 3.1 Temas por mundo (parámetros del motor existente)
| Mundo | Tonalidad / color | BPM | Instrumentación | Carácter |
|---|---|---:|---|---|
| Base | Do mayor 9 / La menor 9 | 68 | Pad suave, piano eléctrico, vinilo | Calma, hogar |
| 1 · Cementerio | Do mayor 9 | 72 | Piano, bajo redondo, charles suaves | Nostalgia tranquila |
| 2 · Naufragios | La menor 9 | 68 | Pad con *wobble*, arpegios lentos | Misterio húmedo |
| 3 · Escarcha | Re lidio | 64 | Campanillas, pad frío, ráfagas de viento | Cristalino y sereno |
| Jefe (genérico) | Tonalidad del mundo en menor | +8 | Pulso de bajo, percusión más marcada | Tensión controlada |
- Los temas se definen **por datos** (`MusicThemeDef`): progresión de acordes, escala, patrones, timbres y ruido ambiente. La **semilla** sigue siendo el día lunar.

### 3.2 Capas reactivas
| Capa | Se activa cuando | Qué añade |
|---|---|---|
| **Pulso** | Racha ≥ 10 | Percusión suave y arpegio |
| **Brillo** | Racha ≥ 25 o tormenta | Campanillas y pad más abierto |
| **Jefe** | Aparece el jefe | Pulso de bajo y tonalidad menor |
| **Peligro** | Integridad < 30 % | Latido grave y filtro paso bajo que cierra el agudo |
| **Victoria** | Jefe derrotado | Acorde mayor con *stinger* breve |
- Las capas entran y salen con **fundido de 1–2 s** y **cuantización al compás** para que suenen musicales.
- Máximo **8 voces** simultáneas (música) más las de efectos; las capas se descartan si se supera.

### 3.3 Ambiente de la base
- **Murmullo de máquinas** (ruido filtrado con modulación lenta), **radio lejana** (ruido blanco con filtros de banda y fragmentos tonales ocasionales), **zumbido de drones** si hay flota y **campanillas** al subir de etapa.
- Evoluciona con la **etapa de la base** (doc 10): más capas cuanto más grande.
- Volumen propio de **ambiente** (nuevo deslizador).

### 3.4 Mezcla
- Buses: `master → music`, `master → sfx`, `master → ambience`. **Ducking** del pad con el bombo y del ambiente bajo los efectos fuertes.
- Efectos de interfaz y de nueva mecánica (pulso, rayos, telegrafiado del jefe, avería, reliquia, tasación) con timbres coherentes con el lo-fi.

## 4. Datos y valores iniciales
```ts
interface MusicThemeDef {
  id: string; bpm: number; swing: number; scale: ScaleId; chords: ChordProgression[];
  instruments: { pad: Timbre; keys: Timbre; bass: Timbre; perc: PercPattern; fx?: Timbre };
  ambience?: AmbienceDef; layers: { id: LayerId; when: ReactiveCondition }[];
}
config.audio = { maxVoices: 8, layerFade: 1.5, defaultMix: { music: 0.5, sfx: 0.8, ambience: 0.35 } };
```

## 5. Integración con el código existente
- `src/audio/music/engine.ts`: añadir un **gestor de temas** y de **capas** que recibe el estado reducido del juego (`combo`, `bossActive`, `hullRatio`, `mapId`, `baseStage`) mediante **eventos**, sin acoplar la simulación al audio.
- `theory.ts` y `patterns.ts` siguen siendo **lógica pura** y testeable.
- Ajuste nuevo: deslizador de **ambiente**.

## 6. Interfaz y feedback
- El deslizador de ambiente en Ajustes y el interruptor de silencio por bus.
- Nada de pistas largas: todo se genera, sin archivos de audio.

## 7. Accesibilidad
- **Subtítulos opcionales de sonido** para eventos importantes (jefe, avería, peligro).
- Opción **"Sin música reactiva"** y "Reducir sonidos agudos" (filtro paso bajo en efectos brillantes).
- Pausa y silencio al ocultar la pestaña.

## 8. Pruebas
- Generación de progresiones y patrones por tema con RNG sembrado.
- Reglas de activación de capas (racha, jefe, peligro) y cuantización al compás.
- Límite de voces y limpieza de nodos.
- Validación de datos: temas con escalas y acordes válidos.

## 9. Hitos
1. Gestor de temas y 3 temas por datos. 2. Capas reactivas. 3. Ambiente de la base. 4. Efectos nuevos y mezcla con ducking. 5. Subtítulos y equilibrado.

## 10. Riesgos y decisiones abiertas
- **CPU** con muchas capas: perfilar y degradar capas antes que cortar la música.
- El tema del **mundo 4** queda como diseño futuro.
