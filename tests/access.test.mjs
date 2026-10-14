import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { isCrossSiteWrite, verifyAccessToken } from '../lib/access.ts';

const issuer = 'https://test.cloudflareaccess.com';
const audience = 'tracy-admin';
const { privateKey, publicKey } = await generateKeyPair('RS256');
const jwk = { ...await exportJWK(publicKey), kid: 'test-key', alg: 'RS256', use: 'sig' };
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  assert.equal(String(url), `${issuer}/cdn-cgi/access/certs`);
  return Response.json({ keys: [jwk] });
};
after(() => { globalThis.fetch = originalFetch; });

async function token(overrides = {}, key = privateKey) {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    iss: issuer, aud: audience, sub: 'test-user', email: 'admin@example.com',
    iat: now, exp: now + 300, ...overrides,
  }).setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).sign(key);
}

test('valid, signed Access identity is accepted', async () => {
  assert.equal(await verifyAccessToken(await token(), issuer, audience), true);
});

test('missing configuration, missing token and malformed token fail closed', async () => {
  const valid = await token();
  for (const args of [[null, issuer, audience], [valid, undefined, audience],
    [valid, issuer, ''], [valid, 'https://evil.example', audience],
    [valid, 'http://test.cloudflareaccess.com', audience], ['forged', issuer, audience]]) {
    assert.equal(await verifyAccessToken(...args), false);
  }
});

test('expired, premature, wrong-app and wrong-issuer identities are rejected', async () => {
  const now = Math.floor(Date.now() / 1000);
  for (const overrides of [{ exp: now - 1 }, { nbf: now + 300 },
    { aud: 'portfolio-admin' }, { iss: 'https://other.cloudflareaccess.com' },
    { exp: undefined }, { email: undefined }, { sub: '' }]) {
    assert.equal(await verifyAccessToken(await token(overrides), issuer, audience), false);
  }
});

test('a token signed by another key is rejected', async () => {
  const other = await generateKeyPair('RS256');
  assert.equal(await verifyAccessToken(await token({}, other.privateKey), issuer, audience), false);
});

test('cross-site writes fail even if another header claims same-origin', () => {
  const request = (headers, method = 'PUT') => new Request('https://slicemethod.com/api/admin/content', { method, headers });
  for (const headers of [{ origin: 'https://evil.example' },
    { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' },
    { 'sec-fetch-site': 'same-origin', origin: 'https://evil.example' },
    { origin: 'http://slicemethod.com' }, { origin: 'null' }]) {
    assert.equal(isCrossSiteWrite(request(headers)), true);
  }
  assert.equal(isCrossSiteWrite(request({ origin: 'https://slicemethod.com', 'sec-fetch-site': 'same-origin' })), false);
  assert.equal(isCrossSiteWrite(request({})), false);
  assert.equal(isCrossSiteWrite(request({ origin: 'https://evil.example' }, 'GET')), false);
});
