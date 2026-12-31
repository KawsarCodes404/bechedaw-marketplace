import test from 'node:test';
import assert from 'node:assert/strict';
import { isRole, isSellerOrAdmin } from '../src/lib/roles.js';
import { completePayment, resolveClientBaseUrl } from '../src/modules/payments/payment.service.js';
import { validatePasswordStrength } from '../src/modules/identity/auth.js';
import { env, getSslCommerzConfig } from '../src/config/env.js';

test('role helpers accept only valid marketplace roles', () => {
  assert.equal(isRole('user'), true);
  assert.equal(isRole('seller'), true);
  assert.equal(isRole('admin'), true);
  assert.equal(isRole('superadmin'), false);
  assert.equal(isRole('PASSENGER'), false);
  assert.equal(isRole(undefined), false);

  assert.equal(isSellerOrAdmin('seller'), true);
  assert.equal(isSellerOrAdmin('admin'), true);
  assert.equal(isSellerOrAdmin('user'), false);
});

test('runtime config targets the bachedaw database and trusts local dev origins', () => {
  assert.equal(env.mongo_database, 'bachedaw');
  assert.ok(env.trustedOrigins.includes('http://localhost:3000'));
  assert.ok(env.trustedOrigins.includes('http://localhost:3001'));
  const ssl = getSslCommerzConfig();
  assert.equal(typeof ssl.storeId, 'string');
  assert.equal(typeof ssl.storePass, 'string');
  assert.equal(typeof ssl.isLive, 'boolean');
});

test('completePayment rejects notifications without a validation id', async () => {
  const missing = await completePayment({});
  assert.equal(missing.status, 'invalid');
  const empty = await completePayment({ val_id: '' });
  assert.equal(empty.status, 'invalid');
});

test('resolveClientBaseUrl allows trusted web origins and blocks untrusted or API origins', () => {
  assert.equal(resolveClientBaseUrl('http://localhost:3001'), 'http://localhost:3001');
  assert.equal(resolveClientBaseUrl('http://localhost:3001/'), 'http://localhost:3001');
  assert.equal(resolveClientBaseUrl('https://evil.example.com'), env.clientHostUrl);
  assert.equal(resolveClientBaseUrl(env.serverHostUrl), env.clientHostUrl);
  assert.equal(resolveClientBaseUrl(undefined), env.clientHostUrl);
});

test('validatePasswordStrength enforces minimum 6 chars with uppercase and lowercase', () => {
  assert.ok(validatePasswordStrength('Ab1'));
  assert.ok(validatePasswordStrength('lowercase1'));
  assert.ok(validatePasswordStrength('UPPERCASE1'));
  assert.equal(validatePasswordStrength('Pass12'), null);
});
