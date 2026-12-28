import { describe, expect, it } from 'vitest';
import { nudge, rectBetween } from '#lib/review/box';

const r = { x: 10, y: 10, w: 20, h: 5 };

describe('box', () => {
  it('works for a drag in any direction and stays on the page', () => {
    expect(rectBetween([30, 40], [-5, 20])).toEqual({ x: 0, y: 20, w: 30, h: 20 });
  });
  it('moves with arrows', () => {
    expect(nudge(r, 'ArrowLeft', false).x).toBe(9);
    expect(nudge(r, 'ArrowDown', false).y).toBe(11);
    expect(nudge({ ...r, x: 80 }, 'ArrowRight', false).x).toBe(80);
  });
  it('resizes with Shift', () => {
    expect(nudge(r, 'ArrowRight', true).w).toBe(21);
    expect(nudge(r, 'ArrowUp', true).h).toBe(4);
  });
});
