/** AES-CTR through WebCrypto. The caller chooses the nonce, including badly. */

export const NONCE_SIZE = 12;

export function hasWebCrypto(): boolean {
  return typeof crypto !== 'undefined' && crypto.subtle !== undefined;
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(length));
}

/** 12-byte nonce followed by a 4-byte block counter that starts at zero. */
export function counterBlock(nonce: Uint8Array): Uint8Array<ArrayBuffer> {
  if (nonce.length !== NONCE_SIZE) throw new RangeError('Nonce must be 12 bytes');
  const block = new Uint8Array(16);
  block.set(nonce);
  return block;
}

export async function encryptCtr(
  key: Uint8Array<ArrayBuffer>,
  counter: Uint8Array<ArrayBuffer>,
  data: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-CTR', false, ['encrypt']);
  const result = await crypto.subtle.encrypt(
    { name: 'AES-CTR', counter, length: 32 },
    cryptoKey,
    data,
  );
  return new Uint8Array(result);
}
