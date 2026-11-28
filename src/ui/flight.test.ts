import { describe, it, expect } from 'vitest';
import { pointerToCanvas, rangeRingStyle, trackPointer } from './flight';
describe('mira y HUD', () => {
  it('traduce el puntero con desplazamiento y escalas distintas', () => {
    const rect = { left: 20, top: 30, width: 400, height: 100 };
    expect(pointerToCanvas(220, 80, rect, 800, 300)).toEqual({ x: 400, y: 150 });
    expect(pointerToCanvas(0, 500, rect, 800, 300)).toEqual({ x: 0, y: 300 });
  });
  it('recibe el movimiento del HUD en la ventana y conserva el objetivo al salir', () => {
    const win = new EventTarget();
    const p = { x: 0, y: 0, visible: false };
    trackPointer(
      win,
      (x, y) => Object.assign(p, { x, y, visible: true }),
      () => {
        p.visible = false;
      },
    );
    win.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 456, clientY: 135 }));
    win.dispatchEvent(Object.assign(new Event('pointerout'), { relatedTarget: { id: 'timer' } }));
    expect(p).toEqual({ x: 456, y: 135, visible: true });
    win.dispatchEvent(new Event('blur'));
    expect(p).toEqual({ x: 456, y: 135, visible: false });
  });
  it('distingue recarga, alcance y contraste sin depender del color', () => {
    const opts = { showRange: true, contrast: false, dpr: 2 };
    expect(rangeRingStyle(260, true, opts)).toMatchObject({ width: 0.5, dash: [], alpha: 0.5 });
    expect(rangeRingStyle(284, false, { ...opts, contrast: true })).toMatchObject({
      radius: 284,
      width: 1,
      dash: [7, 5],
      alpha: 0.2,
    });
    expect(rangeRingStyle(260, true, { ...opts, showRange: false }).visible).toBe(false);
  });
});
