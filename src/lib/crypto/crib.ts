/** Helpers for attacking two messages that share a keystream. */

const encoder = new TextEncoder();

export const MIN_CRIB = 3;

export function toBytes(text: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(text);
}

export function toHex(byte: number): string {
  return byte.toString(16).padStart(2, '0');
}

/** XOR over the shared length of both inputs. */
export function xor(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(Math.min(a.length, b.length));
  for (let i = 0; i < out.length; i++) out[i] = a[i] ^ b[i];
  return out;
}

/** Tries a guessed word at one position of `C1 xor C2`. */
export function applyCrib(xored: Uint8Array, crib: Uint8Array, offset: number): Uint8Array<ArrayBuffer> {
  return xor(xored.subarray(offset, offset + crib.length), crib);
}

export function printable(byte: number): string | null {
  return byte >= 0x20 && byte <= 0x7e ? String.fromCharCode(byte) : null;
}

// Rough letter weights that suit both Indonesian and English prose.
const COMMON = ' aeinrtuskdmlgophby';

function byteScore(byte: number, previous: number | undefined): number {
  const char = printable(byte);
  if (char === null) return -Infinity;
  const isUpper = char >= 'A' && char <= 'Z';
  const isLower = char >= 'a' && char <= 'z';
  const isDigit = char >= '0' && char <= '9';
  const afterLetter = previous !== undefined && /[a-z]/.test(String.fromCharCode(previous));
  const afterDigit = previous !== undefined && /[0-9]/.test(String.fromCharCode(previous));

  if (isUpper) return afterLetter || afterDigit ? -2 : 0.3;
  if (isDigit) return afterLetter ? -1.5 : 0.3;
  if (isLower || char === ' ') {
    if (isLower && afterDigit) return -1.5;
    const rank = COMMON.indexOf(char);
    return rank === -1 ? 0 : 1 - rank / (COMMON.length * 1.5);
  }
  if (',.?!:-'.includes(char)) return 0;
  return -4;
}

/** Average "looks like text" score. `-Infinity` if any byte is unprintable. */
export function readability(bytes: Uint8Array): number {
  if (bytes.length === 0) return -Infinity;
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) sum += byteScore(bytes[i], bytes[i - 1]);
  return sum / bytes.length;
}

export const READABLE_THRESHOLD = 0.3;

export interface Candidate {
  offset: number;
  text: string;
  score: number;
}

/** Slides the crib over every position and returns the most readable results. */
export function rankOffsets(xored: Uint8Array, crib: Uint8Array, limit = 5): Candidate[] {
  if (crib.length < MIN_CRIB) return [];
  const found: Candidate[] = [];
  for (let offset = 0; offset + crib.length <= xored.length; offset++) {
    const result = applyCrib(xored, crib, offset);
    const score = readability(result);
    if (score >= READABLE_THRESHOLD) {
      found.push({ offset, text: String.fromCharCode(...result), score });
    }
  }
  return found.sort((a, b) => b.score - a.score).slice(0, limit);
}
