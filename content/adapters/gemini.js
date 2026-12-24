PIIGuard.adapter = PIIGuard.createAdapter({
  id: 'gemini',
  selectors: ['rich-textarea .ql-editor[contenteditable="true"]', 'div.ql-editor[contenteditable="true"]', 'textarea[aria-label*="prompt" i]']
});
