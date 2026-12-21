// الاستخدام: node scripts/hash-passkey.mjs  (ثم اكتب المفتاح)
// ضع الناتج في ADMIN_PASSKEY_HASH واحذف ADMIN_PASSKEY
import crypto from 'crypto';
import readline from 'readline';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question('ADMIN_PASSKEY: ', (passkey) => {
  rl.close();
  if (passkey.length < 16) return console.error('استخدم 16 حرفًا على الأقل');
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(passkey, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  // صيغة بدون $ حتى لا يفسرها Next.js كمتغير داخل ملفات .env
  console.log(`ADMIN_PASSKEY_HASH=${salt.toString('base64')}:${key.toString('base64')}`);
});
