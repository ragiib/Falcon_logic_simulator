export interface Point2D {
  x: number;
  y: number;
}

export function snapPosition(pos: Point2D, gridSize: number, enabled: boolean): Point2D {
  if (!enabled) {
    return { x: pos.x, y: pos.y };
  }
  return {
    x: Math.round(pos.x / gridSize) * gridSize || 0,
    y: Math.round(pos.y / gridSize) * gridSize || 0,
  };
}
