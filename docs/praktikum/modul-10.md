# Dokumentasi Teknis Praktikum Modul 10 — Autentikasi dan Otorisasi

## Identitas

- **Nama/NIM:** Samuel Reinaldo / 105224013
- **Repositori:** [samuelreinaldo12/IntegritasKita_105224013_Samuel](https://github.com/samuelreinaldo12/IntegritasKita_105224013_Samuel)
- **Better Auth:** `1.7.30` (hasil `npm ls better-auth --depth=0`)

## Bagian 1 — Rancangan Autentikasi

### Metode autentikasi dan sesi

Autentikasi menggunakan email dan kata sandi melalui Better Auth. Endpoint `GET` dan `POST /api/auth/[...all]` diteruskan ke `toNextJsHandler(auth)`. Pendaftaran dan masuk juga tersedia melalui formulir Server Action `/daftar` dan `/masuk`.

Better Auth memakai Prisma adapter PostgreSQL. Konfigurasi proyek mengaktifkan batas kata sandi 8–128 karakter. Implementasi hashing kata sandi bawaan Better Auth pada runtime Node menggunakan **scrypt**; nilai kata sandi tidak disimpan sebagai teks biasa.

Sesi disimpan di basis data. Konfigurasi Better Auth yang digunakan tidak mengganti umur sesi bawaan: sesi berlaku **7 hari**. Token sesi dikirim melalui cookie `better-auth.session_token` dengan atribut `HttpOnly`; konfigurasi cookie bawaan juga menggunakan `SameSite=Lax` dan mengaktifkan `Secure` ketika aplikasi berjalan melalui HTTPS. Nilai token cookie tidak disertakan dalam dokumentasi atau bukti uji.

### Penetapan peran

Peran yang dikenal adalah `PENGGUNA` dan `ADMIN`. Field `role` memiliki nilai awal `PENGGUNA` dan `input: false`, sehingga klien tidak dapat menetapkan peran pada pendaftaran. Server Action pendaftaran juga memvalidasi objek dengan skema Zod yang hanya mengambil `name`, `email`, dan `password`; field tambahan seperti `role` tidak diteruskan sebagai data pendaftaran.

Promosi akun dilakukan secara eksplisit oleh operator melalui skrip lokal:

```bash
npx tsx prisma/jadikan-admin.ts <email>
```

Skrip memperbarui peran akun yang sudah ada pada basis data yang ditunjuk `DATABASE_URL`. Perintah ini bukan endpoint publik dan harus dijalankan hanya oleh operator yang berwenang.

## Bagian 2 — Matriks Akses

| Izin (`resource:aksi`) | Tamu | PENGGUNA | ADMIN |
|---|---|---|---|
| `item:buat` | Tidak (401) | Izinkan | Izinkan |
| `item:kelola-semua` | Tidak (401) | Tolak (403) | Izinkan |
| `pengguna:lihat` | Tidak (401) | Tolak (403) | Izinkan |
| `pengguna:ubah-peran` | Tidak (401) | Tolak (403) | Izinkan* |

`*` Izin `pengguna:ubah-peran` dicantumkan dalam matriks kebijakan, tetapi belum ada Route Handler atau Server Action web untuk mengubah peran. Promosi admin saat ini dilakukan melalui skrip operator di atas.

Pembacaan daftar Item menggunakan cakupan kepemilikan, bukan izin terpisah: pengguna biasa memperoleh kondisi Prisma `{ pemilikId: p.id }`, sedangkan ADMIN yang memiliki `item:kelola-semua` memperoleh cakupan `{}`. Pembuatan selalu mengisi `pemilikId` dari sesi server; nilai pemilik dari formulir tidak dipercaya. Penghapusan menggunakan `deleteMany` dengan ID dan cakupan pemilik dalam satu operasi.

Kode penolakan yang digunakan:

- **401 Unauthorized:** tidak ada sesi yang valid.
- **403 Forbidden:** sesi valid, tetapi peran tidak memiliki izin untuk operasi tersebut.
- **404 Not Found:** objek tidak ada atau objek ada tetapi bukan milik pemanggil. Penyatuan hasil ini mencegah endpoint mengungkap keberadaan objek pengguna lain.
- **400 Bad Request:** input, termasuk ID Item, tidak valid.

Matriks yang sama juga dicatat di [docs/keamanan.md](../keamanan.md).

## Bagian 3 — Penegakan di Server

### Halaman

| Halaman | Pemeriksaan dan cakupan |
|---|---|
| `/masuk` | Halaman publik; formulir memanggil Server Action `masuk`, yang memvalidasi kredensial dan menyerahkan autentikasi ke Better Auth. |
| `/daftar` | Halaman publik; Server Action `daftar` memvalidasi nama, email, dan kata sandi serta tidak menerima peran dari klien. |
| `/dasbor` | `proxy.ts` melakukan pemeriksaan cookie optimistik. Halaman tetap memanggil `sesiWajib()` di DAL untuk memvalidasi sesi sebenarnya, lalu `daftarItemMilik(p)` membatasi hasil menurut kepemilikan. |
| `/katalog` | Halaman publik untuk katalog laporan; tidak menggunakan pemeriksaan sesi Modul 10. |
| `/admin/:path*` | Dicakup matcher proxy untuk pengalihan optimistik jika cookie tidak ada. Saat dokumentasi ini dibuat, belum ada halaman `/admin` yang diimplementasikan; jika ditambahkan, halaman tersebut tetap wajib memeriksa sesi dan izin di server. |

### Server Actions

| Server Action | Pemeriksaan server |
|---|---|
| `daftar` | Zod memvalidasi `name`, `email`, `password`; `role` bukan field yang diterima; akun dibuat melalui Better Auth dengan peran awal `PENGGUNA`. |
| `masuk` | Zod memvalidasi email dan kata sandi; Better Auth memverifikasi kredensial. Kesalahan validasi dan kesalahan autentikasi menggunakan pesan netral. |
| `keluar` | Meminta Better Auth menghapus sesi berdasarkan header permintaan dan mengalihkan ke `/masuk`. |
| `buatItem` | Memeriksa sesi melalui `ambilSesi()`, izin `item:buat`, memvalidasi data dengan Zod, dan menetapkan `pemilikId` dari pengguna terautentikasi di layanan Item. |
| `hapusItem` | Memeriksa sesi, memvalidasi ID positif, dan menghapus hanya melalui `hapusItemMilik(p, id)`. ID Item milik orang lain menghasilkan pesan `"Item tidak ditemukan."`. |

### Route Handlers dan Proxy

| Route Handler | Pemeriksaan server |
|---|---|
| `GET/POST /api/auth/[...all]` | Diteruskan ke Better Auth untuk penanganan endpoint autentikasi dan sesi. |
| `DELETE /api/v1/items/[id]` | Memeriksa `ambilSesi()` (401), memvalidasi ID (400), lalu menghapus menggunakan ID bersama cakupan kepemilikan. Item bukan milik pemanggil menghasilkan 404; penghapusan berhasil menghasilkan 204. Tidak ada `GET` atau `PATCH` pada route Item ini. |
| `GET /api/v1/pengguna` | Memeriksa sesi (401), lalu `pengguna:lihat` (403); ADMIN menerima DTO minimal `id`, `name`, `email`, dan `role`. |
| `GET /api/v1/cuaca` | Endpoint publik; mengambil data cuaca dan tidak memerlukan sesi Modul 10. |
| `GET/POST /api/v1/laporan` | Endpoint laporan yang sudah ada sebelum Modul 10. Handler saat ini memvalidasi query/body, tetapi tidak memeriksa sesi atau peran. Endpoint tersebut berada di luar checkpoint autentikasi Item dan belum ditutup oleh perubahan Modul 10. |
| `GET/PATCH/DELETE /api/v1/laporan/[id]` | Endpoint laporan yang sudah ada sebelum Modul 10. Handler saat ini memvalidasi ID/body dan keberadaan laporan, tetapi tidak memeriksa sesi, peran, atau kepemilikan. Ini merupakan pekerjaan keamanan terpisah dan tidak boleh dianggap terlindungi oleh DAL Item. |

`proxy.ts` memakai `getSessionCookie(request)` hanya sebagai pemeriksaan awal dan memasang matcher `["/dasbor/:path*", "/admin/:path*"]`. Proxy tidak memverifikasi keaslian atau validitas sesi dan tidak menjadi batas keamanan. Cookie palsu dapat melewati pemeriksaan keberadaan cookie, tetapi `sesiWajib()`/`ambilSesi()` tetap meminta Better Auth memvalidasi sesi di server; sesi palsu ditolak dan pengguna diarahkan ke `/masuk`.

## Bagian 4 — Bukti Uji Akses Tidak Sah

### Matriks skenario

| Permukaan | Skenario | Hasil yang diharapkan dan terverifikasi |
|---|---|---|
| `DELETE /api/v1/items/[id]` | Tanpa sesi | 401 |
| `DELETE /api/v1/items/[id]` | PENGGUNA B mencoba ID Item milik A | 404; baris Item tetap ada |
| `DELETE /api/v1/items/[id]` | Pemilik A menghapus Item sendiri | 204 |
| `DELETE /api/v1/items/[id]` | ADMIN menghapus Item A | 204 |
| `GET /api/v1/pengguna` | Tanpa sesi | 401 |
| `GET /api/v1/pengguna` | PENGGUNA A | 403 |
| `GET /api/v1/pengguna` | ADMIN | 200 dengan DTO minimal |
| Server Action `hapusItem` | Tanpa sesi | Redirect ke `/masuk`; data tetap ada |
| Server Action `hapusItem` | PENGGUNA B mengirim ID Item A | Pesan `"Item tidak ditemukan."`; data tetap ada |
| Server Action `hapusItem` | Pemilik A menghapus Item sendiri | Sukses; jumlah baris berkurang |
| Pendaftaran | Payload menyertakan `role: "ADMIN"` | Field tidak diterima dari klien; akun uji tersimpan sebagai `PENGGUNA` |
| DAL dan proxy | Cookie sesi palsu | Cookie hanya lolos pemeriksaan keberadaan di proxy; validasi DAL menolak sesi dan mengarahkan ke `/masuk` |

### Salinan ringkasan keluaran `npx vitest run`

Sepuluh skenario Checkpoint 5 (7 kasus API dan 3 kasus Server Action) lulus. Suite juga memuat 6 pengujian yang sudah ada, sehingga keluaran aktual adalah 16 pengujian total:

```text
✓ tests/api/aksesitem.test.ts (7 tests)
✓ tests/aksi/hapus-item.test.ts (3 tests)
✓ src/lib/crypto/cryptoService.test.ts (4 tests)
✓ lib/otorisasi.test.ts (2 tests)

Test Files  4 passed (4)
     Tests  16 passed (16)
```

Uji regresi dilakukan secara sementara dengan mengubah `cakupanItem` agar mengembalikan `{}`. Kegagalan IDOR yang diharapkan muncul:

```text
DELETE item: pengguna lain tidak dapat menghapus item A
AssertionError: expected 204 to be 404

Test Files  3 failed | 1 passed (4)
     Tests  3 failed | 13 passed (16)
```

Server Action juga mengembalikan `null` alih-alih `"Item tidak ditemukan."`, dan tes kebijakan mendeteksi cakupan pemilik yang hilang. Implementasi `cakupanItem` kemudian dipulihkan dan suite dijalankan ulang hingga seluruh 16 pengujian lulus. Transkrip regresi lengkap tersedia di [notes/modul-10-regresi-id-or.txt](../../notes/modul-10-regresi-id-or.txt).

### Salinan ringkas keluaran `curl -i`

Bukti tiga status dari `GET http://localhost:3000/api/v1/pengguna` tersedia di [notes/modul-10-bukti-checkpoint-4.md](../../notes/modul-10-bukti-checkpoint-4.md). Ringkasan respons:

```text
Tanpa cookie:
HTTP/1.1 401 Unauthorized
{"status":401,"detail":"Sesi autentikasi diperlukan."}

Cookie sesi PENGGUNA:
HTTP/1.1 403 Forbidden
{"status":403,"detail":"Anda tidak memiliki izin untuk melihat pengguna."}

Cookie sesi ADMIN:
HTTP/1.1 200 OK
[{"id":"<disamarkan>","name":"Pengguna A","email":"a@contoh.test","role":"PENGGUNA"},
 {"id":"<disamarkan>","name":"Admin Uji","email":"admin@contoh.test","role":"ADMIN"},
 {"id":"<disamarkan>","name":"Pengguna B","email":"b@contoh.test","role":"PENGGUNA"},
 {"id":"<disamarkan>","name":"Akun Injeksi","email":"injeksi@contoh.test","role":"PENGGUNA"}]
```

ID pengguna telah disamarkan. Header Cookie dan nilai cookie tidak disimpan.

### Uji injeksi peran

Pengujian pendaftaran mengirim field tambahan `role: "ADMIN"` dengan akun sintetis. Kredensial uji dan header cookie tidak direproduksi:

```text
Input tambahan: role=ADMIN
Hasil pemeriksaan akun pada basis data: role=PENGGUNA
```

Hasil ini konsisten dengan `input: false`, nilai awal peran, dan validasi Zod yang hanya mengambil field pendaftaran yang diizinkan. Tidak ada nilai `BETTER_AUTH_SECRET`, kata sandi, atau cookie yang dicantumkan.

## Bagian 5 — Keputusan Teknis

### Better Auth 1.x dibanding Auth.js v5

Better Auth 1.x dipilih karena sesuai dengan kebutuhan praktikum ini: autentikasi email/kata sandi tersedia dalam satu konfigurasi, Prisma adapter PostgreSQL mendukung penyimpanan sesi, route Next.js dapat dihubungkan melalui `toNextJsHandler`, dan integrasi `nextCookies()` mendukung Server Actions. Pemilihan ini adalah keputusan konteks proyek dan bukan klaim bahwa satu pustaka selalu lebih baik untuk semua aplikasi. Auth.js v5 juga dapat digunakan, tetapi memerlukan konfigurasi provider, adapter, dan alur sesi tersendiri yang tidak diperlukan untuk memenuhi rancangan checkpoint ini.

### 404 dibanding 403 untuk objek pengguna lain

Untuk permintaan terhadap Item yang bukan milik pemanggil, endpoint mengembalikan 404, sama seperti Item yang tidak ada. Respons 403 akan mengonfirmasi bahwa ID tersebut merujuk ke objek nyata milik pengguna lain. Menggunakan 404 menyamarkan keberadaan objek dan menyederhanakan hasil `deleteMany` yang tidak mengubah baris. Penolakan izin tingkat fungsi, misalnya PENGGUNA membuka daftar pengguna ADMIN, tetap menghasilkan 403 karena identitas resource bukan rahasia yang sedang disamarkan.

## Bagian 6 — Kendala dan Penyelesaian

- Konflik peer dependency pada pemasangan paket awal ditangani dengan opsi pemasangan yang kompatibel; versi Better Auth yang terpasang diverifikasi dengan `npm ls better-auth --depth=0`.
- Generator Prisma dan versi Prisma 7 memerlukan Prisma Client hasil generator proyek sebelum aplikasi dapat memakai adapter. Model autentikasi serta relasi kepemilikan Item dimasukkan ke skema dan migrasi.
- Tes integrasi menggunakan basis data uji `.env.test`, fixture sintetis `@contoh.test`, dan `fileParallelism: false` agar fixture tidak saling menghapus.
- Regresi IDOR sengaja menyebabkan tes gagal ketika filter kepemilikan dilepas. Filter dipulihkan dan hasil akhir diverifikasi dengan seluruh tes, TypeScript, dan lint.
- Pemeriksaan cookie di proxy sengaja bersifat optimistik; keamanan sesungguhnya tetap berada di DAL dan pemeriksaan peran/kepemilikan pada Server Action atau Route Handler.
- Endpoint laporan lama tidak diubah oleh checkpoint Item dan masih belum menerapkan autentikasi. Batas ini dinyatakan di dokumentasi agar status perlindungannya tidak disalahpahami; tindak lanjut perlu mengamankan route laporan secara terpisah.

## Bagian 7 — Catatan Pemanfaatan AI dan Verifikasi

AI digunakan sebagai bantuan untuk menyusun implementasi, meninjau alur autentikasi/otorisasi, menyiapkan tes, dan menyunting dokumentasi. Saran AI tidak dianggap sebagai bukti keamanan dengan sendirinya. Verifikasi dilakukan dengan:

1. Memeriksa konfigurasi dan Route Handler langsung di repositori.
2. Menjalankan `npx vitest run`, termasuk skenario IDOR dan uji regresi saat cakupan dilepas sementara.
3. Memastikan implementasi cakupan dipulihkan, lalu menjalankan ulang suite.
4. Menjalankan `npx tsc --noEmit` dan `npm run lint`.
5. Menguji respons API tanpa sesi, dengan sesi PENGGUNA, dan dengan sesi ADMIN menggunakan akun uji sintetis.
6. Memeriksa kembali dokumentasi agar tidak memuat nilai secret, kata sandi, token sesi, atau nilai cookie asli.

Seluruh uji akses dilakukan pada aplikasi dan basis data uji milik proyek menggunakan akun sintetis. Tidak ada cookie sesi atau secret yang dicatat dalam bukti.
