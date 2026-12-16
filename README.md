# Simulasi Monte Carlo Foton di Kulit 3 Lapis (dasar PPG)

Web statis (HTML + CSS + JavaScript murni, tanpa library dan tanpa build). Semua perhitungan berjalan di browser.

## Menjalankan
- Lokal: buka `index.html` di browser (klik dua kali).
- GitHub Pages: unggah isi folder ini ke repositori, lalu *Settings -> Pages -> Deploy from a branch -> main / (root)*.

## Struktur
- `index.html`: halaman (parameter, rumus, simulasi, hasil, sumber)
- `style.css`: tampilan
- `js/engine.js`: mesin Monte Carlo 2D (random sampling + random walk) **dan parameter optik** (ubah di sini)
- `js/scene.js`: ilustrasi jam tangan + kulit berlapis dan animasi foton
- `js/charts.js`: grafik kecil
- `js/app.js`: kontrol dan alur program

## Kontrol
Bisa diubah: jumlah foton, jarak LED-photodiode (rho), volume darah (3 level, hanya mengubah mu_a dermis), seed (default 42, ada tombol acak).
Dikunci: mu_a, mu_s, g, tebal lapisan, panjang gelombang hijau, lebar LED/PD, lebar medium.

## Penting
- Nilai optik (mu_a, mu_s, g, tebal) adalah **nilai representatif orde besaran**, bukan kutipan tabel. Verifikasi ke Jacques (2013) dan Setchfield dkk. (2023), lalu ubah di `js/engine.js` (fungsi `makeLayers` dan `BLOOD`).
- Model 2D, tanpa pantulan Fresnel, tanpa bobot foton. Hanya tren kualitatif yang bermakna. Bukan data klinis, bukan sinyal PPG lengkap.
- Foton ke-i punya generator acak sendiri dari (seed, i), sehingga hasil bisa diulang persis dan lintasan contoh animasi identik dengan statistiknya.
