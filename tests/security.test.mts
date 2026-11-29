// tests/security.test.ts — run with: npm test  (Node 22+ strips the TypeScript types)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstUnsafeUrl, safeHref, safeRedirectPath, socialHref } from '../lib/safeUrl.ts'
import { rateLimit, resetRateLimits } from '../lib/rateLimit.ts'

test('safeHref blocks script-capable schemes', () => {
  for (const bad of [
    'javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'java\nscript:x',
    'data:text/html,<script>alert(1)</script>', 'vbscript:msgbox', 'file:///etc/passwd', '//evil.com', 'https://user:pw@evil.com',
    'not a url', '<script>',
  ]) assert.equal(safeHref(bad), null, bad)
})

test('safeHref keeps normal links', () => {
  assert.equal(safeHref('https://example.com/a?b=1'), 'https://example.com/a?b=1')
  assert.equal(safeHref('http://example.com'), 'http://example.com/')
  assert.equal(safeHref('example.com/portfolio'), 'https://example.com/portfolio')
  assert.equal(safeHref(''), null)
  assert.equal(safeHref(null), null)
})

test('socialHref only links to the expected network', () => {
  assert.equal(socialHref('dias', 'https://github.com/'), 'https://github.com/dias')
  assert.equal(socialHref('@dias', 'https://github.com/'), 'https://github.com/dias')
  assert.equal(socialHref('github.com/dias', 'https://github.com/'), 'https://github.com/dias')
  assert.equal(socialHref('https://evil.com/github.com', 'https://github.com/'), null)
  assert.equal(socialHref('javascript:alert(1)', 'https://github.com/'), null)
  assert.equal(socialHref('a"><script>', 'https://linkedin.com/in/'), null)
})

test('firstUnsafeUrl reports the bad field', () => {
  assert.equal(firstUnsafeUrl({ Website: 'https://ok.com', Live: '' }), null)
  assert.match(firstUnsafeUrl({ Website: 'javascript:alert(1)' }) ?? '', /Website/)
})

test('safeRedirectPath prevents open redirects', () => {
  for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', '@evil.com', 'evil.com', 'javascript:alert(1)', '/\tevil', '\\\\evil.com']) {
    assert.equal(safeRedirectPath(bad), '/dashboard', bad)
  }
  assert.equal(safeRedirectPath('/dashboard/cv'), '/dashboard/cv')
  assert.equal(safeRedirectPath('/dashboard?welcome=1'), '/dashboard?welcome=1')
  assert.equal(safeRedirectPath(null), '/dashboard')
})

test('rateLimit blocks after the limit and reports retryAfter', () => {
  resetRateLimits()
  for (let i = 0; i < 3; i += 1) assert.equal(rateLimit('k', 3, 60_000).ok, true)
  const blocked = rateLimit('k', 3, 60_000)
  assert.equal(blocked.ok, false)
  assert.ok(blocked.retryAfter > 0)
  assert.equal(rateLimit('other', 3, 60_000).ok, true)
})
