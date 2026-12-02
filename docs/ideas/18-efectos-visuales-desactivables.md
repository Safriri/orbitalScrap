# 18 · Efectos visuales (juice) desactivables

> **Resumen:** estelas, chispas, zoom, temblor y fondos con parallax hacen que el juego **se sienta vivo**, pero **cada efecto se puede desactivar** en Ajustes. Un gestor de efectos por categorías controla presupuesto, accesibilidad y rendimiento.

## 1. Decisión del autor
- **Todo lo anterior** (estelas e impactos más ricos, zoom/temblor de cámara y fondos con parallax), **desactivable en ajustes** si al usuario no le gusta.

## 2. Objetivo y sensaciones
- Máximo **jugo** para quien lo disfruta y **calma total** para quien no.
- Que desactivar efectos **no cambie la jugabilidad** (todo lo visual es cosmético).

## 3. Diseño detallado

### 3.1 Categorías de efectos
| Categoría | Qué incluye | Por defecto |
|---|---|---|
| **Estelas** | Estela de la nave, cola de drones, cable brillante | Activado |
| **Chispas e impactos** | Partículas de golpe, polvo, anillos de crítico, destellos al romper | Activado |
| **Rayos y pulso** | Arcos eléctricos, onda del pulso, tormenta | Activado |
| **Cámara** | Temblor y zoom de impacto en críticos y roturas grandes | Activado (intensidad 60 %) |
| **Fondos** | Parallax animado, aurora, nebulosas en movimiento | Activado |
| **Destellos de pantalla** | Viñeta de daño, flashes | Reducido |
| **Números de daño** | Tamaño y duración | Medio |

### 3.2 Ajustes
- **Modo general:** Completo / Reducido / Mínimo (preajustes que cambian varias categorías de golpe).
  - **Reducido:** −50 % de partículas, sin zoom, temblor al 30 %.
  - **Mínimo:** sin estelas, sin zoom ni temblor, parallax detenido, sin flashes; solo lo imprescindible (rayos y pulso en trazo simple).
- **Granularidad:** interruptor por categoría + **intensidad** (0–100 %) para cámara y partículas.
- Respeta `prefers-reduced-motion`: el valor inicial es **Mínimo** si el sistema lo pide.
- Los cambios se aplican **al instante**.

### 3.3 Seguridad (fotosensibilidad)
- **Nunca más de 3 destellos por segundo** en conjunto; amplitud máxima de alfa 0,35 en flashes de pantalla completa.
- El temblor tiene un **tope de amplitud** y se atenúa por tiempo.
- Los efectos de pantalla completa solo usan **rojo suave** y blanco en alfa bajo.

### 3.4 Presupuestos de rendimiento
- Tope de **partículas vivas** (600 en total), **pools** por categoría y degradación elegante: si el fotograma supera 18 ms, se reduce progresivamente la emisión sin tocar la lógica.
- Cámara: transformaciones del canvas con una sola matriz por fotograma.

## 4. Datos y valores iniciales
```ts
interface FxSettings {
  preset: 'full' | 'reduced' | 'minimal';
  trails: boolean; sparks: boolean; lightning: boolean; camera: boolean; backgrounds: boolean; flashes: boolean;
  cameraIntensity: number; particleDensity: number; damageNumbers: 'off' | 's' | 'm' | 'l';
}
config.fx = { maxParticles: 600, flashesPerSecond: 3, flashAlphaMax: 0.35, degradeFrameMs: 18 };
```

## 5. Integración con el código existente
- `src/render/fx/` con un **`FxManager`** que recibe eventos de la simulación (`hit`, `crit`, `break`, `pulse`, `arc`, `boss_*`) y decide qué dibujar según `FxSettings`.
- El render nunca se consulta para la lógica; se prueba que **desactivar todos los efectos no cambia el estado de la simulación** con la misma semilla.
- Guardado: `save.settings.fx` con migración desde el interruptor de temblor y "reducir movimiento" actuales.

## 6. Interfaz y feedback
- Sección "Efectos visuales" en Ajustes con el **preajuste** y un panel de detalles; **vista previa en vivo** (una pequeña escena de prueba con un golpe de ejemplo).
- Indicador de rendimiento opcional (FPS) para depuración.

## 7. Accesibilidad
- Opción "Reducir movimiento" real (parallax detenido, sin zoom/temblor).
- Alto contraste y daltonismo afectan también a los efectos (los rayos usan blanco y un acento de la paleta segura).

## 8. Pruebas
- Preajustes: cada uno aplica exactamente su configuración.
- Migración de ajustes antiguos (temblor sí/no) a la intensidad.
- **Determinismo:** con efectos al máximo y al mínimo, la simulación produce el mismo estado final con la misma semilla.
- Límites: flashes por segundo y tope de partículas.

## 9. Hitos
1. `FxSettings` y migración. 2. `FxManager` y categorías con pools. 3. Cámara con intensidad. 4. Fondos con parallax por mundo. 5. Vista previa y equilibrado.

## 10. Riesgos y decisiones abiertas
- **Rendimiento en equipos modestos:** degradación elegante y prueba con CPU limitada.
- Que los efectos "oculten" información: los peligros siempre usan señales independientes del jugo (marca de aviso, línea de dash).
