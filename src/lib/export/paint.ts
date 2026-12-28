import { open, render } from '#lib/ingest/open';
import type { Rect } from '#lib/review/box';
import type { Finding } from '#lib/types';

const MAX_SIDE = 4000;

/** Draws one page, filling redacted boxes. Preview and export share this. */
export async function paint(bytes: Uint8Array, n: number, findings: Finding[], scale: number) {
  const task = open(bytes);
  try {
    const page = await (await task.promise).getPage(n);
    const base = page.getViewport({ scale: 1 });
    const { canvas, viewport } = await render(
      page,
      Math.min(scale, MAX_SIDE / Math.max(base.width, base.height)),
    );
    const ctx = canvas.getContext('2d')!;
    for (const f of findings.filter((f) => f.page === n && f.status === 'redact')) {
      for (const quad of f.quads) {
        ctx.beginPath();
        for (const [x, y] of quad) ctx.lineTo(...(viewport.convertToViewportPoint(x, y) as [number, number]));
        ctx.closePath();
        ctx.fill();
      }
    }
    /** Where a box sits on the drawn page, in percent. */
    const place = (quad: number[][]) => {
      const points = quad.map(([x, y]) => viewport.convertToViewportPoint(x, y));
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      return (
        `left:${(Math.min(...xs) / viewport.width) * 100}%;top:${(Math.min(...ys) / viewport.height) * 100}%;` +
        `width:${((Math.max(...xs) - Math.min(...xs)) / viewport.width) * 100}%;height:${((Math.max(...ys) - Math.min(...ys)) / viewport.height) * 100}%`
      );
    };
    /** The reverse of place: a box drawn in percent becomes PDF corners, even on rotated pages. */
    const toQuad = ({ x, y, w, h }: Rect) =>
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ].map(
        ([px, py]) =>
          viewport.convertToPdfPoint((px / 100) * viewport.width, (py / 100) * viewport.height) as number[],
      );
    /** A PDF point as percentages of the drawn page. */
    const toPercent = ([x, y]: number[]) => {
      const [px, py] = viewport.convertToViewportPoint(x, y);
      return [(px / viewport.width) * 100, (py / viewport.height) * 100];
    };
    return { toPercent, canvas, width: base.width, height: base.height, place, toQuad };
  } finally {
    await task.destroy();
  }
}
