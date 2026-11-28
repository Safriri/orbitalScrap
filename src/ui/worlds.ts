import { CONFIG } from '../game/config';
import type { SaveData } from '../game/state';
import { bossThreshold } from '../game/data/upgrades';
import { flightText, stationText } from './strings';

export function maskedWorldName(name: string) {
  return name.normalize('NFC').replace(/\p{L}/gu, '?');
}

export function worldRows(save: Pick<SaveData, 'unlockedMaps' | 'selectedMap'>) {
  return CONFIG.maps.map((map, index) => {
    const unlocked = index < save.unlockedMaps;
    const previous = CONFIG.maps[index - 1];
    const requirement =
      previous && index === save.unlockedMaps
        ? stationText.defeatBoss(previous.boss)
        : stationText.previousBoss;
    return {
      name: unlocked ? map.name : maskedWorldName(map.name),
      requirement: unlocked ? null : requirement,
      active: unlocked && index === save.selectedMap,
    };
  });
}

export function drawWorlds(
  container: HTMLElement,
  save: SaveData,
  select: (index: number) => void,
) {
  const rows = worldRows(save).map((world, index) => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = world.name;
    row.append(name);
    if (!world.requirement) {
      const threshold = document.createElement('small');
      threshold.textContent = flightText.threshold(bossThreshold(save, index));
      name.append(threshold);
    }
    if (world.requirement) {
      row.className = 'world-locked';
      const requirement = document.createElement('small');
      requirement.textContent = world.requirement;
      row.append(requirement);
    } else {
      if (world.active) {
        const active = document.createElement('small');
        active.textContent = stationText.activeWorld;
        name.append(active);
      }
      const button = document.createElement('button');
      button.className = 'tree-buy';
      button.textContent = stationText.selectWorld;
      button.setAttribute('aria-label', stationText.selectWorld + ' ' + world.name);
      button.setAttribute('aria-pressed', String(world.active));
      button.onclick = () => {
        select(index);
        container.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
      };
      row.append(button);
    }
    return row;
  });
  container.replaceChildren(...rows);
}
