import { CONFIG, type UpgradeId } from '../game/config';
import type { SaveData } from '../game/state';
import { buyMaxCost, deriveStats, maxAffordableLevels, upgradeCost } from '../game/data/upgrades';
import { isRevealed, isUnlocked, requirements, skillState } from '../game/data/skill-tree';
import { branches, fitView, layoutTree, shouldFitTreeOnRender } from './tree-layout';
import { treeText as t, statNames } from './strings';
import { clamp } from '../core/math';
import { big } from '../core/bignum';

const points = layoutTree(CONFIG.upgrades);
let selected: UpgradeId = 'damage',
  zoom = 0.8,
  panX = 0,
  panY = 0,
  filter = '';
let movedManually = false;
let seen = new Set<UpgradeId>();
let treeResizeObserver: ResizeObserver | undefined;
const make = (tag: string, cls: string, text = '') => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
};
export function drawTree(
  container: HTMLElement,
  save: SaveData,
  buy: (id: UpgradeId, max: boolean) => void,
) {
  treeResizeObserver?.disconnect();
  const visible = CONFIG.upgrades.filter((node) => isRevealed(node.id, save.upgrades));
  if (visible.length === 1) {
    selected = 'damage';
    panX = panY = 0;
    zoom = 1.6;
    filter = '';
  }
  if (!visible.some((node) => node.id === selected)) {
    const affordable = visible.find((node) => {
      const level = save.upgrades[node.id];
      return (
        isUnlocked(node.id, save.upgrades) &&
        level < node.max &&
        save.coins >= upgradeCost(node.id, level, deriveStats(save).discount)
      );
    });
    selected = affordable?.id ?? 'damage';
  }
  const refresh = () => drawTree(container, save, buy);
  const hadFocus = container.contains(document.activeElement);
  const toolbar = make('div', 'graph-controls'),
    filters = make('div', 'graph-controls filters');
  const viewport = make('div', 'graph-view'),
    stage = make('div', 'graph-stage'),
    workspace = make('div', 'tree-workspace');
  const transform = () => {
    stage.style.transform = 'translate(' + panX + 'px,' + panY + 'px) scale(' + zoom + ')';
  };
  const action = (parent: HTMLElement, text: string, handler: () => void) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = handler;
    parent.append(b);
    return b;
  };
  const scale = (factor: number) => {
    zoom = clamp(zoom * factor, 0.35, 1.6);
    movedManually = true;
    viewport.classList.toggle('low-zoom', zoom < 0.6);
    transform();
  };
  action(toolbar, '−', () => scale(1 / 1.25)).ariaLabel = t.zoomOut;
  action(toolbar, '+', () => scale(1.25)).ariaLabel = t.zoomIn;
  const centerGraph = () => {
    const bounds = treeBounds(visible.map((node) => points.get(node.id)!));
    const view = fitView(bounds, { width: viewport.clientWidth, height: viewport.clientHeight });
    panX = view.panX;
    panY = view.panY;
    zoom = view.zoom;
    movedManually = false;
    viewport.classList.toggle('low-zoom', zoom < 0.6);
    transform();
  };
  action(toolbar, t.center, centerGraph).dataset.treeCenter = 'true';
  for (const [i, branch] of branches.entries()) {
    if (!visible.some((node) => node.branch === branch)) continue;
    const btn = action(filters, t.branches[i]!, () => {
      filter = filter === branch ? '' : branch;
      refresh();
    });
    btn.setAttribute('aria-pressed', String(filter === branch));
  }
  viewport.onwheel = (e) => {
    e.preventDefault();
    scale(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    movedManually = true;
  };
  viewport.onkeydown = (e) => {
    if (e.key !== '0') return;
    e.preventDefault();
    centerGraph();
  };
  viewport.onpointerdown = (e) => {
    if ((e.target as Element).closest('button')) return;
    let x = e.clientX,
      y = e.clientY;
    viewport.setPointerCapture(e.pointerId);
    viewport.onpointermove = (m) => {
      panX += m.clientX - x;
      panY += m.clientY - y;
      movedManually = true;
      x = m.clientX;
      y = m.clientY;
      transform();
    };
    viewport.onlostpointercapture = () => {
      viewport.onpointermove = null;
    };
  };
  const ns = 'http://www.w3.org/2000/svg';
  const lines = document.createElementNS(ns, 'svg');
  lines.setAttribute('aria-hidden', 'true');
  stage.append(lines);
  for (const node of visible) {
    const point = points.get(node.id)!;
    for (const parent of requirements[node.id].requires) {
      if (!visible.some((row) => row.id === parent)) continue;
      const from = points.get(parent)!;
      const line = document.createElementNS(ns, 'line');
      for (const [name, v] of Object.entries({ x1: from.x, y1: from.y, x2: point.x, y2: point.y }))
        line.setAttribute(name, String(v));
      line.setAttribute('class', save.upgrades[parent] > 0 ? 'live' : '');
      lines.append(line);
    }
    const level = save.upgrades[node.id],
      state = skillState(node.id, save.upgrades);
    const button = document.createElement('button');
    button.dataset.skill = node.id;
    button.className = 'graph-node ' + state + (!seen.has(node.id) ? ' debut' : '');
    button.style.left = point.x + 'px';
    button.style.top = point.y + 'px';
    if (filter && filter !== node.branch) button.classList.add('dim');
    button.setAttribute('aria-pressed', String(selected === node.id));
    const badge =
      level === node.max
        ? '✓'
        : state === 'revealed'
          ? '🔒'
          : level > 0
            ? String(level)
            : node.icon;
    button.append(make('b', '', badge), make('small', '', node.name));
    if (node.requires.length > 1) button.append(make('i', 'convergent', '◇'));
    button.onclick = (e) => {
      selected = node.id;
      if (e.shiftKey && isUnlocked(node.id, save.upgrades)) buy(node.id, true);
      else refresh();
    };
    button.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        buy(node.id, e.shiftKey);
        return;
      }
      if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const direction =
        e.key === 'ArrowRight'
          ? [1, 0]
          : e.key === 'ArrowLeft'
            ? [-1, 0]
            : e.key === 'ArrowDown'
              ? [0, 1]
              : [0, -1];
      const neighbors = visible.filter(
        (n) =>
          requirements[n.id].requires.includes(node.id) ||
          requirements[node.id].requires.includes(n.id),
      );
      const score = (id: UpgradeId) => {
        const p = points.get(id)!;
        return (
          ((p.x - point.x) * direction[0]! + (p.y - point.y) * direction[1]!) /
          Math.hypot(p.x - point.x, p.y - point.y)
        );
      };
      const next = neighbors.sort((a, b) => score(b.id) - score(a.id))[0];
      if (next) {
        selected = next.id;
        const p = points.get(selected)!;
        panX = -p.x * zoom;
        panY = -p.y * zoom;
        refresh();
      }
    };
    stage.append(button);
  }
  viewport.append(stage);
  if (visible.length === 1)
    viewport.append(make('p', 'tree-first-hint', t.firstHint(visible[0]!.name)));
  viewport.tabIndex = 0;
  viewport.setAttribute(
    'aria-label',
    'Árbol de habilidades. Arrastra para mover, usa la rueda para ampliar y pulsa 0 para centrar.',
  );
  workspace.append(viewport, toolbar, filters);
  requestAnimationFrame(() => {
    const bounds = treeBounds(visible.map((node) => points.get(node.id)!));
    const view = fitView(bounds, { width: viewport.clientWidth, height: viewport.clientHeight });
    if (
      shouldFitTreeOnRender({
        ready: container.dataset.treeReady === 'true',
        movedManually,
        visibleNodeCount: visible.length,
      })
    ) {
      panX = view.panX;
      panY = view.panY;
      zoom = view.zoom;
      movedManually = false;
    }
    container.dataset.treeReady = 'true';
    viewport.classList.toggle('low-zoom', zoom < 0.6);
    transform();
  });
  treeResizeObserver = new ResizeObserver(() => {
    if (!movedManually && viewport.clientWidth > 0 && viewport.clientHeight > 0) centerGraph();
  });
  treeResizeObserver.observe(viewport);
  seen = new Set(visible.map((n) => n.id));
  const node = visible.find((n) => n.id === selected)!,
    level = save.upgrades[selected];
  const cost = upgradeCost(selected, level, deriveStats(save).discount);
  const detail = make('section', 'skill-detail'),
    copy = make('div', ''),
    controls = make('div', '');
  copy.append(
    make('small', '', t.level(level, node.max)),
    make('h3', '', node.name),
    make('p', '', node.description),
  );
  if (level < node.max) {
    const fin = selected === 'afterburn';
    const before = deriveStats(save, fin);
    const after = deriveStats(
      { ...save, upgrades: { ...save.upgrades, [selected]: level + 1 } },
      fin,
    );
    const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });
    for (const key of Object.keys(before) as (keyof typeof before)[]) {
      if (before[key] !== after[key])
        copy.append(
          make(
            'small',
            '',
            statNames[key] + ' · ' + number.format(before[key]) + ' → ' + number.format(after[key]),
          ),
        );
    }
  }
  for (const id of requirements[selected].requires) {
    const parent = CONFIG.upgrades.find((row) => row.id === id)!;
    copy.append(make('small', '', (save.upgrades[id] ? '✓ ' : '✗ ') + parent.name));
  }
  const purchase = action(controls, level === node.max ? t.max : t.buy(big.format(cost)), () => {});
  purchase.className = 'tree-buy';
  purchase.disabled =
    level >= node.max || !isUnlocked(selected, save.upgrades) || save.coins < cost;
  purchase.onclick = (e) => buy(selected, e.shiftKey);
  const unlocked = isUnlocked(selected, save.upgrades);
  if (!unlocked || (level < node.max && save.coins < cost)) {
    const reason = !unlocked
      ? 'Faltan requisitos para desbloquear esta mejora.'
      : 'Faltan ' + big.format(cost - save.coins) + ' ◈.';
    controls.append(make('small', 'purchase-reason', reason));
  }
  const maxCount = unlocked
    ? maxAffordableLevels(selected, level, save.coins, deriveStats(save).discount)
    : 0;
  const maxCost = buyMaxCost(selected, level, maxCount, deriveStats(save).discount);
  const maximum = action(controls, t.buyMax(maxCount, big.format(maxCost)), () =>
    buy(selected, true),
  );
  maximum.className = 'tree-buy secondary-buy';
  maximum.disabled = maxCount === 0;
  detail.append(copy, controls);
  container.replaceChildren(workspace, detail);
  if (hadFocus)
    container
      .querySelector<HTMLElement>('[data-skill="' + selected + '"]')
      ?.focus({ preventScroll: true });
}

function treeBounds(nodes: { x: number; y: number }[]) {
  return {
    minX: Math.min(...nodes.map((node) => node.x)),
    minY: Math.min(...nodes.map((node) => node.y)),
    maxX: Math.max(...nodes.map((node) => node.x)),
    maxY: Math.max(...nodes.map((node) => node.y)),
  };
}
