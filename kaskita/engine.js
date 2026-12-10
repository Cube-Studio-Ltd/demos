"use strict";
const Kas = (() => {
  const roles = [
    { id:"warteg", shop:"Warteg Sari", role:"Kasir warteg", npc:"Bu Sari", item:"porsi nasi", price:15000, unit:1, target:"180 juta", intro:"Jaga laci kas, cek nota makan, lalu tutup buku bareng Bu Sari." },
    { id:"kopi", shop:"Kedai Kopi Bara", role:"Supervisor kedai", npc:"Mas Bima", item:"gelas kopi", price:25000, unit:3, target:"900 juta", intro:"Cocokkan penjualan dua kanal dan setoran kedai bareng Mas Bima." },
    { id:"katering", shop:"Dapur Rantang", role:"Admin katering", npc:"Mbak Rani", item:"nasi boks", price:35000, unit:8, target:"3,6 miliar", intro:"Urus pesanan acara, pelunasan pelanggan, dan rekap dapur bareng Mbak Rani." }
  ];
  const rp = n => "Rp" + n.toLocaleString("id-ID");
  function missions(index, seed) {
    const r = roles[index];
    let value = seed >>> 0;
    const draw = max => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return Math.floor(value / 4294967296 * max);
    };
    const qty = (18 + draw(12)) * r.unit;
    const sales = qty * r.price;
    const cash = (8 + draw(6)) * r.unit * r.price;
    const digital = sales - cash;
    const start = (5 + draw(5)) * 10000 * r.unit;
    const capital = (2 + draw(4)) * 50000 * r.unit;
    const expense = (3 + draw(5)) * 5000 * r.unit;
    const cost = qty * (Math.floor(r.price / 2000) * 1000);
    const prev = (50 + draw(80)) * 100000 * r.unit;
    const details = [
      ["Nota makan di tempat","Pesanan bungkus"],["Penjualan di bar","Pesanan ambil sendiri"],["Pesanan rapat terkirim","Pesanan acara terkirim"]
    ][index];
    const make = (skill, prompt, rows, options, explanation) => {
      const correct = options[0];
      for (let i = options.length - 1; i > 0; i--) {
        const j = draw(i + 1);
        [options[i], options[j]] = [options[j], options[i]];
      }
      return {skill,prompt,rows,options,correct: options.indexOf(correct),explanation};
    };
    return [
      make("Pisahkan modal", "Aku menyetor uang pribadi ke usaha. Di buku usaha, uang ini kita catat sebagai apa?", [["Bukti transfer pemilik",rp(capital)],["Keterangan","Tambahan modal"]],["Modal pemilik","Pendapatan penjualan","Utang ke pemasok"],"Uang usaha bertambah karena pemilik menyetor uangnya. Catat sebagai modal. Omzet adalah uang dari penjualan."),
      make("Catat penjualan", "Semua pesanan ini sudah diserahkan. Berapa penjualan hari ini?", [[details[0],(qty-5)+" "+r.item],[details[1],"5 "+r.item],["Harga satuan",rp(r.price)]],[rp(sales),rp(sales-5*r.price),rp(sales+capital)],qty+" × "+rp(r.price)+" = "+rp(sales)+". Kedua pesanan sudah diterima pelanggan, jadi dua-duanya masuk catatan penjualan."),
      [
        () => make("Periksa kas", "Berapa uang tunai yang seharusnya ada di laci setelah biaya angkut dibayar?",[["Kas awal laci",rp(start)],["Penjualan tunai",rp(cash)],["Biaya angkut tunai",rp(expense)]],[rp(start+cash-expense),rp(start+cash),rp(cash-expense)],"Saldo awal + kas masuk − kas keluar = "+rp(start+cash-expense)+"."),
        () => make("Cocokkan QRIS", "Sebagian pelanggan membayar tunai. Berapa rupiah yang dibayar lewat pindai kode QR (QRIS) sebelum biaya layanan?",[["Total penjualan",rp(sales)],["Dibayar tunai",rp(cash)]],[rp(digital),rp(sales),rp(sales+cash)],"Penjualan dikurangi pembayaran tunai menyisakan "+rp(digital)+" melalui QRIS."),
        () => make("Tagih piutang", "Pesanan sudah terkirim dan uang muka sudah diperhitungkan. Berapa sisa tagihan pelanggan?",[["Nilai pesanan terkirim",rp(sales)],["Uang muka diterima",rp(cash)]],[rp(digital),rp(sales),rp(sales+cash)],"Sisanya masih harus dibayar pelanggan. Di buku, sisa tagihan ini disebut piutang: "+rp(digital)+".")
      ][index](),
      make("Hitung laba", "Setelah membayar bahan dan biaya kerja hari ini, berapa keuntungan kita sebelum pajak?",[["Penjualan",rp(sales)],["Bahan untuk pesanan terjual",rp(cost)],["Beban operasional",rp(expense)]],[rp(sales-cost-expense),rp(sales-cost),rp(sales-expense)],"Penjualan − biaya bahan terjual − beban operasional = "+rp(sales-cost-expense)+"."),
      make("Rekap omzet", "Kita mau menyiapkan catatan pajak. Kalau penjualan hari ini ditambahkan, berapa total penjualan bulan ini?",[["Rekap hingga kemarin",rp(prev)],["Penjualan hari ini",rp(sales)],["Setoran modal",rp(capital)]],[rp(prev+sales),rp(prev+sales+capital),rp(prev+sales-cost-expense)],"Omzet berarti seluruh penjualan sebelum biaya dikurangi. Tambahkan penjualan hari ini ke catatan sebelumnya. Setoran pemilik dicatat terpisah."),
      make("Arsipkan bukti", "Sebelum tutup buku, bukti mana yang mendukung angka penjualan hari ini?",[["Penjualan yang diperiksa",rp(sales)],["Usaha",r.shop]],[["Nota penjualan dan rincian pembayaran","Rekap pesanan dan transaksi kasir","Tagihan pesanan dan bukti serah terima"][index],"Nota belanja bahan dan ongkos kirim","Bukti setoran modal pemilik"],"Simpan bukti bersama tanggal dan jumlah penjualan. Kalau ditanya asal angkanya, kamu bisa menunjukkan transaksi yang cocok.")
    ];
  }
  function tally(questions, answers) {
    let score = 0, streak = 0, hits = 0;
    for (const [i, answer] of answers.entries()) {
      if (questions[i].correct === answer) {
        streak++; hits++; score += 100 + 25 * Math.min(streak - 1, 3);
      } else streak = 0;
    }
    return {score,streak,hits};
  }
  return {roles, missions, tally, rp};
})();
if (typeof module !== "undefined") module.exports = Kas;
