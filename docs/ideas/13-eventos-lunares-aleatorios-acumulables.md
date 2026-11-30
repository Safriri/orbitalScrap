# 13 · Eventos lunares aleatorios y acumulables

> **Resumen:** las **fases lunares** otorgan bonus, pero no por calendario fijo: aparecen como **eventos aleatorios** al empezar cada expedición y **se pueden acumular varios** a la vez. Dan variedad y sorpresas buenas.

## 1. Decisión del autor
- Bonus por **fases lunares**, pero como **evento aleatorio**, **acumulables varios**.

## 2. Objetivo y sensaciones
- Que cada día lunar tenga **algo diferente** sin ser un calendario rígido.
- Que acumular eventos genere **"días especiales"** memorables (mucha suerte, mucha emoción).

## 3. Diseño detallado

### 3.1 Cómo se generan
- Al **empezar cada expedición**, para cada evento del catálogo se tira un dado independiente con su probabilidad base (≈ 10–18 %). Se pueden activar **0, 1, 2 o 3** eventos a la vez (tope **3**).
- Los eventos duran **toda la expedición** (algunos solo una ventana de tiempo marcada en datos).
- Se anuncian con un **cartel** al empezar y se muestran como **iconos de luna** en el HUD.
- RNG **sembrado por día lunar** (reproducible, coherente con la ronda diaria y el almanaque).

### 3.2 Catálogo inicial
| Evento | Probabilidad | Efecto |
|---|---:|---|
| **Luna nueva** | 12 % | Chatarra dorada ×2 y reliquias +10 %; visibilidad menor (viñeta oscura suave) |
| **Cuarto creciente** | 16 % | −10 % recarga del gancho |
| **Luna llena** | 12 % | +25 % de valor de la chatarra y fondo más luminoso |
| **Cuarto menguante** | 16 % | +40 px de radio del imán y +8 % de velocidad de la nave |
| **Eclipse parcial** | 8 % | Umbral del jefe −20 % y +3 s cuando aparece el jefe |
| **Marea alta** | 12 % | +30 % de densidad de chatarra |
| **Luna de sangre** | 6 % | Hostiles ×1,5 pero **créditos ×1,5** (riesgo/recompensa); no aparece si el daño por choque está desactivado |
| **Luna azul** (muy rara) | 3 % | Todos los eventos activos duplican su efecto |

### 3.3 Acumulación
- Los efectos del mismo estadístico se **suman** dentro del grupo "eventos" y luego se aplican como una capa multiplicativa **antes** de los topes globales.
- Topes: valor ×1,8 máximo por eventos; cooldown −30 % máximo; densidad ×1,6 máxima.
- **Sinergias:** "Luna azul" duplica a los demás; "Eclipse" + "Luna nueva" favorece la caza de jefes y doradas.
- **Conflictos:** "Luna nueva" y "Luna llena" **no** coinciden (se resuelve con prioridad por datos).

### 3.4 Almanaque (nodo `almanac`)
- La previsión de las próximas 3 expediciones se calcula con la misma semilla, por lo que es **fiable**. Se muestra en la base como una fila de lunas.

## 4. Datos y valores iniciales
```ts
interface LunarEventDef {
  id: string; icon: string; chance: number; durationSeconds?: number;
  effects: StatEffect[]; excludes?: string[]; priority: number; requiresDamage?: boolean;
}
config.lunar = { maxActive: 3, caps: { valueMult: 1.8, cooldownMult: 0.7, densityMult: 1.6 } };
```

## 5. Integración con el código existente
- `src/game/systems/lunar.ts` (lógica pura) llamada desde `Simulation.start(options)`.
- `deriveStats`: nueva capa **`lunar`** (entre consumibles y reliquias).
- Los eventos de la expedición del doc 05/04 y los consumibles siguen funcionando igual.
- Estado en la partida: `state.lunar: string[]` (no se guarda; se recalcula con la semilla del día).

## 6. Interfaz y feedback
- Cartel de inicio ("Hoy: Luna llena + Marea alta") y iconos con **tooltip** (en pausa).
- Cambios visuales discretos: fondo más luminoso o más oscuro, luna dibujada en la esquina.
- Sonido: campanilla suave por evento; acorde especial para "Luna azul".

## 7. Accesibilidad
- Cada evento tiene **icono con forma distinta y nombre en texto**.
- "Luna de sangre" muestra aviso de riesgo en texto y no se activa con daño desactivado.
- "Luna nueva" no reduce la visibilidad por debajo de un contraste mínimo y se puede atenuar con "Reducir efectos".

## 8. Pruebas (RNG sembrado)
- Con la misma semilla se obtienen los mismos eventos; con otra, distintos.
- Tope de 3 eventos y exclusiones.
- Acumulación y topes por estadístico, incluida la "Luna azul".
- Previsión del almanaque coincide con la expedición real.
- "Luna de sangre" no aparece con el daño desactivado.

## 9. Hitos
1. Generación y capa `lunar`. 2. Cinco eventos de estadística. 3. HUD y carteles. 4. Eventos especiales (sangre, azul). 5. Almanaque.

## 10. Riesgos y decisiones abiertas
- **Acumulaciones extremas** (muchos bonus a la vez): topes y simulación de economía.
- Equilibrar con los eventos de ronda del roadmap (meteoritos, tormenta solar): estos son **eventos de mundo**, los lunares son **modificadores de la expedición**.
