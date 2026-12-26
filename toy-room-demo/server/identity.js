import { createRemoteJWKSet, jwtVerify } from 'jose';

const ISSUER = 'https://api.bilibili.com/x/toy';
const JWKS_URL = 'https://api.bilibili.com/x/toy/open/identity/jwks';

// 返回一个函数：验证 toy.getIdentityToken() 给出的令牌，成功时返回令牌属于哪个 Toy，以及玩家在这个 Toy 内的标识。
// toyIds 是一个或多个 Toy ID，用逗号分开。
export function createTokenVerifier(toyIds, keySet = createRemoteJWKSet(new URL(JWKS_URL))) {
  const ids = String(toyIds).split(',').map((id) => id.trim());
  if (!ids.every((id) => /^\d+$/.test(id))) throw new Error('Toy ID 必须是数字');
  const audiences = ids.map((id) => `toy:${id}`);
  return async (token) => {
    const { payload } = await jwtVerify(token, keySet, {
      algorithms: ['ES256'],
      issuer: ISSUER,
      audience: audiences,
      requiredClaims: ['sub', 'exp'],
    });
    const audience = [payload.aud].flat().find((value) => audiences.includes(value));
    return { toyId: audience.slice(4), player: payload.sub };
  };
}
