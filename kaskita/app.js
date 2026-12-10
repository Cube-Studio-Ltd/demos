"use strict";
const {roles, missions, tally} = Kas;
const screen = document.querySelector("#screen");
const note = document.querySelector("#storage-note");
function storageIssue(message) { note.hidden = false; note.textContent = message; }
function read(key) {
  try { return JSON.parse(localStorage.getItem("kaskita.v1."+key)); }
  catch { storageIssue("Penyimpanan lokal tidak terbaca. Kamu tetap bisa bermain."); return null; }
}
function write(key, value) {
  try { localStorage.setItem("kaskita.v1."+key, JSON.stringify(value)); }
  catch { storageIssue("Browser tidak bisa menyimpan perubahan. Progres tersedia selama halaman ini terbuka."); }
}
const validName = name => typeof name === "string" && /^[\p{L}\p{M}\p{N} _.-]{1,24}$/u.test(name) && !!name.trim();
function validRun(r) {
  return r && validName(r.name) && Number.isInteger(r.role) && roles[r.role] &&
    Number.isSafeInteger(r.seed) && r.seed >= 0 && r.seed <= 4294967295 &&
    Array.isArray(r.answers) && r.answers.length <= 6 && r.answers.every(x => Number.isInteger(x) && x >= 0 && x <= 2) &&
    typeof r.feedback === "boolean" && (!r.feedback || r.answers.length > 0);
}
let run = read("shift");
if (!validRun(run)) run = null;
let username = read("name");
if (!validName(username)) username = "";
let role = run?.role ?? 0;
let memoryRecords = [];
function records() {
  const raw = read("records");
  const disk = Array.isArray(raw) ? raw.slice(0,10).filter(r => validRun(r) && r.answers.length === 6) : [];
  const all = [...disk,...memoryRecords];
  const unique = new Map(all.map(r => [[r.seed,r.name,r.role].join("|"),r]));
  return [...unique.values()].sort((a,b) => points(b)-points(a)).slice(0,10);
}
const points = r => tally(missions(r.role,r.seed),r.answers).score;
function el(tag, cls, content) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (content !== undefined) n.textContent = content;
  return n;
}
function btn(label, cls, action) {
  const b = el("button",cls,label); b.type = "button"; b.addEventListener("click",action); return b;
}
function art(idx) {
  const img = el("img","scene"); img.src = "art/"+roles[idx].id+".png"; img.alt = ""; return img;
}
function reset() { screen.replaceChildren(); screen.focus({preventScroll:true}); }
function focusTop() { window.scrollTo(0,0); }
function lobby() {
  reset();
  const hero = el("section","hero");
  const visual = el("div","visual");
  const intro = el("div","intro");
  const title = el("h1",null,"Shift "); title.append(el("em",null,"pertama."));
  intro.append(el("span","eyebrow","ARCADE PEMBUKUAN UMKM"), title, el("p",null,"Pilih peranmu, temui pemilik usaha, lalu bantu cek catatannya lewat enam misi singkat."));
  hero.append(visual,intro);
  const form = el("form","setup");
  const left = el("div","identity");
  const label = el("label","section-title","Nama panggilan"); label.htmlFor = "nickname";
  const input = el("input"); input.id="nickname"; input.value=username; input.maxLength=24; input.required=true; input.placeholder="Kamu mau dipanggil siapa?"; input.autocomplete="nickname";
  const helper = el("p","hint","Nama ini dipakai oleh partner usaha selama shift.");
  function validate() { input.setCustomValidity(validName(input.value.trim()) ? "" : "Isi 1–24 karakter menggunakan huruf, angka, spasi, titik, garis, atau garis bawah."); }
  input.addEventListener("input",validate);
  left.append(label,input,helper);
  const field = el("fieldset");
  field.append(el("legend","section-title","Pilih peranmu"));
  const group = el("div","cards");
  function updateScene() {
    visual.replaceChildren(Novel.preview(role,roles[role].shop));
  }
  roles.forEach((r,i) => {
    const card = el("label","role");
    const radio=el("input"); radio.type="radio";radio.name="role";radio.value=i;radio.checked=i===role;
    radio.addEventListener("change",()=>{role=i;updateScene();});
    const words=el("span","role-copy");
    words.append(el("strong",null,r.role),el("small",null,"Rp"+r.target+" / tahun"));
    card.append(radio,words);group.append(card);
  });
  field.append(group,el("p","hint","Omzet tahunan adalah profil usaha fiktif dalam simulasi."));
  const go=el("button","primary","Mulai shift"); go.type="submit";
  form.addEventListener("submit", e => {
    e.preventDefault();validate();if (!input.reportValidity()) return;
    username=input.value.trim();write("name",username);
    run={name:username,role,seed:crypto.getRandomValues(new Uint32Array(1))[0],answers:[],feedback:false};
    write("shift",run); play(); focusTop();
  });
  form.append(left,field,go);screen.append(hero,form);updateScene();
}
function confetti(parent) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const burst=el("div","confetti");
  burst.setAttribute("aria-hidden","true");
  parent.append(burst);
  for (let i=0;i<36;i++) {
    const bit=el("i"); burst.append(bit);
    const x=(Math.random()-.5)*Math.min(innerWidth*.8,580);
    const peak=40+Math.random()*100;
    bit.animate([
      {transform:"translate(0,0) scale(.6)",opacity:1},
      {transform:`translate(${x*.6}px,-${peak}px) rotate(130deg)`,opacity:1,offset:.45},
      {transform:`translate(${x}px,${45+peak}px) rotate(330deg)`,opacity:0}
    ],{duration:850+Math.random()*350,fill:"both",easing:"ease-out"});
  }
  setTimeout(()=>burst.remove(),1250);
}
function play(celebrate=false) {
  reset();
  const r=roles[run.role], qs=missions(run.role,run.seed);
  if (run.answers.length===qs.length && !run.feedback) { result(); return; }
  const i=run.answers.length-(run.feedback?1:0), q=qs[i], stats=tally(qs,run.answers);
  const wrap=el("section","vn-game");
  const ok=run.feedback && run.answers[i]===q.correct;
  const opening=["Sebentar sebelum kita buka, ","Pesanan terakhir baru selesai, ","Ayo periksa catatan di meja kasir, ","Sebelum lampunya dimatikan, ","Tinggal rekap bulan ini, ","Sebentar lagi kita bisa pulang, "];
  const reply=ok?["Pas sekali","Nah, itu dia","Aku juga dapat angka itu","Beres","Sepakat","Lengkap sudah"][i]:"Tunggu sebentar";
  const line=run.feedback?reply+", "+run.name+". "+q.explanation:opening[i]+run.name+". "+q.prompt;
  const aside=["Coba lihat siapa yang menyetor uangnya. Apakah pelanggan membayar pesanan?","Ada dua nota. Hitung semua unit yang diserahkan sebelum mengalikan harga satuan.",["Uang yang sudah ada saat buka juga ikut dihitung.","Pisahkan pembayaran tunai dari transaksi digital.","Cek berapa yang sudah dibayar pelanggan sebelum kita menagih sisanya."][run.role],"Apa saja yang kita keluarkan untuk menghasilkan penjualan ini?","Periksa lagi apakah setiap penerimaan benar-benar berasal dari penjualan.","Cari dokumen yang bisa menjelaskan siapa yang membeli dan apa yang kita serahkan."][i];
  const stage=Novel.scene({actor:run.role,place:r.shop,chapter:"Misi "+(i+1)+"/"+qs.length,title:q.skill,line,aside,mood:run.feedback?(ok?"happy":"think"):"talk"});
  const hud=el("div","hud");
  const hot=stats.streak>=2;
  hud.append(el("span","eyebrow","SHIFT • "+r.role),el("strong",null,stats.score+" poin"),el("small",hot?"fire":"", (hot?"🔥 ":"")+"Kombo ×"+stats.streak));
  const pane=el("div","pane");
  const track=el("progress"); track.max=qs.length;track.value=run.answers.length;track.setAttribute("aria-label","Misi dijawab");
  if (hot) track.classList.add("hot-track");
  const receipt=el("dl","receipt");
  q.rows.forEach(([k,v])=>receipt.append(el("dt",null,k),el("dd",null,v)));
  pane.append(hud,track);
  const desk=el("div","vn-desk");desk.append(el("h2",null,"Bukti di meja"),receipt);
  const response=el("div","vn-response");response.append(el("h2",null,run.feedback?"Pembahasan":"Jawabanmu"));
  const spread=el("div","vn-spread");spread.append(desk,response);pane.append(spread);
  if (!run.feedback) {
    const opts=el("div","options");
    q.options.forEach((label,j)=>opts.append(btn(label,"option",()=>{
      if (run.feedback || run.answers.length!==i) return;
      run.answers.push(j);run.feedback=true;write("shift",run);play(true);
      document.querySelector(".feedback")?.focus();
    })));response.append(opts);
  } else {
    const ok=run.answers[i]===q.correct;
    const feedback=el("div","feedback "+(ok?"success":"miss"));feedback.tabIndex=-1;
    const gain=stats.score-tally(qs,run.answers.slice(0,-1)).score;
    const verdict=el("div","verdict");
    verdict.append(el("span","stamp",ok?"✓":"×"),el("strong",null,ok?(hot?"Kombo ×"+stats.streak+"!":"Tepat sekali!"):"Yuk, cek lagi"),el("b","earned","+"+gain+" poin"));
    feedback.append(verdict);
    if (!ok) {
      const chosen=el("div","broken"+(celebrate?" impact":""),"Pilihanmu · "+q.options[run.answers[i]]);
      feedback.append(chosen);
    }
    feedback.append(el("p",null,(ok?"Pilihanmu: ":"Jawaban tepat: ")+q.options[q.correct]+"."));
    if (ok && celebrate) confetti(feedback);
    response.append(feedback,btn(i===qs.length-1?"Lihat hasil shift":"Misi berikutnya","primary",()=>{
      run.feedback=false;write("shift",run);play();focusTop();
    }));
  }
  wrap.append(stage,pane);screen.append(wrap);
}
function downloadCard(data,status) {
  const canvas=document.createElement("canvas");
  const count=data.skills.length;
  canvas.width=1080; canvas.height=1200+Math.max(0,count-6)*66;
  const ctx=canvas.getContext("2d");
  if (!ctx) { status.textContent="Gambar belum bisa dibuat di browser ini. Gunakan opsi WhatsApp."; return; }
  function label(text,x,y,size,color,weight=600,limit=936) {
    ctx.fillStyle=color;ctx.font=weight+" "+size+"px Inter, Arial, sans-serif";
    ctx.fillText(text,x,y,limit);
  }
  const cream="#f3dfae", orange="#ff811d";
  ctx.fillStyle="#1f0b0b";ctx.fillRect(0,0,1080,canvas.height);
  ctx.fillStyle=orange;ctx.fillRect(0,0,1080,16);
  label("KasKita   /   ARCADE",72,104,36,orange);
  label("LAPORAN SHIFT",72,199,28,cream);
  label(data.title,68,294,76,cream,750);
  label(data.player+"   ·   "+data.shop,72,362,38,cream);
  const maxScore=data.skills.reduce((sum,_,i)=>sum+100+25*Math.min(i,3),0);
  label(data.score+" / "+maxScore,66,524,130,orange,750);
  label(data.hits+"/"+count+" tepat pertama     •     Kombo terbaik ×"+data.best,72,602,38,cream);
  ctx.fillStyle="#71503c";ctx.fillRect(72,658,936,2);
  data.skills.forEach(({name,ok},i)=>{
    const y=735+i*66;
    label(name,72,y,34,cream,600,680);
    label(ok?"TEPAT":"LATIH LAGI",774,y,27,ok?"#a4f7a8":"#ffb2a7");
  });
  label("Cube Studio   ×   KasKita",72,canvas.height-48,26,orange);
  canvas.toBlob(blob=>{
    if (!blob) {status.textContent="Gambar belum berhasil dibuat. Coba lagi.";return;}
    const url=URL.createObjectURL(blob), link=el("a");
    link.href=url;link.download="KasKita-"+data.player+"-laporan.png";
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent="Kartu PNG siap disimpan.";
  },"image/png");
}
function result() {
  const qs=missions(run.role,run.seed), s=tally(qs,run.answers);
  memoryRecords=[...records(),run];memoryRecords=records();write("records",memoryRecords);
  const box=el("section","result");
  let chain=0,best=0;
  const skills=qs.map((q,i)=>{
    const ok=q.correct===run.answers[i];chain=ok?chain+1:0;best=Math.max(best,chain);
    return {name:q.skill,ok};
  });
  const data={player:run.name,shop:roles[run.role].shop,score:s.score,hits:s.hits,best,skills,
    title:s.hits===6?"Shift sempurna!":s.hits>=4?"Buku beres!":"Shift selesai!"};
  const cover=el("div","report-cover");cover.append(art(run.role),el("span","location",data.shop));
  const body=el("div","report-body");
  body.append(el("span","eyebrow","LAPORAN SHIFT"),el("h1",null,data.title),
    el("p","player-line",data.player+" · "+roles[run.role].role));
  const scoreboard=el("div","scoreboard");
  for (const [value,caption] of [[s.score+"","Poin dari 900"],[s.hits+"/6","Misi tepat"],["×"+best,"Kombo terbaik"]]) {
    const stat=el("div");stat.append(el("strong",null,value),el("small",null,caption));scoreboard.append(stat);
  }
  body.append(scoreboard,el("h2",null,"Catatan misi"));
  const recap=el("ul","recap");
  skills.forEach(({name,ok})=>{
    const row=el("li");row.append(el("span",null,name),el("b",ok?"pass":"retry",ok?"✓ Tepat":"↻ Latih lagi"));recap.append(row);
  });
  const actions=el("div","report-actions");
  const status=el("p","hint");status.setAttribute("role","status");
  const share=el("details","sharing");
  share.append(el("summary",null,"Bagikan hasil"));
  const wa=el("a","share-link","Kirim lewat WhatsApp");
  wa.target="_blank";wa.rel="noopener noreferrer";
  wa.href="https://wa.me/?text="+encodeURIComponent(`🎮 KasKita · ${data.title}\n${data.player} di ${data.shop}\n${data.score}/900 poin · ${data.hits}/6 misi tepat · Kombo terbaik ×${best}`);
  const choices=el("div","share-choices");
  choices.append(btn("Unduh kartu PNG","",()=>downloadCard(data,status)),wa);
  share.append(choices,status);
  actions.append(btn("Main shift baru","primary",()=>{run=null;write("shift",null);lobby();focusTop();}),share);
  body.append(recap,actions);box.append(cover,body);screen.append(box);
}
const board=document.querySelector("#board");
document.querySelector("#records").addEventListener("click",()=>{
  const list=document.querySelector("#rank");list.replaceChildren();
  const rows=records();
  list.append(el("h3",null,"Peringkat arcade"));
  if (!rows.length) list.append(el("p",null,"Rekor arcade akan muncul setelah satu shift selesai."));
  rows.forEach((r,i)=>{const row=el("div","rankrow");row.append(el("span",null,(i+1)+". "+r.name+" · "+roles[r.role].shop),el("b",null,points(r)+" poin"));list.append(row);});
  Campus.archive(list);
  board.showModal();
});
document.querySelector("#close").addEventListener("click",()=>board.close());
