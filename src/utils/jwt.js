/**
 * NOIZY.ai - JWT Utilities
 */

import { SignJWT, jwtVerify } from 'jose';

const ALGORITHM = 'HS256';
const DEFAULT_EXPIRY = '7d';

export async function sign(payload, secret, expiresIn = DEFAULT_EXPIRY) {
  const secretKey = new TextEncoder().encode(secret);

  return new SignJWT(payload)
    .setProtectedHeader({ alg: ALGORITHM })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .setIssuer('noizy.ai')
    .setAudience('noizy.ai')
    .sign(secretKey);
}

export async function verify(token, secret) {
  const secretKey = new TextEncoder().encode(secret);

  const { payload } = await jwtVerify(token, secretKey, {
    issuer: 'noizy.ai',
    audience: 'noizy.ai',
  });

  return payload;
}

export async function decode(token) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token format');

  const payload = parts[1];
  const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(decoded);
}

export function generateSessionId() {
  return crypto.randomUUID();
}

export function generateRefreshToken() {
  const buffer = new Uint8Array(32);
  crypto.getRandomValues(buffer);
  return Array.from(buffer)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
