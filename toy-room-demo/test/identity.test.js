import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createTokenVerifier } from '../server/identity.js';

const real = await generateKeyPair('ES256');
const fake = await generateKeyPair('ES256');
const jwk = { ...(await exportJWK(real.publicKey)), kid: 'k1', alg: 'ES256', use: 'sig' };
const verify = createTokenVerifier('1001', createLocalJWKSet({ keys: [jwk] }));

function token({ iss = 'https://api.bilibili.com/x/toy', aud = 'toy:1001', exp = '10m', key = real.privateKey } = {}) {
  return new SignJWT({ sub: 'open-id-1' })
    .setProtectedHeader({ alg: 'ES256', kid: 'k1' })
    .setIssuer(iss).setAudience(aud).setExpirationTime(exp).sign(key);
}

test('接受本 Toy 的有效令牌', async () => {
  assert.deepEqual(await verify(await token()), { toyId: '1001', player: 'open-id-1' });
});

test('配置了多个 Toy ID 时，分得清令牌来自哪个 Toy', async () => {
  const both = createTokenVerifier('1001, 2002', createLocalJWKSet({ keys: [jwk] }));
  assert.equal((await both(await token({ aud: 'toy:2002' }))).toyId, '2002');
  await assert.rejects(both(await token({ aud: 'toy:3003' })));
});

for (const [name, options] of [
  ['别的 Toy 的令牌', { aud: 'toy:2002' }],
  ['别的签发者', { iss: 'https://example.com' }],
  ['过期的令牌', { exp: Math.floor(Date.now() / 1000) - 60 }],
  ['伪造签名的令牌', { key: fake.privateKey }],
]) {
  test(`拒绝${name}`, async () => {
    await assert.rejects(verify(await token(options)));
  });
}

test('Toy ID 必须是数字', () => {
  assert.throws(() => createTokenVerifier('my-toy'));
});
