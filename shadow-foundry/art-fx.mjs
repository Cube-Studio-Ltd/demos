import { arts } from "./arts.mjs";
const tau = Math.PI * 2,
  paths = new Map();
function stroke(c, points) {
  c.beginPath();
  for (const [i, [x, y]] of points.entries())
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  c.stroke();
}
function ring(c, x, y, r, flatten = 1) {
  c.beginPath();
  c.ellipse(x, y, r, r * flatten, 0, 0, tau);
  c.stroke();
}
export function drawArt(c, id, x, y, size, age, combo) {
  const art = arts.get(id);
  if (!paths.has(id)) paths.set(id, new Path2D(art.path));
  const k = Math.min(1, age / (combo ? 1.55 : 1.05)),
    rise = 1 - (1 - k) ** 3;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.globalAlpha = Math.min(1, k * 16) * (1 - k * k);
  c.strokeStyle = art.color;
  c.fillStyle = art.color;
  c.lineWidth = 0.016;
  c.lineCap = "round";
  c.lineJoin = "round";
  const halo = c.createRadialGradient(0, 0, 0.01, 0, 0, combo ? 1.65 : 1);
  halo.addColorStop(0, art.color + "75");
  halo.addColorStop(0.4, art.color + "2e");
  halo.addColorStop(1, art.color + "00");
  c.fillStyle = halo;
  c.fillRect(-1.65, -1.65, 3.3, 3.3);
  c.shadowColor = art.color;
  c.shadowBlur = 7;
  c.fillStyle = art.color;
  if (id === "punch-up") {
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.22;
      stroke(c, [
        [a * 1.4, 0.28],
        [a, -0.25],
        [a * 0.6, -0.35 - rise * (1.05 - Math.abs(a))],
      ]);
    }
    for (let j = 0; j < 3; j++)
      ring(c, 0, -rise * j * 0.45, 0.35 + 0.16 * j, 0.18);
  } else if (id === "punch-down") {
    const drop = Math.min(1, k * 4);
    stroke(c, [
      [-0.62, -1.45],
      [0, -1.45 + 1.45 * drop],
    ]);
    if (drop === 1) {
      for (let j = 0; j < 3; j++)
        ring(c, 0, 0.16, (0.24 + j * 0.31) * rise, 0.23);
      for (let j = -3; j <= 3; j++)
        stroke(c, [
          [0, 0.1],
          [j * 0.22 * rise, 0.28],
          [j * 0.35 * rise, 0.2],
          [j * 0.51 * rise, 0.36],
        ]);
    }
  } else if (
    id.startsWith("swipe") ||
    ["one", "two", "l-shape", "punch-right", "punch-left"].includes(id)
  ) {
    const tilt = {
      "swipe-left": Math.PI,
      "swipe-up": -Math.PI / 2,
      "swipe-down": Math.PI / 2,
      two: -0.62,
      "punch-left": Math.PI,
      one: -Math.PI / 2,
    };
    c.save();
    c.rotate(tilt[id] || 0);
    for (let j = -1; j <= 1; j++)
      stroke(c, [
        [-0.55, j * 0.08],
        [rise * 0.43, j * 0.19],
        [rise * 1.26, j * (id === "swipe-right" ? 0.4 : 0.12)],
      ]);
    c.restore();
  } else {
    const petals = {
      peace: 2,
      three: 3,
      four: 4,
      palm: 5,
      "thumb-up": 8,
      "thumb-down": 3,
      horns: 6,
      love: 2,
      shaka: 4,
      pinky: 1,
      tripod: 3,
      pinch: 5,
      "middle-pinch": 2,
      "ring-pinch": 7,
      "pinky-pinch": 4,
    };
    const n = petals[id];
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + k * (id === "pinch" ? 4 : -1.3),
        d =
          id === "shaka" || id === "pinch"
            ? 1 - rise * 0.8
            : 0.25 + rise * 0.76;
      const sx = Math.cos(a) * d,
        sy = Math.sin(a) * d;
      stroke(c, [
        [sx * 0.38, sy * 0.38],
        [sx * 0.78 - 0.06, sy * 0.7],
        [sx, sy],
      ]);
    }
  }
  c.save();
  c.translate(
    0,
    id === "punch-up"
      ? -rise * 0.73
      : id === "punch-down"
        ? -(1 - Math.min(1, k * 4)) * 1.3
        : 0,
  );
  c.scale(0.009 * (0.45 + 0.55 * rise), 0.009 * (0.45 + 0.55 * rise));
  c.translate(-50, -50);
  c.lineWidth = 3.5;
  c.stroke(paths.get(id));
  c.globalAlpha *= 0.37;
  c.fill(paths.get(id));
  c.restore();
  if (combo) {
    c.strokeStyle = "#fff5ba";
    c.lineWidth = 0.022;
    for (let j = 0; j < 3; j++) {
      if (combo === "slam") ring(c, 0, 0.15, (j + 1) * 0.65 * rise, 0.28);
      else if (combo === "storm") {
        for (let i = 0; i < 6; i++) {
          const a = (tau * i) / 6 + k;
          stroke(c, [
            [0, 0],
            [Math.cos(a) * 0.4, 0.3 * Math.sin(a) + 0.2],
            [1.6 * rise * Math.cos(a), 1.6 * rise * Math.sin(a)],
          ]);
        }
      } else if (combo === "horizon")
        stroke(c, [
          [-2 * rise, j * 0.09],
          [0, -j * 0.06],
          [2 * rise, j * 0.09],
        ]);
      else if (combo === "lance")
        stroke(c, [
          [0, 0.6],
          [0, 0],
          [(j - 1) * rise, -1.7 * rise],
        ]);
      else
        ring(
          c,
          Math.cos(j * 2 + k) * 0.45,
          Math.sin(j * 2 + k) * 0.4,
          0.24 + rise * 0.88,
        );
    }
  }
  c.restore();
}
