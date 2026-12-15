export const JWT_ALGORITHM = 'HS256' as const;
export const JWT_ACCESS_EXPIRES_IN_SECONDS = 15 * 60;
export const JWT_ISSUER = 'igneris-api';
export const JWT_AUDIENCE = 'igneris-client';

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const REFRESH_TOKEN_BYTES = 32;
export const REFRESH_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export interface AccessTokenPayload {
  sub: string;
  sid: string;
}
