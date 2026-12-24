const format = (ms) => {
  const minutes = Math.floor(ms / 60000);
  if (ms > 0 && minutes === 0) return '<1m';
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

async function render() {
  const usage = await chrome.runtime.sendMessage({ type: 'getUsage' });
  if (!usage) return;
  const total = Object.values(usage.totals).reduce((a, b) => a + b, 0);
  for (const row of document.querySelectorAll('li[data-id]')) {
    const ms = usage.totals[row.dataset.id];
    row.querySelector('output').textContent = format(ms);
    row.querySelector('i').style.setProperty('--share', `${total ? (ms / total) * 100 : 0}%`);
  }
  document.getElementById('total').textContent = format(total);
}
render();
setInterval(render, 10000);
