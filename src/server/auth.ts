import crypto from 'node:crypto';

export interface AdminSession {
  token: string;
  adminId: string;
  username: string;
  namaAdmin: string;
  role: 'Super Admin' | 'Admin';
  expiresAt: number;
}

export interface MfaChallenge {
  challengeToken: string;
  adminId: string;
  username: string;
  namaAdmin: string;
  role: 'Super Admin' | 'Admin';
  usesEnvOverride: boolean;
  attempts: number;
  expiresAt: number;
}

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_MFA_ATTEMPTS = 5;

const activeSessions = new Map<string, AdminSession>();
const pendingChallenges = new Map<string, MfaChallenge>();

export function hashPassword(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `scrypt$${salt}$${derivedKey}`;
}

export function verifyPassword(secret: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt$')) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  const derived = crypto.scryptSync(secret, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function createMfaChallenge(admin: {
  ID_Admin: string;
  Username: string;
  Nama_Admin: string;
  Role: 'Super Admin' | 'Admin';
  usesEnvOverride?: boolean;
}): MfaChallenge {
  const now = Date.now();
  for (const [key, ch] of pendingChallenges.entries()) {
    if (now > ch.expiresAt) pendingChallenges.delete(key);
  }
  const challengeToken = crypto.randomBytes(24).toString('hex');
  const challenge: MfaChallenge = {
    challengeToken,
    adminId: admin.ID_Admin,
    username: admin.Username,
    namaAdmin: admin.Nama_Admin,
    role: admin.Role,
    usesEnvOverride: Boolean(admin.usesEnvOverride),
    attempts: 0,
    expiresAt: now + MFA_CHALLENGE_TTL_MS,
  };
  pendingChallenges.set(challengeToken, challenge);
  return challenge;
}

export function getMfaChallenge(challengeToken: string | undefined): MfaChallenge | null {
  if (!challengeToken) return null;
  const ch = pendingChallenges.get(challengeToken);
  if (!ch) return null;
  if (Date.now() > ch.expiresAt || ch.attempts >= MAX_MFA_ATTEMPTS) {
    pendingChallenges.delete(challengeToken);
    return null;
  }
  return ch;
}

export function recordFailedMfaAttempt(challengeToken: string): number {
  const ch = pendingChallenges.get(challengeToken);
  if (!ch) return 0;
  ch.attempts += 1;
  const remaining = Math.max(0, MAX_MFA_ATTEMPTS - ch.attempts);
  if (remaining <= 0) {
    pendingChallenges.delete(challengeToken);
  }
  return remaining;
}

export function consumeMfaChallenge(challengeToken: string): void {
  pendingChallenges.delete(challengeToken);
}

export function createSession(admin: {
  ID_Admin: string;
  Username: string;
  Nama_Admin: string;
  Role: 'Super Admin' | 'Admin';
}): AdminSession {
  const token = crypto.randomBytes(32).toString('hex');
  const session: AdminSession = {
    token,
    adminId: admin.ID_Admin,
    username: admin.Username,
    namaAdmin: admin.Nama_Admin,
    role: admin.Role,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  activeSessions.set(token, session);
  return session;
}

export function getSession(token: string | undefined): AdminSession | null {
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

export function revokeSession(token: string | undefined): void {
  if (token) {
    activeSessions.delete(token);
  }
}

export function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (!authHeader) return undefined;
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return undefined;
  return token.trim();
}

/**
 * SSRF-safe allowlist validator for Google Apps Script Web App deployment URLs.
 * Only allows official Google Apps Script HTTPS deployment endpoints.
 */
export function isAllowedGasWebAppUrl(rawUrl: string): string | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'script.google.com' && host !== 'script.googleusercontent.com') {
      return null;
    }
    if (host === 'script.google.com' && !parsed.pathname.startsWith('/macros/s/')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
