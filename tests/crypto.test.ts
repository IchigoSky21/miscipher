import { createCipheriv, randomBytes as nodeRandom } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { encryptEcb } from '../src/lib/crypto/aes';
import { analyzeBlocks } from '../src/lib/crypto/blocks';
import { counterBlock, encryptCtr, randomBytes } from '../src/lib/crypto/ctr';
import { applyCrib, rankOffsets, toBytes, xor } from '../src/lib/crypto/crib';
import { forge, gfDivide, gfMultiply, open, seal } from '../src/lib/crypto/gcm';
import { QUESTIONS } from '../src/lib/challenge';
import { en } from '../src/lib/i18n/en';
import { id } from '../src/lib/i18n/id';

const fromHex = (hex: string) =>
  new Uint8Array(hex.replace(/\s/g, '').match(/../g)!.map((pair) => parseInt(pair, 16)));
const hex = (bytes: Uint8Array) => Buffer.from(bytes).toString('hex');
const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('utf8');

// NIST SP 800-38A, appendix F
const KEY = fromHex('2b7e151628aed2a6abf7158809cf4f3c');
const PLAIN = fromHex(`
  6bc1bee22e409f96e93d7e117393172a ae2d8a571e03ac9c9eb76fac45af8e51
  30c81c46a35ce411e5fbc1191a0a52ef f69f2445df4f9b17ad2b417be66c3710`);

describe('AES-128-ECB', () => {
  it('matches NIST SP 800-38A F.1.1', () => {
    expect(hex(encryptEcb(KEY, PLAIN))).toBe(
      '3ad77bb40d7a3660a89ecaf32466ef97' +
        'f5d3d58503b9699de785895a96fdbaaf' +
        '43b1cd7f598ece23881b00e3ed030688' +
        '7b0c785e27e8ad3f8223207104725dd4',
    );
  });

  it('matches Node on random input', () => {
    for (let i = 0; i < 50; i++) {
      const key = new Uint8Array(nodeRandom(16));
      const data = new Uint8Array(nodeRandom(160));
      const cipher = createCipheriv('aes-128-ecb', key, null).setAutoPadding(false);
      expect(hex(encryptEcb(key, data))).toBe(cipher.update(data).toString('hex'));
    }
  });

  it('leaves its input untouched and rejects partial blocks', () => {
    const data = new Uint8Array(16);
    encryptEcb(KEY, data);
    expect(data.every((byte) => byte === 0)).toBe(true);
    expect(() => encryptEcb(KEY, new Uint8Array(15))).toThrow(RangeError);
  });
});

describe('AES-128-CTR', () => {
  it('matches NIST SP 800-38A F.5.1', async () => {
    const counter = fromHex('f0f1f2f3f4f5f6f7f8f9fafbfcfdfeff');
    expect(hex(await encryptCtr(KEY, counter, PLAIN))).toBe(
      '874d6191b620e3261bef6864990db6ce' +
        '9806f66b7970fdff8617187bb9fffdff' +
        '5ae4df3edbd5d35e5b4f09020db03eab' +
        '1e031dda2fbe03d1792170a0f3009cee',
    );
  });
});

describe('block analysis', () => {
  const flat = new Uint8Array(16 * 100).fill(7);

  it('sees every repeat through ECB', () => {
    const stats = analyzeBlocks(encryptEcb(KEY, flat));
    expect(stats.total).toBe(100);
    expect(stats.repeated).toBe(100);
    expect(stats.counts[stats.topId]).toBe(100);
  });

  it('sees no repeat through CTR', async () => {
    const stats = analyzeBlocks(await encryptCtr(KEY, counterBlock(randomBytes(12)), flat));
    expect(stats.repeated).toBe(0);
  });
});

describe('nonce reuse', () => {
  for (const [name, dict] of Object.entries({ id, en })) {
    const [one, two] = dict.nonce.defaults.map(toBytes);

    it(`${name}: C1 xor C2 equals P1 xor P2 when the nonce repeats`, async () => {
      const counter = counterBlock(randomBytes(12));
      const key = randomBytes(16);
      const xored = xor(await encryptCtr(key, counter, one), await encryptCtr(key, counter, two));
      expect(hex(xored)).toBe(hex(xor(one, two)));
    });

    it(`${name}: the default crib exposes the start of message 2 as a top candidate`, () => {
      const crib = toBytes(dict.nonce.cribs[0]);
      const xored = xor(one, two);
      const expected = text(two.slice(0, crib.length));
      expect(text(applyCrib(xored, crib, 0))).toBe(expected);
      expect(rankOffsets(xored, crib)[0]).toMatchObject({ offset: 0, text: expected });
    });

    it(`${name}: every suggested crib occurs in a default message and is ranked`, () => {
      const xored = xor(one, two);
      for (const crib of dict.nonce.cribs) {
        const places = dict.nonce.defaults.map((message) => message.indexOf(crib)).filter((at) => at >= 0);
        expect(places.length, crib).toBeGreaterThan(0);
        const offsets = rankOffsets(xored, toBytes(crib)).map((candidate) => candidate.offset);
        expect(places.some((at) => offsets.includes(at)), crib).toBe(true);
      }
    });

    it(`${name}: fresh nonces leave almost nothing readable`, async () => {
      const crib = toBytes(dict.nonce.cribs[0]);
      let hits = 0;
      for (let i = 0; i < 200; i++) {
        const key = randomBytes(16);
        const c1 = await encryptCtr(key, counterBlock(randomBytes(12)), one);
        const c2 = await encryptCtr(key, counterBlock(randomBytes(12)), two);
        hits += rankOffsets(xor(c1, c2), crib).length;
      }
      expect(hits).toBeLessThan(5);
    });
  }
});

describe('GCM forgery', () => {
  it('multiplies like the GCM specification (test case 2)', () => {
    const h = fromHex('66e94bd4ef8a2c3b884cfa59ca342b2e');
    const c = fromHex('0388dace60b6a392f328c2b971b2fe78');
    const product = fromHex('5e2ec746917062882c85b0685353deb7');
    expect(hex(gfMultiply(c, h))).toBe(hex(product));
    expect(hex(gfDivide(product, h))).toBe(hex(c));
  });

  for (const [name, dict] of Object.entries({ id, en })) {
    const [known, other] = dict.forge.messages.map(toBytes);
    const wanted = toBytes(dict.forge.wanted);

    it(`${name}: examples are exactly one block`, () => {
      for (const message of [known, other, wanted]) expect(message.length).toBe(16);
    });

    it(`${name}: a repeated nonce lets a forged message through`, async () => {
      for (let i = 0; i < 20; i++) {
        const key = randomBytes(16);
        const nonce = randomBytes(12);
        const [first, second] = [await seal(key, nonce, known), await seal(key, nonce, other)];
        const fake = forge(first, second, known, wanted);
        expect(text((await open(key, nonce, fake))!)).toBe(dict.forge.wanted);
        expect(await open(key, nonce, { ciphertext: fake.ciphertext, tag: first.tag })).toBeNull();
      }
    });

    it(`${name}: fresh nonces stop it`, async () => {
      for (let i = 0; i < 20; i++) {
        const key = randomBytes(16);
        const nonce = randomBytes(12);
        const [first, second] = [await seal(key, nonce, known), await seal(key, randomBytes(12), other)];
        expect(await open(key, nonce, forge(first, second, known, wanted))).toBeNull();
      }
    });
  }
});

describe('challenge', () => {
  it('has a unique id and an explanation for every question', () => {
    const ids = QUESTIONS.map((question) => question.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const dict of [id, en]) expect(Object.keys(dict.challenge.why).sort()).toEqual([...ids].sort());
  });
});
