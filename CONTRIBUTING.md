# Contributing to PII Guard

Thanks for helping improve PII Guard. The project is a Chrome Manifest V3 extension.

## Ground rules

- Start from the current `main` branch; do not start from an old ZIP or personal copy.
- Keep prompt text and detected PII local. Never add network transmission, analytics, prompt logging, or remote APIs.
- Do not store original prompts or detected values.
- Keep changes focused. Do not reformat unrelated files.
- Do not change the Gemini adapter unless the issue specifically requires it; it is the current known-good reference adapter.
- Never commit real personal information. Use synthetic test values only.

## Setup

Requirements: Chrome 116+ and Node.js 18+.

```bash
npm test
```

There are no runtime dependencies and no build step. Load the project folder containing `manifest.json` using `chrome://extensions` -> Developer mode -> Load unpacked.

## Branch and pull request workflow

1. Update your local `main`: `git switch main` then `git pull`.
2. Create a focused branch: `git switch -c fix/chatgpt-checkboxes`.
3. Make one logical change.
4. Run `npm test` and manually test the affected AI site with synthetic data.
5. Commit with a clear message, e.g. `fix: preserve checkbox visibility on ChatGPT`.
6. Push your branch and open a Pull Request into `main`.
7. Ask another team member to review. Do not merge your own PR without review.

## Before requesting review

- [ ] `npm test` passes.
- [ ] No prompt or PII is logged, stored, or transmitted.
- [ ] Cancel leaves the prompt unchanged.
- [ ] Unchecked items remain unchanged.
- [ ] Masking never submits the prompt automatically.
- [ ] Test on the affected platform and confirm the other two still work.
- [ ] Include before/after screenshots using synthetic data only.
- [ ] Update README or tests if behavior changed.

## Ownership

See `TEAM_WORK_SPLIT.md` for suggested responsibilities. Ownership is a review responsibility, not a reason to block cross-team fixes.
