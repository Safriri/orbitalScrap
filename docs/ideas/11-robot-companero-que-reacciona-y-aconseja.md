# 11 · Robot compañero que reacciona y aconseja

> **Resumen:** un **robot** vive en la base: **reacciona a tus compras**, comenta los resultados y da **consejos contextuales**. Es el narrador cercano del juego y un tutorial suave.

## 1. Decisión del autor
- **Robot que reacciona a tus compras y da consejos.**

## 2. Objetivo y sensaciones
- Dar **calidez y personalidad** a la base, sin ser pesado.
- Ayudar sin bloquear: consejos útiles y comentarios con humor.

## 3. Diseño detallado

### 3.1 Personaje
- Nombre propuesto: **Tuerca** (ES) / **Nut** (EN), distinto del Capitán Bolt para no confundirlos. Configurable en datos.
- Aspecto: cuerpo redondeado, ojos-pantalla con **5 expresiones** (neutral, contento, sorprendido, preocupado, dormido), una antena que oscila. Dibujo vectorial por código.
- Voz: **pitidos cortos** procedurales (Web Audio) que cambian de tono según la emoción; sin voz humana.

### 3.2 Reacciones a compras
- Cada compra o evento puede disparar una línea (probabilidad y prioridad por datos):
  - Primera compra de una rama, nodo caro, nodo máximo.
  - Reciclar la estación, subir de etapa de la base, desbloquear mundo.
  - Resultado de la tasación (mercado malo/bueno, jackpot).
  - Avería, jefe derrotado, racha récord.
  - Visitante llega o se va.
- **Memoria breve:** no repite una línea hasta pasadas 20 líneas distintas.

### 3.3 Consejos contextuales
- Reglas declarativas `condición → líneas`, evaluadas al **entrar en la base**:
| Condición | Consejo (ejemplo ES) |
|---|---|
| Sin mejoras de crítico y racha alta | "Con un poco de crítico, tus rayos harían estragos." |
| Alcance muy bajo y chatarra sin recoger | "Te quedas sin llegar a varias piezas. ¿Y si probamos un poco más de alcance?" |
| Mucha integridad perdida recurrente | "Tu casco sufre. Los cascos nuevos del taller aguantan más." |
| Créditos sin gastar durante varias expediciones | "Tienes créditos acumulados. ¿Compramos algo?" |
| Jefe cerca de aparecer | "Noto olor a jefe. Quizá un cebo de eclipse." |
- **Límite de molestia:** 1 mensaje por entrada a la base y **máximo 1 consejo cada 3 expediciones**. Ajuste: **Consejos: Normales / Pocos / Ninguno**.

### 3.4 Personalidad y afinidad
- **Afinidad** (0–100) sube al seguir sus consejos y al jugar; a ciertos niveles desbloquea **líneas especiales**, **mini-historias** sobre su origen (doc 16) y un **accesorio** cosmético.
- Estados de ánimo por contexto (cansado tras muchas expediciones seguidas, alegre tras jefes).

## 4. Datos y valores iniciales
```ts
interface RobotLine { id: string; trigger: TriggerId; cond?: Condition; priority: number; text: string; mood: Mood; cooldownLines: number; }
interface AdviceRule { id: string; when: Condition; lines: string[]; maxPerRuns: number; }
config.robot = { maxMessagesPerVisit: 1, adviceEveryRuns: 3, noRepeatLast: 20, bubbleSeconds: 5 };
```
- Texto siempre por **clave** (ES/EN, doc 19), longitud máxima **120 caracteres**.

## 5. Integración con el código existente
- Un `RobotService` en `src/ui/robot.ts` que escucha los **eventos** del juego (`purchase`, `appraisal`, `boss_defeated`, `breakdown`, `prestige`, `stage_up`).
- Las reglas de consejo leen el estado (`stats`, `save`) sin modificarlo.
- Estado persistente: `save.robot { affinity, seen: string[], settings }`.
- Se dibuja en el panel de la base (esquina inferior izquierda, sobre la marca de versión).

## 6. Interfaz y feedback
- **Burbuja de diálogo** con cola de prioridad, aparece 5 s y se oculta sola; pulsar sobre el robot muestra el último mensaje.
- Pitidos por emoción; cambia la cara y mueve la antena.
- Botón **Silenciar a Tuerca** para esa sesión.

## 7. Accesibilidad
- Todo el contenido es **texto**, con duración configurable ("Mensajes largos").
- El sonido tiene subtítulo implícito (el texto); opción de desactivar pitidos.

## 8. Pruebas
- Evaluación de condiciones de consejo con estados simulados.
- Cola de prioridad, memoria sin repetición y límites de frecuencia.
- Ajuste "Ninguno" no emite consejos (pero sí reacciones, configurable por separado).
- Validación de claves de texto ES/EN y longitud máxima.
- Afinidad: subida y desbloqueos por umbral.

## 9. Hitos
1. Servicio de eventos y 15 reacciones. 2. Dibujo, animación y burbuja. 3. Consejos contextuales. 4. Afinidad y accesorios. 5. Contenido ES/EN completo.

## 10. Riesgos y decisiones abiertas
- Evitar el efecto "clip molesto": límites estrictos y ajuste de frecuencia.
- Nombre definitivo del robot (propuesto Tuerca/Nut).
