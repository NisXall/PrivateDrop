# PrivateDrop (early demo, work in progress)
Redacts details from a PDF in your browser. The file is not uploaded.

**Works:** text PDFs; finds emails, phone and card numbers; redact or keep; exports a PDF made of page images; three checks on the export.
**Not yet:** image import, OCR, drawing boxes, undo, IDs, dates, URLs, names, identity warnings, pixel check, offline install.
It helps you review a document. It does not guarantee the document is safe to share.

## Run
    npm ci
    npm test
    npm run dev
Needs Node 22.17 or newer. Built with AI assistance (Claude); prompts are in `prompts/`.
