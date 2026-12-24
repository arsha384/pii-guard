/* Wires adapter -> detector -> popup. Nothing is stored, logged or sent. */
(function () {
  'use strict';
  const { adapter, detect, masker, createPopup } = PIIGuard;
  const DEBOUNCE_MS = 700;

  let editor = null;
  let timer = 0;
  let lastText = null;
  let busy = false;
  const dismissed = new Set(); // keys the user cancelled or chose to keep
  const unchecked = new Set();

  const popup = createPopup({
    onToggle(key, checked) { if (checked) unchecked.delete(key); else unchecked.add(key); },
    onCancel(keys) {
      keys.forEach((k) => dismissed.add(k));
      popup.hide();
    },
    async onMask(keys) {
      if (!editor || busy) return;
      busy = true;
      // Re-detect: the prompt may have changed since the popup was drawn.
      let ok = false;
      try {
        const matches = detect(adapter.getText(editor));
        const selected = keys.filter((k) => !unchecked.has(k));
        ok = await adapter.applyEdits(editor, masker.plan(matches, selected));
      } finally {
        busy = false;
      }
      if (!ok) {
        popup.error('Could not update the prompt. Check it and edit by hand before sending.');
        return;
      }
      keys.filter((k) => unchecked.has(k)).forEach((k) => dismissed.add(k));
      popup.hide();
      lastText = adapter.getText(editor);
    }
  });

  function scan() {
    if (!editor || !editor.isConnected || busy) return;
    const text = adapter.getText(editor);
    if (text === lastText) return;
    lastText = text;
    if (!text.trim()) { // sent or cleared: start fresh
      dismissed.clear();
      unchecked.clear();
      popup.hide();
      return;
    }
    const items = masker.group(detect(text));
    // Stay quiet until something new appears.
    if (!items.some((i) => !dismissed.has(i.key))) { popup.hide(); return; }
    popup.show(editor, items, unchecked);
  }

  adapter.observe((next) => {
    if (next !== editor) {
      editor = next;
      lastText = null;
      popup.hide();
    }
    if (!editor) return;
    // An emptied prompt (just sent) closes the popup at once.
    if (popup.isOpen() && !adapter.getText(editor).trim()) popup.hide();
    clearTimeout(timer);
    timer = setTimeout(scan, DEBOUNCE_MS);
  });
})();
