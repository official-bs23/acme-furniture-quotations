import { createHash, randomBytes } from 'node:crypto';
import { CallerContext, Role, ROLES } from '../common/caller-context';

/** Claims inside the access token. */
export interface AccessTokenClaims {
  sub: string;
  role: Role;
}

export function toClaims(caller: CallerContext): AccessTokenClaims {
  return { sub: caller.userId, role: caller.role };
}

export function isClaims(value: unknown): value is AccessTokenClaims {
  const claims = value as Partial<AccessTokenClaims> | null;
  return !!claims && typeof claims.sub === 'string' && ROLES.includes(claims.role as Role);
}

export function fromClaims(claims: AccessTokenClaims): CallerContext {
  return { userId: claims.sub, role: claims.role };
}

/** A random opaque refresh token; only its SHA-256 hash is stored. */
export function newRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
