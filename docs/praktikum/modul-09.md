# Dokumen Teknis Modul 9 — Konsumsi Layanan dan Pengujian API

Nama/NIM : Samuel Reinaldo / [ISI: NIM]  
Repositori : [samuelreinaldo12/IntegritasKita_105224013_Samuel](https://github.com/samuelreinaldo12/IntegritasKita_105224013_Samuel)

## 1. Layanan Eksternal

Layanan yang digunakan adalah Open-Meteo Weather Forecast API ([dokumentasi](https://open-meteo.com/en/docs)). Kode server mengambil suhu saat ini (`current.temperature_2m`) dan waktu pengukurannya (`current.time`) untuk koordinat default `-6.23, 106.78`, dengan zona waktu `Asia/Jakarta`. Modul `lib/eksternal/cuaca.ts` diberi `import "server-only"` dan membentuk URL menggunakan `URL` serta `searchParams`.

Menurut [Terms of Use Open-Meteo](https://open-meteo.com/en/terms) yang diperiksa pada 11 Desember 2026, Free API ditujukan untuk penggunaan non-komersial, dengan batas 10.000 panggilan per hari, 5.000 per jam, dan 600 per menit. Data tunduk pada lisensi CC BY 4.0; atribusi Open-Meteo ditampilkan pada kartu suhu. Periksa kembali persyaratan resmi sebelum penggunaan produksi atau komersial.

Variabel yang tercantum di [.env.example](../../.env.example):

```dotenv
DATABASE_URL=
CUACA_API_URL=
CUACA_API_KEY=
```

`.env.local` tidak di-commit. Layanan saat ini memakai `CUACA_API_URL` atau URL Open-Meteo default; `CUACA_API_KEY` tercantum sebagai placeholder dan tidak digunakan oleh implementasi ini.

Permintaan memiliki timeout 3 detik (`AbortSignal.timeout(3000)`). Respons HTTP non-2xx, format respons yang tidak lolos validasi Zod `safeParse`, dan kegagalan jaringan dicatat di log lalu menghasilkan `null`. Route handler mengubah `null` menjadi Problem Details 503; suhu ditampilkan dalam `<Suspense>` tanpa `use cache`, sehingga tidak menghalangi katalog dan tidak menjadi data katalog yang di-cache. Respons API cuaca yang berhasil memiliki `Cache-Control: no-store`.

Bukti curl pada [notes/modul-09-bukti.md](../../notes/modul-09-bukti.md):

```powershell
curl.exe -sS -i --max-time 10 http://127.0.0.1:3000/api/v1/cuaca
```

Respons berhasil yang tercatat:

```http
HTTP/1.1 200 OK
cache-control: no-store
content-type: application/json

{"suhuC":33.8,"waktu":"2026-12-11T13:30"}
```

Respons saat layanan tidak tersedia:

```http
HTTP/1.1 503 Service Unavailable
content-type: application/problem+json

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat."}
```

Log kegagalan DNS yang tercatat: `cuaca: gagal TypeError`. Kontrak endpoint berada di [`docs/api/openapi.yaml`](../api/openapi.yaml), pada path `/cuaca` dengan server base `/api/v1`.

## 2. Strategi Cache

[`next.config.ts`](../../next.config.ts) mengaktifkan `cacheComponents: true` dan `partialPrefetching: true`; konfigurasi webpack dan Turbopack yang sudah ada juga dipertahankan.

| Data | Cakupan | Profil cache | Tag | Pembatalan |
|---|---|---|---|---|
| Daftar laporan publik untuk katalog | Bersama/publik | `cacheLife("hours")` | `laporan` | `revalidateTag("laporan", "max")` setelah POST, PATCH, atau DELETE berhasil |
| Suhu Open-Meteo | Data saat permintaan; tidak dibungkus `use cache` | Tidak di-cache sebagai data katalog | — | Tidak perlu; respons API sukses memakai `Cache-Control: no-store` |

[`lib/layanan/laporan.ts`](../../lib/layanan/laporan.ts) mengembalikan `items` dan `diambilPada`; halaman katalog menampilkan `diambilPada` sebagai waktu WIB. Pengamatan empat waktu setelah muat ulang dan PATCH belum tersimpan dalam repositori:

1. Sebelum PATCH: **[ISI: waktu sebelum PATCH]**
2. Setelah muat ulang sebelum PATCH: **[ISI: waktu muat ulang sebelum PATCH]**
3. Muat pertama setelah PATCH: **[ISI: waktu muat pertama setelah PATCH]**
4. Muat kedua setelah PATCH: **[ISI: waktu muat kedua setelah PATCH]**

`revalidateTag(..., "max")` menggunakan stale-while-revalidate: pembacaan pertama setelah invalidasi dapat menyajikan data cache lama sambil memicu pembaruan; pembacaan berikutnya memperoleh data baru. **[ISI: kesimpulan observasi cache berdasarkan waktu di atas.]**

## 3. Kondisi Antarmuka

Katalog menggunakan `loading.tsx` untuk kerangka, dan `error.tsx` sebagai Client Component dengan tombol retry. `KartuCuaca` berada dalam Suspense tersendiri. Uji manual dilakukan dengan URL cuaca `.invalid` dan pemicu galat sementara; kedua perubahan sementara sudah dikembalikan. Pengguna mengonfirmasi bahwa tangkapan layar diambil dan retry memulihkan katalog, tetapi berkas gambar belum disimpan di repositori.

- Memuat: **[ISI: screenshot loading]**
- Sebagian, cuaca gagal tetapi katalog tetap tampil: **[ISI: screenshot kondisi sebagian]**
- Galat katalog (`error.tsx`): **[ISI: screenshot error]**
- Setelah menekan “Coba lagi”: **[ISI: screenshot pemulihan, jika diminta]**

## 4. Pengujian API

Nilai harapan berikut diambil dari [`docs/api/openapi.yaml`](../api/openapi.yaml). Hanya endpoint cuaca memiliki bukti permintaan langsung yang tercatat. Belum ada suite uji Route Handler laporan dalam repositori.

| Endpoint | Skenario | Status harapan | Hasil yang tersedia |
|---|---|---:|---|
| `GET /api/v1/cuaca` | Data tersedia | 200, JSON, `Cache-Control: no-store` | Lulus; respons tercatat di bukti curl Bagian 1 |
| `GET /api/v1/cuaca` | Layanan gagal | 503, `application/problem+json` | Lulus; diuji dengan domain `.invalid`, log `TypeError` |
| `GET /api/v1/laporan` | Query valid | 200 | [ISI: hasil uji API laporan] |
| `GET /api/v1/laporan` | Query tidak valid/tidak dikenal | 400 Problem Details | [ISI: hasil uji API laporan] |
| `POST /api/v1/laporan` | Payload valid | 201 dan header `Location` | [ISI: hasil uji API laporan] |
| `POST /api/v1/laporan` | JSON rusak | 400 Problem Details | [ISI: hasil uji API laporan] |
| `POST /api/v1/laporan` | Payload tidak valid | 422 Problem Details | [ISI: hasil uji API laporan] |
| `GET /api/v1/laporan/{id}` | ID valid dan laporan ada | 200 | [ISI: hasil uji API laporan] |
| `GET /api/v1/laporan/{id}` | ID tidak valid / laporan tidak ada | 400 / 404 Problem Details | [ISI: hasil uji API laporan] |
| `PATCH /api/v1/laporan/{id}` | Perubahan valid | 200 | [ISI: hasil uji API laporan] |
| `PATCH /api/v1/laporan/{id}` | ID atau JSON tidak valid | 400 Problem Details | [ISI: hasil uji API laporan] |
| `PATCH /api/v1/laporan/{id}` | Laporan tidak ada / payload tidak valid | 404 / 422 Problem Details | [ISI: hasil uji API laporan] |
| `DELETE /api/v1/laporan/{id}` | Laporan ada / tidak ada | 204 / 404 | [ISI: hasil uji API laporan] |
| `DELETE /api/v1/laporan/{id}` | ID tidak valid | 400 Problem Details | [ISI: hasil uji API laporan] |

Verifikasi yang dijalankan untuk dokumen ini:

- `npm test`: **1 file, 4 tes lulus** (`src/lib/crypto/cryptoService.test.ts`); tes tersebut menguji kriptografi, bukan Route Handler.
- `npm run test:run`: tidak berjalan karena skrip tersebut belum ada di `package.json` (`Missing script: "test:run"`).
- `npm run lint`: lulus (`oxlint src lib next.config.ts prisma.config.ts`).
- Redocly CLI tidak terpasang, sehingga lint OpenAPI belum dijalankan: **[ISI: keluaran lint OpenAPI]**.
- Koleksi Postman: **[ISI: tautan koleksi Postman]**.
- Bukti uji mutasi sebelum dan sesudah pemulihan: **[ISI: bukti uji mutasi sebelum dan sesudah]**. Uji mutasi belum dilakukan pada bukti repositori yang tersedia.

## 5. Keputusan Teknis

Data katalog merupakan data bersama dan dibungkus dengan `use cache` serta profil `hours`; perubahan laporan membatalkan tag yang sama. `revalidateTag("laporan", "max")` dipilih pada POST/PATCH/DELETE agar pembaruan berjalan stale-while-revalidate, bukan memaksa permintaan mutasi menunggu cache kedaluwarsa seperti `{ expire: 0 }`.

Cuaca adalah data terkini, sehingga tidak dimasukkan ke cache katalog dan dimuat di dalam Suspense. Belum ada uji API Vitest atau tiruan layanan cuaca pada suite saat ini: **[ISI: teknik tiruan yang dipakai setelah uji API ditambahkan, beserta alasannya.]**

## 6. Kendala dan Penyelesaian

- `npm run test:run` belum dapat digunakan karena skripnya tidak tersedia. Perintah tes yang tersedia adalah `npm test`; saat dokumentasi ini dibuat, perintah tersebut menjalankan empat tes kriptografi saja.
- Redocly CLI dan uji Route Handler belum tersedia/terbukti, sehingga hasil lint OpenAPI dan skenario API laporan perlu dilengkapi.
- Waktu observasi cache, tautan koleksi Postman, serta lokasi tangkapan layar tidak tercatat di repositori dan perlu diisi dari bukti praktikum.
- `.env.example` berisi nama variabel tanpa nilai rahasia. File environment lokal dan pengujian diabaikan oleh Git.

## 7. Catatan Pemanfaatan AI

Alat: AI assistant menggunakan Copilot SDK di VS Code. AI digunakan untuk membantu perubahan kondisi UI Modul 9 (kartu suhu, loading, error boundary), memandu uji manual dengan perubahan sementara yang telah dikembalikan, dan menyusun draf dokumen ini dari kode serta bukti yang tersedia.

Perintah/verifikasi utama: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run test:run`, `git diff --check`, pemeriksaan respons `GET /api/v1/cuaca`, dan pengamatan manual kondisi sebagian/error/retry. Hasil `npm test`, `npm run test:run`, dan lint dicatat pada Bagian 4; kontrak status API dicocokkan dengan `docs/api/openapi.yaml`. Perubahan sementara diuji satu per satu dengan persetujuan pengguna dan dipulihkan sebelum pemeriksaan akhir.

### Penanda yang harus dilengkapi

- [ISI: NIM]
- [ISI: waktu sebelum PATCH]
- [ISI: waktu muat ulang sebelum PATCH]
- [ISI: waktu muat pertama setelah PATCH]
- [ISI: waktu muat kedua setelah PATCH]
- [ISI: kesimpulan observasi cache berdasarkan waktu]
- [ISI: screenshot loading]
- [ISI: screenshot kondisi sebagian]
- [ISI: screenshot error]
- [ISI: screenshot pemulihan, jika diminta]
- [ISI: hasil uji API laporan; lengkapi setiap baris tabel]
- [ISI: keluaran lint OpenAPI]
- [ISI: tautan koleksi Postman]
- [ISI: bukti uji mutasi sebelum dan sesudah]
- [ISI: teknik tiruan yang dipakai setelah uji API ditambahkan, beserta alasannya]
