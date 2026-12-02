export interface SalvageLog {
  id: string;
  world: 'graveyard' | 'wreckfield' | 'frostbelt';
  source: string;
  tag: 'diary' | 'manual' | 'letter' | 'note';
  title: { es: string; en: string };
  text: { es: string; en: string };
}

const stories: Record<SalvageLog['world'], [string, string, string, string][]> = {
  graveyard: [
    ['Café frío','Cold coffee','Dejé una taza junto al panel cuatro. Si alguien la encuentra, sigue tibia en mi memoria.','I left a cup beside panel four. If you find it, it is still warm in my memory.'],
    ['La antena','The antenna','La antena volvió a captar una canción. La estación entera fingió que no estaba llorando.','The antenna caught a song again. The whole station pretended it was not crying.'],
    ['Una silla vacía','An empty chair','Guardamos un sitio para quien vuelva. La silla hace un ruido terrible, pero ya es de la familia.','We saved a seat for whoever comes back. It squeaks terribly, but it is family now.'],
    ['Manual de remaches','Rivet manual','Aprieta los remaches en cruz. Si el martillo rebota, saluda: quizá solo quería ayudar.','Tighten the rivets in a cross. If the hammer bounces, say hello; perhaps it only wants to help.'],
    ['Foto desenfocada','Blurry photograph','No se ve quién sale en la foto. Al dorso pone: «Así estábamos todos los martes».','The person in the photo is blurry. The back says: “This is how we looked every Tuesday.”'],
    ['El panel cuatro','Panel four','El panel tiene una abolladura con forma de gato. Nadie recuerda haber tenido un gato.','The panel has a dent shaped like a cat. Nobody remembers having a cat.'],
    ['Radio de guardia','Night-watch radio','A las tres, la radio solo repite el pronóstico de ayer. Sigue siendo mejor que ningún pronóstico.','At three, the radio only repeats yesterday’s forecast. Still better than no forecast.'],
    ['Tornillo viajero','The wandering bolt','Puse el tornillo perdido en una caja. La caja apareció luego en el bolsillo de mi abrigo.','I put the missing bolt in a box. The box later appeared in my coat pocket.'],
    ['La lista de compra','Shopping list','Leche, filtros de aire y una estrella nueva para la ventana. La última no estaba en el catálogo.','Milk, air filters, and a new star for the window. The last one was not in the catalogue.'],
    ['Turno de mañana','Morning shift','La primera luz llega antes que el correo. A veces también trae noticias mejores.','The first light arrives before the mail. Sometimes it brings better news too.'],
    ['Una taza azul','The blue mug','La taza sobrevivió al impacto. La bebida no tuvo tanta suerte.','The mug survived the impact. The drink was less fortunate.'],
    ['Mapa de vuelta','Map home','Alguien marcó el camino de vuelta con puntitos amarillos. Son fáciles de seguir y difíciles de olvidar.','Someone marked the way home with yellow dots. Easy to follow, hard to forget.'],
    ['Luz encendida','A light left on','Dejé la luz de la ventana encendida por si alguien necesitaba encontrar la estación.','I left the window light on in case someone needed to find the station.'],
    ['Día 212','Day 212','El calendario se detuvo hace años. Aun así, alguien rodeó el día de cumpleaños con lápiz.','The calendar stopped years ago. Someone still circled a birthday in pencil.'],
    ['El gato dibujado','The drawn cat','No había gato a bordo. Ahora hay tres dibujos y una lista de nombres posibles.','There was no cat aboard. Now there are three sketches and a list of possible names.'],
    ['Silencio orbital','Orbital silence','Cuando los motores callan, se oye el casco enfriándose. Suena como alguien que piensa.','When the engines go quiet, the hull cools with a sound like someone thinking.'],
    ['Una canción corta','A short song','La canción dura ocho segundos. La repetimos tantas veces que ya parece larga.','The song lasts eight seconds. We played it so often it feels long now.'],
    ['Pieza devuelta','A returned part','El panel volvió limpio y con una nota de gracias. La nota estaba escrita en el reverso de un recibo.','The panel came back clean with a thank-you note on the back of a receipt.'],
    ['Ración extra','An extra ration','Guardé una ración para el siguiente turno. El siguiente turno guardó una para mí.','I saved a ration for the next shift. The next shift saved one for me.'],
    ['Promesa pequeña','A small promise','Prometimos reparar cada luz que encontráramos. No sabíamos que habría tantas.','We promised to fix every light we found. We did not know there would be so many.'],
  ],
  wreckfield: [
    ['El motor canta','The engine sings','El motor tararea cuando se calienta. Le damos unos minutos antes de pedirle silencio.','The engine hums when it warms up. We give it a few minutes before asking for quiet.'],
    ['Caja de herramientas','Toolbox','Falta la llave pequeña. La grande insiste en que puede hacer el trabajo de dos.','The small wrench is missing. The large one insists it can do two jobs.'],
    ['Carta sin enviar','Unsent letter','«Estoy bien. La estación es ruidosa y la comida es rara. Te guardé el lado bueno de la manta».','“I am fine. The station is loud and the food is odd. I saved you the good side of the blanket.”'],
    ['El último tornillo','The last bolt','El casco dejó de vibrar al apretarlo. El mecánico también dejó de vibrar, pero por motivos distintos.','The hull stopped rattling after the bolt was tightened. The mechanic stopped rattling for other reasons.'],
    ['Canción de radio','Radio song','La radio encontró una melodía entre dos tormentas. La guardamos para los días tranquilos.','The radio found a tune between two storms. We saved it for quieter days.'],
    ['Ventana empañada','Foggy window','Alguien escribió «hola» en el vaho. Desde fuera respondieron con una estrella.','Someone wrote “hello” in the fog. From outside, a star answered.'],
    ['Recibo de mercado','Market receipt','Dos filtros, una linterna y una pera. La pera no llegó al inventario.','Two filters, a lamp, and a pear. The pear never made it to inventory.'],
    ['Plano doblado','Folded blueprint','El plano tiene cuatro dobleces y una mancha de sopa. Las medidas siguen siendo precisas.','The blueprint has four folds and a soup stain. The measurements are still precise.'],
    ['La boya naranja','The orange buoy','La boya marcaba una ruta segura. Alguien le pintó una sonrisa para que no se sintiera sola.','The buoy marked a safe route. Someone painted a smile so it would not feel lonely.'],
    ['Reparación provisional','Temporary repair','La cinta aguanta hasta mañana. Llevamos once mañanas diciendo lo mismo.','The tape will hold until tomorrow. We have said that for eleven tomorrows.'],
    ['Un mapa húmedo','A damp map','Las rutas se corrieron con la lluvia de fragmentos. La nota al margen no: «vuelve a casa».','The routes blurred in the debris rain. The note did not: “come home.”'],
    ['La silla del piloto','The pilot’s chair','La silla rechina al girar a la izquierda. Lo llamamos copiloto para no herir sus sentimientos.','The chair squeaks when turning left. We call it co-pilot to spare its feelings.'],
    ['Correo atrasado','Late mail','El mensaje llegó tres años tarde y aun así decía: «¿has llegado bien?».','The message arrived three years late and still asked, “Did you get there safely?”'],
    ['La caja musical','Music box','La caja solo tiene una nota. Tuerca la considera una canción completa.','The box has only one note. Nut considers it a complete song.'],
    ['Taza prestada','Borrowed mug','La taza pertenece a alguien llamado Vega. Nadie conoce a Vega, pero la lavamos cada día.','The mug belongs to someone named Vega. Nobody knows Vega, but we wash it every day.'],
    ['Manual de calma','Calm manual','Si todo parpadea, respira. Si tú parpadeas, revisa el filtro de polvo.','If everything flashes, breathe. If you flash, check the dust filter.'],
    ['El lado bueno','The good side','En cada manta hay un lado bueno. La tripulación tardó dos semanas en ponerse de acuerdo.','Every blanket has a good side. The crew needed two weeks to agree which one.'],
    ['Una visita','A visitor','El visitante no compró nada. Dejó una mandarina y preguntó si la estación estaba feliz.','The visitor bought nothing. They left a mandarin and asked if the station was happy.'],
    ['Una promesa al motor','A promise to the engine','«Te arreglaré cuando vuelva». El motor lleva años guardando la frase como combustible.','“I will fix you when I return.” The engine has kept those words as fuel for years.'],
    ['La ruta de casa','The route home','Al final de la ruta había una luz encendida. Alguien había cumplido la promesa.','At the end of the route, a light was on. Someone had kept the promise.'],
  ],
  frostbelt: [
    ['Hielo paciente','Patient ice','El hielo no guarda secretos; los conserva. La diferencia se entiende al encontrar una foto dentro.','Ice does not keep secrets; it preserves them. You understand the difference when you find a photo inside.'],
    ['Última guardia','Last watch','La guardia terminó sin alarmas. Nadie supo qué hacer con tanto silencio, así que pusimos agua para té.','The watch ended without alarms. Nobody knew what to do with the quiet, so we put the kettle on.'],
    ['Luz en la ventana','A light in the window','Si la estación vuelve a encenderse, deja una luz en la ventana. Alguien estará buscando el camino.','If the station lights up again, leave a light in the window. Someone will be trying to find the way.'],
    ['Guantes prestados','Borrowed gloves','Los guantes cambiaron de dueño tantas veces que ahora tienen más recuerdos que dedos.','The gloves changed hands so often they have more memories than fingers.'],
    ['Copo en un frasco','A flake in a jar','Guardamos un copo para enseñarlo en primavera. Todavía estamos esperando la primavera.','We saved a snowflake to show in spring. We are still waiting for spring.'],
    ['Carta bajo el hielo','Letter beneath the ice','La letra se conserva mejor que el papel. El mensaje dice: «no olvides comer algo caliente».','The handwriting survived better than the paper. It says, “Remember to eat something warm.”'],
    ['Reloj parado','Stopped clock','El reloj se detuvo a las 04:17. Tuerca lo ajusta cada mañana, por si hoy decide avanzar.','The clock stopped at 4:17. Nut resets it every morning in case today it decides to move.'],
    ['La estrella más cercana','The nearest star','Desde aquí, las estrellas parecen quietas. Sabemos que también están haciendo todo lo posible.','From here, the stars look still. We know they are doing their best too.'],
    ['Caldo de emergencia','Emergency broth','La receta pide tres ingredientes. Solo encontramos dos; el tercero fue una conversación larga.','The recipe calls for three ingredients. We found two; the third was a long conversation.'],
    ['Huella congelada','Frozen footprint','Una huella pequeña cruza el polvo de hielo y termina junto a una puerta abierta.','A small footprint crosses the ice dust and ends beside an open door.'],
    ['El mapa estelar','Star map','El mapa tiene una ruta marcada con lápiz amarillo y una nota: «por aquí se ve el amanecer».','The map marks a route in yellow pencil: “You can see the sunrise from here.”'],
    ['La campanilla','The little bell','La campanilla suena cuando sube la temperatura. También suena si alguien la mira con cariño.','The bell rings when the temperature rises. It also rings when someone looks at it kindly.'],
    ['Abrigo grande','Oversized coat','El abrigo era enorme para su dueño. Ahora abriga a dos personas y un robot pequeño.','The coat was enormous for its owner. Now it keeps two people and a small robot warm.'],
    ['Vaho','Breath on glass','Alguien dibujó una luna en el cristal. La luna real apareció justo después, quizá por educación.','Someone drew a moon on the glass. The real moon appeared right after, perhaps to be polite.'],
    ['Un día sin viento','A windless day','No hubo ráfagas durante toda la jornada. La tripulación celebró el extraño evento con una siesta.','There were no gusts all day. The crew celebrated the rare event with a nap.'],
    ['La canción de Tuerca','Nut’s song','Tuerca guarda una melodía de cuatro notas. Dice que era la canción favorita de su estación hermana.','Nut keeps a four-note melody. It was the favourite song at its sister station.'],
    ['Bolsillo secreto','Secret pocket','El bolsillo escondía una semilla seca. Nadie sabe de qué planta era, pero todos la cuidaron.','The pocket held a dry seed. Nobody knows what it grew into, but everyone kept it safe.'],
    ['La segunda taza','The second cup','Había dos tazas en la mesa y una sola persona. La otra taza siempre tenía el asiento de enfrente.','There were two mugs on the table and one person. The other mug always had the seat opposite.'],
    ['La vuelta','The return','La puerta exterior se abrió sin atascarse. Al otro lado, alguien había dejado una manta doblada.','The outer door opened without sticking. Someone had left a folded blanket on the other side.'],
    ['Mañana','Tomorrow','Mañana repararemos la antena. Después llamaremos a casa. La nota termina con una sonrisa dibujada.','Tomorrow we will fix the antenna. Then we will call home. The note ends with a hand-drawn smile.'],
  ],
};

const sourceByWorld: Record<SalvageLog['world'], string[]> = {
  graveyard: ['golden','satellite','comet_core','hostile_small','fragment'],
  wreckfield: ['golden','satellite','comet_core','hostile_medium','explosive'],
  frostbelt: ['comet_core','frozen_satellite','golden','ice_spike','hostile_large'],
};

export const SALVAGE_LOGS: SalvageLog[] = Object.entries(stories).flatMap(([world, entries]) =>
  entries.map(([titleEs, titleEn, textEs, textEn], index) => ({
    id: `${world}_log_${String(index + 1).padStart(2, '0')}`,
    world: world as SalvageLog['world'],
    source: sourceByWorld[world as SalvageLog['world']][index % sourceByWorld[world as SalvageLog['world']].length]!,
    tag: (['diary','manual','letter','note'] as const)[index % 4]!,
    title: { es: titleEs, en: titleEn }, text: { es: textEs, en: textEn },
  })),
);

export function unlockLog(world: string, unlocked: string[], random: () => number): SalvageLog | null {
  const available = SALVAGE_LOGS.filter((log) => log.world === world && !unlocked.includes(log.id));
  return available[Math.floor(random() * available.length)] ?? null;
}
