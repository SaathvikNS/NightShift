const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseColor,
  getRelativeLuminance,
  normalizeDomain,
  isDomainDisabled,
  clampIntensity,
  normalizeSettings
} = require('../theme-utils.js');

test('parses RGB, fractional RGBA, percentage alpha and hex colors', () => {
  assert.deepEqual(parseColor('rgb(255, 128, 0)'), { r: 255, g: 128, b: 0, a: 1 });
  assert.deepEqual(parseColor('rgba(255, 128, 0, 0.5)'), { r: 255, g: 128, b: 0, a: 0.5 });
  assert.deepEqual(parseColor('rgba(255, 128, 0, 50%)'), { r: 255, g: 128, b: 0, a: 0.5 });
  assert.deepEqual(parseColor('#0f08'), { r: 0, g: 255, b: 0, a: 0.5333333333333333 });
  assert.equal(parseColor('transparent'), null);
  assert.equal(parseColor('not-a-color'), null);
});

test('uses sRGB relative luminance', () => {
  assert.equal(getRelativeLuminance({ r: 0, g: 0, b: 0 }), 0);
  assert.equal(getRelativeLuminance({ r: 255, g: 255, b: 255 }), 255);
  assert.ok(getRelativeLuminance({ r: 128, g: 128, b: 128 }) < 128);
});

test('normalizes valid domains and URLs', () => {
  assert.equal(normalizeDomain('Example.COM'), 'example.com');
  assert.equal(normalizeDomain('https://www.example.com/'), 'www.example.com');
  assert.equal(normalizeDomain('example.com/path'), null);
  assert.equal(normalizeDomain('javascript:alert(1)'), null);
  assert.equal(normalizeDomain('https://user:pass@example.com'), null);
  assert.equal(normalizeDomain('not a domain'), null);
});

test('domain exclusions match the exact host and subdomains only', () => {
  const excluded = { 'example.com': true };
  assert.equal(isDomainDisabled('example.com', excluded), true);
  assert.equal(isDomainDisabled('shop.example.com', excluded), true);
  assert.equal(isDomainDisabled('notexample.com', excluded), false);
  assert.equal(isDomainDisabled('example.com.attacker.test', excluded), false);
});

test('clamps intensity and normalizes malformed settings', () => {
  assert.equal(clampIntensity(25), 50);
  assert.equal(clampIntensity(150), 100);
  assert.equal(clampIntensity('72'), 72);
  assert.equal(clampIntensity('bad'), 100);
  assert.deepEqual(normalizeSettings({ globalEnabled: false, intensity: 120, mode: 'invalid', disabledDomains: { 'Example.com': true, 'bad path': true } }), {
    globalEnabled: false,
    intensity: 100,
    mode: 'always',
    disabledDomains: { 'example.com': true }
  });
});