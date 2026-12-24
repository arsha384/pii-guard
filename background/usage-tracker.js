/* Time accounting. Storage and clock are injected so it can be unit tested. */
(function (root) {
  'use strict';
  const HOSTS = { 'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt', 'claude.ai': 'claude', 'gemini.google.com': 'gemini' };
  // A heartbeat arrives every 30s; a longer silence means sleep or shutdown.
  const MAX_GAP = 90000;

  function platformFor(url) {
    try { return HOSTS[new URL(url).hostname] || null; } catch { return null; }
  }
  function dayKey(time) {
    const d = new Date(time);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  const empty = (date) => ({ date, totals: { chatgpt: 0, claude: 0, gemini: 0 } });

  /** Pure step: credit time since the last update, then switch to `platform`. */
  function advance(state, platform, now) {
    const today = dayKey(now);
    const usage = state.usage?.date === today ? structuredClone(state.usage) : empty(today);
    const session = state.session;
    if (session) {
      const elapsed = now - session.since;
      if (elapsed > 0 && elapsed <= MAX_GAP) {
        const midnight = new Date(now).setHours(0, 0, 0, 0);
        usage.totals[session.platform] += now - Math.max(session.since, midnight);
      }
    }
    return { usage, session: platform ? { platform, since: now } : null };
  }

  function createTracker({ storage, getPlatform, now = Date.now }) {
    let queue = Promise.resolve();
    // Serialised, so simultaneous events cannot count the same time twice.
    function sync() {
      const run = queue.then(async () => {
        const state = await storage.get(['usage', 'session']);
        const next = advance(state, await getPlatform(), now());
        await storage.set(next);
        return next.usage;
      });
      queue = run.catch(() => {});
      return run;
    }
    return { sync };
  }

  const api = { createTracker, advance, platformFor, dayKey, MAX_GAP };
  root.UsageTracker = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
