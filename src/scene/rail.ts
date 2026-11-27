const stops = [
  [0, 0.1, 0.3, 8.6, 0, 0, 0, 38, 1.04, 0.47, 0.04, -0.27, 0, 0],
  [1, 0, 0, 8.2, 0, -0.1, 0, 38, 1.02, 0.47, 0, -0.08, 0, 0.1],
  [1.09, 0, -0.53, 3.8, 0, -0.65, 0, 44, 0.96, 0.45, 0, -0.02, 0.04, 0.25],
  [1.16, 0, -0.71, 0.2, 0, -0.72, -0.5, 54, 0.86, 0.43, 0, 0, 0.08, 0.35],
  [1.27, 2.8, 0.2, 5.8, 0, -0.32, 0.16, 42, 0.98, 0.46, 0, -0.06, 0.65, 0.35],
  [1.38, 3.9, 0.8, 6.4, 0, -0.18, 0.32, 38, 1.02, 0.46, 0, -0.08, 0.88, 0.4],
  [1.62, 5.4, 1.3, 6.1, 0, -0.15, 0.45, 36, 1.08, 0.46, 0, -0.08, 1, 0.7],
  [1.87, 3.3, 0.6, 7, 0, 0, 0.25, 38, 1.05, 0.46, 0, -0.12, 0.58, 0.76],
  [2, 0.1, 0.2, 8.4, 0, 0, 0, 38, 1.02, 0.46, 0, -0.2, 0, 0.55],
  [2.25, 2.6, 1.2, 10.2, 0, 0, 0, 36, 1.02, 0.64, 0, -0.22, 0, 0.64],
  [2.72, 4.2, 0.8, 9.7, 0, 0, 0, 36, 1.06, 0.64, 0, -0.16, 0, 0.4],
  [3, 0.18, 0.3, 9.6, 0, 0, 0, 37, 1.06, -0.46, 0.02, -0.16, 0, 0.5],
  [3.32, 6.4, 1.1, 8.6, 0, 0, 0, 36, 1.02, 0.64, 0, -0.11, 0, 0.32],
  [3.62, 7.2, 2, 8.2, 0, 0, 0, 36, 1.04, 0.64, 0, -0.08, 0, 0.48],
  [3.8, 4.1, 1.4, 10.2, 0, 0, 0, 38, 0.96, 0.64, 0, -0.24, 0, 0.76],
  [4, -2.8, 1, 11.8, 0, 0, 0, 40, 0.82, -0.45, -0.54, -0.46, 0, 1],
];

const framing = [
  [0, 0, -0.29, 1, 1],
  [1, 0, -0.3, 1, 1],
  [2, 0, -0.3, 1, 1],
  [2.25, 0.68, 0, 0.68, 0.86],
  [2.72, 0.68, 0, 0.68, 0.86],
  [3, 0, 0.48, 1, 1],
  [3.32, 0.68, 0, 0.68, 0.86],
  [3.62, 0.68, 0, 0.68, 0.86],
  [3.8, 0.68, 0, 0.68, 0.86],
  [4, 0, 0, 0.76, 0.76],
];

export function baseZoom(width: number, height: number) {
  return width <= 760 ? Math.min(0.55, (width / height) * 0.96) : 0.79;
}

export function ledgerRadius(width: number, height: number) {
  const [, cx, cy, cz, tx, ty, tz, fov] = stops[stops.length - 1];
  const distance = Math.hypot(cx - tx, cy - ty, cz - tz),
    radius = 5.65;
  const zoom = baseZoom(width, height) * framing[framing.length - 1][width <= 760 ? 3 : 4];
  return (
    (height * zoom * radius) /
    (2 * Math.tan((fov * Math.PI) / 360) * Math.sqrt(distance ** 2 - radius ** 2))
  );
}

export function sampleRail(position: number, output: number[], portraitFraming = false) {
  const keys = portraitFraming ? framing : stops;
  let index = 1;
  while (index < keys.length - 1 && position > keys[index][0]) index++;
  const start = keys[index - 1],
    end = keys[index];
  const ratio = Math.min(1, Math.max(0, (position - start[0]) / (end[0] - start[0])));
  const ease = ratio * ratio * (3 - 2 * ratio);
  for (let field = 1; field < start.length; field++)
    output[field - 1] = start[field] + (end[field] - start[field]) * ease;
  return output;
}
