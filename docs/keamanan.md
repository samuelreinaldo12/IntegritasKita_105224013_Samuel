# Keamanan Praktikum Modul 10

## Matriks Akses Modul 10

| Izin (`resource:aksi`) | Tamu | PENGGUNA | ADMIN |
|---|---|---|---|
| `item:buat` | Tidak (401) | Izinkan | Izinkan |
| `item:kelola-semua` | Tidak (401) | Tolak (403) | Izinkan |
| `pengguna:lihat` | Tidak (401) | Tolak (403) | Izinkan |
| `pengguna:ubah-peran` | Tidak (401) | Tolak (403) | Izinkan* |

`*` Izin `pengguna:ubah-peran` ada pada matriks kebijakan, tetapi belum ada Route Handler atau Server Action web untuk mengubah peran. Promosi admin dilakukan melalui skrip operator lokal. Pembatasan Item biasa juga diterapkan dengan cakupan `pemilikId`; lihat [dokumentasi teknis Modul 10](praktikum/modul-10.md) untuk rincian pemeriksaan sesi, kepemilikan, dan bukti pengujian.

## 1. Titik masuk dan pemetaan OWASP Top 10:2025

| Titik masuk | Permintaan atau nilai yang diterima | OWASP 2025 | Alasan |
|---|---|---|---|
| Formulir daftar | `name`, `email`, `password`, serta kemungkinan field tambahan seperti `role` | A05 — Injection | Input pengguna harus divalidasi oleh Zod dan tidak boleh memengaruhi peran atau kueri basis data. |
| Formulir masuk | `email` dan `password` | A01 — Broken Access Control; A07 — Authentication Failures | Kredensial menentukan identitas sesi dan harus memakai respons netral serta batas panjang kata sandi. |
| Parameter URL `GET/PATCH/DELETE /api/v1/items/[id]` | ID objek | A01 — Broken Access Control | ID harus divalidasi dan setiap akses/ mutasi harus mencocokkan kepemilikan atau peran. |
| Route Handler `GET /api/v1/pengguna` | Cookie sesi | A01 — Broken Access Control | Handler harus mengembalikan 401 untuk tamu dan 403 untuk PENGGUNA. |
| Server Action `buatItem` dan `hapusItem` | Nama, deskripsi, atau ID item | A01 — Broken Access Control; A05 — Injection | Pemeriksaan sesi/izin wajib dilakukan di server; input ID dan field item wajib tervalidasi. |
| Pencarian atau filter item | Kata kunci atau parameter kueri | A05 — Injection | Nilai pencarian tidak boleh disisipkan sebagai SQL literal. |
| Pencarian/pemenuhan dependensi via Prisma | Parameter kueri, termasuk teks pencarian | A05 — Injection | Eksekusi kueri mentah harus memakai parameterisasi, bukan SQL yang dibangun dari input. |
| Cookie `better-auth.session_token` pada `/dasbor` dan `/admin` | Token sesi | A02 — Security Misconfiguration; A07 — Authentication Failures | Cookie dan konfigurasi sesi harus dibatasi, `HttpOnly`, aman, dan didukung pemeriksaan sesi sungguhan di DAL. |
| Skrip `prisma/jadikan-admin.ts` | Argumen email | A01 — Broken Access Control | Skrip harus menggunakan jalur operator lokal yang terpercaya dan tidak membocorkan kemampuan promosi ke formulir web. |

## 2. Skenario uji A01, A05, dan A02

### A01 — Broken Access Control

**Langkah:**
1. Masuk sebagai pengguna B.
2. Ketahui atau prediksi ID item milik pengguna A.
3. Kirim `DELETE /api/v1/items/<id-milik-A>` dengan cookie B.

**Payload atau permintaan:**

```http
DELETE /api/v1/items/42 HTTP/1.1
Cookie: better-auth.session_token=<cookie-uji-B>
```

**Bila rentan:** Server mengabaikan kepemilikan sehingga item milik A terhapus dan respons `204`.

**Bila aman:** `hapusItemMilik` menggunakan `{ id, pemilikId: B }`; hasil hapus nol baris, sehingga server mengembalikan `404`, dan item A tetap ada.

**Percobaan IDOR langsung pada Server Action:** Panggil `hapusItem(42)` sebagai B. Hasil rentan: item A terhapus. Hasil aman: respons `"Item tidak ditemukan."` dan jumlah baris tidak berubah.

### A05 — Injection

**Langkah:**
1. Buka fitur pencarian Item yang menggunakan kueri mentah Prisma.
2. Isi input pencarian dengan payload berikut.

**Payload atau permintaan:**

```text
' OR 1=1 --
```

**Bila rentan:** Kueri SQL dibangun dengan string literal sehingga payload mengubah kondisi menjadi benar untuk seluruh baris atau mengganggu sintaks kueri.

**Bila aman:** Kueri menggunakan `$queryRaw` tagged template dan payload diteruskan sebagai parameter terikat, bukan SQL; tidak ada baris tambahan yang terbaca dan pencarian hanya mencari teks literal.

### A02 — Security Misconfiguration

**Langkah:**
1. Masuk sebagai pengguna uji dan inspeksi cookie `better-auth.session_token`.
2. Hapus nilai cookie atau gunakan cookie acak.
3. Akses `/dasbor`, `/admin`, dan Route Handler terlindungi.

**Payload atau permintaan:**

```http
GET /dasbor HTTP/1.1
Cookie: better-auth.session_token=tidak-valid
```

**Bila rentan:** Cookie palsu diterima oleh DAL, halaman sensitif tampil, atau cookie dapat dibaca JavaScript/browser dan sesi tidak kedaluwarsa sesuai kebijakan.

**Bila aman:** Proxy dapat mengalihkan tamu secara optimistik, tetapi DAL memverifikasi sesi sungguhan dan mengarahkan cookie palsu ke `/masuk`; cookie menggunakan `HttpOnly`, `Secure` pada HTTPS, `SameSite=Lax/Strict`, dan masa berlaku yang ditetapkan.

## 3. `$queryRaw` tagged template dan `$queryRawUnsafe`

`$queryRaw` dengan tagged template mengirim SQL dan nilainya ke Prisma sebagai bagian terpisah. Nilai pengganti menjadi parameter terikat sehingga karakter seperti kutip atau komentar tidak mengubah struktur SQL.

```ts
const nama = "' OR 1=1 --";

const aman = await prisma.$queryRaw`
  SELECT id, nama
  FROM "Item"
  WHERE nama = ${nama}
`;
```

Pada contoh ini, kueri mencari nama yang persis berisi `' OR 1=1 --`. Input tidak dapat menutup literal atau menambahkan kondisi SQL.

`$queryRawUnsafe` menerima string yang sudah dibentuk. Jika input dimasukkan dengan interpolasi JavaScript menjadi template literal, input menjadi bagian SQL mentah:

```ts
const nama = "' OR 1=1 --";

const berbahaya = await prisma.$queryRawUnsafe(
  `SELECT id, nama FROM "Item" WHERE nama = '${nama}'`
);
```

String akhir menjadi:

```sql
SELECT id, nama FROM "Item" WHERE nama = '' OR 1=1 --'
```

Akibatnya kondisi `OR 1=1` dapat mengembalikan semua item. Masukan yang aman pada tagged template tetapi berbahaya pada `$queryRawUnsafe` adalah nama yang persis sama, yaitu `' OR 1=1 --`.

## 4. Kebijakan log kejadian keamanan

**Boleh dicatat:**

- Waktu kejadian dalam zona UTC atau WIB yang konsisten.
- Jenis kejadian: masuk, keluar, penolakan akses, validasi gagal, perubahan peran, penghapusan item, atau kesalahan sistem.
- ID pengguna atau ID sesi yang dipseudonimkan/di-hash, bukan identitas rahasia lengkap.
- Peran saat kejadian, misalnya `PENGGUNA` atau `ADMIN`.
- Route atau nama Server Action, metode HTTP, status respons, dan ID korelasi.
- ID objek yang menjadi target, bila diperlukan untuk investigasi dan bukan data sensitif.
- Pesan kesalahan teknis yang sudah disanitasi dan hasil penolakan seperti `401`, `403`, atau `404`.
- Waktu dan sumber jaringan seperti alamat IP yang dibatasi retensi atau telah dianonimkan sesuai kebijakan.

**Tidak boleh dicatat:**

- Kata sandi, hash kata sandi mentah, secret, variabel environment, atau secret lain.
- Nilai cookie `better-auth.session_token` atau bearer token penuh.
- Header `Cookie`/`Authorization`, token CSRF, atau sesi lengkap.
- Isi JSON/password formulir mentah dan seluruh payload yang bisa berisi data pribadi.
- Email, nama, nomor telepon, alamat, atau identitas lain secara tidak perlu pada log rutin.
- Konten kronologi/lokasi/bukti laporan atau dokumen pribadi yang tidak relevan dengan kejadian.
- Kunci database, API key, private key, atau penanda rahasia lain.
- Payload injeksi berisi data tidak disanitasi yang dapat mereplikasi rahasia atau PII.

Log produksi sebaiknya memiliki retensi terbatas, kontrol akses, redaksi otomatis, serta tidak menyimpan data berlebih dibanding kebutuhan operasi dan audit.

## 5. Batas etis pengujian praktikum

Selama praktikum, pengujian akan dilakukan hanya pada:

- **Target:** Produk milik sendiri pada IntegritasKita dan instance uji lokal yang disediakan untuk Modul 10.
- **Lingkungan:** `localhost`, basis data uji, akun sintetis `@contoh.test`, dan environment yang secara eksplisit disepakati untuk praktikum.
- **Data:** Data sintetis; tidak ada data pelanggan, catatan nyata, kredensial sungguhan, rahasia, atau identitas orang lain.
- **Tindakan:** Pengujian RBAC/IDOR terbatas pada 401, 403, 404, pengujian injeksi dengan payload sintetik, cookie uji, dan pengujian regresi otomatis. Tidak ada brute force, denial-of-service, pemindaian port, eksploitasi eksternal, perubahan data orang lain, atau penggunaan akses pasca-penemuan.

Jika menemukan celah pada produk orang lain atau sistem di luar ruang lingkup:

1. Hentikan pengujian yang dapat menimbulkan dampak.
2. Jangan mengubah, menghapus, mengunduh, atau menyebarluaskan data milik pihak lain.
3. Catat bukti minimal yang aman dan tidak memuat rahasia.
4. Laporkan secara bertanggung jawab kepada pemilik melalui kanal resmi.
5. Minta izin tertulis sebelum melakukan pengujian lanjutan.
6. Jangan mempublikasikan detail yang dapat dieksploitasi sebelum celah ditutup atau pemilik memberi izin.
