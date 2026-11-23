import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export const PBKDF2_ITERATIONS = 120000;
export const PBKDF2_KEYLEN = 32;
export const PBKDF2_DIGEST = 'sha256';
export const AUTH_COOKIE_NAME = 'snu_notice_admin';
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const SESSION_SECRET = randomBytes(32);
const loginAttempts = new Map(); // ip -> { count, resetAt }

export function derivePasswordRecord(password, saltHex = randomBytes(16).toString('hex'), iterations = PBKDF2_ITERATIONS) {
  const clean = String(password || '');
  if (clean.length < 4) {
    throw new Error('관리자 비밀번호는 4자 이상으로 설정해 주세요.');
  }
  const saltBytes = Buffer.from(saltHex, 'hex');
  const hashHex = pbkdf2Sync(clean, saltBytes, iterations, PBKDF2_KEYLEN, PBKDF2_DIGEST).toString('hex');
  return {
    algorithm: 'PBKDF2-SHA256',
    iterations,
    saltHex,
    hashHex,
    updatedAt: new Date().toISOString()
  };
}

export function verifyPasswordAgainstRecord(password, record) {
  if (!record?.saltHex || !record?.hashHex) return false;
  const iterations = Number(record.iterations) || PBKDF2_ITERATIONS;
  const derived = pbkdf2Sync(String(password || ''), Buffer.from(record.saltHex, 'hex'), iterations, PBKDF2_KEYLEN, PBKDF2_DIGEST);
  const expected = Buffer.from(record.hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export async function loadAdminAuthConfig(rootDir) {
  const envPass = process.env.ADMIN_PASSWORD;
  if (envPass && envPass.trim()) {
    const rec = derivePasswordRecord(envPass.trim(), createHmac('sha256', 'snu-admin-env-salt').update(envPass.trim()).digest('hex').slice(0, 32));
    return { enabled: true, source: 'env', hideEntryButtonsForGuests: true, ...rec };
  }

  const serverAuthPath = join(rootDir, 'storage/admin-auth.json');
  if (existsSync(serverAuthPath)) {
    try {
      const parsed = JSON.parse(await readFile(serverAuthPath, 'utf8'));
      if (parsed?.enabled && parsed.saltHex && parsed.hashHex) {
        return { hideEntryButtonsForGuests: true, ...parsed, source: 'storage' };
      }
    } catch {
      // Ignore malformed file and fall through
    }
  }

  const distLockPath = join(rootDir, 'dist/data/admin-lock.js');
  if (existsSync(distLockPath)) {
    try {
      const raw = await readFile(distLockPath, 'utf8');
      const jsonMatch = raw.match(/window\.ResearchNoticesAdminLock\s*=\s*(\{[\s\S]*?\})\s*;?\s*$/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed?.enabled && parsed.saltHex && parsed.hashHex) {
          return { hideEntryButtonsForGuests: true, ...parsed, source: 'dist-lock' };
        }
        return { enabled: false, hideEntryButtonsForGuests: parsed?.hideEntryButtonsForGuests !== false, source: 'none' };
      }
    } catch {
      // Ignore parse error
    }
  }

  return { enabled: false, hideEntryButtonsForGuests: true, source: 'none' };
}

export async function saveAdminAuthConfig(rootDir, { password, disable = false, syncStaticLock = true, hideEntryButtonsForGuests = true }) {
  const serverAuthPath = join(rootDir, 'storage/admin-auth.json');
  const distLockPath = join(rootDir, 'dist/data/admin-lock.js');

  await mkdir(dirname(serverAuthPath), { recursive: true });
  await mkdir(dirname(distLockPath), { recursive: true });

  if (disable) {
    await rm(serverAuthPath, { force: true });
    const unlockedPayload = {
      enabled: false,
      hideEntryButtonsForGuests,
      algorithm: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      saltHex: '',
      hashHex: '',
      updatedAt: new Date().toISOString()
    };
    await writeFile(distLockPath, `window.ResearchNoticesAdminLock = ${JSON.stringify(unlockedPayload, null, 2)};\n`, 'utf8');
    return unlockedPayload;
  }

  const record = derivePasswordRecord(password);
  const fullRecord = {
    enabled: true,
    hideEntryButtonsForGuests,
    ...record
  };
  await writeFile(serverAuthPath, JSON.stringify(fullRecord, null, 2), 'utf8');

  const distRecord = syncStaticLock
    ? fullRecord
    : {
        enabled: false,
        hideEntryButtonsForGuests,
        algorithm: 'PBKDF2-SHA256',
        iterations: PBKDF2_ITERATIONS,
        saltHex: '',
        hashHex: '',
        updatedAt: record.updatedAt
      };
  await writeFile(distLockPath, `window.ResearchNoticesAdminLock = ${JSON.stringify(distRecord, null, 2)};\n`, 'utf8');
  return fullRecord;
}

export function issueSessionToken(ttlMs = SESSION_TTL_MS) {
  const exp = Date.now() + ttlMs;
  const nonce = randomBytes(12).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp || !nonce || !sig) return false;
  const expectedSig = createHmac('sha256', SESSION_SECRET).update(`${expStr}.${nonce}`).digest('hex');
  const a = Buffer.from(sig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function parseCookies(cookieHeader) {
  const out = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function isRequestAuthenticated(req, authConfig) {
  if (!authConfig?.enabled) return true;
  const cookies = parseCookies(req.headers?.cookie);
  if (verifySessionToken(cookies[AUTH_COOKIE_NAME])) return true;
  const headerToken = req.headers?.['x-admin-token'];
  if (typeof headerToken === 'string' && verifySessionToken(headerToken)) return true;
  return false;
}

export function isLoopbackRequest(req) {
  const remote = req.socket?.remoteAddress || '127.0.0.1';
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}

export function checkRateLimit(req) {
  const ip = req.socket?.remoteAddress || 'local';
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 0, resetAt: now + 60_000 });
    return { allowed: true };
  }
  if (entry.count >= 5) {
    const waitSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    return { allowed: false, waitSec };
  }
  return { allowed: true };
}

export function recordLoginResult(req, success) {
  const ip = req.socket?.remoteAddress || 'local';
  if (success) {
    loginAttempts.delete(ip);
    return;
  }
  const now = Date.now();
  const entry = loginAttempts.get(ip) || { count: 0, resetAt: now + 60_000 };
  entry.count += 1;
  loginAttempts.set(ip, entry);
}
