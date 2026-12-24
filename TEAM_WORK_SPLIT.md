# Four-person team plan

Use one shared GitHub repository and four workstreams. Agree on public interfaces before parallel coding.

## Member 1 — PII detection and masking

**Owns:** `pii/`, `tests/pii.test.js`

- Maintain patterns and validation (email, phone, Aadhaar, PAN, IPv4, URL, cards, PIN).
- Maintain stable placeholder assignment and repeated-value behavior.
- Add tests for false positives, overlaps, duplicate values, and selective masking.
- Do not edit website selectors or popup styling without coordinating.

**Deliverable:** deterministic detector/masker with tests; no DOM or network dependencies.

## Member 2 — Website adapters and editor integration

**Owns:** `content/adapters/`, adapter-related parts of `content/content.js`, adapter tests if added.

- Maintain ChatGPT, Claude and Gemini editor detection and replacement behavior.
- Handle dynamically mounted editors, contenteditable and textarea differences, undo/input events.
- Treat Gemini as the current known-good reference; preserve its behavior.
- Test each adapter manually after changes.

**Deliverable:** each supported site reads and edits the correct composer without duplicate text or accidental submission.

## Member 3 — Detection popup and user experience

**Owns:** `ui/`, popup UI-related integration in `content/content.js`.

- Maintain popup positioning, item list, visible checkboxes, selected state, Mask and Cancel.
- Ensure popup CSS is isolated from host page styles.
- Keep keyboard, scrolling, responsive layout and accessibility behavior reliable.
- Do not change detector semantics; consume the detector's output contract.

**Deliverable:** consistent popup UX on all three AI sites; cancel and selective masking work.

## Member 4 — Dashboard, background tracking and release quality

**Owns:** `background/`, `popup/`, `manifest.json`, `README.md`, `tests/usage.test.js`, release checklist.

- Maintain active-tab/focused-window usage tracking and local-date rollover.
- Maintain dashboard and minimum required permissions.
- Review privacy, manifest host permissions, Chrome compatibility and release packaging.
- Coordinate integration and run the full manual test checklist.

**Deliverable:** accurate local usage dashboard, minimal permissions, documented releases.

## Shared integration contracts

- Detector: `detect(text)` returns structured matches with stable keys/categories/values and offsets.
- Masker: `group(matches)` prepares popup items; `plan(matches, selectedKeys)` returns replacement edits.
- Adapter: exposes `findEditor`/`observe`, `getText(editor)`, and `applyEdits(editor, edits)`.
- Popup: receives grouped items and callbacks for toggle, cancel, and mask.
- Usage tracker: stores aggregate time totals only; never prompt content.

Before changing a shared contract, open an issue and discuss it with all owners. Merge work through pull requests, not direct pushes to `main`.

## Suggested two-week cadence

- Day 1: create repository, assign owners, agree contracts and branch protections.
- Days 2–4: each owner reviews their area and adds missing tests.
- Days 5–7: focused improvements on separate branches.
- Days 8–9: integration and cross-platform regression tests.
- Day 10: release candidate, README review, team demo.
