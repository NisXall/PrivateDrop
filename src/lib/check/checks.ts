import { searchLeftovers } from '#lib/check/search';
import type { Mark } from '#lib/export/pdf';
import { readPicture } from '#lib/ingest/ocr';
import { open, render } from '#lib/ingest/open';

/** Looks at nine points inside each box of the finished file. All must be black. */
export async function checkBoxes(bytes: Uint8Array, marks: Mark[]): Promise<boolean> {
  const task = open(bytes);
  try {
    const doc = await task.promise;
    for (const n of new Set(marks.map((m) => m.page))) {
      const { canvas } = await render(await doc.getPage(n), 2);
      const ctx = canvas.getContext('2d')!;
      for (const { corners } of marks.filter((m) => m.page === n)) {
        const [a, b, c, d] = corners;
        for (const u of [0.1, 0.5, 0.9]) {
          for (const v of [0.1, 0.5, 0.9]) {
            const [x, y] = [0, 1].map(
              (i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v,
            );
            const pixel = ctx.getImageData((x / 100) * canvas.width, (y / 100) * canvas.height, 1, 1).data;
            if (pixel[0] + pixel[1] + pixel[2] > 60) return false;
          }
        }
      }
    }
    return true;
  } finally {
    await task.destroy();
  }
}

export async function check(bytes: Uint8Array) {
  const task = open(bytes);
  try {
    const doc = await task.promise;
    let text = 0;
    let notes = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      text += (await page.getTextContent()).items.length;
      notes += (await page.getAnnotations()).length;
    }
    const info = (await doc.getMetadata()).info as Record<string, unknown>;
    const extras = (await doc.getOutline()) || (await doc.getAttachments());
    return [
      { name: 'No extractable text', passed: text === 0 },
      {
        name: 'No title, author, subject or keywords',
        passed: !['Title', 'Author', 'Subject', 'Keywords'].some((k) => info[k]),
      },
      { name: 'No annotations, bookmarks or attachments', passed: !notes && !extras },
    ];
  } finally {
    await task.destroy();
  }
}

/** Reads the finished file with OCR and looks for anything that was meant to be gone. */
export async function checkOcr(bytes: Uint8Array, marks: Mark[], kept: string[]) {
  const task = open(bytes);
  try {
    const doc = await task.promise;
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const { canvas } = await render(await doc.getPage(n), 200 / 72);
      // Positions in percent, the same units as the marks.
      pages.push(await readPicture(canvas, (x, y) => [(x / canvas.width) * 100, (y / canvas.height) * 100]));
    }
    return searchLeftovers(pages, marks, kept);
  } finally {
    await task.destroy();
  }
}
