/**
 * Forging an AES-GCM tag after a nonce was used twice.
 *
 * Kept to messages of exactly one block without extra data, where
 *   tag = C * H^2  xor  length * H  xor  E(nonce)
 * Two tags under one nonce share the last two terms, so
 *   tag1 xor tag2 = (C1 xor C2) * H^2
 * and one division in GF(2^128) gives H^2, which is all a forgery needs.
 */

import { xor } from './crib';

export const BLOCK = 16;
const ONE = 1n << 127n; // GCM stores the coefficient of x^0 in the first bit
const REDUCTION = 0xe1n << 120n;

function toField(block: Uint8Array): bigint {
  let value = 0n;
  for (const byte of block) value = (value << 8n) | BigInt(byte);
  return value;
}

function fromField(value: bigint): Uint8Array<ArrayBuffer> {
  const block = new Uint8Array(BLOCK);
  for (let i = BLOCK - 1; i >= 0; i--) {
    block[i] = Number(value & 0xffn);
    value >>= 8n;
  }
  return block;
}

function multiply(a: bigint, b: bigint): bigint {
  let product = 0n;
  for (let bit = 127n; bit >= 0n; bit--) {
    if ((a >> bit) & 1n) product ^= b;
    b = b & 1n ? (b >> 1n) ^ REDUCTION : b >> 1n;
  }
  return product;
}

/** a^(2^128 - 2), which is the inverse of a. */
function invert(a: bigint): bigint {
  let result = ONE;
  let power = a;
  for (let i = 1; i < 128; i++) {
    power = multiply(power, power);
    result = multiply(result, power);
  }
  return result;
}

export function gfMultiply(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
  return fromField(multiply(toField(a), toField(b)));
}

export function gfDivide(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
  return fromField(multiply(toField(a), invert(toField(b))));
}

export interface Sealed {
  ciphertext: Uint8Array<ArrayBuffer>;
  tag: Uint8Array<ArrayBuffer>;
}

export interface Forgery extends Sealed {
  tagDifference: Uint8Array;
  hSquared: Uint8Array;
}

/**
 * Uses only what an eavesdropper has: two sealed messages and the text of the
 * first one. The key never appears here.
 */
export function forge(first: Sealed, second: Sealed, known: Uint8Array, wanted: Uint8Array): Forgery {
  const tagDifference = xor(first.tag, second.tag);
  const hSquared = gfDivide(tagDifference, xor(first.ciphertext, second.ciphertext));
  const change = xor(known, wanted);
  return {
    tagDifference,
    hSquared,
    ciphertext: xor(first.ciphertext, change),
    tag: xor(first.tag, gfMultiply(change, hSquared)),
  };
}

function importKey(key: Uint8Array<ArrayBuffer>) {
  return crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function seal(
  key: Uint8Array<ArrayBuffer>,
  iv: Uint8Array<ArrayBuffer>,
  message: Uint8Array<ArrayBuffer>,
): Promise<Sealed> {
  const out = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importKey(key), message));
  return { ciphertext: out.slice(0, -BLOCK), tag: out.slice(-BLOCK) };
}

/** What an honest server does: returns the message, or null if the tag is wrong. */
export async function open(
  key: Uint8Array<ArrayBuffer>,
  iv: Uint8Array<ArrayBuffer>,
  { ciphertext, tag }: Sealed,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const data = new Uint8Array(ciphertext.length + tag.length);
  data.set(ciphertext);
  data.set(tag, ciphertext.length);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await importKey(key), data));
  } catch {
    return null;
  }
}
