# Deploy ke Cloudflare

Situs ini **statis penuh**: semua halaman dirender jadi HTML saat build, lalu Cloudflare
melayaninya sebagai berkas biasa. Tidak ada kode Worker yang berjalan, jadi kunjungan tidak
memakai CPU maupun memori server.

| Bagian | Tempat |
| --- | --- |
| Isi halaman | `src/content/` |
| Menu (sekaligus daftar halaman yang dibuat) | `src/lib/site-nav.ts` |
| Rute semua halaman isi | `src/routes/$.tsx` |
| Akses database (mati secara bawaan) | `src/data/`, sakelarnya di `src/lib/fitur.ts` |
| Header keamanan & cache | `public/_headers` |
| Halaman 404 | `public/404.html` |
| Hasil build | `dist/client/` |

Komponen 3D (three.js) hanya boleh dipakai lewat `src/components/site/Lazy3D.tsx`.

## Pengaturan di Cloudflare

Workers & Pages -> `ptikivet` -> **Settings -> Build**:

- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`

Selama database mati tidak ada variabel yang perlu diisi. Setiap push ke branch produksi
otomatis di-build dan di-deploy. Build sengaja gagal kalau ada halaman yang tidak terbentuk.

Deploy manual: `npm ci`, `npx wrangler login`, lalu `npm run deploy`.
Uji lokal: `npm run preview` (http://localhost:8787).

## Menyalakan database lagi

Data di Supabase tidak diubah oleh mode ini; situs hanya berhenti memakainya.

1. **Settings -> Build -> Variables and secrets** (variabel *build*, bukan runtime):
   - `VITE_DATABASE_AKTIF` = `true`
   - `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` (kunci publik saja)
2. Jalankan build ulang (*Retry build*).

Berita, galeri, dokumen, form kontak, dan panel admin (`/admin/login`) aktif kembali. Datanya
diambil langsung oleh browser pengunjung, jadi situs tetap tanpa kode server. Sitemap hanya
memuat halaman tetap, bukan detail berita.

Jangan pernah mengisi kunci `service_role`/`secret` di variabel berawalan `VITE_`.

## Keamanan Supabase (sebelum dinyalakan)

- Jalankan migrasi terbaru di `supabase/migrations/`.
  `20261224140000_lindungi_pesan_kontak.sql` membatasi form kontak: panjang isi,
  5 pesan/jam per alamat IP, dan 100 pesan/jam total.
- **Authentication -> Sign In / Providers**: matikan *Allow new users to sign up*.
- **Authentication -> URL Configuration**: daftarkan domain situs.
