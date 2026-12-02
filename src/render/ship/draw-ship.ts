import art from './ship-parts.json';
import { SHIP_PART_IDS, type ShipBuild } from '../../game/data/ship-parts';

const pathCache = new Map<string, Path2D>();
const paletteTokens = ['main','shade','accent','glow','line','light','window','flame1','flame2','dark'] as const;
type PaletteToken = (typeof paletteTokens)[number];

export function drawShipArt(ctx: CanvasRenderingContext2D, build: ShipBuild, cosmetics: { skin?: string; paint?: string; decal?: string } = {}) {
  const specialIds: Record<string, string> = { skin_full_moon: 'luna_llena', skin_comet: 'cometa', skin_scrapper: 'chatarrero', skin_nebula: 'nebulosa', skin_eclipse: 'nebulosa' };
  const specialId = cosmetics.skin ? specialIds[cosmetics.skin] ?? cosmetics.skin : undefined;
  const setTier = build.hull;
  const set = Object.values(build).every((value) => value === setTier);
  const cacheKey = `${JSON.stringify(build)}:${cosmetics.skin ?? ''}:${cosmetics.paint ?? ''}`;
  let canvas = shipCache.get(cacheKey);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 120;
    const offscreen = canvas.getContext('2d');
    if (!offscreen) return;
    offscreen.translate(50, 60);
    const special = specialId ? art.specials[specialId as keyof typeof art.specials] : undefined;
    const partTier = (part: string) => `t${special?.tiers?.[part as keyof ShipBuild] ?? build[part as keyof ShipBuild]}` as keyof typeof art.palettes;
    const paintColors: Record<string, string> = { paint_silver: '#d8dce8', paint_coral: '#f08a8a', paint_mint: '#7fd1b9', paint_blue: '#56b4e9', paint_violet: '#cc79a7', paint_gold: '#e69f00', paint_ice: '#56b4e9', paint_lilac: '#cc79a7', paint_cyan: '#009e73' };
    for (const id of art.order) {
      const currentTier = partTier(id);
      const palette = { ...art.palettes[currentTier], ...(special?.palette ?? {}) };
      if (cosmetics.paint && paintColors[cosmetics.paint]) palette.main = paintColors[cosmetics.paint];
      for (const element of art.parts[id as keyof typeof art.parts][currentTier as keyof (typeof art.parts)[keyof typeof art.parts]]) {
        const key = `${id}:${currentTier}:${element.d}`;
        let path = pathCache.get(key);
        if (!path) { path = new Path2D(element.d); pathCache.set(key, path); }
        offscreen.save();
        offscreen.globalAlpha = element.op;
        offscreen.lineJoin = 'round';
        offscreen.lineCap = 'round';
        if (element.fill && paletteTokens.includes(element.fill as PaletteToken)) { offscreen.fillStyle = palette[element.fill as PaletteToken]; offscreen.fill(path); }
        if (element.stroke && paletteTokens.includes(element.stroke as PaletteToken)) { offscreen.strokeStyle = palette[element.stroke as PaletteToken]; offscreen.lineWidth = element.sw; offscreen.stroke(path); }
        offscreen.restore();
      }
    }
    if (cosmetics.decal) {
      offscreen.fillStyle = '#fff0c9'; offscreen.beginPath(); offscreen.arc(0, -13, 3.2, 0, Math.PI * 2); offscreen.fill();
    }
    shipCache.set(cacheKey, canvas);
  }
  ctx.save();
  ctx.scale(0.36, 0.36);
  if (set) { ctx.shadowBlur = 12; ctx.shadowColor = art.palettes[`t${setTier}` as keyof typeof art.palettes].glow; }
  ctx.drawImage(canvas, -50, -60);
  ctx.restore();
}

const shipCache = new Map<string, HTMLCanvasElement>();
export function clearShipCache() { shipCache.clear(); pathCache.clear(); }

export function validateShipArt(): boolean {
  return art.order.join(',') === 'wings,engine,hull,cockpit,hook' &&
    SHIP_PART_IDS.length === 5 &&
    SHIP_PART_IDS.every((id) => Object.keys(art.parts[id]).length === 6 && Object.values(art.parts[id]).every((items) => items.length > 0)) &&
    Object.keys(art.palettes).length === 6 && Object.keys(art.anchors.engines).length === 6 && Object.keys(art.anchors.wingTips).length === 6;
}
