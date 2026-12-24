PIIGuard.adapter = PIIGuard.createAdapter({
  id: 'chatgpt',
  selectors: ['#prompt-textarea', 'textarea[data-testid="prompt-textarea"]', 'form div.ProseMirror[contenteditable="true"]']
});
