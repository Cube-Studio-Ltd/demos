"use strict";
const Bpr = (() => {
  const months=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const blocks=["Gaji pegawai","Deposito","Kredit bermasalah","Pemeriksaan internal"];
  const payroll="https://www.pajak.go.id/id/siaran-pers/perhitungan-pph-21-lebih-mudah-berikut-ketentuannya";
  const ter="https://pajak.go.id/id/peraturan/vlJWafGb43";
  const deposit="https://www.pajak.go.id/index.php/id/artikel/pajak-atas-obligasi-fixed-rate-dan-deposito-bank";
  const assets="https://ojk.go.id/id/regulasi/Pages/Kualitas-Aset-Bank-Perekonomian-Rakyat.aspx";
  function track(seed){
    const rp=Kas.rp;
    const salaries=Array.from({length:5},(_,i)=>6000000+((seed%4+i)%5)*20000);
    const overtime=100000+(seed%5)*10000,bonus=salaries[0];
    const principal=100000000+(seed%9)*1000000;
    const interest=principal*6/100/12, withheld=interest/5;
    const slip=salaries.map((v,i)=>["Ayu","Beni","Citra","Dian","Eka"][i]+" "+rp(v)).join(" · ");
    const total=salaries.reduce((a,b)=>a+b,0);
    const installments=1000000000,received=(25+seed%16)*1000000;
    const num=(title,brief,evidence,prompt,amount,why,url)=>({title,brief,evidence,prompt,amount,options:[rp(amount)],correct:0,why,url});
    const decision=(title,brief,evidence,prompt,options,correct,why,url)=>({title,brief,evidence,prompt,options,correct,why,url});
    const lessons=[
      num("Cek lima slip gaji","Ada lima slip gaji di meja saya. Bisa bantu jumlahkan pajak penghasilan pegawai (PPh 21) yang harus kita potong bulan ini?",
        slip+". Angka di slip adalah gaji sebelum potongan. Kelimanya lajang tanpa tanggungan (TK/0), tanpa fasilitas pajak. Untuk tiap slip di contoh Januari ini, gunakan tarif bulanan 0,75%.",
        "Berapa total pajak dari lima slip ini?",total*75/10000,"Karena kelima slip memakai tarif yang sama, jumlahkan gajinya dulu. "+rp(total)+" × 0,75% = "+rp(total*75/10000)+". Simpan perhitungannya bersama slip PAY-01.",ter),
      num("Lembur belum tercatat","Ayu baru memberikan bukti lemburnya. Slip gajinya sudah dibuat, jadi kita perlu mengecek potongan pajaknya lagi.",
        "PAY-02 · Gaji sebelum potongan "+rp(salaries[0])+" · lembur "+rp(overtime)+". Setelah uang lembur ditambahkan, tarif bulanan untuk slip ini tetap 0,75%.",
        "Berapa pajak Ayu setelah uang lemburnya ikut dihitung?",(salaries[0]+overtime)*75/10000,"Uang lembur juga diterima Ayu bulan ini. Jumlahkan gaji dan lembur, lalu kalikan dengan 0,75%.",ter),
      num("Gaji dan THR Ayu","Bulan ini Ayu menerima gaji dan tunjangan hari raya (THR). Bagian gaji minta satu angka sebelum menentukan tarif pajaknya.",
        "PAY-03 · Gaji "+rp(salaries[0])+" · THR "+rp(bonus)+" · tidak ada komponen lain.",
        "Berapa seluruh penghasilan Ayu sebelum dipotong?",salaries[0]+bonus,"Gaji dan THR sama-sama dibayar pada Maret. Jumlah keduanya disebut penghasilan bruto. Pakai jumlah itu untuk mencari tarif bulan Maret.",payroll),
      num("Berapa bunga bulan ini?","Seorang nasabah dalam negeri menyimpan uang dalam deposito rupiah biasa. Dia ingin tahu bunga satu bulan sebelum pajak.",
        "DEP-04 · Pokok "+rp(principal)+" · 6% per tahun · di kontrak latihan ini, bunga satu bulan = bunga setahun dibagi 12.",
        "Berapa bunga satu bulan sebelum dipotong pajak?",interest,"Kalikan uang yang disimpan dengan 6% untuk mendapat bunga setahun. Bagi 12 untuk mendapat bunga satu bulan.",deposit),
      num("Cek pajak bunga","Nasabah memperpanjang depositonya. Jumlah simpanan dan bunganya tetap. Sekarang cek pajak bunga bulan Mei.",
        "DEP-05 · Bunga bruto "+rp(interest)+" · tarif kasus 20%. Deposito biasa, pokok di atas Rp7,5 juta, tanpa fasilitas atau pengecualian.",
        "Berapa pajak yang dipotong dari bunga?",withheld,"Kalikan bunga sebelum potongan dengan 20%. Uang simpanan awal tetap utuh. Pajak bunganya "+rp(withheld)+".",deposit),
      num("Jawab keluhan nasabah","Nasabah menunjuk angka bunga di kontraknya. ‘Kenapa yang masuk ke rekening saya lebih sedikit?’",
        "DEP-06 · Pokok dan bunga sama. Bunga bruto "+rp(interest)+" · bukti potong "+rp(withheld)+" · tanpa biaya lain.",
        "Berapa bunga yang masuk ke rekening nasabah?",interest-withheld,"Kurangi bunga di kontrak dengan pajak pada bukti potong. Sisanya adalah bunga bersih (neto) yang diterima nasabah.",deposit),
      decision("Nasabah minta jadwal baru","Seorang peminjam sedang kesulitan membayar cicilan. Dia minta jadwal baru. Pimpinan bank ingin mendengar saranmu.",
        "KRD-07 · Pokok "+rp(installments)+" · baru ada surat permintaan. Belum ada catatan penghasilan dan kemampuan membayar.",
        "Sebelum tim bank memutuskan, apa yang perlu kamu minta?",["Langsung mengubah jadwal seluruh debitur","Perkiraan pendapatan, kemampuan membayar, dan rencana cicilan baru","Mengakui seluruh pokok sebagai biaya pajak"],1,"Jadwal baru hanya membantu kalau angsurannya sanggup dibayar. Mengubah syarat kredit seperti ini disebut restrukturisasi.",assets),
      decision("Periksa usulan hapus buku","Tim kredit ingin mengeluarkan pinjaman macet dari catatan aset bank. Proses ini disebut hapus buku. Apa berkasnya sudah cukup?",
        "KRD-08 · Kredit macet · cadangan yang dicatat di berkas 75% · riwayat penagihan belum terlampir.",
        "Catatan mana yang kamu sampaikan?",["Tunda keputusan. Periksa jumlah cadangan dan bukti penagihan","Setujui karena kualitasnya sudah macet","Tutup seluruh hak tagih saat ini"],0,"Masih ada dua hal yang perlu dicek: cadangan untuk menutup kerugian dan bukti upaya penagihan. Simpan keduanya sebelum usulan diputuskan.",assets),
      num("Berapa sisa pinjamannya?","Ada cicilan masuk. Bukti bank menyebut semuanya untuk membayar pinjaman awal. Bantu perbarui catatannya.",
        "KRD-09 · Pokok awal "+rp(installments)+" · pembayaran khusus pokok "+rp(received)+" · tanpa perubahan pokok lain.",
        "Berapa sisa pinjaman setelah cicilan ini?",installments-received,"Mulai dari jumlah pinjaman awal, lalu kurangi cicilan yang benar-benar sudah masuk.",assets),
      decision("Bolehkah masuk biaya pajak?","Tim keuangan ingin memakai nilai pinjaman macet tadi sebagai biaya saat menghitung pajak. Apa yang perlu dicek dulu?",
        "REV-10 · Ada catatan dari tim kredit dan bagian pembukuan. Belum ada yang memeriksa apakah syarat pajaknya terpenuhi.",
        "Langkah mana yang kamu pilih?",["Akui seluruh nilai sebagai biaya fiskal dari memo saja","Ubah angka pada mutasi bank","Simpan catatan bank, kumpulkan bukti, lalu minta tim pajak memeriksa syaratnya"],2,"Catatan bank menjelaskan apa yang terjadi pada pinjaman. Tim pajak masih perlu memeriksa bukti dan aturan sebelum memasukkannya sebagai biaya.", "https://pajak.go.id/id/peraturan/oj3AEKe3ga-207-pmk-010-2015"),
      num("Cek dua bukti potong","Rekan pemeriksa ingin mencocokkan pajak bulan Mei dan Juni. Nasabahnya sama dan bunganya juga sama.",
        "REV-11 · Mei dan Juni masing-masing berbunga bruto "+rp(interest)+" dengan pemotongan 20%. Lampirkan DEP-05 dan DEP-06.",
        "Berapa jumlah pajak bunga untuk dua bulan itu?",withheld*2,"Dua periode × "+rp(withheld)+" = "+rp(withheld*2)+". Telusuri keduanya sebelum serah terima.",deposit),
      decision("Serah terima akhir tahun","Ayu bekerja sampai Desember. Sebelum kamu menyerahkan laporan ke pimpinan, cek lagi pajak gajinya untuk satu tahun.",
        "AUD-12 · Ada total penghasilan setahun, batas penghasilan bebas pajak Ayu, pengurang yang berlaku, dan potongan Januari–November. Memo kredit dan bukti deposito sudah diarsipkan.",
        "Bagaimana kamu mengecek potongan terakhir Ayu?",["Kalikan gaji Desember dengan TER Januari saja","Hitung pajak setahun, lalu cocokkan dengan jumlah yang sudah dipotong","Abaikan pembayaran THR karena sudah lewat"],1,"Pada bulan terakhir, hitung pajak Ayu untuk setahun. Bandingkan hasilnya dengan potongan yang sudah dibayar agar jumlah akhirnya sesuai.",payroll)
    ];
    const alternatives={
      0:[total,salaries[0]*75/10000],
      1:[salaries[0]*75/10000,salaries[0]+overtime],
      2:[bonus,salaries[0]+bonus+overtime],
      3:[interest*12,interest-withheld],
      4:[interest,interest-withheld],
      5:[interest,withheld],
      8:[installments,received],
      10:[withheld,interest*2]
    };
    for(const [index,values] of Object.entries(alternatives))lessons[index].alternatives=values;
    return {id:"bpr",title:"BPR 12 Bulan",mentor:"Dina",intro:"Temani Dina bekerja di Bank Perekonomian Rakyat (BPR) fiktif. Dari Januari sampai Desember, kamu akan mengecek gaji, menjawab pertanyaan nasabah, dan menyiapkan laporan untuk pimpinan.",url:payroll,lessons};
  }
  return {months,blocks,track};
})();
