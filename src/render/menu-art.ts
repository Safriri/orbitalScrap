import { PALETTE as p } from './palette';

// Portada procedural. Las coordenadas comparten el plano de la nave y su remolque.
export function drawCover(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const c = ctx;
  const width = 660,
    height = 480;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  c.scale(ratio, ratio);
  function hull(points: number[][], fill: string, stroke = p.hud) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = stroke;
    c.lineWidth = 2;
    c.stroke();
  }
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fill();
  }
  c.save();
  c.translate(350, 238);
  c.rotate(-0.34);
  c.strokeStyle = p.ring;
  c.lineWidth = 1;
  c.globalAlpha = 0.42;
  for (const r of [170, 190, 238]) {
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.72, 0, 0, Math.PI * 2);
    c.stroke();
  }
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 20) {
    c.beginPath();
    c.moveTo(190 * Math.cos(a), 137 * Math.sin(a));
    c.lineTo(198 * Math.cos(a), 143 * Math.sin(a));
    c.stroke();
  }
  c.globalAlpha = 1;
  // Cable hasta el satélite abandonado.
  c.strokeStyle = p.coin;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(65, 17);
  c.bezierCurveTo(122, 65, 165, 42, 203, 72);
  c.stroke();
  c.save();
  c.translate(216, 79);
  c.rotate(0.46);
  hull(
    [
      [-14, -14],
      [9, -20],
      [22, -7],
      [19, 15],
      [-9, 19],
      [-21, 6],
    ],
    p.metal,
  );
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.fillStyle = p.panelShade;
    c.fillRect(19, -11, 37, 23);
    c.strokeStyle = p.ring;
    c.lineWidth = 1;
    for (let i = 0; i < 4; i++) c.strokeRect(20 + i * 9, -10, 8, 20);
    c.restore();
  }
  c.restore();
  // Propulsores, casco de reparación, ventanillas y brazo de remolque.
  for (const y of [-28, 27]) {
    hull(
      [
        [-132, y - 8],
        [-192, y],
        [-135, y + 11],
        [-104, y + 8],
      ],
      p.coral,
    );
    hull(
      [
        [-135, y - 4],
        [-166, y],
        [-130, y + 5],
      ],
      p.coin,
    );
    hull(
      [
        [-145, y - 12],
        [-129, y - 20],
        [-74, y - 17],
        [-66, y + 15],
        [-139, y + 15],
      ],
      p.metalShade,
    );
    for (let x = -136; x < -94; x += 10) {
      c.fillStyle = p.hud;
      c.fillRect(x, y - 10, 4, 22);
    }
  }
  hull(
    [
      [-103, -42],
      [-43, -55],
      [22, -47],
      [69, -26],
      [86, 0],
      [68, 28],
      [15, 42],
      [-85, 41],
      [-110, 18],
    ],
    p.ship,
  );
  hull(
    [
      [-110, 17],
      [-81, 26],
      [10, 26],
      [74, 5],
      [86, 0],
      [68, 28],
      [15, 42],
      [-85, 41],
    ],
    p.metalShade,
  );
  hull(
    [
      [-104, -33],
      [-81, -44],
      [-59, -45],
      [-62, 28],
      [-84, 25],
      [-106, 14],
    ],
    p.coral,
  );
  hull(
    [
      [-35, -48],
      [-11, -71],
      [23, -66],
      [58, -38],
      [25, -27],
      [-37, -28],
    ],
    p.metal,
  );
  hull(
    [
      [-22, -48],
      [-6, -63],
      [18, -59],
      [41, -42],
      [19, -36],
      [-23, -36],
    ],
    p.panelShade,
  );
  hull(
    [
      [-14, -46],
      [-4, -57],
      [6, -54],
      [-2, -41],
    ],
    p.cool,
  );
  hull(
    [
      [12, -52],
      [18, -50],
      [31, -43],
      [13, -40],
    ],
    p.cool,
  );
  c.strokeStyle = p.metalShade;
  c.beginPath();
  c.moveTo(-43, -27);
  c.lineTo(-43, 17);
  c.lineTo(-25, 26);
  c.stroke();
  for (let i = 0; i < 4; i++) {
    c.fillStyle = p.metalShade;
    c.fillRect(-37 + i * 8, 5, 4, 11);
  }
  c.fillStyle = p.hud;
  c.font = 'bold 15px monospace';
  c.fillText('OS', -36, -8);
  oval(60, 15, 12, 9, p.metalShade);
  oval(60, 15, 6, 5, p.coin);
  c.strokeStyle = p.metalGlow;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-58, -47);
  c.lineTo(-66, -78);
  c.stroke();
  oval(-66, -79, 4, 4, p.coral);
  for (const [x, y] of [
    [-76, -29],
    [-75, 15],
    [-45, -34],
    [29, 15],
    [52, -19],
  ])
    oval(x, y, 2, 2, p.hud);
  c.restore();
}
