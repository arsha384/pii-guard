PIIGuard.adapter = PIIGuard.createAdapter({
  id: 'claude',
  selectors: ['[data-testid="chat-input"]', 'div.ProseMirror[contenteditable="true"]']
});
