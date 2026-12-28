type Quad = number[][];
export interface Box {
  page: number;
  status: string;
  quads: Quad[];
}

const centre = (q: Quad) => [0, 1].map((a) => q.reduce((sum, p) => sum + p[a], 0) / q.length);
const inside = ([x, y]: number[], q: Quad) => {
  const xs = q.map((p) => p[0]);
  const ys = q.map((p) => p[1]);
  return x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys);
};

/** The redacted box lying over a word, if there is one. */
export function coveredBy<T extends Box>(word: Quad, page: number, findings: T[]): T | undefined {
  return findings.find(
    (f) => f.status === 'redact' && f.page === page && f.quads.some((q) => inside(centre(word), q)),
  );
}

const span = (q: Quad, axis: number) => {
  const all = q.map((p) => p[axis]);
  return [Math.min(...all), Math.max(...all)];
};

/** True if the two boxes share more than a sliver, even when the word's middle is outside. */
export function touches(word: Quad, box: Quad): boolean {
  const sizes = [0, 1].map((a) => span(word, a)[1] - span(word, a)[0]);
  const least = Math.min(...sizes) / 4;
  return [0, 1].every(
    (a) => Math.min(span(word, a)[1], span(box, a)[1]) - Math.max(span(word, a)[0], span(box, a)[0]) > least,
  );
}
