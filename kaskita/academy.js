"use strict";

// Kasus fiktif untuk latihan. source dan url pada suatu misi merinci rujukan kelas.
const Academy = {
  tracks: [
    {
      id: "pajak",
      title: "Meja pajak UMKM",
      mentor: "Dina, pendamping simulasi",
      intro: "Bantu pemilik usaha menyusun berkas bulanan. Periksa angka omzet, pilih dokumen pendukung, dan catat hal yang perlu ditanyakan kepada pendamping pajak.",
      source: "DJP · Pajak pusat dan daerah",
      url: "https://pajak.go.id/id/berita/kpp-klaten-sosialisasikan-beda-pajak-pusat-dan-daerah",
      lessons: [
        {
          title: "Tutup rekap omzet",
          brief: "Pemilik kedai membawa ringkasan penjualan bulan Mei. Uang dari keluarga juga masuk ke rekening usaha.",
          evidence: "Penjualan tunai Rp4.200.000 · penjualan QRIS Rp1.800.000 · tambahan modal Rp900.000. Penjualan tunai dan QRIS berasal dari transaksi yang berbeda.",
          prompt: "Berapa omzet penjualan yang diteruskan ke rekap Mei?",
          options: ["Rp6.900.000", "Rp6.000.000", "Rp4.200.000"],
          correct: 1,
          why: "Dua kanal penjualan menghasilkan Rp6.000.000. Bukti tambahan modal disimpan terpisah agar dapat ditelusuri saat saldo bank diperiksa.",
          source: "DJP · Pencatatan peredaran bruto harian",
          url: "https://pajak.go.id/panduan-layanan-pajak/konten/pelaporan/2025/orang-pribadi/pencatatan-sederhana/pelaporan-pencatatan-sederhana"
        },
        {
          title: "Telusuri bukti potong PPh",
          brief: "Seorang ilustrator baru dibayar. Kok uang yang masuk lebih sedikit dari tagihannya?",
          evidence: "Ada tagihan dan catatan transfer. Pelanggan bilang sebagian uangnya dipotong untuk pajak penghasilan (PPh), tapi buktinya belum dikirim.",
          prompt: "Apa yang kamu minta agar selisihnya dapat diperiksa?",
          options: ["Nota bahan baku pelanggan", "Rekap kas kecil pelanggan", "Bukti potong yang merujuk pada pembayaran jasa itu"],
          correct: 2,
          why: "Bukti potong menunjukkan pajak yang diambil dari pembayaran. Cek nama, bulan, dan jumlahnya. Dari situ kamu bisa menjelaskan kenapa transfernya lebih kecil.",
          source: "DJP · Bukti pemungutan dan pemotongan pajak",
          url: "https://www.pajak.go.id/id/wajib-pajak/instansi/pelaporan/bukti-potong-pajak"
        },
        {
          title: "Cari pasangan faktur pajak",
          brief: "Pemasok mengirim bukti pungutan pajak pertambahan nilai (PPN). Bukti ini disebut faktur pajak. Pembelian kita yang mana, ya?",
          evidence: "Pesanan A-17 diterima tanggal 12. Ada dua tagihan dari pemasok yang sama pada bulan itu.",
          prompt: "Apa yang kamu cocokkan dengan tagihan?",
          options: ["Nama pembeli dan penjual, barang, harga, serta nomor pesanan", "Nama pemasok dan bulan saja", "Saldo kas toko pada tanggal 12"],
          correct: 0,
          why: "Telusuri faktur sampai barang dan tagihannya. Apabila rincian berbeda, simpan catatan selisih dan minta konfirmasi sebelum melanjutkan pemeriksaan.",
          source: "DJP · Faktur Pajak",
          url: "https://pajak.go.id/id/peraturan/4O1aGQRlPG-per-03-pj-2022"
        },
        {
          title: "Apakah mesin ini barang mewah?",
          brief: "Pembeli mau membawa mesin dari luar negeri. Dia bertanya apakah ada pajak penjualan atas barang mewah (PPnBM). Katalog hanya menulis edisi premium.",
          evidence: "Tersedia penawaran harga. Model, spesifikasi, klasifikasi barang, dan dokumen transaksi belum lengkap.",
          prompt: "Apa yang perlu kamu cari tahu dulu?",
          options: ["Menganggap label premium cukup untuk menghitung PPnBM", "Meminta spesifikasi dan jenis transaksi untuk memeriksa penggolongan barang", "Menyamakan nilai PPnBM dengan biaya kirim"],
          correct: 1,
          why: "Kata ‘premium’ di iklan belum memberi tahu jenis pajaknya. Dengan rincian mesin dan cara membelinya, pendamping bisa memeriksa aturan yang sesuai.",
          source: "DJP · Dasar pengenaan pajak dan penggolongan barang mewah",
          url: "https://www.pajak.go.id/id/artikel/mengapa-harus-menggunakan-dasar-pengenaan-pajak-nilai-lain"
        },
        {
          title: "Temukan dokumen untuk bea meterai",
          brief: "Percetakan menerima pesanan acara. Pemilik ingin menyiapkan dokumen untuk pemeriksaan bea meterai.",
          evidence: "Map pesanan berisi perjanjian jasa yang ditandatangani, sketsa sampul, dan foto contoh kertas.",
          prompt: "Berkas mana yang pertama kali kamu periksa?",
          options: ["Foto contoh kertas", "Sketsa sampul", "Perjanjian jasa yang ditandatangani beserta rangkapnya"],
          correct: 2,
          why: "Mulai dari perjanjian jasa. Dokumen itulah yang mencatat kesepakatan pelanggan dan percetakan. Bawa beserta rangkapnya saat membahas bea meterai.",
          source: "DJP · Ketentuan pelaksanaan bea meterai",
          url: "https://www.pajak.go.id/id/peraturan/ketentuan-pelaksanaan-bea-meterai"
        },
        {
          title: "Petakan pajak daerah",
          brief: "Kedai membuka cabang di kota berbeda. Pemilik ingin memakai pengaturan kasir cabang lama untuk transaksi makanan.",
          evidence: "Alamat baru, cara penyajian makanan, dan proyeksi penjualan tersedia. Aturan daerah setempat belum diperiksa.",
          prompt: "Untuk memeriksa pajak daerah atas penjualan makanan dan minuman (PBJT), apa yang perlu kamu cek?",
          options: ["Lokasi, cara penjualan, nilai penjualan, dan peraturan daerah setempat", "Harga menu termahal di kedua cabang", "Warna logo dan desain struk"],
          correct: 0,
          why: "Cabang baru bisa punya aturan daerah yang berbeda. Cek alamat, cara menjual makanan, omzet, dan aturan di lokasi cabang itu.",
          source: "Penjelasan UU 1/2022 · Contoh transaksi makanan dan minuman",
          url: "https://peraturan.go.id/files/uu1-2022pjl.pdf#page=17"
        },
        {
          title: "Pisahkan PBB-P2 dan BPHTB",
          brief: "Pemilik toko mau membeli ruko. Satu surat membahas pajak tanah dan bangunannya (PBB-P2). Berkas lain membahas bea saat memperoleh hak atas ruko (BPHTB).",
          evidence: "Dua urusan perlu ditelusuri. Yang pertama terkait objek bumi dan bangunan, yang kedua terkait perolehan hak.",
          prompt: "Bagaimana mengelompokkan kedua berkas untuk konsultasi?",
          options: ["Satukan sebagai beban PPh karyawan", "Buat map PBB-P2 untuk objek dan map BPHTB untuk perolehan hak", "Catat keduanya sebagai bukti penjualan toko"],
          correct: 1,
          why: "Dua map menjawab dua pertanyaan: ‘Tanah dan bangunan mana yang dikenai pajak?’ dan ‘Kapan hak atas ruko diperoleh?’ Pendamping bisa memeriksa masing-masing urusan.",
          source: "JDIH Kemenkeu · PBB-P2 dan BPHTB",
          url: "https://jdih.kemenkeu.go.id/dok/pmk-58-tahun-2024/summary"
        },
        {
          title: "Serahkan berkas bulanan",
          brief: "Rekap penjualan sudah selesai. Ada satu bukti potong yang masih ditunggu dan satu transaksi yang perlu dicocokkan.",
          evidence: "Map Mei berisi rekap per hari, arsip transaksi bernomor, dan daftar dua hal yang belum selesai.",
          prompt: "Supaya pendamping bisa mulai membantu, apa yang kamu kirim?",
          options: ["Kirim total saldo rekening dan anggap semua sudah final", "Tunda seluruh rekap sampai semua pertanyaan selesai", "Kirim rekap bulan ini, nomor bukti, selisih, dan nama orang yang akan melengkapinya"],
          correct: 2,
          why: "Pendamping bisa menelusuri angka dan mengetahui pertanyaan mana yang harus diselesaikan lebih dulu. Kamu dapat memakai daftar ini sebagai agenda konsultasi bulanan."
        }
      ]
    },
    {
      id: "koperasi",
      title: "Buku anggota koperasi",
      mentor: "Bu Nuri, pengurus koperasi",
      intro: "Bantu koperasi konsumen memisahkan setoran anggota dari penjualan, mencocokkan buku anggota, dan menyiapkan bahan rapat.",
      source: "UU 25/1992 · Tugas pengurus dan modal koperasi",
      url: "https://www.peraturan.go.id/files/UU%2BNO%2B25%2BTH%2B1992.pdf",
      lessons: [
        {
          title: "Pisahkan setoran anggota",
          brief: "Sore ini satu anggota menyetor simpanan wajib dan membeli barang di toko koperasi.",
          evidence: "Bukti anggota A-14 Rp100.000 untuk simpanan wajib. Struk T-27 Rp60.000 untuk belanja, keduanya dibayar tunai.",
          prompt: "Bagaimana mencatat penerimaan Rp160.000 ini?",
          options: ["Masukkan semuanya ke penjualan toko", "Catat Rp100.000 pada simpanan anggota dan Rp60.000 pada penjualan", "Tambahkan seluruhnya ke simpanan anggota A-14"],
          correct: 1, why: "Kas bertambah Rp160.000 dari dua kegiatan berbeda. Buku anggota dan rekap penjualan masing-masing perlu memiliki rujukan ke buktinya."
        },
        {
          title: "Cari setoran yang tercecer",
          brief: "Bantu Bu Nuri mengecek setoran hari ini. Setiap anggota punya catatan simpanan sendiri.",
          evidence: "Bukti A-14 Rp100.000, A-22 Rp50.000, A-31 Rp100.000. Di buku anggota baru ada A-14 dan A-31.",
          prompt: "Setoran siapa yang belum tercatat?",
          options: ["A-14 Rp50.000", "A-31 Rp150.000", "A-22 Rp50.000"],
          correct: 2, why: "Total bukti Rp250.000 sedangkan buku anggota baru Rp200.000. Periksa bukti A-22 sebelum menulis setoran yang tertinggal."
        },
        {
          title: "Periksa sisa barang",
          brief: "Petugas gudang membawa catatan pengeluaran barang setelah toko tutup.",
          evidence: "Stok awal 30 bungkus, pembelian 12, penjualan 16. Di rak ada 25 bungkus.",
          prompt: "Apa yang kamu sampaikan ke Bu Nuri?",
          options: ["Menurut catatan ada 26, di rak ada 25. Cari tahu selisih satu bungkus.", "Stok buku 25 karena hasil hitung fisik selalu menggantikan catatan.", "Stok buku 42 karena penjualan telah masuk kas."],
          correct: 0, why: "30 + 12 − 16 menghasilkan 26 bungkus. Telusuri kemungkinan bukti yang terlambat, barang rusak, atau salah hitung sebelum membuat penyesuaian."
        },
        {
          title: "Susun bahan rapat",
          brief: "Ketua meminta ringkasan yang bisa ditelusuri saat anggota menanyakan perubahan saldo.",
          evidence: "Buku kas, rekap per anggota, rekap toko dan daftar selisih sudah tersedia.",
          prompt: "Kalau anggota bertanya ke mana uangnya, apa yang kamu tunjukkan?",
          options: ["Jumlah kas akhir saja", "Catatan per anggota dan toko, nomor bukti, serta selisih yang perlu dicek", "Seluruh kuitansi tanpa tanggal dan ringkasan"],
          correct: 1, why: "Ringkasan tersebut menunjukkan asal setiap angka dan hal yang masih terbuka. Siapkan sebagai bahan pendukung laporan pengurus kepada anggota."
        }
      ]
    },
    {
      id: "komisaris",
      title: "Ruang komisaris",
      mentor: "Pak Surya, fasilitator simulasi",
      intro: "Contoh kelas untuk Pusat Pengembangan Komisaris Profesional. Dampingi rapat pengawasan PT fiktif, periksa piutang, dan susun tindak lanjut untuk direksi.",
      source: "UU 40/2007 · Pasal 108 dan 116",
      url: "https://jdih.kemenkeu.go.id/api/download/fulltext/2007/40TAHUN2007UU.htm",
      lessons: [
        {
          title: "Baca sinyal awal",
          brief: "Penjualan naik, tetapi makin banyak tagihan pelanggan yang belum dibayar sampai batas waktunya. Pak Surya ingin tahu penyebabnya.",
          evidence: "Penjualan naik dari Rp80 juta ke Rp88 juta. Piutang lewat jatuh tempo naik dari Rp8 juta ke Rp20 juta.",
          prompt: "Apa yang kamu tanyakan dulu kepada direksi?",
          options: ["Pelanggan dan umur tagihan mana yang menjelaskan kenaikan Rp12 juta?", "Apa warna baru kemasan produk?", "Bisakah semua pelanggan ditandai lunas sekarang?"],
          correct: 0, why: "Daftar umur piutang menunjukkan siapa yang masih berutang dan sudah berapa lama. Dari situ, direksi bisa menjelaskan tagihan mana yang akan ditangani dulu."
        },
        {
          title: "Benarkah pelanggan sudah membayar?",
          brief: "Dalam rapat, direksi mengatakan satu pelanggan besar telah melunasi sebagian tagihan setelah akhir bulan.",
          evidence: "Ada pesan dari staf penjualan. Belum ada catatan uang masuk atau nomor tagihan yang dilunasi.",
          prompt: "Bukti apa yang membuatmu yakin tagihan ini sudah dibayar?",
          options: ["Jumlah pengikut pelanggan di media sosial", "Rencana promosi untuk bulan berikutnya", "Catatan uang masuk di bank dan nomor tagihan yang dibayar"],
          correct: 2, why: "Periksa tanggal transfer dan nomor tagihannya. Kalau uang baru masuk bulan berikutnya, tagihan memang masih terbuka saat bulan lalu ditutup."
        },
        {
          title: "Rumuskan nasihat",
          brief: "Direksi meminta masukan tentang pelanggan yang berulang kali melewati jatuh tempo. Rapat ini menjalankan fungsi pengawasan biasa.",
          evidence: "Tiga tagihan lama belum memiliki jadwal penagihan. Belum ada evaluasi batas kredit pelanggan.",
          prompt: "Nasihat mana yang sesuai untuk disampaikan kepada direksi?",
          options: ["Komisaris mengambil alih penagihan harian seluruh pelanggan", "Minta direksi mengevaluasi batas kredit dan menyampaikan rencana penagihan", "Tutup pembahasan karena penjualan bulan ini naik"],
          correct: 1, why: "Komisaris bisa meminta rencana dan memberi saran. Direksi yang mengatur penagihan dan membawa hasilnya ke rapat berikutnya."
        },
        {
          title: "Catat tindak lanjut rapat",
          brief: "Direksi bersedia mengirim pembaruan dua minggu lagi. Sekretaris ingin mencatat siapa yang mengerjakan apa sebelum rapat berikutnya.",
          evidence: "Temuan Rp12 juta, permintaan daftar umur piutang, dan jadwal evaluasi telah disepakati.",
          prompt: "Apa yang perlu ditulis di catatan rapat (risalah)?",
          options: ["Temuan, bukti yang diminta, rekomendasi, penanggung jawab, dan tanggal evaluasi", "Keterangan singkat bahwa semua peserta hadir", "Perkiraan bahwa seluruh piutang pasti tertagih"],
          correct: 0, why: "Saat rapat berikutnya, buka lagi catatan ini: apa temuannya, siapa yang bertugas, dan apakah buktinya sudah ada?"
        }
      ]
    }
  ]
};
