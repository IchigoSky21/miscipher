/** Source of truth for the dictionary shape. `en.ts` must match it exactly. */
export const id = {
  locale: 'id-ID',
  languageLabel: 'Bahasa',
  noWebCrypto:
    'Browser ini tidak menyediakan WebCrypto. Buka halaman lewat HTTPS atau localhost, lalu muat ulang.',
  mode: { legend: 'Cara enkripsi', wrong: 'Salah', right: 'Benar' },
  code: { wrong: 'Kode yang salah', right: 'Kode yang benar' },
  footer: {
    warning:
      'Miscipher dibuat untuk belajar. Kode ECB di sini sengaja tidak aman, jangan dipakai di produksi.',
    privacy: 'Gambar dan pesanmu diproses di browser ini saja dan tidak pernah dikirim ke mana pun.',
  },
  hero: {
    title: ['Terenkripsi.', 'Masih terbaca.'],
    lead: 'Algoritmenya kuat, cara pakainya yang salah. Coba dua kesalahan enkripsi yang umum, lihat apa yang bocor, lalu perbaiki.',
    links: ['Pola yang tembus di ECB', 'Nonce yang dipakai dua kali'],
    caption: 'Motif amplop ini digambar dari ciphertext suratnya. Terawang dengan kursor atau jarimu.',
    letter:
      'Untuk bagian keuangan. Kirim lima puluh juta ke rekening Rina sebelum Jumat. Kode brankas masih empat empat satu tujuh. Kunci cadangan ada di laci kedua, di bawah map biru. Jangan bahas ini lewat telepon. Bakar surat ini setelah dibaca. ',
  },
  ecb: {
    title: 'ECB menyamarkan warna, bukan bentuk',
    lead: 'ECB mengenkripsi setiap 16 byte secara terpisah. Potongan yang isinya sama menghasilkan ciphertext yang sama, jadi bentuk gambarnya ikut terbawa.',
    pick: 'Pilih gambar',
    samples: { memo: 'Memo', cat: 'Kucing', plan: 'Denah', dusk: 'Foto senja' },
    upload: 'Unggah gambar',
    uploadError: 'Gambar itu tidak bisa dibaca. Coba file PNG, JPG, atau WebP.',
    original: 'Gambar asli',
    encrypted: { wrong: 'Setelah AES-ECB', right: 'Setelah AES-CTR' },
    repeated: (repeated: string, total: string) =>
      `${repeated} dari ${total} blok punya kembaran yang identik.`,
    fewRepeats:
      'Foto ini hampir tidak punya blok kembar, jadi hasilnya tampak acak. ECB tetap tidak aman: begitu ada isi yang berulang, polanya akan muncul.',
    highlight: 'Sorot blok terbanyak',
    clear: 'Hapus sorotan',
    newKey: 'Ganti kunci',
    hint: 'Ketuk salah satu gambar untuk memeriksa satu blok (4 piksel).',
    block: { plain: 'Isi asli', cipher: 'Ciphertext' },
    appears: (count: string) =>
      count === '1' ? 'Blok ini hanya muncul sekali.' : `Blok ini muncul ${count} kali.`,
    render: 'Kedua gambar ditampilkan dalam satu warna: terang gelapnya adalah byte pertama tiap piksel.',
    why: {
      wrong: {
        title: 'Kenapa bocor',
        body: [
          'Kunci yang sama dan isi yang sama selalu memberi hasil yang sama. Penyerang tidak perlu kunci, cukup mencari blok yang kembar.',
          'Mengganti kunci tidak menolong. Warna tiap blok berubah, tapi letak blok yang kembar tetap.',
        ],
      },
      right: {
        title: 'Kenapa aman',
        body: [
          'CTR mencampur nomor urut ke setiap blok, jadi dua potongan yang sama tetap menghasilkan ciphertext yang berbeda.',
          'CTR hanya menjaga kerahasiaan. Untuk aplikasi sungguhan pakai AES-GCM, yang sekaligus mendeteksi kalau datanya diubah.',
        ],
      },
    },
  },
  nonce: {
    title: 'Satu nonce, dua pesan, nol rahasia',
    lead: 'CTR dan GCM mengubah kunci dan nonce menjadi deretan byte acak, lalu mencampurnya dengan pesan lewat XOR. Kalau nonce-nya sama, deretannya sama, dan XOR dua ciphertext menghapusnya.',
    message: (n: number) => `Pesan ${n}`,
    defaults: [
      'Transfer 50 juta ke rekening Rina hari ini',
      'Rapat pindah ke ruang bawah jam sembilan',
    ] as [string, string],
    cribs: ['Transfer ', ' rekening ', ' ruang bawah', 'jam sembilan'],
    ciphertext: (n: number) => `Ciphertext ${n}`,
    xored: 'C1 XOR C2',
    crib: 'Tebakan',
    result: 'Hasil',
    recovered: (n: number) => `Terbongkar ${n}`,
    gridLabel: 'Tabel byte, bisa digeser ke samping',
    legend: '␣ berarti spasi, × berarti byte yang bukan huruf.',
    cribLabel: 'Tebak satu kata yang mungkin ada di salah satu pesan',
    tryThese: 'Coba tebakan ini',
    position: 'Geser posisi tebakan',
    tooShort: (min: number) => `Tulis minimal ${min} karakter.`,
    tooLong: 'Tebakan lebih panjang daripada pesannya. Pendekkan dulu.',
    empty: 'Isi kedua pesan untuk mulai menyerang.',
    readable: (text: string) => `“${text}” terbaca di posisi ini. Itu potongan pesan yang lain.`,
    unreadable: 'Belum terbaca di posisi ini.',
    candidates: 'Posisi yang hasilnya paling mirip teks',
    noCandidates: {
      wrong: 'Tidak ada posisi yang hasilnya mirip teks. Coba kata lain.',
      right: 'Tidak ada posisi yang hasilnya mirip teks. Tebakan apa pun akan berakhir seperti ini.',
    },
    owner: 'Tebakan ini ada di',
    save: 'Simpan potongan ini',
    saveBlocked: 'Potongan bisa disimpan kalau semua hasilnya berupa huruf.',
    reset: 'Hapus potongan tersimpan',
    why: {
      wrong: {
        title: 'Kenapa bocor',
        body: [
          'C1 XOR C2 sama persis dengan pesan 1 XOR pesan 2. Kuncinya sudah hilang dari persamaan, jadi satu tebakan yang benar membuka pesan satunya.',
          'Tebakan yang terbaca belum tentu benar. Penyerang melanjutkan kata yang masuk akal sampai kedua pesan tersambung.',
          'Di AES-GCM akibatnya lebih parah: kunci autentikasinya bisa ikut terbongkar, dan setelah itu penyerang dapat memalsukan pesan.',
        ],
      },
      right: {
        title: 'Kenapa aman',
        body: [
          'Nonce baru menghasilkan deretan byte baru. XOR kedua ciphertext tidak menghapus apa pun, jadi tidak ada yang bisa ditebak.',
          'Nonce tidak perlu dirahasiakan, hanya tidak boleh berulang untuk kunci yang sama. Kirim saja bersama ciphertext-nya.',
          'Nonce acak 12 byte aman sampai sekitar 4 miliar pesan per kunci. Sebelum itu, ganti kuncinya.',
        ],
      },
    },
  },
};

export type Dict = typeof id;
