const test = require('node:test');
const assert = require('node:assert');
const { createTracker, advance, platformFor } = require('../background/usage-tracker.js');

function setup() {
  const data = {};
  const env = { time: new Date(2026, 11, 22, 10).getTime(), platform: 'claude' };
  const tracker = createTracker({
    storage: { get: async () => structuredClone(data), set: async (v) => { Object.assign(data, structuredClone(v)); } },
    getPlatform: async () => env.platform,
    now: () => env.time
  });
  return { env, tracker };
}

test('counts while focused, pauses otherwise, follows tab switches', async () => {
  const { env, tracker } = setup();
  await tracker.sync();
  env.time += 30000; env.platform = null; await tracker.sync();
  env.time += 60000; env.platform = 'gemini'; await tracker.sync();
  env.time += 10000;
  const usage = await tracker.sync();
  assert.deepStrictEqual(usage.totals, { chatgpt: 0, claude: 30000, gemini: 10000 });
});

test('concurrent events do not double count', async () => {
  const { env, tracker } = setup();
  await tracker.sync();
  env.time += 5000;
  const [, usage] = await Promise.all([tracker.sync(), tracker.sync()]);
  assert.strictEqual(usage.totals.claude, 5000);
});

test('ignores long gaps such as sleep', () => {
  const now = new Date(2026, 11, 22, 10).getTime();
  const next = advance({ session: { platform: 'claude', since: now - 3600000 } }, 'claude', now);
  assert.strictEqual(next.usage.totals.claude, 0);
});

test('resets at local midnight and splits the running session', () => {
  const now = new Date(2026, 11, 23, 0, 0, 10).getTime();
  const next = advance({ usage: { date: '2026-12-22', totals: { chatgpt: 9, claude: 9, gemini: 9 } },
    session: { platform: 'chatgpt', since: now - 30000 } }, 'chatgpt', now);
  assert.deepStrictEqual(next.usage, { date: '2026-12-23', totals: { chatgpt: 10000, claude: 0, gemini: 0 } });
});

test('maps only supported hosts', () => {
  assert.strictEqual(platformFor('https://chatgpt.com/c/1'), 'chatgpt');
  assert.strictEqual(platformFor('https://claude.ai.evil.com/'), null);
  assert.strictEqual(platformFor(undefined), null);
});
