import { CONFIG, type UpgradeId } from '../game/config';
import { big } from '../core/bignum';
import { upgradeCost } from '../game/data/upgrades';
import { prerequisite, isUnlocked, isRevealed } from '../game/data/skill-tree';
import { formatCredits, stationText } from './strings';
import type { SaveData } from '../game/state';

const positions: Record<UpgradeId, [number, number]> = {
  damage: [50, 53],
  cooldown: [39, 31],
  area: [26, 21],
  crit: [10, 11],
  range: [66, 52],
  speed: [77, 30],
  duration: [91, 17],
  magnet: [39, 70],
  value: [53, 82],
  roulette: [72, 86],
};
let selected: UpgradeId = 'damage';
const definition = (id: UpgradeId) => CONFIG.upgrades.find((u) => u.id === id)!;

export function drawTree(
  container: HTMLElement,
  save: SaveData,
  buy: (id: UpgradeId, max: boolean) => void,
) {
  if (!isRevealed(selected, save.upgrades)) selected = 'damage';
  const active =
    document.activeElement instanceof HTMLElement
      ? document.activeElement.dataset.skill
      : undefined;
  const panel = document.createElement('div');
  panel.className = 'constellation';
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lines.setAttribute('viewBox', '0 0 100 100');
  lines.setAttribute('preserveAspectRatio', 'none');
  lines.setAttribute('aria-hidden', 'true');
  panel.append(lines);
  for (const u of CONFIG.upgrades) {
    const [x, y] = positions[u.id];
    const parent = prerequisite[u.id];
    const open = isUnlocked(u.id, save.upgrades);
    if (parent) {
      const [px, py] = positions[parent];
      const path = document.createElementNS(lines.namespaceURI, 'path');
      path.setAttribute('d', `M${px} ${py} L${(px + x) / 2} ${py} L${x} ${y}`);
      path.setAttribute('class', open ? 'live' : '');
      lines.append(path);
    }
    const button = document.createElement('button');
    button.className =
      'skill ' + (open ? 'open ' : 'locked ') + (save.upgrades[u.id] ? 'owned' : '');
    button.style.left = x + '%';
    button.style.top = y + '%';
    panel.append(button);
    if (!isRevealed(u.id, save.upgrades)) {
      button.className = 'skill unknown';
      button.disabled = true;
      button.textContent = '?';
      button.setAttribute('aria-label', stationText.unknownSkill);
      continue;
    }
    button.dataset.skill = u.id;
    button.setAttribute('aria-pressed', String(selected === u.id));
    button.setAttribute(
      'aria-label',
      u.name + ', nivel ' + save.upgrades[u.id] + (open ? '' : ', bloqueada'),
    );
    button.innerHTML = `<span aria-hidden="true">${u.icon}</span><small>${u.name}</small>`;
    button.onclick = () => {
      selected = u.id;
      drawTree(container, save, buy);
    };
  }
  const node = definition(selected);
  const level = Number(save.upgrades[selected]);
  const cost = upgradeCost(selected, level);
  const parent = prerequisite[selected];
  const locked = !isUnlocked(selected, save.upgrades);
  const maxed = level >= node.max;
  const detail = document.createElement('section');
  detail.className = 'skill-detail';
  detail.innerHTML = `<div><small>Nivel ${level} / ${node.max}</small><h3>${node.name}</h3><p>${node.description}</p></div>`;
  const controls = document.createElement('div');
  const purchase = document.createElement('button');
  purchase.className = 'tree-buy';
  purchase.dataset.skill = 'purchase';
  purchase.textContent = maxed ? 'Nivel máximo' : `Comprar · ${big.format(cost)} ◈`;
  purchase.disabled = locked || maxed || save.coins < cost;
  purchase.onclick = (e) => buy(selected, e.shiftKey);
  controls.append(purchase);
  const message = document.createElement('small');
  message.textContent =
    locked && parent
      ? 'Requiere ' + definition(parent).name
      : !maxed && save.coins < cost
        ? (cost - save.coins === 1 ? 'Falta ' : 'Faltan ') + formatCredits(cost - save.coins)
        : '';
  controls.append(message);
  detail.append(controls);
  container.replaceChildren(panel, detail);
  if (active)
    container
      .querySelector<HTMLElement>(`[data-skill="${active}"]:not(:disabled)`)
      ?.focus({ preventScroll: true });
}
