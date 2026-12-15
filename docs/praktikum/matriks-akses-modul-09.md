# Matriks Akses Produk IntegritasKita

Matriks ini mengikuti fitur pengaduan anonim dan route API laporan dari Modul 8. `PELAPOR ANONIM` berarti pengunjung/pemegang token pelacakan, bukan akun pengguna terdaftar.

| Peran | Aksi | Rute atau Server Action | Aturan kepemilikan yang seharusnya | Implementasi aktual |
|---|---|---|---|---|
| Pengunjung / Pelapor anonim | Membaca katalog publik yang sudah disanitasi | `GET /api/v1/laporan?halaman=...&batas=...` | Hanya field yang memang ditetapkan publik boleh dibaca. Jangan tampilkan kronologi, lokasi sensitif, atau bukti pelapor lain. Tidak ada akun pemilik. | Tidak ada autentikasi/otorisasi. Handler saat ini mengembalikan seluruh row, termasuk kronologi dan lokasi. Belum disanitasi; jangan anggap aman untuk produksi. |
| Pengunjung / Pelapor anonim | Membuat pengaduan | `POST /api/v1/laporan`; form UI `ReportForm` | Pembuatan boleh anonim sesuai fungsi produk. Setelah laporan dibuat, kepemilikan untuk pelacakan sebaiknya dibuktikan dengan token acak rahasia yang hanya diberikan kepada pelapor, bukan ID database. | POST API tidak memerlukan autentikasi. Form UI saat ini hanya membuat laporan di state React lokal. API belum membuat atau memverifikasi token pelacakan. |
| Pelapor anonim / pemegang token | Melihat status laporan sendiri | `TrackReport` (pencarian token di sisi klien); target API: endpoint pelacakan berbasis token | Hanya token rahasia yang cocok boleh membuka status laporan tersebut. Jangan menganggap ID numerik berurutan sebagai bukti kepemilikan. Simpan/verifikasi token secara aman di server. | Pencarian hanya dilakukan pada state lokal. Route detail GET menggunakan ID dan tidak memeriksa token atau pemilik. |
| ADMIN | Melihat seluruh laporan untuk moderasi | `GET /api/v1/laporan` | Hanya ADMIN terautentikasi dan berotorisasi; akses mencakup data sensitif dan perlu dibatasi. | Handler tidak memeriksa sesi atau role; route dapat dipanggil tanpa login. |
| ADMIN | Membaca detail laporan | `GET /api/v1/laporan/{id}` | ADMIN dapat membaca semua laporan; pelapor hanya boleh membaca laporan dengan token kepemilikan yang valid. | Route hanya memvalidasi format ID dan keberadaan record; tidak ada pemeriksaan role/token. |
| ADMIN | Mengubah status atau field laporan | `PATCH /api/v1/laporan/{id}` | Perubahan status hanya ADMIN. Jika pelapor boleh mengubah field tertentu, wajib verifikasi token pemilik dan batasi field yang dapat diubah. | Handler menerima PATCH tanpa pemeriksaan ADMIN/pemilik. Schema mengizinkan field parsial termasuk `status`. |
| ADMIN | Menghapus laporan | `DELETE /api/v1/laporan/{id}` | ADMIN saja, dengan pemeriksaan role di server dan pencatatan aksi. Jika kebijakan kelak mengizinkan pemilik menghapus, wajib verifikasi token pemilik. | Handler menghapus berdasarkan ID tanpa pemeriksaan role atau kepemilikan. |
| Semua pengunjung | Melihat informasi cuaca | `GET /api/v1/cuaca` | Data cuaca bersifat umum dan tidak terkait kepemilikan laporan. | Endpoint publik; sesuai sifat data umum. |

## Catatan implementasi dan keamanan

- Route koleksi dan route detail/PATCH/DELETE Modul 8 saat ini tidak memiliki guard autentikasi atau pemeriksaan peran. Menyembunyikan tombol admin di UI bukan kontrol akses; pemeriksaan wajib dilakukan di server.
- Login pada `AdminDashboard` menggunakan state React lokal, bukan sesi yang diverifikasi API. Ini bukan autentikasi admin yang aman.
- Model Prisma `Laporan` belum memiliki `userId`, token pelacak, atau foreign key ke pemilik. Maka kepemilikan laporan anonim belum tersimpan secara persisten.
- Sebelum deployment, lindungi PATCH/DELETE, tentukan apakah katalog publik memang dibutuhkan, dan saring respons publik agar tidak mengekspos data sensitif.
- Implementasi dan kebijakan yang disarankan dipisahkan dalam kolom di atas; jangan menyatakan akses admin atau pelacakan per pemilik sudah diterapkan.
