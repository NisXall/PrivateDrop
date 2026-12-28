import { describe, expect, it } from 'vitest';
import { report } from '#lib/export/report';

describe('report', () => {
  it('counts by kind and never includes values', () => {
    const findings = [
      { kind: 'email', status: 'redact', value: 'secret@x.test' },
      { kind: 'email', status: 'redact', value: 'b@x.test' },
      { kind: 'date', status: 'keep', value: '2004-01-01' },
    ];
    const text = report(2, findings, ['Page 2 has pictures.'], [{ name: 'No text', state: 'Passed' }]);
    expect(text).toContain('email: 2');
    expect(text).toContain('date: 1');
    expect(text).not.toContain('secret');
    expect(text).not.toContain('2004');
  });
});
