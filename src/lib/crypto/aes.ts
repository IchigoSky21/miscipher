/**
 * AES-128 in ECB mode, written by hand because WebCrypto refuses to offer ECB.
 *
 * FOR TEACHING ONLY. ECB is insecure by design, and this code is not
 * constant-time. Never copy it into a real product.
 */

export const BLOCK_SIZE = 16;
const ROUNDS = 10;

const SBOX = buildSbox();

function rotl8(x: number, shift: number): number {
  return ((x << shift) | (x >>> (8 - shift))) & 0xff;
}

/** Walks GF(2^8) with a generator (p) and its inverse (q) side by side. */
function buildSbox(): Uint8Array {
  const sbox = new Uint8Array(256);
  let p = 1;
  let q = 1;
  do {
    p = (p ^ (p << 1) ^ (p & 0x80 ? 0x11b : 0)) & 0xff; // p *= 3
    q ^= q << 1; // q /= 3
    q ^= q << 2;
    q ^= q << 4;
    q &= 0xff;
    if (q & 0x80) q ^= 0x09;
    sbox[p] = q ^ rotl8(q, 1) ^ rotl8(q, 2) ^ rotl8(q, 3) ^ rotl8(q, 4) ^ 0x63;
  } while (p !== 1);
  sbox[0] = 0x63;
  return sbox;
}

/** Multiply by 2 in GF(2^8). */
function xtime(x: number): number {
  return ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 0xff;
}

function expandKey(key: Uint8Array): Uint8Array {
  if (key.length !== 16) throw new RangeError('AES-128 needs a 16-byte key');
  const words = new Uint8Array(BLOCK_SIZE * (ROUNDS + 1));
  words.set(key);
  let rcon = 1;
  for (let i = 16; i < words.length; i += 4) {
    let a = words[i - 4];
    let b = words[i - 3];
    let c = words[i - 2];
    let d = words[i - 1];
    if (i % 16 === 0) {
      [a, b, c, d] = [SBOX[b] ^ rcon, SBOX[c], SBOX[d], SBOX[a]];
      rcon = xtime(rcon);
    }
    words[i] = words[i - 16] ^ a;
    words[i + 1] = words[i - 15] ^ b;
    words[i + 2] = words[i - 14] ^ c;
    words[i + 3] = words[i - 13] ^ d;
  }
  return words;
}

function encryptBlock(roundKeys: Uint8Array, state: Uint8Array, tmp: Uint8Array): void {
  for (let i = 0; i < 16; i++) state[i] ^= roundKeys[i];

  for (let round = 1; round <= ROUNDS; round++) {
    // SubBytes + ShiftRows. Bytes are stored column by column.
    for (let i = 0; i < 16; i++) tmp[i] = SBOX[state[(i + 4 * (i % 4)) % 16]];

    if (round < ROUNDS) {
      // MixColumns
      for (let col = 0; col < 16; col += 4) {
        const a = tmp[col];
        const b = tmp[col + 1];
        const c = tmp[col + 2];
        const d = tmp[col + 3];
        const all = a ^ b ^ c ^ d;
        tmp[col] = a ^ all ^ xtime(a ^ b);
        tmp[col + 1] = b ^ all ^ xtime(b ^ c);
        tmp[col + 2] = c ^ all ^ xtime(c ^ d);
        tmp[col + 3] = d ^ all ^ xtime(d ^ a);
      }
    }

    const offset = round * 16;
    for (let i = 0; i < 16; i++) state[i] = tmp[i] ^ roundKeys[offset + i];
  }
}

/** Encrypts every 16-byte block on its own: the mistake this lab is about. */
export function encryptEcb(key: Uint8Array, data: Uint8Array): Uint8Array<ArrayBuffer> {
  if (data.length % BLOCK_SIZE !== 0) {
    throw new RangeError('ECB input must be a multiple of 16 bytes');
  }
  const roundKeys = expandKey(key);
  const out = new Uint8Array(data);
  const tmp = new Uint8Array(BLOCK_SIZE);
  for (let i = 0; i < out.length; i += BLOCK_SIZE) {
    encryptBlock(roundKeys, out.subarray(i, i + BLOCK_SIZE), tmp);
  }
  return out;
}
