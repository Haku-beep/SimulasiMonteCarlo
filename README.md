# Simulasi Monte Carlo Foton di Kulit 3 Lapis (dasar PPG)

Web statis (HTML + CSS + JavaScript murni, tanpa library dan tanpa build). Semua perhitungan berjalan di browser.
Font: Poppins (dimuat dari Google Fonts, butuh internet; tanpa internet tampil dengan font cadangan).

## Menjalankan
- Lokal: buka `index.html` di browser.
- GitHub Pages: unggah isi folder ini ke repositori, lalu *Settings -> Pages -> Deploy from a branch -> main / (root)*.

## Struktur
- `index.html`: halaman (parameter, rumus, simulasi, hasil, sumber)
- `style.css`: tampilan
- `js/engine.js`: mesin Monte Carlo 2D **dan parameter optik** (ubah di sini)
- `js/scene.js`: ilustrasi jam tangan + kulit berlapis dan animasi foton
- `js/app.js`: kontrol dan alur program

## Metode
Hanya random sampling dan random walk:
- jarak langkah s = -ln(xi)/mu_t, dengan mu_t = mu_a + mu_s
- diserap bila bilangan acak < mu_a/mu_t, selain itu terhambur
- arah baru setelah hamburan: alpha = 2*pi*xi (isotropik)
- posisi: x += s sin(alpha), z += s cos(alpha)
- terdeteksi bila foton keluar ke atas dengan |x - rho| <= 0,2 mm

## Kontrol
Bisa diubah: jumlah foton, jarak LED-photodiode (rho), volume darah (3 level, hanya mengubah mu_a dermis).
Tetap: seed 511, mu_a, mu_s, tebal lapisan, panjang gelombang hijau, lebar LED/PD.

## Penting
- Nilai mu_a dan mu_s adalah **nilai representatif orde besaran**, bukan kutipan tabel. mu_s dipakai sebagai koefisien hamburan efektif karena hamburan dibuat isotropik. Verifikasi ke Jacques (2013) dan Setchfield dkk. (2023), lalu ubah di `js/engine.js` (`makeLayers`, `BLOOD`).
- Model 2D, tanpa pantulan Fresnel, tanpa bobot foton. Bukan data klinis, bukan sinyal PPG lengkap.
- Foton ke-i punya generator acak sendiri dari (seed, i), sehingga hasil dapat diulang persis.
