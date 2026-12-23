/** Code review questions. Explanations live in the dictionaries under the same ids. */

export type QuestionId =
  | 'ecb'
  | 'gcmRandom'
  | 'timestamp'
  | 'sha256'
  | 'argon2'
  | 'viteEnv'
  | 'counter'
  | 'ctrCookie';

export interface Question {
  id: QuestionId;
  safe: boolean;
  code: string;
}

export const QUESTIONS: Question[] = [
  {
    id: 'ecb',
    safe: false,
    code: `const cipher = createCipheriv('aes-256-ecb', key, null);
const saved = cipher.update(profile, 'utf8', 'base64')
  + cipher.final('base64');`,
  },
  {
    id: 'gcmRandom',
    safe: true,
    code: `async function encrypt(key, message) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, message);
  return { iv, data };
}`,
  },
  {
    id: 'timestamp',
    safe: false,
    code: `function encrypt(key, message) {
  const nonce = Buffer.alloc(12);
  nonce.writeUInt32BE(Math.floor(Date.now() / 1000));
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  // ...
}`,
  },
  {
    id: 'sha256',
    safe: false,
    code: `const hash = createHash('sha256')
  .update(password)
  .digest('hex');
await db.users.insert({ email, hash });`,
  },
  {
    id: 'argon2',
    safe: true,
    code: `import argon2 from 'argon2';

const hash = await argon2.hash(password);
await db.users.insert({ email, hash });`,
  },
  {
    id: 'viteEnv',
    safe: false,
    code: `// .env (listed in .gitignore)
// VITE_SECRET_KEY=...

// src/App.jsx
const key = import.meta.env.VITE_SECRET_KEY;
const data = await encrypt(key, message);`,
  },
  {
    id: 'counter',
    safe: true,
    code: `// saved in the database, increases by one, never resets
const count = await db.nextCounter(keyId);
const nonce = Buffer.alloc(12);
nonce.writeBigUInt64BE(count, 4);
const cipher = createCipheriv('aes-256-gcm', key, nonce);`,
  },
  {
    id: 'ctrCookie',
    safe: false,
    code: `const iv = randomBytes(16);
const cipher = createCipheriv('aes-256-ctr', key, iv);
const cookie = Buffer.concat([
  iv, cipher.update('role=user'), cipher.final(),
]);
response.cookie('session', cookie.toString('base64'));`,
  },
];

export function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
