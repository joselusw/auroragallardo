export type GazePoint = { x: number; y: number };
export type GazeZones = { left: boolean; up: boolean };
export type GazeAnchor = { top: number; bottom: number };

type GazeZoneOptions = {
  pointer: GazePoint | null;
  origin: GazePoint;
  radius: number;
  anchor?: GazeAnchor | null;
  leftBand?: number;
  leftReach?: number;
};

export function gazeZones({
  pointer,
  origin,
  radius,
  anchor,
  leftBand = 60,
  leftReach = 1100,
}: GazeZoneOptions): GazeZones {
  if (!pointer) return { left: false, up: false };

  const dx = pointer.x - origin.x;
  const dy = pointer.y - origin.y;
  const distance = Math.hypot(dx, dy);
  const top = anchor?.top ?? origin.y - 70;
  const bottom = anchor?.bottom ?? origin.y + 70;
  const outsideBand = Math.max(top - pointer.y, pointer.y - bottom, 0);

  return {
    left: dx < -40 && -dx <= leftReach && outsideBand < leftBand,
    up: dy < 0 && distance >= radius * 0.4 && distance <= radius * 0.7,
  };
}
