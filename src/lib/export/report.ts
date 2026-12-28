interface Item {
  kind: string;
  status: string;
}

/** Counts and check results only. It takes no values, so none can end up in it. */
export function report(
  pages: number,
  findings: Item[],
  warnings: string[],
  checks: { name: string; state: string }[],
): string {
  const count = (status: string) => {
    const kinds = findings.filter((f) => f.status === status).map((f) => f.kind);
    return [...new Set(kinds)].map((k) => `  ${k}: ${kinds.filter((x) => x === k).length}`);
  };
  return [
    'PrivateDrop report',
    `Pages: ${pages}`,
    'Redacted:',
    ...count('redact'),
    'Kept:',
    ...count('keep'),
    'Warnings:',
    ...warnings.map((w) => `  ${w}`),
    'Checks:',
    ...checks.map((c) => `  ${c.name}: ${c.state}`),
    'Passing checks does not prove that nothing private remains.',
  ].join('\n');
}
