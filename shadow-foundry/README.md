# Shadow Foundry

Buka `/shadow-foundry/` di Chrome atau Edge dengan WebGPU. Dari root repo, jalankan `python -m http.server 8747 --bind 127.0.0.1` lalu buka `http://127.0.0.1:8747/shadow-foundry/`. Hosting publik perlu HTTPS. Jalankan tes dengan `node --test shadow-foundry/tests/*.test.mjs`.

**Play solo** dan **Team up** menjalankan empat ronde yang sama. Host membuat room dan mengirim kode atau tautan. PeerJS Cloud mempertemukan dua browser. WebRTC membawa input dan status permainan. Host menjalankan simulasi. Kemampuan koneksi langsung bergantung pada jaringan pemain.

- Tahan klik kiri atau cubit untuk mengangkat musuh, misil atau bagian bangunan. Geser lalu lepas untuk melempar. Kepalkan tangan atau tekan X untuk menghancurkan. Z bergantian ambil dan lempar.
- WASD bergerak, drag kanan atau J/L berbelok. F atau jempol ke atas untuk terbang. Telapak terbuka mengendalikan penerbangan. T/C untuk ketinggian. E atau swipe untuk dash.
- G membuka buku mantra. Space memakai pilihan aktif. Q lalu R memicu Skyfall. Lempar benda ke musuh berperisai atau gunakan kombo. Keluar dari cincin merah sebelum lonceng berbunyi.
- Kalahkan tiga gelombang dan pilih satu mutasi setiap jeda. Kalahkan Bell Keeper untuk membuka jelajah bebas sampai sesi berakhir. Rekor terbaik disimpan di browser.
- Kamera dan mikrofon diminta saat halaman siap. Kontrol mouse dan sentuh dapat dipakai jika izin ditolak. Dukungan perintah suara bahasa Inggris mengikuti browser.

Versi lama tersedia di `coast.html` dan `rift.html`. Tautan `hollow.html` mengarah ke permainan utama.
