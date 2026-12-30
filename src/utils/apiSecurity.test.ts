import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSlidingWindowRateLimiter,
  extractClientIp,
  verifyCronAuthorization
} from '../server/apiSecurity.ts';

test('verifyCronAuthorization fails closed with 503 when CRON_SECRET is missing', () => {
  const res = verifyCronAuthorization('Bearer anything', '');
  assert.equal(res.ok, false);
  assert.equal(res.status, 503);
});

test('verifyCronAuthorization returns 401 on missing, malformed, or wrong Bearer token', () => {
  const secret = 'super-secret-cron-token-123';
  assert.equal(verifyCronAuthorization(null, secret).status, 401);
  assert.equal(verifyCronAuthorization('', secret).status, 401);
  assert.equal(verifyCronAuthorization(secret, secret).status, 401);
  assert.equal(verifyCronAuthorization('Bearer wrong', secret).status, 401);
  assert.equal(verifyCronAuthorization('Bearer super-secret-cron-token-124', secret).status, 401);
});

test('verifyCronAuthorization returns 200 on exact Bearer secret match', () => {
  const secret = 'super-secret-cron-token-123';
  const res = verifyCronAuthorization(`Bearer ${secret}`, secret);
  assert.equal(res.ok, true);
  assert.equal(res.status, 200);
});

test('extractClientIp prioritizes x-vercel-forwarded-for, x-real-ip, and x-forwarded-for', () => {
  assert.equal(
    extractClientIp({ 'x-vercel-forwarded-for': '203.0.113.10, 10.0.0.1', 'x-real-ip': '198.51.100.5' }),
    '203.0.113.10'
  );
  assert.equal(
    extractClientIp({ 'x-real-ip': '198.51.100.5', 'x-forwarded-for': '192.0.2.8' }),
    '198.51.100.5'
  );
  assert.equal(
    extractClientIp({ 'x-forwarded-for': '192.0.2.8, 10.0.0.2' }),
    '192.0.2.8'
  );
  assert.equal(extractClientIp({}, '127.0.0.1'), '127.0.0.1');
  assert.equal(extractClientIp({}), 'unknown');
});

test('createSlidingWindowRateLimiter enforces per-IP limits and resets after window', () => {
  const limiter = createSlidingWindowRateLimiter({ limit: 3, windowMs: 60_000 });
  const t0 = 1_700_000_000_000;

  assert.equal(limiter.check('1.1.1.1', t0).allowed, true);
  assert.equal(limiter.check('1.1.1.1', t0 + 1000).allowed, true);
  const third = limiter.check('1.1.1.1', t0 + 2000);
  assert.equal(third.allowed, true);
  assert.equal(third.remaining, 0);

  const fourth = limiter.check('1.1.1.1', t0 + 3000);
  assert.equal(fourth.allowed, false);
  assert.equal(fourth.remaining, 0);
  assert.ok(fourth.retryAfterSec >= 57 && fourth.retryAfterSec <= 58);

  // Different IP is unaffected
  assert.equal(limiter.check('2.2.2.2', t0 + 3000).allowed, true);

  // After window expires, IP can send again
  assert.equal(limiter.check('1.1.1.1', t0 + 61_000).allowed, true);
});
