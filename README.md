# Miscipher

**Encrypted. Still readable.** / **Terenkripsi. Masih terbaca.**

An interactive lab about strong encryption used the wrong way. Every module has a Wrong / Right switch, runs entirely in the browser, and only attacks sample data or data you type yourself. Available in Indonesian and English.

> **For learning only.** The ECB code in this repo is insecure on purpose and is not constant-time. Do not use it in production.

## Modules

| Module | Wrong | Right |
|---|---|---|
| Patterns through ECB | AES-ECB keeps the shape of an image visible. Click a block to find its identical twins. | AES-CTR, where no block repeats |
| Nonce reuse | Two messages share a nonce. Slide a guessed word along `C1 xor C2` to read the other one. | A fresh nonce per message |
| Forgery | A repeated GCM nonce leaks `H²`, so you can compute a valid tag for your own message. Real WebCrypto decryption accepts it. | Fresh nonces, and the same attack is rejected |

There is also a **code review challenge** with eight snippets (including password hashing and keys in frontend code). Each module links a real incident and has a fold-out with the formula and terms.

Planned: a password hashing speed comparison and a hardcoded key walkthrough.

## Run it

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev      # local server
npm test         # crypto tests
npm run check    # types and Svelte checks
npm run build    # output in dist/
```

WebCrypto only works on HTTPS or `localhost`. Opening the site through a LAN address such as `http://192.168.x.x` shows a message instead of the labs.

## How it is built

Svelte 5, TypeScript, Vite, and Vitest. There are no runtime crypto dependencies.

```
src/lib/crypto/   AES-ECB, CTR, GCM forgery, block analysis, crib dragging (no UI code)
src/lib/i18n/     id.ts defines the dictionary shape, en.ts must match it
src/lib/image-job.ts, ecb.worker.ts   image encryption off the main thread
src/lib/motion.ts                     tween, scan and ripple helpers
src/modules/      one Svelte component per lab
tests/            NIST and GCM vectors, comparison with Node, attack tests
```

- **AES-ECB is handwritten** because WebCrypto does not offer it. It is tested against NIST SP 800-38A and against Node's own implementation.
- **The GCM forgery covers one-block messages.** That keeps the maths to one division in GF(2^128). Longer messages need polynomial root finding, which is out of scope here.
- **Everything else uses WebCrypto**, including the nonce reuse, which WebCrypto does not prevent.
- **Nothing is uploaded.** `vercel.json` sets a Content Security Policy with `connect-src 'none'`, so the browser itself blocks outgoing requests from scripts.
- **Motion explains the content.** Images encrypt row by row, matching blocks light up outward from the one you picked, and guesses slide along the ciphertext. Scroll effects are CSS only, and everything turns off with the system's reduced motion setting.
- **Light and dark themes** follow the system until the visitor picks one. `public/theme.js` runs before the first paint, as a file because the security policy forbids inline scripts. The switch uses the View Transitions API and changes instantly where that is missing.
- **Missing translations fail `npm run check`**, because both dictionaries share one type.

## Deploy

Import the repo in Vercel. It detects Vite and needs no settings. Other static hosts work too, but the security headers in `vercel.json` only apply on Vercel.
