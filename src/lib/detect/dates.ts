const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** True if the day really exists, so 31 February is rejected. */
function exists(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 1900 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function isDate(text: string): boolean {
  const word = text.match(/[a-z]+/gi)?.find((w) => !/^(st|nd|rd|th)$/i.test(w));
  const [a, b, c] = text.match(/\d+/g)!.map(Number);
  if (word) return exists(b, MONTHS.indexOf(word.slice(0, 3).toLowerCase()) + 1, a);
  if (a > 31) return exists(a, b, c);
  // 03/04/2004 may be day first or month first, so either reading counts.
  return exists(c, b, a) || exists(c, a, b);
}
