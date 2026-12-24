/* Turns text into a list of non-overlapping matches with stable placeholders. */
(function (root) {
  'use strict';
  const { PATTERNS } = typeof module !== 'undefined' ? require('./patterns.js') : root.PIIGuard.patterns;

  function candidates(text) {
    const found = [];
    for (const p of PATTERNS) {
      for (const m of text.matchAll(p.regex)) {
        const value = p.clean ? p.clean(m[0]) : m[0];
        if (p.validate && !p.validate(value, text, m.index)) continue;
        found.push({ type: p.type, value, start: m.index, end: m.index + value.length,
          priority: p.priority, key: p.type + ':' + (p.key ? p.key(value) : value) });
      }
    }
    return found;
  }

  /** @returns {{type,value,start,end,key,placeholder}[]} sorted by position */
  function detect(text) {
    if (!text) return [];
    const chosen = [];
    // Longest first, so a URL containing an email is masked as a whole.
    for (const c of candidates(text).sort((a, b) => (b.end - b.start) - (a.end - a.start) || b.priority - a.priority)) {
      if (!chosen.some((o) => c.start < o.end && o.start < c.end)) chosen.push(c);
    }
    chosen.sort((a, b) => a.start - b.start);

    // Continue numbering after placeholders already in the prompt.
    const counters = {};
    for (const [, type, n] of text.matchAll(/\[(email|phone|aadhaar|pan|ip|url|card|pincode)_(\d+)\]/g)) {
      counters[type] = Math.max(counters[type] || 0, Number(n));
    }
    const byKey = new Map();
    return chosen.map(({ priority, ...m }) => {
      if (!byKey.has(m.key)) {
        counters[m.type] = (counters[m.type] || 0) + 1;
        byKey.set(m.key, `[${m.type}_${counters[m.type]}]`);
      }
      return { ...m, placeholder: byKey.get(m.key) };
    });
  }

  root.PIIGuard = Object.assign(root.PIIGuard || {}, { detect });
  if (typeof module !== 'undefined') module.exports = { detect };
})(globalThis);
