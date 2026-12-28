/** A run of text as PDF.js reports it: one string with one position and width. */
export interface Run {
  str: string;
  transform: number[]; // [a, b, c, d, x, y] in PDF units
  width: number;
}
export type Measure = (text: string) => number;
export interface EstimatedWord {
  text: string;
  baseline: number[]; // [x, y] where the run starts
  x0: number; // distance along the baseline from the run start
  x1: number;
  height: number;
}

export const PADDING = 0.15; // share of text height, on every side
const ASCENT = 0.9;
const DESCENT = 0.25;

export function splitRun(run: Run, measure: Measure): EstimatedWord[] {
  const total = measure(run.str);
  if (!(total > 0) || !(run.width > 0)) return [];
  const [, , c, d, x, y] = run.transform;
  const at = (i: number) => (measure(run.str.slice(0, i)) / total) * run.width;
  return Array.from(run.str.matchAll(/\S+/g), (m) => ({
    text: m[0],
    baseline: [x, y],
    x0: at(m.index),
    x1: at(m.index + m[0].length),
    height: Math.hypot(c, d),
  }));
}

/** The padded box as four corners in PDF units; works for slanted or rotated text. */
export function corners(word: EstimatedWord, transform: number[]): number[][] {
  const [a, b, c, d] = transform;
  const u = Math.hypot(a, b);
  const v = Math.hypot(c, d);
  const pad = PADDING * word.height;
  const point = (along: number, up: number) => [
    word.baseline[0] + (a / u) * along + (c / v) * up,
    word.baseline[1] + (b / u) * along + (d / v) * up,
  ];
  const low = -DESCENT * word.height - pad;
  const high = ASCENT * word.height + pad;
  return [
    point(word.x0 - pad, low),
    point(word.x1 + pad, low),
    point(word.x1 + pad, high),
    point(word.x0 - pad, high),
  ];
}

export interface TrueWord {
  text: string;
  x0: number; // absolute PDF x
  x1: number;
  y: number;
}

/** How far (PDF units) the padded box falls short of the real word. 0 = covered. */
export function shortfall(truth: TrueWord, found: EstimatedWord[]): number {
  const misses = found
    .filter((w) => w.text === truth.text && Math.abs(w.baseline[1] - truth.y) < 1)
    .map((w) => {
      const pad = PADDING * w.height;
      const left = w.baseline[0] + w.x0 - pad;
      const right = w.baseline[0] + w.x1 + pad;
      return Math.max(0, left - truth.x0, truth.x1 - right);
    });
  return misses.length ? Math.min(...misses) : Infinity;
}
