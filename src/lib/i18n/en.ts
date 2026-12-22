import type { Dict } from './id';

export const en: Dict = {
  locale: 'en-US',
  languageLabel: 'Language',
  noWebCrypto: 'This browser is not offering WebCrypto. Open the page over HTTPS or localhost, then reload.',
  mode: { legend: 'How it is encrypted', wrong: 'Wrong', right: 'Right' },
  code: { wrong: 'The wrong code', right: 'The right code' },
  footer: {
    warning: 'Miscipher is for learning. Its ECB code is insecure on purpose, so never use it in production.',
    privacy: 'Your images and messages are processed in this browser only and never sent anywhere.',
  },
  hero: {
    title: ['Encrypted.', 'Still readable.'],
    lead: 'The algorithm is strong. The way it is used is not. Try two common encryption mistakes, see what leaks, then fix them.',
    links: ['The pattern that shows through ECB', 'The nonce that was used twice'],
    caption: 'This envelope pattern is drawn from the letter’s ciphertext. Hold it to the light with your cursor or finger.',
    letter:
      'To the finance desk. Send fifty thousand to the Geneva account before Friday. The safe code is still four four one seven. The spare key is in the second drawer, under the blue folder. Do not discuss this by phone. Burn this letter after reading. ',
  },
  ecb: {
    title: 'ECB hides the colors, not the shape',
    lead: 'ECB encrypts every 16 bytes separately. Pieces with the same content produce the same ciphertext, so the shape of the picture comes along.',
    pick: 'Choose an image',
    samples: { memo: 'Memo', cat: 'Cat', plan: 'Floor plan', dusk: 'Dusk photo' },
    upload: 'Upload an image',
    uploadError: 'That image could not be read. Try a PNG, JPG, or WebP file.',
    original: 'Original image',
    encrypted: { wrong: 'After AES-ECB', right: 'After AES-CTR' },
    repeated: (repeated, total) => `${repeated} of ${total} blocks have an identical twin.`,
    fewRepeats:
      'This photo has almost no repeated blocks, so the result looks random. ECB is still unsafe: as soon as content repeats, the pattern appears.',
    highlight: 'Highlight the most common block',
    clear: 'Clear highlight',
    newKey: 'Change the key',
    hint: 'Tap either image to inspect one block (4 pixels).',
    block: { plain: 'Original bytes', cipher: 'Ciphertext' },
    appears: (count) => (count === '1' ? 'This block appears only once.' : `This block appears ${count} times.`),
    render: 'Both images are shown in a single color: light and dark follow the first byte of each pixel.',
    why: {
      wrong: {
        title: 'Why it leaks',
        body: [
          'The same key and the same content always give the same result. An attacker does not need the key, only blocks that match.',
          'Changing the key does not help. Each block gets a new color, but the matching blocks stay in the same places.',
        ],
      },
      right: {
        title: 'Why it is safe',
        body: [
          'CTR mixes a running number into every block, so two identical pieces still produce different ciphertext.',
          'CTR only keeps data secret. In a real app use AES-GCM, which also detects tampering.',
        ],
      },
    },
  },
  nonce: {
    title: 'One nonce, two messages, no secrets',
    lead: 'CTR and GCM turn the key and nonce into a stream of random bytes, then XOR it with the message. Repeat the nonce and the stream repeats, so XORing the two ciphertexts cancels it out.',
    message: (n) => `Message ${n}`,
    defaults: ['Transfer 50 grand to the Geneva account today', 'The meeting moves downstairs at nine tonight'],
    cribs: ['Transfer ', ' account ', ' downstairs ', ' meeting '],
    ciphertext: (n) => `Ciphertext ${n}`,
    xored: 'C1 XOR C2',
    crib: 'Guess',
    result: 'Result',
    recovered: (n) => `Recovered ${n}`,
    gridLabel: 'Byte table, scrolls sideways',
    legend: '␣ is a space, × is a byte that is not text.',
    cribLabel: 'Guess a word that might be in one of the messages',
    tryThese: 'Try one of these',
    position: 'Slide the guess along',
    tooShort: (min) => `Type at least ${min} characters.`,
    tooLong: 'The guess is longer than the message. Shorten it first.',
    empty: 'Fill in both messages to start the attack.',
    readable: (text) => `“${text}” is readable here. That is a piece of the other message.`,
    unreadable: 'Nothing readable at this position.',
    candidates: 'Positions where the result looks most like text',
    noCandidates: {
      wrong: 'No position gives anything like text. Try another word.',
      right: 'No position gives anything like text. Every guess will end this way.',
    },
    owner: 'This guess belongs to',
    save: 'Save this piece',
    saveBlocked: 'A piece can be saved once every byte in the result is text.',
    reset: 'Clear saved pieces',
    why: {
      wrong: {
        title: 'Why it leaks',
        body: [
          'C1 XOR C2 is exactly message 1 XOR message 2. The key has dropped out, so one correct guess opens the other message.',
          'A readable result is not proof of a correct guess. An attacker keeps extending words that make sense until both messages join up.',
          'In AES-GCM it is worse: the authentication key can be recovered too, and then an attacker can forge messages.',
        ],
      },
      right: {
        title: 'Why it is safe',
        body: [
          'A new nonce gives a new stream of bytes. XORing the ciphertexts cancels nothing, so there is nothing to guess.',
          'A nonce does not need to be secret. It only must not repeat under the same key. Send it along with the ciphertext.',
          'Random 12-byte nonces are safe for about 4 billion messages per key. Change the key before that.',
        ],
      },
    },
  },
};
