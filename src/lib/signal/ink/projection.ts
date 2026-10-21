export interface InkPoint { x: number; y: number; }

/** The same reversible camera serves the sheet, gestures and keyboard aim.
 * Portrait turns the original rightward-growing world upward; it never
 * replaces or rebuilds the organism. Sizes are in CSS pixels or backing pixels,
 * provided the caller uses that same unit for input and output. */
export function inkProjection(width: number, height: number, compact: boolean) {
  const fieldWidth = compact ? 750 : 1000, fieldHeight = compact ? 1000 : 750;
  const fit = Math.max(.000001, Math.min(Math.max(1, width) / fieldWidth, Math.max(1, height) / fieldHeight));
  const projectedWidth = fieldWidth * fit, projectedHeight = fieldHeight * fit;
  const left = (width - projectedWidth) / 2, top = (height - projectedHeight) / 2;
  return {
    fieldWidth, fieldHeight, left, top, width: projectedWidth, height: projectedHeight,
    point(world: InkPoint): InkPoint {
      const x = compact ? 375 + (world.y - 250) * 1.22 : world.x;
      const y = compact ? 900 - (world.x - 65) * .89 : world.y * 1.5;
      return { x: left + x * fit, y: top + y * fit };
    },
    inverse(point: InkPoint): InkPoint {
      const x = (point.x - left) / fit, y = (point.y - top) / fit;
      return compact ? { x: 65 + (900 - y) / .89, y: 250 + (x - 375) / 1.22 }
        : { x, y: y / 1.5 };
    },
  };
}
