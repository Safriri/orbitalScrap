import { clamp } from '../core/math';
export function pointerToCanvas(
  x: number,
  y: number,
  rect: { left: number; top: number; width: number; height: number },
  width: number,
  height: number,
) {
  return {
    x: clamp(((x - rect.left) * width) / Math.max(1, rect.width), 0, width),
    y: clamp(((y - rect.top) * height) / Math.max(1, rect.height), 0, height),
  };
}
export function trackPointer(
  target: EventTarget,
  update: (x: number, y: number) => void,
  leave: () => void,
) {
  target.addEventListener('pointermove', (event) => {
    const e = event as PointerEvent;
    update(e.clientX, e.clientY);
  });
  target.addEventListener('pointerout', (event) => {
    if (!(event as PointerEvent).relatedTarget) leave();
  });
  target.addEventListener('blur', leave);
  target.addEventListener('pointercancel', leave);
}
export function rangeRingStyle(
  range: number,
  ready: boolean,
  settings: { showRange: boolean; contrast: boolean; dpr: number },
) {
  return {
    visible: settings.showRange,
    radius: range,
    width: (settings.contrast ? 2 : 1) / Math.max(1, settings.dpr),
    alpha: ready ? 0.5 : 0.2,
    dash: ready ? [] : [7, 5],
  };
}
