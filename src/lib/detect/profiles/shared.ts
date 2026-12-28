import type { HintKind } from '#lib/detect/hints';

export type Rule = [kind: HintKind | 'id', pattern: string];

/** A number with letters allowed, after words such as "No" or "ID". */
export const NUMBER = String.raw`\s*(?:No\.?|Number|ID)\s*[:#-]?\s*(?<v>(?=[A-Z/-]*\d)[A-Z0-9][A-Z0-9/-]{3,})`;
export const ADDRESS: Rule = ['place', String.raw`Address\s*:\s*(?<v>[^\n]{5,80})`];
