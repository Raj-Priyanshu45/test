// The module fixes the pitch diameter of every wheel. Phase is propagated at the line of centres.
export const toothModule = 0.029;
const counts = [40, 26, 32, 18, 15];
const bearings = [0, 0.233, -1.382, -2.841, -1.504];
export type Wheel = {
  x: number;
  y: number;
  teeth: number;
  r: number;
  phase: number;
  ratio: number;
};
export const wheels: Wheel[] = counts.reduce<Wheel[]>((train, teeth, i) => {
  const r = (teeth * toothModule) / 2,
    prev = train[i - 1],
    angle = bearings[i];
  if (!prev) return [{ x: -0.54, y: 0.49, r, teeth, phase: 0, ratio: 1 }];
  const distance = prev.r + r;
  train.push({
    x: prev.x + distance * Math.cos(angle),
    y: prev.y + distance * Math.sin(angle),
    teeth,
    r,
    ratio: (-prev.ratio * prev.teeth) / teeth,
    phase: angle + Math.PI - (Math.PI - prev.teeth * (angle - prev.phase)) / teeth,
  });
  return train;
}, []);
