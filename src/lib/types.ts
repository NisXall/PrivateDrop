import type { HintKind } from '#lib/detect/hints';
import type { Match } from '#lib/detect/rules';

/** One thing to review: found by a rule, a search or the user. */
export interface Finding extends Omit<Match, 'kind'> {
  kind: Match['kind'] | 'manual' | 'custom' | 'clue' | HintKind;
  id: number;
  page: number;
  quads: number[][][];
  status: 'pending' | 'redact' | 'keep';
}
