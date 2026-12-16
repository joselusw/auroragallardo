export type GazePoint = { x: number; y: number };
export type GazeAim = { a: number; b: number };
export type GazeAnchor = { top: number; bottom: number };

type GazeAimOptions = {
  pointer: GazePoint | null;
  origin: GazePoint;
  radius: number;
  anchor?: GazeAnchor | null;
  leftBand?: number;
  leftReach?: number;
};

export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export const smooth = (value: number): number => value * value * (3 - 2 * value);

export function gazeAim({
  pointer,
  origin,
  radius,
  anchor,
  leftBand = 60,
  leftReach = 1100,
}: GazeAimOptions): GazeAim {
  if (!pointer) return { a: 0, b: 0 };

  const dx = pointer.x - origin.x;
  const dy = pointer.y - origin.y;
  const distance = Math.hypot(dx, dy);
  const near = 1 - smooth(clamp01((distance - radius * 0.7) / (radius * 0.3)));
  const strength = smooth(clamp01(distance / (radius * 0.4)));
  const directionY = distance ? dy / distance : 0;
  const top = anchor?.top ?? origin.y - 70;
  const bottom = anchor?.bottom ?? origin.y + 70;
  const outsideBand = Math.max(top - pointer.y, pointer.y - bottom, 0);
  const inBand = 1 - smooth(clamp01(outsideBand / leftBand));
  const leftSide = smooth(clamp01((-dx - 40) / 160));
  const leftFade = 1 - smooth(clamp01((-dx - leftReach * 0.8) / (leftReach * 0.2)));

  return {
    a: inBand * leftSide * leftFade,
    b: Math.max(0, -directionY) * strength * near,
  };
}
