/* Regexes and validators. Pure code: no DOM, no network. */
(function (root) {
  'use strict';
  const digits = (s) => s.replace(/\D/g, '');
  const sameDigit = (d) => /^(\d)\1+$/.test(d);

  // Verhoeff checksum tables (used by Aadhaar).
  const D = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678',
    '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'];
  const P = ['0123456789', '1576283094', '5803796142', '8916043527',
    '9453126870', '4286573901', '2793806415', '7046913258'];
  function verhoeff(num) {
    let c = 0;
    [...num].reverse().forEach((n, i) => { c = Number(D[c][Number(P[i % 8][Number(n)])]); });
    return c === 0;
  }

  function luhn(num) {
    let sum = 0;
    [...num].reverse().forEach((ch, i) => {
      let n = Number(ch);
      if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    });
    return sum % 10 === 0;
  }

  // Trim sentence punctuation and unbalanced closing brackets from a URL.
  function trimUrl(url) {
    const count = (s, ch) => s.split(ch).length - 1;
    for (;;) {
      const last = url.slice(-1);
      const pair = { ')': '(', ']': '[', '}': '{' }[last];
      if (/[.,;:!?]/.test(last) || (pair && count(url, last) > count(url, pair))) url = url.slice(0, -1);
      else return url;
    }
  }

  const PIN_CONTEXT = /(?:\b(?:pin(?:\s?code)?|postal(?:\s?code)?|zip(?:\s?code)?|address|road|street|nagar|district|p\.?o\.?)\b[^\n\d]{0,30}|\b(?:kerala|karnataka|tamil nadu|maharashtra|telangana|delhi|gujarat|rajasthan|punjab|haryana|bihar|odisha|assam|goa|west bengal|uttar pradesh|madhya pradesh|andhra pradesh|kochi|ernakulam|thiruvananthapuram|kozhikode|mumbai|pune|bengaluru|bangalore|chennai|hyderabad|kolkata)\b\s*[-–,:]?\s*)$/i;

  // Higher priority wins when two matches of equal length overlap.
  const PATTERNS = [
    { type: 'email', priority: 9,
      regex: /(?<![\w.%+-])[A-Za-z0-9._%+-]+@(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?![\w-])/g,
      key: (v) => v.toLowerCase() },
    { type: 'url', priority: 8,
      regex: /(?<![\w@.])(?:https?:\/\/|www\.)[^\s<>"'`]+/gi,
      clean: trimUrl,
      validate: (v) => /^(https?:\/\/[^/]+|www\.[^/]+\.[a-z]{2,})/i.test(v) },
    { type: 'card', priority: 7,
      regex: /(?<![\w+])(?:\d{4}([ -])\d{4}\1\d{4}\1\d{1,7}|\d{4}([ -])\d{6}\2\d{4,5}|\d{13,19})(?![\w])/g,
      validate: (v) => {
        const d = digits(v);
        return d.length >= 13 && d.length <= 19 && /^(?:4|5|6|2[2-7]|3[0-9])/.test(d) && !sameDigit(d) && luhn(d);
      },
      key: digits },
    { type: 'aadhaar', priority: 6,
      regex: /(?<![\w+]|\d[ -])[2-9]\d{3}([ -]?)\d{4}\1\d{4}(?![\w]|[ -]\d)/g,
      validate: (v) => !sameDigit(digits(v)) && verhoeff(digits(v)),
      key: digits },
    // Indian mobile: optional +91 / 91 / 0 prefix, then 10 digits starting 6-9.
    { type: 'phone', priority: 5,
      regex: /(?<![\w+]|\d[.,-])(?:(?:\+91|91|0)[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\w|[.,-]\d)/g,
      validate: (v) => !sameDigit(digits(v).slice(-10)),
      key: (v) => '+91' + digits(v).slice(-10) },
    // International numbers must start with "+".
    { type: 'phone', priority: 4,
      regex: /(?<![\w+])\+[1-9]\d{0,2}(?:[ .-]?\(?\d{1,12}\)?){1,5}(?!\w)/g,
      validate: (v) => { const n = digits(v).length; return n >= 8 && n <= 15; },
      key: (v) => '+' + digits(v) },
    // North American style without a country code; separators required.
    { type: 'phone', priority: 3,
      regex: /(?<![\w+]|\d[.-])(?:\(\d{3}\)\s?|\d{3}[.-])\d{3}[.-]\d{4}(?!\w|[.-]\d)/g,
      key: digits },
    { type: 'pan', priority: 6,
      regex: /(?<![\w])[A-Z]{3}[ABCFGHLJPT][A-Z]\d{4}[A-Z](?![\w])/gi,
      key: (v) => v.toUpperCase() },
    { type: 'ip', priority: 5,
      regex: /(?<![\w.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?!\w|\.\d)/g,
      validate: (v, text, index) => !/(?:\bversion|\bver\.?|\bv)\s*$/i.test(text.slice(Math.max(0, index - 10), index)) },
    { type: 'pincode', priority: 1,
      regex: /(?<![\w+]|\d[ .,-])[1-9]\d{2} ?\d{3}(?!\w|[.,-]\d)/g,
      validate: (v, text, index) => PIN_CONTEXT.test(text.slice(Math.max(0, index - 50), index)),
      key: digits }
  ];

  const api = { PATTERNS, verhoeff, luhn, trimUrl };
  root.PIIGuard = Object.assign(root.PIIGuard || {}, { patterns: api });
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
