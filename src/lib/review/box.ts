/** A box on a page, in percent of the page's width and height. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** The box between two points, whichever direction the drag went, kept on the page. */
export function rectBetween(a: [number, number], b: [number, number]): Rect {
  const [x1, y1, x2, y2] = [...a, ...b].map((n) => clamp(n, 0, 100));
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x1 - x2), h: Math.abs(y1 - y2) };
}

/** Arrow keys move the box. With Shift they resize it. */
export function nudge(r: Rect, key: string, resize: boolean): Rect {
  const dx = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
  const dy = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
  return resize
    ? { ...r, w: clamp(r.w + dx, 1, 100 - r.x), h: clamp(r.h + dy, 1, 100 - r.y) }
    : { ...r, x: clamp(r.x + dx, 0, 100 - r.w), y: clamp(r.y + dy, 0, 100 - r.h) };
}
