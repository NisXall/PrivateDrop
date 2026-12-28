/** A safe file name ending in .pdf. An empty box gives the neutral default. */
export function pdfName(typed: string): string {
  const name = typed
    // Characters that Windows, macOS or Linux refuse in file names.
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '')
    .replace(/\.pdf\s*$/i, '')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 100);
  return `${name || 'redacted'}.pdf`;
}
