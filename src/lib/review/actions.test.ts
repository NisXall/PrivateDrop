import { describe, expect, it } from 'vitest';
import { pendingIds, setStatus, summary, type Decidable } from '#lib/review/actions';

const list: Decidable[] = [
  { id: 0, kind: 'email', status: 'pending' },
  { id: 1, kind: 'email', status: 'keep' },
  { id: 2, kind: 'card', status: 'pending' },
];

describe('review', () => {
  it('changes only the chosen items and leaves the old list alone', () => {
    expect(setStatus(list, [2], 'redact').map((f) => f.status)).toEqual(['pending', 'keep', 'redact']);
    expect(list[2].status).toBe('pending');
  });
  it('lists what is still undecided', () => expect(pendingIds(list)).toEqual([0, 2]));
  it('summarises by kind', () => expect(summary(list)).toEqual(['2 emails', '1 card']));
  it('names drawn boxes properly', () => {
    const box: Decidable = { id: 3, kind: 'manual', status: 'redact' };
    expect(summary([box])).toEqual(['1 drawn box']);
    expect(summary([box, box])).toEqual(['2 drawn boxes']);
  });
});
