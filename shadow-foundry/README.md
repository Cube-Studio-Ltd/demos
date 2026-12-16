# Shadow Foundry — The Lantern Coast

Petualangan browser gratis untuk satu atau dua pemain. Burung kertas memungut sembilan cahaya untuk menghidupkan kembali mercusuar. Tidak perlu akun atau pembelian.

## Memainkan satu putaran

Di **Rift Arcade**, tiap gestur punya jurus dan animasi sendiri. Buka **Hand-sign dojo** untuk melihat pratinjau, aturan jurus, dan lima resep kombo. Tombol **Equip Q** dan **Equip R** memasang dua jurus untuk dicoba dengan keyboard atau tombol layar. Coba **Moonblade Dojo**: tunggu spirit muncul, lakukan **Punch up → Punch down** dalam tiga detik untuk **Skyfall**. Pada **Echo Shrine**, kamera menampilkan rangkaian gestur yang harus dijawab sesuai urutan.

**Hand-sign dojo** di Rift Arcade mengenali 26 gestur dari kamera. Pilih gestur untuk melihat cara membuatnya serta mantra yang dipicu. Latihan memakai pengenal yang sama dengan arena; keberhasilan ditandai per sesi. Delapan gerakan cepat memakai arah di video cermin: kepalan untuk punch dan telapak terbuka untuk swipe. Di Moonblade Dojo sapuan bisa mengenai beberapa target di lintasannya. Pose diam hanya aktif satu kali selama ditahan. Jalankan `node --test shadow-foundry/tests/signs.test.mjs` dari root repo untuk menguji contoh 21 titik tangan bagi semua gestur.

**Rift Arcade** (`rift.html`) berisi empat trial solo gratis. Di **Moonblade Dojo**, tebas spirit dengan sapuan kursor. Di **Mirror Sovereign**, pantulkan proyektil untuk membuka topeng. **Echo Shrine** meminta pemain mengulang melodi mantra, sedangkan **Starfall Weaver** meminta mereka menyambungkan bintang sesuai urutan. Space menebas, W memanggil Ward, dan E mengeluarkan Nova. Panah memilih target. **Speak spells** memakai pengenalan suara bahasa Inggris dari browser jika tersedia. Semua trial juga mendukung tombol layar. Room co-op tetap tersedia di **Play together** pada halaman utama.

**Flight school** mengajarkan terbang, mengirim pulse, menahan cubitan dan melepas phoenix dengan burung pemandu. Latihan muncul saat pertama kali memilih solo, bisa dilewati, dan bisa diulang dari judul atau dari lobi lewat **Practice the duet**. Setelah **Use hand** aktif, pojok layar menampilkan kamera lokal, 21 titik tiap tangan, dan status cubitan.

1. Buka `/shadow-foundry/` dari galeri di browser yang mendukung WebGPU. Pilih **Fly solo** atau **Play together**.
2. Di Paper Marsh, arahkan burung dengan mouse, sentuhan, atau tombol panah. Dekati lingkaran dan tekan Space atau klik untuk mengirim denyut cahaya. Berdiam sebentar di dalam lingkaran juga memungut cahaya.
3. Di Bellwater Reach cahaya mulai bergerak. Di Lantern Spire gerakannya makin cepat. Denyut tepat di pusat lingkaran memperoleh _perfect pulse_.
4. Dalam co-op, cahaya pertama, kelima, dan kesembilan memanggil phoenix. Kedua pemain mencubit dan menahan sampai cincin penuh, lalu merentangkan tangan untuk melepasnya. Energi berkurang jika salah satu melepas terlalu awal. Di satu kamera, letakkan satu tangan di tiap sisi layar. Pada keyboard bersama, tahan F dan Enter, kemudian lepaskan keduanya. Di perangkat terpisah masing-masing pemain juga bisa menahan Space atau menahan layar. Cahaya lain tetap bisa dikumpulkan dengan terbang mendekat.
5. Mercusuar menyala setelah sembilan cahaya kembali. **Save a flight film** merender perjalanan terakhir dan penutupnya menjadi klip lokal dengan audio. Durasi bergantung pada panjang sesi, dengan riwayat maksimal sekitar sepuluh detik waktu simulasi.

**Use hand** meminta izin kamera. Gerakkan telapak untuk terbang, lalu pertemukan ibu jari dan telunjuk untuk mengirim denyut. **Record bird call** merekam sekitar satu detik audio untuk suara burung. Gambar kamera dan rekaman mentah tetap di perangkat. Klip yang disimpan dapat berisi suara burung pilihan pemain.

## Menjalankan dan merilis

Dari root repo, jalankan `python -m http.server 8000 --bind 127.0.0.1`, lalu kunjungi `http://localhost:8000/shadow-foundry/`. Untuk hosting gunakan HTTPS. Semua berkas game dapat dilayani oleh GitHub Pages. Mesin game tidak memerlukan kompilasi. Model pelacak tangan baru dimuat setelah pemain memilih kamera.

Room online memakai PeerJS Cloud untuk mempertemukan pemain. Setelah tersambung, WebRTC membawa input dan keadaan permainan. Host menghitung tujuan, koleksi, waktu dan skor, lalu mengirim snapshot sekitar 16 kali per detik. Pilihan **Direct connection** menyediakan pertukaran undangan dan balasan secara manual jika layanan room bermasalah. Jaringan yang membatasi koneksi peer dapat tetap menggagalkan koneksi langsung. Jika host keluar, sesi selesai. Satu room menampung dua pemain.

## Struktur

- `game.js` mengelola putaran dari layar judul hingga ekspor film, input, skor, sinkronisasi dan audio burung.
- `stage.js` menyiapkan WebGPU, bunyi sintetis dan pelacakan tangan.
- `coast.wgsl` menggambar pesisir, burung kertas, air, aurora, partikel dan mercusuar setiap frame. Adegan memakai ilustrasi berlapis dengan shader prosedural.
- `link.js` menangani room, WebRTC dan pemutusan koneksi.
- `lib/` berisi PeerJS 1.5.5 (MIT), MediaPipe Tasks Vision 0.10.21 (Apache 2.0), dan [model Hand Landmarker dari MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker). Bunyi lonceng dihasilkan lewat Web Audio.

## Pengembangan berikutnya

- **Koreografi tangan.** Tambahkan bentuk hewan kedua dengan siluet dan cara terbang berbeda. Uji apakah pemain bisa menemukan gerakannya dari contoh animasi.
- **Bab co-op khusus.** Tambahkan gerbang yang terbuka ketika satu pemain menahan cahaya dan pemain lain terbang melewatinya. Pertahankan jalur solo untuk tiap bab.
- **Studio film.** Tambahkan pilihan latar, judul film dan durasi. Pertahankan pemrosesan serta unduhan lokal.
- **Uji lapangan.** Bandingkan perangkat GPU terintegrasi, webcam di ruang redup, jaringan rumah dan jaringan sekolah. Catat keberhasilan masuk room, waktu menuju cahaya pertama dan keberhasilan mengunduh film.
