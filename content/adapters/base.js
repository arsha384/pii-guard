/* Shared editor logic. Site files only supply selectors. */
(function (root) {
  'use strict';
  const BLOCK = /^(P|DIV|LI|PRE|BLOCKQUOTE|H[1-6]|UL|OL|TR)$/;
  const isField = (el) => el.tagName === 'TEXTAREA' || el.tagName === 'INPUT';
  const tick = () => new Promise((r) => setTimeout(r, 0));

  // Flatten a contenteditable into text, remembering where each text node sits.
  function snapshot(el) {
    let text = '';
    const segments = [];
    (function walk(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          segments.push({ node: child, start: text.length, end: text.length + child.data.length });
          text += child.data.replace(/\u00a0/g, ' ');
        } else if (child.nodeType === 1) {
          if (child.tagName === 'BR') { if (child.nextSibling) text += '\n'; continue; }
          if (child.getAttribute('contenteditable') === 'false') { text += ' '; continue; }
          if (BLOCK.test(child.tagName) && text && !text.endsWith('\n')) text += '\n';
          walk(child);
          if (BLOCK.test(child.tagName) && !text.endsWith('\n')) text += '\n';
        }
      }
    })(el);
    return { text: text.replace(/\n+$/, ''), segments };
  }

  const getText = (el) => (isField(el) ? el.value : snapshot(el).text);

  // Replace one span through the browser's own editing command, so the site's
  // editor (React, ProseMirror, Quill) sees ordinary input and undo still works.
  function replaceSpan(el, edit) {
    if (getText(el).slice(edit.start, edit.end).replace(/\u00a0/g, ' ') !== edit.value.replace(/\u00a0/g, ' ')) return false;
    el.focus({ preventScroll: true });
    if (isField(el)) {
      el.setSelectionRange(edit.start, edit.end);
      if (!document.execCommand('insertText', false, edit.replacement)) {
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const next = el.value.slice(0, edit.start) + edit.replacement + el.value.slice(edit.end);
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, next);
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }));
      }
      return true;
    }
    const { segments } = snapshot(el);
    const from = segments.find((s) => edit.start >= s.start && edit.start < s.end);
    const to = segments.find((s) => edit.end > s.start && edit.end <= s.end);
    if (!from || !to) return false;
    const range = document.createRange();
    range.setStart(from.node, edit.start - from.start);
    range.setEnd(to.node, edit.end - to.start);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    return document.execCommand('insertText', false, edit.replacement);
  }

  function createAdapter({ id, selectors }) {
    const selector = selectors.join(',');
    const visible = (el) => el.isConnected && el.getClientRects().length > 0;

    return {
      id,
      findFromNode(node) {
        const el = node && (node.nodeType === 1 ? node : node.parentElement);
        return el ? el.closest(selector) : null;
      },
      findEditor() {
        const active = this.findFromNode(document.activeElement);
        return active || [...document.querySelectorAll(selector)].find(visible) || null;
      },
      getText,
      async applyEdits(el, edits) {
        for (const edit of edits) {
          if (!replaceSpan(el, edit)) return false;
          await tick(); // let the editor reconcile before the next edit
          if (!el.isConnected) return false;
        }
        const text = getText(el);
        return edits.every((e) => text.includes(e.replacement));
      },
      /** Calls onChange(editor|null) for typing, paste, and editor replacement. */
      observe(onChange) {
        let editor = null;
        let pending = 0;
        const inner = new MutationObserver(() => onChange(editor));
        const bind = (next) => {
          if (next === editor) return;
          inner.disconnect();
          editor = next;
          if (editor) inner.observe(editor, { childList: true, characterData: true, subtree: true });
          onChange(editor);
        };
        const fromEvent = (event) => {
          const el = this.findFromNode(event.target);
          if (!el) return;
          bind(el);
          if (event.type === 'input') onChange(el);
        };
        document.addEventListener('input', fromEvent, true);
        document.addEventListener('focusin', fromEvent, true);
        // Throttled: chat pages mutate constantly while a reply streams.
        new MutationObserver(() => {
          if (pending) return;
          pending = setTimeout(() => {
            pending = 0;
            if (!editor || !visible(editor)) bind(this.findEditor());
          }, 400);
        }).observe(document.body, { childList: true, subtree: true });
        bind(this.findEditor());
      }
    };
  }

  root.PIIGuard = Object.assign(root.PIIGuard || {}, { createAdapter });
})(globalThis);
