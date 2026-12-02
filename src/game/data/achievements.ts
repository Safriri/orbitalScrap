export interface AchievementDef {
  id: string;
  category: string;
  title: string;
  description: string;
  stat?: string;
  gte?: number;
  flag?: string;
  reward: string;
  secret?: boolean;
}

const rows: [string, string, string, number, string][] = [
  ['first_expedition','Primeros pasos','Completa tu primera expedición',1,'paint_silver'],
  ['first_purchase','Primeros pasos','Compra tu primera mejora',1,'decal_star'],
  ['first_appraisal','Primeros pasos','Tasa tu primera carga',1,'trail_spark'],
  ['first_boss','Primeros pasos','Derrota a tu primer jefe',1,'skin_full_moon'],
  ['break_100','Chatarra','Rompe 100 objetos',100,'paint_coral'],
  ['break_1000','Chatarra','Rompe 1.000 objetos',1000,'decal_crater'],
  ['break_10000','Chatarra','Rompe 10.000 objetos',10000,'trail_bubbles'],
  ['scrap_5000','Chatarra','Recoge 5.000 unidades de chatarra',5000,'paint_mint'],
  ['combo_25','Combate','Alcanza una racha de 25',25,'trail_comet'],
  ['combo_50','Combate','Alcanza una racha de 50',50,'trail_aurora'],
  ['hostile_10','Combate','Destruye 10 asteroides hostiles',10,'decal_badge'],
  ['boss_no_damage','Combate','Derrota un jefe sin recibir daño',1,'hook_chain'],
  ['world_2','Exploración','Desbloquea Naufragios',1,'paint_blue'],
  ['world_3','Exploración','Desbloquea Escarcha',1,'decal_moon'],
  ['events_1','Exploración','Sobrevive a un evento lunar',1,'trail_coins'],
  ['events_8','Exploración','Prueba los ocho eventos lunares',8,'skin_comet'],
  ['encyclopedia_10','Colección','Registra 10 hallazgos',10,'decal_satellite'],
  ['relics_12','Colección','Descubre 12 reliquias',12,'paint_violet'],
  ['relics_24','Colección','Descubre las 24 reliquias',24,'skin_nebula'],
  ['million_credits','Economía','Alcanza un millón de créditos',1000000,'paint_gold'],
  ['prestige_1','Economía','Recicla la estación por primera vez',1,'skin_scrapper'],
  ['jackpot','Economía','Consigue una cotización ×10',1,'decal_sun'],
  ['hull_t4','Taller','Equipa un casco de tier 4',4,'hook_magnet'],
  ['full_set','Taller','Equipa cinco piezas del mismo tier',1,'skin_eclipse'],
  ['breakdown_1hp','Curiosidades','Sobrevive a una avería con 1 de integridad',1,'decal_stripes'],
  ['golden_last_second','Curiosidades','Rompe una pieza dorada en el último segundo',1,'paint_ice'],
  ['wave_10','Infinito','Alcanza la oleada 10',10,'trail_aurora'],
  ['wave_25','Infinito','Alcanza la oleada 25',25,'skin_scrapper'],
  ['wave_50','Infinito','Alcanza la oleada 50',50,'skin_nebula'],
  ['logs_10','Archivo','Lee 10 registros de salvamento',10,'decal_log'],
  ['logs_30','Archivo','Lee 30 registros de salvamento',30,'hook_bright'],
  ['client_trust','Comunidad','Gana la confianza de un cliente',5,'decal_letter'],
  ['drone_fleet','Taller','Despliega seis drones',6,'trail_spark'],
  ['bosses_3','Combate','Derrota a los tres jefes',3,'skin_full_moon'],
  ['days_25','Exploración','Completa 25 días lunares',25,'paint_cyan'],
  ['appraisals_10','Economía','Registra diez tasaciones',10,'paint_lilac'],
  ['prestige_3','Economía','Recicla la estación tres veces',3,'skin_eclipse'],
  ['part_t6','Taller','Equipa una pieza de tier 6',6,'decal_wings'],
  ['boss_world_3','Combate','Derrota al Coloso de Escarcha',1,'skin_comet'],
  ['infinite_boss','Infinito','Vence a un jefe en modo infinito',1,'hook_chain'],
];

export const ACHIEVEMENTS: AchievementDef[] = rows.map(([id, category, description, gte, reward]) => ({
  id, category, title: description.split(' ').slice(0, 3).join(' '), description, stat: id, gte, reward,
  secret: ['breakdown_1hp','golden_last_second','infinite_boss','boss_no_damage','jackpot','wave_50','boss_world_3','part_t6'].includes(id),
}));

export const COSMETICS = [...new Set(ACHIEVEMENTS.map((item) => item.reward))].map((id) => ({
  id,
  kind: id.startsWith('paint') ? 'paint' : id.startsWith('trail') ? 'trail' : id.startsWith('decal') ? 'decal' : id.startsWith('hook') ? 'hook' : 'skin',
  unlockedBy: ACHIEVEMENTS.find((item) => item.reward === id)!.id,
}));

export function grantAchievements(stats: Record<string, number>, unlocked: string[]) {
  const known = new Set(unlocked);
  const newlyUnlocked = ACHIEVEMENTS.filter((item) => !known.has(item.id) && item.stat && (stats[item.stat] ?? 0) >= (item.gte ?? 1));
  return { unlocked: [...unlocked, ...newlyUnlocked.map((item) => item.id)], rewards: [...new Set([...unlocked, ...newlyUnlocked.map((item) => item.id)].map((id) => ACHIEVEMENTS.find((item) => item.id === id)?.reward).filter((value): value is string => !!value))], newlyUnlocked };
}
