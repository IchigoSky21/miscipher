<h1 align="center">Miscipher</h1>

<p align="center">
  <b>Terenkripsi. Masih terbaca.</b><br>
  Lab interaktif tentang enkripsi kuat yang salah pakai: lihat apa yang bocor, serang sendiri, lalu perbaiki. Semuanya berjalan di browser.
</p>

<p align="center">
  <a href="https://miscipher.vercel.app/"><img alt="Coba sekarang" src="https://img.shields.io/badge/Coba%20sekarang-miscipher.vercel.app-2f4b8f?style=for-the-badge&labelColor=17203a"></a>
</p>

<p align="center">
  <a href="https://github.com/IchigoSky21/miscipher/actions/workflows/tests.yml"><img alt="Tes" src="https://github.com/IchigoSky21/miscipher/actions/workflows/tests.yml/badge.svg"></a>
  <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-c8352b?style=flat-square&labelColor=17203a">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-2f4b8f?style=flat-square&labelColor=17203a">
  <img alt="Library kripto: 0" src="https://img.shields.io/badge/library%20kripto-0-2f4b8f?style=flat-square&labelColor=17203a">
  <img alt="Bahasa: ID dan EN" src="https://img.shields.io/badge/bahasa-ID%20%7C%20EN-56617f?style=flat-square&labelColor=17203a">
  <a href="LICENSE"><img alt="Lisensi: MIT" src="https://img.shields.io/badge/lisensi-MIT-2f4b8f?style=flat-square&labelColor=17203a"></a>
</p>

<p align="center">
  <img src="docs/preview.png" alt="Halaman depan Miscipher: motif amplop pengaman berwarna biru, judul Terenkripsi. Masih terbaca., dan cahaya bulat yang memperlihatkan isi surat berwarna merah di balik motif" width="860">
</p>

<p align="center">
  <sub>Motif amplop di halaman depan digambar dari ciphertext isi suratnya.</sub>
</p>

---

## Apa ini?

Algoritma enkripsi seperti AES sangat kuat, tapi data yang dienkripsi dengannya tetap bisa bocor kalau cara pakainya salah: mode yang keliru, atau nonce yang dipakai dua kali.

Miscipher memperlihatkan kesalahan itu secara langsung. Setiap modul punya toggle **Salah** dan **Benar**, dan kamu berperan sebagai penyerang: mencari pola di gambar terenkripsi, menebak isi pesan, sampai memalsukan pesan yang diterima server.

Semua demo hanya menyerang data contoh atau data yang kamu ketik sendiri. Tidak ada backend, dan gambar yang kamu unggah tidak pernah keluar dari browser.

<table align="center">
  <tr>
    <td align="center"><img src="docs/preview-dark.png" alt="Modul Pemalsuan dalam mode gelap: pesan Bayar Rina 100rb diubah menjadi Bayar Budi 900jt dan server memberi cap Diterima" width="520"></td>
    <td align="center"><img src="docs/preview-mobile.png" alt="Modul ECB di HP: tulisan PIN 4417 masih terlihat setelah gambar dienkripsi dengan AES-ECB" width="190"></td>
  </tr>
  <tr>
    <td align="center"><sub>Mode gelap, modul Pemalsuan</sub></td>
    <td align="center"><sub>Tampilan HP, modul ECB</sub></td>
  </tr>
</table>

## Cara memakai

1. Buka [Miscipher](https://miscipher.vercel.app/). Bahasa dan tema bisa diganti dari header.
2. Mulai dari **Dasar**: kunci satu pesan, lalu ketuk tiap bagiannya untuk mengenal kunci, nonce, ciphertext, dan tag.
3. Di modul **ECB**, pilih gambar contoh atau unggah gambarmu. Klik satu blok untuk menyorot semua kembarannya, lalu pindah ke **Benar** dan lihat kembarannya hilang.
4. Di modul **Nonce**, tebak satu kata lalu geser posisinya. Kalau hasilnya terbaca, itu potongan pesan yang lain. Tekan **Simpan potongan ini** untuk menyusun kedua pesan.
5. Di modul **Pemalsuan**, ubah isi pesan. Kirim dengan tag lama, lalu dengan tag palsu, dan bandingkan cap dari server.
6. Uji matamu di **Tantangan**: delapan potongan kode, tentukan mana yang aman dan mana yang bermasalah.

## Modul

| Modul | Salah | Benar | Kasus nyata |
|---|---|---|---|
| **ECB** | Bentuk gambar tetap terlihat setelah dienkripsi AES-ECB | AES-CTR, tidak ada blok yang berulang | Kebocoran data Adobe, 2013 |
| **Nonce** | Dua pesan memakai nonce sama, sehingga isinya bisa ditebak dari XOR kedua ciphertext | Nonce baru untuk setiap pesan | KRACK pada Wi-Fi WPA2, 2017 |
| **Pemalsuan** | Nonce AES-GCM berulang membocorkan `H²`, cukup untuk membuat tag yang sah | Nonce baru, dan serangan yang sama ditolak | 184 server HTTPS, 2016 |

Bagian **Tantangan** melengkapi ketiganya dengan soal periksa kode, termasuk hash password dan kunci di kode frontend.

## Fitur

- **Serangan sungguhan**: pesan palsu di modul Pemalsuan diperiksa oleh dekripsi AES-GCM asli dari WebCrypto, bukan simulasi hasil.
- **Pengantar untuk pemula**: demo kecil yang mengenalkan istilah inti dari pesanmu sendiri, sebelum masuk ke modul.
- **Penjelasan berlapis**: alasan singkat, contoh kode salah dan benar, lalu rumus dan istilah yang bisa dibuka kalau dibutuhkan.
- **Dwibahasa**: Indonesia dan Inggris. Pilihannya diingat di browser.
- **Mode terang dan gelap**: awalnya mengikuti setelan perangkat, lalu mengingat pilihanmu. Tema baru menyebar dari tombolnya.
- **Animasi yang menjelaskan**: gambar terenkripsi baris demi baris, dan tebakan bergeser di atas ciphertext.
- **Tetap ringan di HP**: enkripsi gambar berjalan di Web Worker, jadi halaman tidak macet.
- **Ramah aksesibilitas**: fokus keyboard terlihat, kontras teks minimal 4,5:1 di kedua tema, dan menghormati `prefers-reduced-motion`.

## Cara kerja singkat

<details>
<summary><b>ECB: mencari blok kembar</b></summary>

1. Gambar yang diunggah diperkecil sampai maksimal 512 px, dengan lebar kelipatan 4 piksel. Empat piksel RGBA sama dengan 16 byte, yaitu tepat satu blok AES.
2. Byte pikselnya dienkripsi per blok. Isi yang sama menghasilkan ciphertext yang sama.
3. Blok yang identik dikelompokkan dan dihitung. Langkah ini tidak membutuhkan kunci, jadi penyerang juga bisa melakukannya.

WebCrypto tidak menyediakan ECB, jadi AES-128-ECB ditulis sendiri di `src/lib/crypto/aes.ts`.
</details>

<details>
<summary><b>Nonce: crib dragging</b></summary>

```
C1 = P1 XOR K
C2 = P2 XOR K            K sama, karena nonce sama

C1 XOR C2 = P1 XOR P2    K saling menghapus
(P1 XOR P2) XOR tebakan P1 = P2
```

Tebakan dicoba di semua posisi, lalu hasilnya diberi skor berdasarkan kemiripannya dengan teks biasa. Hasil yang terbaca belum tentu benar, dan itu juga yang dihadapi penyerang sungguhan.
</details>

<details>
<summary><b>Pemalsuan: menghitung tag GCM</b></summary>

Untuk pesan tepat satu blok tanpa data tambahan:

```
T  = C·H² XOR L·H XOR S

T1 XOR T2 = (C1 XOR C2)·H²       L·H dan S terhapus
H² = (T1 XOR T2) / (C1 XOR C2)
T' = T1 XOR (C' XOR C1)·H²       tag untuk pesan palsu C'
```

Perkalian dan pembagian dilakukan di GF(2¹²⁸). Yang bocor adalah kunci autentikasi `H`, bukan kunci AES.
</details>

<details>
<summary><b>Privasi dan keamanan halaman</b></summary>

`vercel.json` memasang Content Security Policy dengan `connect-src 'none'`, sehingga browser memblokir script yang mencoba mengirim data lewat `fetch` dan sejenisnya. Script inline juga dilarang. Karena itu `public/theme.js`, yang menentukan tema sebelum halaman tampil, dibuat sebagai file terpisah.
</details>

<details>
<summary><b>Data di localStorage</b></summary>

| Kunci | Isi |
|---|---|
| `miscipher:lang` | `id` atau `en` |
| `miscipher:theme` | `light` atau `dark` |

Pesan, gambar, dan skor tantangan tidak disimpan.
</details>

## Stack

| Lapisan | Teknologi |
|---|---|
| Antarmuka | [Svelte](https://svelte.dev/) 5 dan TypeScript |
| Build | [Vite](https://vite.dev/) 8 |
| Kripto | WebCrypto untuk CTR dan GCM, kode sendiri untuk ECB dan pemalsuan GCM |
| Tes | [Vitest](https://vitest.dev/) dan `svelte-check` |
| Font | Schibsted Grotesk dan Martian Mono, disajikan dari situs ini sendiri |
| Hosting | Vercel |

## Struktur proyek

```
├── index.html
├── public/                    # favicon, theme.js (tema sebelum halaman tampil)
├── src/
│   ├── App.svelte             # header, urutan modul, footer
│   ├── app.css                # warna kedua tema dan gaya bersama
│   ├── modules/               # Intro, EcbLab, NonceLab, ForgeLab, Challenge
│   ├── components/            # toggle, contoh kode, kasus nyata, tombol ke atas
│   └── lib/
│       ├── crypto/            # aes, ctr, gcm, blocks, crib (tanpa UI)
│       ├── i18n/              # kamus ID dan EN
│       ├── image-job.ts       # enkripsi gambar lewat ecb.worker.ts
│       ├── motion.ts          # animasi canvas dan reduced motion
│       └── challenge.ts       # soal tantangan
├── tests/                     # vektor uji, serangan, kelengkapan soal
├── docs/                      # screenshot untuk README
├── vercel.json                # header keamanan dan cache
├── LICENSE
└── README.md
```

## Pengembangan

Yang dibutuhkan hanya Node 20.19+ atau 22.12+.

```bash
git clone https://github.com/IchigoSky21/miscipher.git
cd miscipher
npm install
npm run dev       # jalankan lokal
npm test          # tes kripto
npm run check     # tipe TypeScript dan komponen Svelte
npm run build     # hasil di dist/
```

ECB dan CTR diuji dengan vektor NIST SP 800-38A, dan ECB juga dicocokkan dengan implementasi Node. Tes lain memastikan setiap serangan berhasil di mode **Salah** dan gagal di mode **Benar**. Semuanya dijalankan GitHub Actions di setiap push (badge **Tes** di atas).

> [!NOTE]
> WebCrypto hanya aktif di HTTPS atau `localhost`. Kalau situs dibuka lewat alamat jaringan lokal seperti `http://192.168.x.x`, modulnya diganti pesan penjelasan.

> [!TIP]
> Mau menambah teks? Tulis dulu di `src/lib/i18n/id.ts`, lalu terjemahkan di `en.ts`. Kalau ada yang terlewat, `npm run check` gagal, jadi kedua bahasa selalu lengkap.

### Deploy sendiri

1. Fork repo ini.
2. Di Vercel, buat proyek baru dan impor repo hasil fork.
3. Tekan **Deploy**. Vite terdeteksi otomatis, tanpa pengaturan tambahan.

Hosting statis lain juga bisa, tapi header keamanan di `vercel.json` hanya berlaku di Vercel.

## Kontribusi

Menemukan bug, penjelasan yang keliru, atau punya ide modul baru? [Buka issue](https://github.com/IchigoSky21/miscipher/issues/new). Pull request juga diterima.

## Catatan

- Proyek ini untuk belajar. Kode ECB sengaja tidak aman dan tidak *constant-time*, jadi jangan dipakai di produksi.
- Modul Pemalsuan dibatasi pesan 16 byte. Pesan yang lebih panjang membutuhkan pencarian akar polinomial, yang belum dibuat.
- Mode **Benar** di modul ECB memakai CTR supaya ukuran gambarnya tetap sama. CTR tidak mendeteksi perubahan data, jadi untuk aplikasi sungguhan pakai AES-GCM.
- Foto dengan banyak noise bisa tampak acak di ECB karena jarang punya blok kembar. Itu tidak membuat ECB aman.
- Efek saat scroll dan saat ganti tema membutuhkan browser yang mendukungnya. Di browser lain, isi dan fungsinya tetap sama tanpa animasi itu.
- Pengujian tampilan baru dilakukan di Chromium.

## Referensi

- NIST, [SP 800-38A](https://csrc.nist.gov/pubs/sp/800/38/a/final) (mode ECB dan CTR) dan [SP 800-38D](https://csrc.nist.gov/pubs/sp/800/38/d/final) (GCM).
- H. Böck dkk., ["Nonce-Disrespecting Adversaries: Practical Forgery Attacks on GCM in TLS"](https://www.usenix.org/conference/woot16/workshop-program/presentation/bock), USENIX WOOT, 2016.
- M. Vanhoef dan F. Piessens, ["Key Reinstallation Attacks: Forcing Nonce Reuse in WPA2"](https://papers.mathyvanhoef.com/ccs2017.pdf), ACM CCS, 2017.
- Office of the Australian Information Commissioner, [laporan investigasi Adobe](https://www.oaic.gov.au/privacy/privacy-assessments-and-decisions/privacy-decisions/investigation-reports/adobe-systems-software-ireland-ltd-own-motion-investigation-report).

## Lisensi

- **Kode**: [MIT](LICENSE) © 2026 IchigoSky21.
- **Font**: Schibsted Grotesk dan [Martian Mono](https://github.com/evilmartians/mono), di bawah SIL Open Font License 1.1.
