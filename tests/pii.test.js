const test = require('node:test');
const assert = require('node:assert');
const { detect } = require('../pii/detector.js');
const masker = require('../pii/masker.js');
const { verhoeff, luhn } = require('../pii/patterns.js');

const AADHAAR = '2345 6789 0124'; // synthetic, checksum-valid
const found = (text) => detect(text).map((m) => [m.type, m.value]);
const maskAll = (text) => { const m = detect(text); return masker.mask(text, m, m.map((x) => x.key)); };

test('detects every category', () => {
  const text = `Mail a.b@example.co.in, call +91 98765 43210 or +44 20 7946 0958. Aadhaar ${AADHAAR}, ` +
    'PAN ABCPE1234F, IP 192.168.1.10, see https://example.com/x?y=1. Card 4111 1111 1111 1111. PIN code 682022';
  assert.deepStrictEqual(detect(text).map((m) => m.type),
    ['email', 'phone', 'phone', 'aadhaar', 'pan', 'ip', 'url', 'card', 'pincode']);
  assert.strictEqual(maskAll(text),
    'Mail [email_1], call [phone_1] or [phone_2]. Aadhaar [aadhaar_1], PAN [pan_1], IP [ip_1], see [url_1]. Card [card_1]. PIN code [pincode_1]');
});

test('repeated values share a placeholder', () => {
  assert.strictEqual(maskAll('x@y.com, z@y.com, X@Y.com; 9876543210 / +91-98765-43210'),
    '[email_1], [email_2], [email_1]; [phone_1] / [phone_1]');
  assert.strictEqual(masker.group(detect('x@y.com x@y.com'))[0].count, 2);
});

test('numbering continues after existing placeholders', () => {
  assert.strictEqual(maskAll('[email_1] and new@y.com'), '[email_1] and [email_2]');
});

test('selective masking keeps unchecked values', () => {
  const text = 'a@b.com 9876543210';
  const matches = detect(text);
  assert.strictEqual(masker.mask(text, matches, [matches[1].key]), 'a@b.com [phone_1]');
  assert.strictEqual(masker.mask(text, matches, []), text);
});

test('validators reject bad checksums', () => {
  assert.ok(verhoeff('234567890124') && !verhoeff('234567890123'));
  assert.ok(luhn('4111111111111111') && !luhn('4111111111111112'));
  assert.deepStrictEqual(found('2345 6789 0123 and 4111 1111 1111 1112'), []);
});

test('avoids common false positives', () => {
  for (const text of ['order 123456 shipped', 'version 1.2.3.4', 'IP 999.1.1.1', 'total 1,000,000', 'ABCDE1234', 'on 2026-12-22 at 10:30']) {
    assert.deepStrictEqual(found(text), [], text);
  }
});

test('overlaps resolve to the longer match', () => {
  assert.deepStrictEqual(found('https://x.com/?mail=a@b.com'), [['url', 'https://x.com/?mail=a@b.com']]);
  assert.deepStrictEqual(found('(see www.example.com).'), [['url', 'www.example.com']]);
});
