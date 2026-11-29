# 04 · Reliquias de chatarra dorada

> **Resumen:** la **chatarra dorada**, rara y veloz, puede soltar **reliquias**: modificadores aleatorios que duran **una expedición** y se combinan entre sí. Añaden la parte _roguelike_ del juego sin tocar el progreso permanente.

## 1. Decisión del autor

- Reliquias **raras que caen de chatarra dorada**.

## 2. Objetivo y sensaciones

- Dar **emoción de descubrimiento** dentro de cada expedición: "¡ha caído una buena!".
- Crear **builds improvisadas** por expedición (combinaciones de reliquias) y razones para cazar chatarra dorada.
- Mantener la **economía estable**: las reliquias son temporales y con topes.

## 3. Diseño detallado

### 3.1 Chatarra dorada

- Objeto raro (`golden`): vida baja, **valor ×10**, cruza la pantalla rápido y desaparece a los 6–8 s si no se rompe (con un aviso de brillo y un sonido de campanilla al aparecer).
- Peso base bajo (≈ 3 % de apariciones); sube con el nodo `treasure` y con cebos (doc 05). **Tope: 1 dorada a la vez**.
- Al romperse: **probabilidad de reliquia** `25 %` (suma con mejoras; tope 60 %) y siempre suelta su valor.

### 3.2 Reliquias

- Al soltarse, la reliquia **aparece como pieza brillante** que hay que **recoger** (flota 6 s). Si no se recoge, se pierde.
- Al recogerla, se elige **al azar** entre las no poseídas, según la **rareza**: Común 60 %, Rara 30 %, Épica 10 %.
- **Capacidad:** 3 reliquias por expedición (base). Un nodo o cebo añade una ranura. Si no hay hueco, se ofrece **sustituir** una (decisión rápida con el tiempo pausado 5 s, o descartar).
- Duran **solo esa expedición**. Las reliquias descubiertas se registran en la **colección** (enciclopedia), sin bonus permanente salvo los hitos de colección (doc 14).

### 3.3 Catálogo inicial (24 reliquias)

| Rareza | Nombre                 | Efecto                                          |
| ------ | ---------------------- | ----------------------------------------------- |
| Común  | Imán de bolsillo       | +40 px de radio del imán                        |
| Común  | Reloj de arena         | +4 s de expedición                              |
| Común  | Remache extra          | +25 de integridad máxima                        |
| Común  | Guantes de tasador     | +8 % créditos de la expedición                  |
| Común  | Lente rayada           | +4 pp de probabilidad crítica                   |
| Común  | Carrete ligero         | −8 % de recarga del gancho                      |
| Común  | Pila usada             | −10 % recarga del pulso                         |
| Común  | Bolsa de remiendos     | Cura 5 de integridad cada 10 s                  |
| Rara   | Pararrayos             | +1 salto de rayo                                |
| Rara   | Cable dorado           | +20 % daño del gancho                           |
| Rara   | Brújula del chatarrero | Marca con aura la chatarra especial             |
| Rara   | Escudo de hielo        | Bloquea el primer golpe de cada 12 s            |
| Rara   | Red de araña           | Las piezas se atraen solas desde +60 px         |
| Rara   | Doble o nada           | Los fragmentos valen ×2 pero los trozos ×0,75   |
| Rara   | Brasas                 | Las roturas dejan fuego que daña 4 s a cercanos |
| Rara   | Metrónomo              | La racha decae un 40 % más despacio             |
| Épica  | Corazón de la tormenta | La tormenta de rayos tiene enfriamiento 3 s     |
| Épica  | Pulso doble            | El pulso se lanza dos veces seguidas            |
| Épica  | Marea de oro           | Dorada: +30 % apariciones y +20 % de reliquia   |
| Épica  | Casco de cometa        | Invulnerable 2 s al empezar y +40 de integridad |
| Épica  | Fisión                 | Cada rotura de bloque suelta +1 pieza           |
| Épica  | Segunda oportunidad    | Una vez, evita la avería con 30 % de vida       |
| Épica  | Sonda de eclipse       | El jefe aparece con −35 % de umbral             |
| Épica  | Alquimia               | Cada 20 piezas recogidas, +1 pieza dorada       |

- Reglas de **sinergia/conflicto** en datos: `excludes: [id]` (por ejemplo "Doble o nada" excluye "Compactador mejorado").
- Todas se aplican a través de `deriveStats` con una capa nueva **`relics`**, para no mezclar con el árbol.

## 4. Datos y valores iniciales

```ts
interface RelicDef {
  id: string;
  rarity: 'common' | 'rare' | 'epic';
  effects: { stat: StatKey; kind: 'add' | 'mult'; value: number }[];
  hooks?: ('onBreak' | 'onPickup' | 'onHit' | 'timer')[];
  excludes?: string[];
}
config.relics = {
  slots: 3,
  dropChance: 0.25,
  dropChanceCap: 0.6,
  pickupSeconds: 6,
  rarityWeights: { common: 60, rare: 30, epic: 10 },
};
```

## 5. Integración con el código existente

- `debris.ts` (rotura): si el objeto es `golden`, tirar la probabilidad de reliquia con RNG sembrado.
- Estado: `state.relics: string[]` y `state.relicDrops` (piezas flotantes). Se vacía al empezar cada expedición.
- `deriveStats(save, relics)`: la capa de reliquias se suma **después** del árbol y antes de caps finales.
- Colección: `save.relicsSeen: string[]` (permanente) para la enciclopedia.

## 6. Interfaz y feedback

- **Bandeja de reliquias** en el HUD (3 iconos con forma distinta por rareza, no solo color) con tooltip al pasar el ratón (el HUD ignora el puntero, por lo que el detalle se ve en la pausa o en el resumen).
- Al recoger: cartel breve con nombre y efecto, brillo dorado y campanilla.
- Resumen de expedición: reliquias usadas y colección nueva ("¡Nueva: Pararrayos!").
- En ambientes del sonido: acorde brillante al soltar la reliquia.

## 7. Accesibilidad

- Rareza indicada por **forma del marco y texto** ("Común/Rara/Épica"), no solo color.
- Decisión de sustituir: el tiempo pausa durante 5 s y no hay prisa; opción "Pausar siempre al ofrecer reliquia".

## 8. Pruebas (RNG sembrado)

- Probabilidad de caída y tope; reparto por rareza sobre muchas semillas.
- No se repiten reliquias poseídas; `excludes` se respeta.
- Capacidad y sustitución; al terminar la expedición la lista se vacía.
- Efectos de cada reliquia en `deriveStats` (un test por reliquia con efecto de estadística).
- Colección permanente se actualiza una sola vez por reliquia.

## 9. Hitos

1. Chatarra dorada y su tabla de aparición. 2. Caída y recogida de reliquias. 3. Capa `relics` en `deriveStats` y 8 reliquias de estadística. 4. Reliquias con ganchos de eventos. 5. Colección, resumen y equilibrado.

## 10. Riesgos y decisiones abiertas

- Reliquias con **ganchos de evento** (Brasas, Fisión) complican las pruebas: implementarlas al final.
- Riesgo de **desequilibrio** por combinaciones (Pararrayos + Metrónomo): topes globales por estadística (por ejemplo, +6 saltos máximos).
- Decidir si el jefe garantiza una reliquia (propuesto: sí, una épica la primera vez).
