/* Grouping for the UI and span-based replacement. */
(function (root) {
  'use strict';

  /** One entry per unique value. */
  function group(matches) {
    const items = new Map();
    for (const m of matches) {
      const item = items.get(m.key);
      if (item) item.count += 1;
      else items.set(m.key, { key: m.key, type: m.type, value: m.value, placeholder: m.placeholder, count: 1 });
    }
    return [...items.values()];
  }

  /** Edits for the selected keys, last first so earlier offsets stay valid. */
  function plan(matches, selectedKeys) {
    const keys = new Set(selectedKeys);
    return matches.filter((m) => keys.has(m.key))
      .sort((a, b) => b.start - a.start)
      .map(({ start, end, value, placeholder }) => ({ start, end, value, replacement: placeholder }));
  }

  function mask(text, matches, selectedKeys) {
    return plan(matches, selectedKeys)
      .reduce((out, e) => out.slice(0, e.start) + e.replacement + out.slice(e.end), text);
  }

  const api = { group, plan, mask };
  root.PIIGuard = Object.assign(root.PIIGuard || {}, { masker: api });
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
