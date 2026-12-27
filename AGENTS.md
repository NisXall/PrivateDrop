# PrivateDrop: rules for AI agents
Browser-only app that redacts PDFs and images. Design: `docs/SPEC.md`. Status: early demo at the project root; spikes in progress.
## Commands (project root)
`npm ci`, `npm test`, `npm run dev`, `npm run build`
## Structure
`src/` app, `spikes/` experiments, `docs/` specification, `prompts/` AI log, `scripts/` helpers.
## Must not break
- No requests to other origins. No document content in storage, logs, errors or URLs.
- Synthetic test documents only.
- Pin exact versions, check GPL v3 compatibility, list third parties in `CREDITS.md`.
- Change nothing outside this project folder. Never fill in or sign `CAA.md`.
- Save every prompt and response in `prompts/`; never renumber.
