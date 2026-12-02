# 19 · Idiomas: español e inglés

> **Resumen:** el juego se ofrece en **español** e **inglés** con selector de idioma, detección automática, formatos locales y un proceso para mantener ambos textos sincronizados.

## 1. Decisión del autor
- **Español e inglés.**

## 2. Objetivo y sensaciones
- Llegar a más jugadores (itch.io es internacional) con **una traducción natural**, no literal.
- Mantener el tono acogedor y los **juegos de palabras** adaptados.

## 3. Diseño detallado

### 3.1 Arquitectura
- Archivos `strings.es.ts` y `strings.en.ts` con **las mismas claves** (tipado: el inglés se declara con el tipo del español, de modo que **faltar una clave rompe la compilación**).
- Un módulo `t(key, params?)` con interpolación (`{n}`), **plurales** (`one/other`) y **formato de números** con `Intl.NumberFormat` según idioma.
- **Detección inicial:** `navigator.language` (`es*` → español, resto → inglés); el jugador puede cambiarlo en **Menú → Opciones → Idioma**, y se guarda.
- Cambio de idioma **inmediato**, sin recargar (se redibuja la UI).
- Los datos del juego (clientes, registros, logros, objetos) usan **claves de texto**, nunca cadenas sueltas.

### 3.2 Glosario (términos fijos)
| Español | English |
|---|---|
| Chatarra | Scrap |
| Tasación / Tasar la carga | Appraisal / Appraise the haul |
| Día lunar | Lunar day |
| Gancho | Hook |
| Créditos orbitales | Orbital credits |
| Reciclar la estación | Recycle the station |
| Núcleos reciclados | Recycled cores |
| Reliquia | Relic |
| Cebo | Bait |
| Pulso de energía | Energy pulse |
| Cadena de rayos | Chain lightning |
| Avería | Breakdown |
| Eclipse (jefe) | Eclipse |
| Taller | Workshop |
| Robot compañero (Tuerca) | Companion robot (Nut) |

### 3.3 Reglas de estilo
- **Español:** tono cercano, tuteo, "¡" y "¿" correctos, sin regionalismos fuertes.
- **Inglés:** frases cortas, voz cálida, sin traducción palabra por palabra; adaptar los chistes.
- **Límite de longitud:** el inglés suele ser más corto, pero se comprueba que **ningún texto desborde** botones y chips (ver doc 20).
- Evitar **género y número ambiguos** en etiquetas dinámicas ("Nivel {n}/{max}").

### 3.4 Contenido a localizar
Interfaz, árbol de habilidades, logros, encargos y diálogos, registros, consejos del robot, mensajes de error, página de itch.io (`docs/ITCH.md` bilingüe) y el README.

## 4. Datos y valores iniciales
```ts
type Locale = 'es' | 'en';
export const es = { menu: { play: 'Jugar' }, appraisal: { title: 'Tasación de la basura orbital de hoy' }, /* … */ } as const;
export const en: typeof es = { menu: { play: 'Play' }, appraisal: { title: "Today's orbital scrap appraisal" }, /* … */ };
config.i18n = { default: 'es', fallback: 'es', storageKey: 'locale' };
```
- Los **plurales** con función por idioma (`pluralize(locale, n, forms)`).

## 5. Integración con el código existente
- El módulo `src/ui/strings.ts` actual se convierte en `strings.es.ts` y se crea `strings.en.ts`; `t()` reemplaza los accesos directos.
- Los textos que hoy están en `index.html` (placeholders `{{...}}` ya existen) se sustituyen por el sistema de claves y se rellenan al arrancar y al cambiar de idioma.
- El selector de idioma va en el menú inicial y en Opciones. La **versión** y el **título** se tratan igual.

## 6. Interfaz y feedback
- Selector con banderas **no** (para evitar conflicto cultural) sino con **nombres**: "Español · English".
- La pestaña del navegador (`<title>`) y el `lang` del `<html>` cambian con el idioma.

## 7. Accesibilidad
- Atributo `lang` correcto para lectores de pantalla; `aria-label`s localizados.
- Tamaño de texto ajustable (ya previsto) también probado con inglés.

## 8. Pruebas
- **Paridad de claves:** un test recorre `es` y `en` y comprueba que son idénticas.
- Plurales y formatos numéricos en ambos idiomas.
- **Prueba de longitud:** textos críticos (botones, chips) no superan el límite por componente.
- El cambio de idioma redibuja la UI sin recargar y guarda la preferencia.
- Prueba de contrato HTML-código sigue en verde con claves.

## 9. Hitos
1. Módulo `t()` y extracción de cadenas actuales. 2. Inglés de la interfaz y el árbol. 3. Selector, detección y persistencia. 4. Contenido narrativo ES/EN. 5. Página de itch.io y README bilingües.

## 10. Riesgos y decisiones abiertas
- **Mantenimiento doble** del contenido narrativo: añadir texto en ES y EN en el mismo cambio, con el test de paridad.
- Revisión humana del inglés (idealmente por un hablante nativo) antes de publicar.
