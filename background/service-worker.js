importScripts('usage-tracker.js');

const tracker = UsageTracker.createTracker({
  storage: chrome.storage.local,
  async getPlatform() {
    if (await chrome.idle.queryState(60) === 'locked') return null;
    try {
      const win = await chrome.windows.getLastFocused({ populate: true });
      if (!win.focused || win.state === 'minimized') return null;
      // tab.url is only visible for our host_permissions, so other sites stay private.
      return UsageTracker.platformFor(win.tabs.find((t) => t.active)?.url);
    } catch {
      return null; // no window open
    }
  }
});
const sync = () => tracker.sync().catch(() => {});

chrome.tabs.onActivated.addListener(sync);
chrome.tabs.onRemoved.addListener(sync);
chrome.tabs.onUpdated.addListener((id, change) => { if (change.url || change.status === 'complete') sync(); });
chrome.windows.onFocusChanged.addListener(sync);
chrome.idle.onStateChanged.addListener(sync);
chrome.alarms.onAlarm.addListener(sync);
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.type !== 'getUsage') return false;
  tracker.sync().then(reply, () => reply(null));
  return true;
});

// Alarm periods below 30s need a newer Chrome, so 30s is used.
chrome.alarms.get('heartbeat').then((alarm) => {
  if (!alarm) chrome.alarms.create('heartbeat', { periodInMinutes: 0.5 });
});
sync();
