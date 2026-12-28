export type Status = 'pending' | 'redact' | 'keep';
export interface Decidable {
  id: number;
  kind: string;
  status: Status;
}

/** Returns a new list, so the old one can be kept for undo. */
export function setStatus<T extends Decidable>(list: T[], ids: number[], status: Status): T[] {
  return list.map((f) => (ids.includes(f.id) ? { ...f, status } : f));
}

export const pendingIds = (list: Decidable[]) => list.filter((f) => f.status === 'pending').map((f) => f.id);

/** Labels such as "2 emails". Counts only, never values. */
export function summary(list: Decidable[]): string[] {
  const counts = new Map<string, number>();
  for (const f of list) counts.set(f.kind, (counts.get(f.kind) ?? 0) + 1);
  return [...counts].map(([kind, n]) => {
    const names: Record<string, [string, string]> = {
      manual: ['drawn box', 'drawn boxes'],
      person: ['name', 'names'],
      custom: ['word match', 'word matches'],
      clue: ['hidden clue', 'hidden clues'],
      url: ['URL', 'URLs'],
      id: ['ID number', 'ID numbers'],
    };
    const [one, many] = names[kind] ?? [kind, `${kind}s`];
    return `${n} ${n === 1 ? one : many}`;
  });
}

/** Returns a new list with the items added, each with the next free id. */
export function append<T extends { id: number }>(list: T[], items: Omit<T, 'id'>[]): T[] {
  const first = Math.max(-1, ...list.map((f) => f.id)) + 1;
  return [...list, ...items.map((item, i) => ({ ...item, id: first + i }) as T)];
}
