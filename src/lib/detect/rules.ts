import { isDate } from '#lib/detect/dates';

export type RuleKind = 'person' | 'email' | 'url' | 'card' | 'id' | 'date' | 'phone';
export interface Match {
  kind: RuleKind;
  value: string;
  start: number;
  end: number;
}

export function luhn(digits: string): boolean {
  let sum = 0;
  [...digits].reverse().forEach((ch, i) => {
    const n = Number(ch) * (i % 2 ? 2 : 1);
    sum += n > 9 ? n - 9 : n;
  });
  return sum % 10 === 0;
}

// Labels that announce an ID number. Add national formats here later.
const ID_LABEL = String.raw`(?:(?:ID|Account|Acct|Passport|Licen[cs]e)(?:\s*(?:No\.?|Number|ID))?|(?:Student|Employee|Roll|Registration)\s*(?:No\.?|Number|ID))`;
const MONTH = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?`;

// A capitalised word that is not the next column's label.
const NAME_WORD = String.raw`(?!(?:ID|Account|Email|Phone|Date|DOB|Born|Address|Roll)(?![\p{L}]))\p{Lu}[\p{L}'.-]*`;

const count = (s: string) => s.replace(/\D/g, '').length;

/** A group named "v" marks the private part, so a label such as "ID:" stays visible. */
const RULES: [RuleKind, RegExp, (value: string) => boolean][] = [
  [
    'person',
    new RegExp(
      String.raw`(?<!(?:File|User|file|user) )\b(?:Name|NAME|name)\s*:\s*(?<v>${NAME_WORD}(?: ${NAME_WORD}){0,3})`,
      'dgu',
    ),
    () => true,
  ],
  ['email', /[\w.%+-]+@[\w-]+(\.[\w-]+)+/dg, () => true],
  [
    'url',
    /\b(?:https?:\/\/|www\.|(?:[\w-]+\.)+(?:com|org|net|io|edu|dev|in|np)\/)[^\s<>"]*[^\s<>".,;:)\]]/dgi,
    () => true,
  ],
  ['card', /(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/dg, (v) => luhn(v.replace(/\D/g, ''))],
  [
    'id',
    new RegExp(String.raw`\b${ID_LABEL}(?![a-z])\s*[:#-]?\s*(?<v>[A-Z0-9][A-Z0-9/-]*(?: \d{2,})*)`, 'dgi'),
    (v) => v.length >= 4 && /\d/.test(v),
  ],
  [
    'date',
    new RegExp(
      String.raw`(?<![\w/.-])(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{1,2}(?:st|nd|rd|th)?\s+${MONTH},?\s+\d{4}|${MONTH}\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})(?![\w/-])`,
      'dgi',
    ),
    isDate,
  ],
  [
    'phone',
    /(?<![\w+-])\+?\(?\d[\d ()-]{5,}\d(?!\w)/dg,
    (v) => count(v) >= 7 && count(v) <= 15 && !/^\d{4}-\d\d-\d\d$/.test(v),
  ],
];

/** Earlier rules win where matches overlap. */
export function detect(text: string): Match[] {
  const found: Match[] = [];
  for (const [kind, pattern, ok] of RULES) {
    for (const m of text.matchAll(pattern)) {
      const value = m.groups?.v ?? m[0];
      const [start, end] = m.indices!.groups?.v ?? m.indices![0]!;
      if (ok(value) && !found.some((f) => start < f.end && end > f.start))
        found.push({ kind, value, start, end });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}
