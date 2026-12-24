/* Floating card in a shadow root, so site CSS and ours never mix. */
(function (root) {
  'use strict';
  const CSS = `
  :host{all:initial}
  .card{--bg:#fff;--fg:#17202e;--mute:#5c6675;--line:#dde1e8;--chip:#ffe27a;--accent:#2450b8;
    position:fixed;z-index:2147483647;width:min(380px,calc(100vw - 16px));box-sizing:border-box;
    background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:10px;
    box-shadow:0 8px 28px rgba(10,20,40,.18);font:13px/1.4 system-ui,sans-serif;padding:12px}
  @media(prefers-color-scheme:dark){.card{--bg:#1d232d;--fg:#eef1f6;--mute:#a4adbb;--line:#353e4c;--accent:#4d7cf0}}
  h2{font-size:13px;margin:0 0 6px}
  ul{list-style:none;margin:0;padding:0;max-height:min(180px,30vh);overflow:auto}
  label{display:flex;gap:8px;align-items:center;padding:4px 0;cursor:pointer}
  code{background:var(--chip);color:#17202e;border-radius:3px;padding:0 4px;white-space:nowrap}
  .value{color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .row{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
  button{font:inherit;padding:5px 14px;border-radius:6px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}
  .primary{background:var(--accent);border-color:var(--accent);color:#fff}
  button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .error{color:#d9443a;margin:8px 0 0}`;

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  function createPopup({ onMask, onCancel, onToggle }) {
    let host = null;
    let card = null;
    let anchor = null;
    let keys = [];
    let frame = 0;

    function position() {
      frame = 0;
      if (!card || !anchor) return;
      if (!anchor.isConnected) { hide(); return; }
      const box = (anchor.closest('form, fieldset') || anchor).getBoundingClientRect();
      const height = card.offsetHeight;
      const left = Math.max(8, Math.min(box.left, window.innerWidth - card.offsetWidth - 8));
      // Above the composer; if there is no room, pin to the top of the window.
      const top = Math.max(8, box.top - height - 8);
      card.style.left = left + 'px';
      card.style.top = top + 'px';
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(position); };

    function hide() {
      if (!host) return;
      host.remove();
      host = card = anchor = null;
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    }

    function show(editor, items, unchecked) {
      hide();
      anchor = editor;
      keys = items.map((i) => i.key);
      const list = el('ul', {}, ...items.map((item) => {
        const box = el('input', { type: 'checkbox', checked: !unchecked.has(item.key) });
        box.addEventListener('change', () => onToggle(item.key, box.checked));
        const times = item.count > 1 ? ` (${item.count}×)` : '';
        return el('li', {}, el('label', {}, box, el('code', { textContent: item.placeholder }),
          el('span', { className: 'value', textContent: item.value + times, title: item.value })));
      }));
      const cancel = el('button', { type: 'button', textContent: 'Cancel' });
      const mask = el('button', { type: 'button', textContent: 'Mask', className: 'primary' });
      cancel.addEventListener('click', () => onCancel(keys));
      mask.addEventListener('click', () => onMask(keys));
      card = el('div', { className: 'card' }, el('h2', { textContent: 'Personal information detected' }),
        list, el('div', { className: 'row' }, cancel, mask));
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'Personal information detected');
      // Clicking the card must not pull the caret out of the prompt.
      card.addEventListener('mousedown', (e) => e.preventDefault());
      card.addEventListener('keydown', (e) => { if (e.key === 'Escape') onCancel(keys); });

      host = el('pii-guard-popup');
      host.attachShadow({ mode: 'open' }).append(el('style', { textContent: CSS }), card);
      document.documentElement.append(host);
      window.addEventListener('scroll', schedule, true);
      window.addEventListener('resize', schedule);
      position();
    }

    function error(message) {
      if (!card) return;
      card.querySelector('.error')?.remove();
      card.append(el('p', { className: 'error', textContent: message }));
      position();
    }

    return { show, hide, error, isOpen: () => !!host };
  }

  root.PIIGuard = Object.assign(root.PIIGuard || {}, { createPopup });
})(globalThis);
