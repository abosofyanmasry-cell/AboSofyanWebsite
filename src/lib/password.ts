// ============================================================
// تشفير كلمات المرور (سيرفر فقط)
//  • scrypt (مكلف للذاكرة) + salt عشوائي 16 بايت لكل مستخدم
//  • pepper: مفتاح سري PASSWORD_PEPPER يُخزَّن في البيئة وليس في قاعدة البيانات
//  • يقبل هاشات bcrypt القديمة، وتُرقّى تلقائيًا عند أول دخول ناجح
//
// الصيغة: scrypt$<peppered 0|1>$<N>$<r>$<p>$<salt>$<hash>
// تحذير: تغيير PASSWORD_PEPPER أو حذفه بعد استخدامه يُبطل كل كلمات المرور المشفّرة به.
// ============================================================

import crypto from 'crypto';
import bcrypt from 'bcryptjs';

// إعدادات OWASP: N=2^15, r=8, p=3 (حوالي 32MB لكل عملية)
const N = 32768;
const R = 8;
const P = 3;
const KEY_LEN = 64;
const MAX_MEM = 64 * 1024 * 1024;

function getPepper(): string | null {
  return process.env.PASSWORD_PEPPER || null;
}

function derive(input: string | Buffer, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(input, salt, KEY_LEN, { N: n, r, p, maxmem: MAX_MEM }, (err, key) =>
      err ? reject(err) : resolve(key)
    );
  });
}

function applyPepper(password: string, pepper: string): Buffer {
  return crypto.createHmac('sha256', pepper).update(password).digest();
}

export async function hashPassword(password: string): Promise<string> {
  const pepper = getPepper();
  const salt = crypto.randomBytes(16);
  const key = await derive(pepper ? applyPepper(password, pepper) : password, salt, N, R, P);
  return ['scrypt', pepper ? '1' : '0', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (/^\$2[aby]\$/.test(stored)) return bcrypt.compare(password, stored);

  const [algo, peppered, n, r, p, salt, hash] = stored.split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;

  let input: string | Buffer = password;
  if (peppered === '1') {
    const pepper = getPepper();
    if (!pepper) {
      console.error('[password] PASSWORD_PEPPER مفقود — لا يمكن التحقق من كلمات المرور');
      return false;
    }
    input = applyPepper(password, pepper);
  }

  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(input, Buffer.from(salt, 'base64'), Number(n), Number(r), Number(p));
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

/** هل الهاش قديم (bcrypt أو إعدادات أضعف أو بدون pepper) ويحتاج إعادة تشفير؟ */
export function needsRehash(stored: string): boolean {
  const [algo, peppered, n, r, p] = stored.split('$');
  if (algo !== 'scrypt') return true;
  if (Number(n) !== N || Number(r) !== R || Number(p) !== P) return true;
  return peppered === '0' && getPepper() !== null;
}

let dummy: Promise<string> | null = null;
/** يستهلك نفس الزمن عندما لا يوجد المستخدم (يمنع تخمين الإيميلات) */
export async function fakeVerify(password: string): Promise<void> {
  dummy ??= hashPassword(crypto.randomBytes(32).toString('hex'));
  await verifyPassword(password, await dummy);
}

/** يتحقق من مفتاح لوحة المدير مقابل ADMIN_PASSKEY_HASH (صيغة salt:hash) */
export async function verifyPasskeyHash(passkey: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(passkey, Buffer.from(salt, 'base64'), N, R, P);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
