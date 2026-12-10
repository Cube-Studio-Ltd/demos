"use strict";
const Practice = (() => {
  const profiles = [
    ["Warteg Sari","Bu Sari","Kuliner · Warteg","180 juta","porsi nasi","belanja gas terpakai","Setoran modal","setoran uang pribadi pemilik","nota nasi bungkus",15000],
    ["Kedai Kopi Bara","Mas Bima","Kuliner · Kedai kopi","900 juta","gelas kopi","ongkos kirim","Setoran modal","tambahan modal pemilik","struk penjualan QRIS yang sudah cair penuh",25000],
    ["Dapur Rantang","Mbak Rani","Kuliner · Katering","3,6 miliar","nasi boks","ongkos antar acara","Pelunasan piutang","pelunasan tagihan acara bulan lalu","nota pesanan rapat yang sudah diserahkan dan dibayar",35000],
    ["Toko Serba Ada","Pak Dedi","Ritel · Toko kelontong","540 juta","pak sembako","biaya pengiriman barang terjual","Setoran modal","setoran modal pemilik","nota penjualan paket sembako",45000],
    ["Bengkel Roda Dua","Bu Tika","Jasa · Bengkel","420 juta","servis ringan","upah mekanik harian","Pelunasan piutang","pelunasan servis pelanggan bulan lalu","kuitansi servis tunai yang sudah selesai",60000],
    ["Koperasi Melati","Bu Maya","Koperasi · Toko anggota","720 juta","pak kebutuhan anggota","biaya angkut","Simpanan sukarela","titipan simpanan sukarela anggota yang dapat ditarik","nota penjualan toko anggota",30000]
  ];
  const categories=["Penjualan","Beban operasional","Setoran modal","Pelunasan piutang","Simpanan sukarela"];
  function episode(id,seed) {
    const [shop,npc,sector,target,item,cost,other,reason,late,price]=profiles[id];
    let state=seed;
    function draw(n) { state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n); }
    const qty=12+draw(22),open=(10+draw(30))*10000,previous=(75+draw(90))*100000;
    const rows=[
      {doc:"N-01",text:qty+" "+item+" × "+Kas.rp(price)+", diserahkan dan dibayar penuh.",cat:"Penjualan",amount:qty*price,dir:"Masuk"},
      {doc:"K-02",text:"Dibayar dari kas usaha untuk "+cost+".",cat:"Beban operasional",amount:(3+draw(9))*5000,dir:"Keluar"},
      {doc:"B-03",text:"Dana diterima dari "+reason+".",cat:other,amount:(4+draw(9))*25000,dir:"Masuk"},
      {doc:"N-04",text:"Bukti susulan: "+late+". Pembayaran sudah masuk hari ini.",cat:"Penjualan",amount:(1+draw(7))*price,dir:"Masuk"}
    ];
    const cash=open+rows.reduce((n,r)=>n+(r.dir==="Masuk"?r.amount:-r.amount),0);
    const sales=rows.filter(r=>r.cat==="Penjualan").reduce((n,r)=>n+r.amount,0);
    return {shop,npc,sector,target,open,previous,rows,cash,sales,month:previous+sales};
  }
  const skills=["Catat penjualan","Catat uang keluar","Kenali asal uang","Temukan bukti susulan","Cocokkan sisa uang","Jumlahkan penjualan bulan ini"];
  function score(first) {
    let streak=0,best=0,points=0;
    for(const ok of first) {streak=ok?streak+1:0;best=Math.max(best,streak);if(ok)points+=100+25*Math.min(streak-1,3);}
    return {streak,best,points,hits:first.filter(Boolean).length};
  }
  return {profiles,categories,episode,skills,score};
})();
