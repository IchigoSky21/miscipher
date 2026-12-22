# Miscipher

**Encrypted. Still readable.** / **Terenkripsi. Masih terbaca.**

An interactive lab about strong encryption used the wrong way. Every module has a Wrong / Right switch, runs entirely in the browser, and only attacks sample data or data you type yourself. Available in Indonesian and English.

> **For learning only.** The ECB code in this repo is insecure on purpose and is not constant-time. Do not use it in production.

## Modules

| Module | Wrong | Right |
|---|---|---|
| Patterns through ECB | AES-ECB keeps the shape of an image visible. Click a block to find its identical twins. | AES-CTR, where no block repeats |
| Nonce reuse | Two messages share a nonce. Slide a guessed word along `C1 xor C2` to read the other one. | A fresh nonce per message |

Planned: GCM tag forgery, password hashing speed, and hardcoded keys.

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
src/lib/crypto/   AES-ECB, CTR, block analysis, crib dragging (no UI code)
src/lib/i18n/     id.ts defines the dictionary shape, en.ts must match it
src/modules/      one Svelte component per lab
tests/            NIST vectors, comparison with Node, attack tests
```

- **AES-ECB is handwritten** because WebCrypto does not offer it. It is tested against NIST SP 800-38A and against Node's own implementation.
- **Everything else uses WebCrypto**, including the nonce reuse, which WebCrypto does not prevent.
- **Nothing is uploaded.** `vercel.json` sets a Content Security Policy with `connect-src 'none'`, so the browser itself blocks outgoing requests from scripts.
- **Missing translations fail `npm run check`**, because both dictionaries share one type.

## Deploy

Import the repo in Vercel. It detects Vite and needs no settings. Other static hosts work too, but the security headers in `vercel.json` only apply on Vercel.
