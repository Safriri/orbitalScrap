# 09 · Encargos de clientes con personalidad y diálogos

> **Resumen:** en la base, **clientes recurrentes** piden encargos con **diálogos** cortos y carácter propio. Cumplirlos da créditos, objetos únicos y **confianza**, que abre nuevas conversaciones. Es el principal vehículo narrativo del juego (junto con el robot y los registros).

## 1. Decisión del autor
- **Encargos de clientes con personalidad y diálogos.**

## 2. Objetivo y sensaciones
- Dar un **motivo humano** para elegir un mundo o una táctica ("Doña Aurora quiere paneles solares").
- Que cada cliente tenga **voz propia**, humor y una pequeña historia que se desvela poco a poco.
- Mantener el ritmo del juego: los encargos **guían** pero no obligan.

## 3. Diseño detallado

### 3.1 Clientes
| Cliente | Personalidad | Pide sobre todo |
|---|---|---|
| **Doña Aurora** | Astronauta jubilada, cálida y nostálgica | Paneles y piezas con valor sentimental |
| **Capitán Bolt** | Ex-minero gruñón, seco y noble | Chatarra pesada, derrotar jefes |
| **Pip** | Niño inventor, entusiasta e impaciente | Piezas raras, muchas y rápidas |
| **Dra. Vega** | Científica meticulosa y algo pedante | Muestras concretas (núcleos de cometa, hielo) |
| **Madame Nébula** | Coleccionista excéntrica y teatral | Chatarra dorada y reliquias |
| **El Mayorista** | Comerciante astuto, siempre regatea | Volumen: créditos y cantidades |
- Cada cliente tiene **retrato vectorial** simple (formas planas, 3 expresiones) y un **color de acento** distinto.

### 3.2 Encargo
- **Estructura:** diálogo de petición (2–4 líneas) → **objetivo** → recompensa → diálogo de cierre.
- **Tipos de objetivo** (declarativos): recoger X de un tipo en una expedición, romper N objetos, derrotar a un jefe, alcanzar una racha, sobrevivir sin daño, usar un consumible concreto, completar en un mundo.
- **Recompensas:** créditos (proporcionales al botín medio), consumibles, planos de pieza de nave, reliquias de colección, cosméticos y **puntos de confianza**.
- **Tablón de encargos** (pestaña nueva de la base): hasta **3 encargos activos** a la vez; se renuevan cada **3 días lunares** o al completarlos (nunca se pierde nada: **sin penalización** por no cumplir).
- **Plazo opcional** (en días lunares) solo en encargos de bonificación; al vencer simplemente desaparecen.

### 3.3 Confianza
- Cada cliente tiene **nivel de confianza** (0–5). Los encargos suben puntos; los niveles desbloquean: **diálogos nuevos**, encargos más largos y recompensas especiales (ejemplo: nivel 3 de Pip da el plano del casco T3).
- Un **mensaje final** (carta) llega al alcanzar el nivel máximo (se archiva en los registros, doc 16).

### 3.4 Diálogos
- Formato de datos **por claves** (no texto suelto): `client.aurora.request.panels.1` etc., con texto ES/EN (doc 19).
- Voz y longitud: **máximo 140 caracteres por línea**, humor suave, sin insultos; cada cliente tiene su **muletilla** ("¡Pues claro, jovencito!" de Bolt, "¡Chispa!" de Pip).
- Reproducción con **efecto de escritura** (saltable con clic o tecla) y velocidad ajustable en Ajustes.

## 4. Datos y valores iniciales
```ts
interface ClientDef { id: string; name: string; accent: string; portrait: string; trust: TrustReward[]; }
interface CommissionTemplate {
  id: string; client: string; minTrust: number; worldIds?: string[];
  objective: { kind: ObjectiveKind; target: string; amount: number; scope: 'expedition' | 'total' };
  reward: { credits: number; items?: string[]; trust: number };
  text: { ask: string[]; done: string[] };   // claves de texto
  deadlineDays?: number;
}
config.commissions = { slots: 3, refreshDays: 3, rewardRatio: 0.35 /* del botín medio */ };
```

### Ejemplos de encargos (diez)
1. Aurora: "Tráeme **12 paneles solares** del Cementerio" (mundo 1, 1 expedición).
2. Bolt: "Derrota al Chatarrero **sin recibir daño**."
3. Pip: "Rompe **30 piezas** en una sola expedición."
4. Vega: "Necesito **3 núcleos de cometa** (mundo 3)."
5. Madame Nébula: "Quiero **una reliquia** que no tenga mi colección."
6. El Mayorista: "Reúne **500 de chatarra** en una expedición."
7. Aurora: "Consigue una racha de **25**."
8. Bolt: "Rompe **5 asteroides hostiles**."
9. Pip: "Usa el **Cebo dorado** y encuentra una dorada."
10. Vega: "Completa una expedición **sin usar el pulso**."

### Muestra de diálogo (ES)
- **Aurora:** "Mi marido guardaba un panel de la vieja Estación Alba. Si pudieras encontrar parecidos... me haría tanta ilusión."
- **Bolt:** "No pido milagros. Pido chatarra de la buena y que no me hagas esperar, muchacho."

## 5. Integración con el código existente
- Nueva pestaña "Encargos" en la base y estado `save.commissions` con progreso y confianza.
- Objetivos evaluados con el sistema de **eventos** de la simulación (`break`, `pickup`, `boss_defeated`, `hit_taken`).
- Las plantillas se validan con el **test de tablas** (clientes y claves de texto existentes en ES y EN).
- Las recompensas usan los mismos canales que el resto (créditos, inventario, planos, colección).

## 6. Interfaz y feedback
- Tarjeta de encargo con retrato, objetivo y recompensa; barra de progreso; diálogo en cuadro con tecla/clic para avanzar.
- Notificación al completar y sonido cálido; el robot comenta la entrega (doc 11).

## 7. Accesibilidad
- Texto grande ajustable, velocidad de escritura configurable y opción de **mostrar todo el diálogo de golpe**.
- Los objetivos no dependen del color; se describen en palabras.

## 8. Pruebas
- Evaluación de cada tipo de objetivo con eventos simulados.
- Renovación cada 3 días lunares y límite de 3 activos.
- Confianza: subida, niveles y desbloqueos.
- Validación de datos: toda clave de texto existe en ES y EN y no hay encargos huérfanos.
- Recompensa proporcional al botín medio con tope.

## 9. Hitos
1. Estado, tablón y 6 plantillas sin diálogo. 2. Evaluación de objetivos por eventos. 3. Diálogos y retratos. 4. Confianza y recompensas únicas. 5. 30 plantillas y equilibrado.

## 10. Riesgos y decisiones abiertas
- **Carga de escritura** (ES/EN): empezar con 6 clientes y 30 encargos y crecer.
- Que los encargos no impongan un camino único: siempre hay al menos uno "fácil" disponible.
