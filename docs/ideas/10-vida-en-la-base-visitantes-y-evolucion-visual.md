# 10 · Vida en la base: visitantes y evolución visual

> **Resumen:** la base deja de ser una pantalla estática. Aparecen **visitantes y mercaderes** con ofertas temporales y la **estación evoluciona visualmente** a medida que el jugador progresa.

## 1. Decisión del autor
- Vida en la base: **visitantes y mercaderes** y **evolución visual de la base** al mejorar.

## 2. Objetivo y sensaciones
- Sensación de **lugar vivo y propio** que crece contigo.
- Dar **razones para volver a la base** con curiosidad ("¿quién habrá llegado?").

## 3. Diseño detallado

### 3.1 Visitantes
- Tras cada expedición hay `35 %` de probabilidad de que llegue **un visitante** (máximo **1** presente). Se queda **3 días lunares** y luego se marcha.
- Tipos:
| Visitante | Qué ofrece |
|---|---|
| **Mercader errante** | Consumibles (cebos/mejoras) con descuento, 3 ofertas rotativas |
| **Coleccionista** | Compra una **reliquia de colección** a cambio de créditos o planos |
| **Mecánico viajero** | −25 % al precio de piezas de nave durante su estancia |
| **Inspector** | Ofrece un **encargo especial** con recompensa alta |
| **Chatarrero fantasma** (raro) | Cuenta una anécdota y regala una pieza cosmética |
- Al llegar: **cartel y sonido** en la base; el visitante aparece dibujado junto a la estación con una **burbuja** de diálogo.
- Los visitantes usan el **mismo sistema de diálogos** que los clientes (doc 09), ES/EN.

### 3.2 Evolución visual de la base
- La estación tiene **6 etapas** que dependen de una **puntuación de progreso**: niveles del árbol + mundos desbloqueados + jefes derrotados + reciclajes.
| Etapa | Nombre | Punto de entrada | Qué se añade al dibujo |
|---:|---|---:|---|
| 1 | Contenedor | 0 | Contenedor, una luz, la nave |
| 2 | Taller | 25 | Brazo robótico, dos antenas, banco de trabajo |
| 3 | Estación pequeña | 80 | Módulo de cristal, panel solar, hangar |
| 4 | Estación media | 180 | Anillo giratorio, drones paseando |
| 5 | Estación grande | 350 | Torre de comunicaciones, jardín hidropónico |
| 6 | Nodo orbital | 600 | Aurora artificial, flota decorativa |
- El **robot compañero** (doc 11) aparece y se mueve por la base.
- Los **cosméticos** de estación (por logros/prestigio) cambian color de luces y banderines.
- Todo se **dibuja por código** (formas vectoriales en capas), con **parallax** suave y luces con parpadeo lento.

## 4. Datos y valores iniciales
```ts
interface VisitorDef { id: string; weight: number; stayDays: number; stock?: StockRule[]; dialogue: string; }
interface BaseStageDef { id: number; minScore: number; layers: string[]; }
config.base = { visitorChance: 0.35, visitorStayDays: 3, maxVisitors: 1,
                stages: [0, 25, 80, 180, 350, 600] };
// puntuación = Σ niveles del árbol + 10 × mundos desbloqueados + 15 × jefes + 40 × reciclajes
```

## 5. Integración con el código existente
- El fondo de la base ya es un canvas ambiental; añadir **capas de etapa** (`render/layers/base-*.ts`).
- Visitantes: estado `save.visitor { id, daysLeft, stock }` y una pestaña/panel "Visitante" que aparece solo cuando hay uno.
- La probabilidad usa RNG sembrado por día lunar.
- Los precios de visitantes se calculan con `costBase` de consumibles (doc 05).

## 6. Interfaz y feedback
- Aviso al volver: "Ha llegado un mercader". Icono en la cabecera mientras esté.
- Transición animada al subir de etapa (el robot lo celebra, doc 11).
- Sonido ambiental de la base según etapa (doc 17).

## 7. Accesibilidad
- Animaciones ambientales se **detienen** con "Reducir movimiento"; el contenido interactivo no depende de ellas.
- Las ofertas y diálogos son accesibles por teclado y texto.

## 8. Pruebas
- Probabilidad y estancia del visitante con RNG sembrado (máximo 1, 3 días).
- Puntuación de progreso y etapas correctas en los umbrales.
- Stock y precios de visitantes con límites.
- Dibujo por etapa sin errores (prueba de humo con jsdom: ninguna etapa lanza al dibujar).
- Guardado y migración del visitante activo.

## 9. Hitos
1. Puntuación y etapas 1–3. 2. Visitante mercader con ofertas. 3. Resto de visitantes. 4. Etapas 4–6 y drones/robot en escena. 5. Cosméticos de estación.

## 10. Riesgos y decisiones abiertas
- Mantener el dibujo **ligero** (no más de 2 ms por fotograma en la base).
- Evitar que la visita aleatoria deje al jugador sin una opción que necesita: siempre hay un **mercado fijo** mínimo.
