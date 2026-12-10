"use strict";
const Campus = (() => {
  // Isi digit nomor resmi (format 62...) bila TCC sudah mengonfirmasi kontaknya.
  const tccWhatsApp="";
  const tracks=[...Academy.tracks,Bpr.track(0)];
  const rp=Kas.rp;
  const trackOf=id=>tracks.find(t=>t.id===id);
  function caseTrack(state,ep) {
    if(state.mode==="bpr")return Bpr.track(state.seed);
    const base=trackOf(state.mode);
    if(!base)return null;
    const lessons=base.lessons.map(l=>({...l,options:[...l.options]}));
    const first=lessons[0], variation=state.seed%13;
    if(base.id==="pajak") {
      first.brief="Kita mau merapikan catatan penjualan "+ep.shop+". Periksa dua bukti penjualan dan satu penerimaan lain.";
      first.evidence="Rekap hingga kemarin "+rp(ep.previous)+" · N-01 "+rp(ep.rows[0].amount)+" · N-04 "+rp(ep.rows[3].amount)+" · B-03 "+ep.rows[2].cat+" "+rp(ep.rows[2].amount)+".";
      first.prompt="Berapa total penjualan bulan ini?";
      first.options=[rp(ep.month+ep.rows[2].amount),rp(ep.month),rp(ep.sales)];
      first.why="Tambahkan dua nota penjualan ke catatan sebelumnya. Total penjualan (omzet) sekarang "+rp(ep.month)+". Pisahkan bukti B-03.";
    } else if(base.id==="koperasi"){
      const deposit=(10+variation)*10000,sale=(6+variation)*10000,total=deposit+sale;
      first.evidence="Bukti A-14: simpanan wajib "+rp(deposit)+". Struk T-27: belanja toko "+rp(sale)+". Keduanya diterima tunai.";
      first.prompt="Bagaimana mencatat penerimaan "+rp(total)+"?";
      first.options[1]="Simpanan anggota "+rp(deposit)+" dan penjualan "+rp(sale)+".";
      first.why="Kas bertambah "+rp(total)+". Catat A-14 di buku anggota karena itu simpanan. Catat T-27 di buku toko karena itu hasil belanja.";
    } else {
      const delta=12+variation;
      first.evidence="Penjualan naik dari Rp80 juta ke Rp88 juta. Tagihan pelanggan yang terlambat dibayar naik dari Rp8 juta ke Rp"+(8+delta)+" juta.";
      first.options[0]="Pelanggan mana yang belum bayar, dan sudah berapa lama tagihan mereka terlambat hingga naik Rp"+delta+" juta?";
      lessons.at(-1).evidence="Temuan Rp"+delta+" juta, permintaan daftar tagihan yang terlambat, dan tanggal rapat berikutnya sudah disepakati.";
    }
    return {...base,lessons};
  }
  const titles=["Buku kas per sektor","Kelas pajak TCC","Kelas koperasi","Kelas komisaris","BPR 12 Bulan","Arcade cepat"];
  const modes=["praktik","pajak","koperasi","komisaris","bpr","arcade"];
  function valid(s) {
    if(!s || !validName(s.name) || !Number.isInteger(s.seed) || s.seed<0 || s.seed>4294967295 ||
      !Number.isInteger(s.profile) || !Practice.profiles[s.profile] || !Array.isArray(s.entries) ||
      !Array.isArray(s.first) || !s.first.every(x=>typeof x==="boolean") || (s.ack && !s.first.length) || (s.closed && s.ack) || typeof s.missed!=="boolean" ||
      typeof s.ack!=="boolean" || typeof s.closed!=="boolean") return false;
    if(s.mode==="praktik") {
      if(s.first.length>6 || s.entries.length!==s.first.length)return false;
      const ep=Practice.episode(s.profile,s.seed);
      return s.entries.every((a,i)=>i<4 ? a && a.amount===ep.rows[i].amount && a.cat===ep.rows[i].cat && a.dir===ep.rows[i].dir : a===(i===4?ep.cash:ep.month)) && (!s.closed || s.entries.length===6);
    }
    const t=trackOf(s.mode);
    return !!t && s.first.length<=t.lessons.length && s.entries.length===s.first.length &&
      s.entries.every((a,i)=>a===t.lessons[i].correct) && (!s.closed || s.entries.length===t.lessons.length);
  }
  let s=read("work"); if(!valid(s))s=null;
  let selected=s?.mode||"praktik",profile=s?.profile??0;
  const save=()=>write("work",s);
  const mark=()=>write("view","work");
  function panel(){reset();focusTop();const box=el("section","work-pane");screen.append(box);return box;}
  function text(tag,body){return el(tag,null,body);}
  function field(label,control) {
    const box=el("label","work-field");box.append(text("span",label),control);return box;
  }
  function select(items,placeholder) {
    const x=el("select");
    if(placeholder){const opt=text("option",placeholder);opt.value="";x.append(opt);}
    for(const [v,label] of items){const opt=text("option",label);opt.value=v;x.append(opt);}
    return x;
  }
  const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  function hub() {
    write("view","hub");
    const box=panel();
    const hero=el("div","camp-hero");const copy=el("div","intro");
    const heading=text("h1","Buka ");heading.append(text("em","buku."));
    copy.append(el("span","eyebrow","KASKITA / KAMPUS UMKM"),heading,text("p","Temui partner usahamu, bantu bereskan catatannya, lalu tunjukkan hasilnya."));
    const picture=el("div","camp-art");hero.append(copy,picture);box.append(hero);
    if(s)box.append(btn((s.closed?"Buka laporan":"Lanjutkan sesi")+" · "+s.name+" · "+titles[modes.indexOf(s.mode)],"resume",()=>{mark();render();}));
    if(run)box.append(btn((run.answers.length===6&&!run.feedback?"Lihat hasil arcade":"Lanjutkan arcade")+" · "+run.name,"resume",()=>{write("view","arcade");play();}));
    const form=el("form","enroll");const name=el("input");name.maxLength=24;name.value=username;name.required=true;name.placeholder="Nama panggilan";name.autocomplete="nickname";
    const mode=select(modes.map((id,i)=>[id,titles[i]]));mode.value=selected;
    const venue=select(Practice.profiles.map((r,i)=>[i,r[0]+" · "+r[2]]));venue.value=profile;
    const roleField=field("Tempat praktik",venue), info=el("p","case-info");
    function describe(){
      selected=mode.value;profile=Number(venue.value);
      roleField.hidden=selected!=="praktik";
      const a=selected==="praktik"?profile:selected==="arcade"?role:{pajak:6,koperasi:7,komisaris:8,bpr:6}[selected];
      picture.replaceChildren(selected==="bpr"?Novel.scene({actor:a,place:"BPR fiktif · Meja pajak",chapter:"Prolog",title:"Satu tahun di bank",line:"Lima slip sudah di meja. Siap ikut saya menjaga berkas bank ini sampai Desember?"}):Novel.preview(a,a<6?Practice.profiles[a][0]:trackOf(selected).title));
      info.textContent=selected==="praktik"?"Partner: "+Practice.profiles[profile][1]+" · Omzet simulasi Rp"+Practice.profiles[profile][3]+"/tahun. Enam tugas dari nota sampai rekap bulanan.":selected==="arcade"?"Pilih peran kuliner dan uji refleksmu lewat enam tantangan singkat.":trackOf(selected).intro;
    }
    mode.onchange=venue.onchange=describe;describe();
    const start=el("button","primary","Mulai sesi");start.type="submit";
    const choices=el("div","enroll-fields");choices.append(field("Nama pemain",name),field("Jalur belajar",mode),roleField);
    form.append(choices,info,start);
    name.oninput=()=>name.setCustomValidity("");
    form.onsubmit=e=>{
      e.preventDefault();const n=name.value.trim();
      if(!validName(n)){name.setCustomValidity("Gunakan 1–24 huruf, angka, spasi, titik, garis, atau garis bawah.");name.reportValidity();return;}
      if(selected!=="arcade" && s && !s.closed && !confirm("Mulai sesi baru dan ganti progres latihan yang sedang berjalan?")) return;
      username=n;write("name",n);
      if(selected==="arcade"){write("view","arcade");lobby();return;}
      s={mode:selected,name:n,profile,seed:seed(),entries:[],first:[],missed:false,ack:false,closed:false};save();mark();render();
    };
    box.append(form);
    const books=el("details","lesson-map");books.append(text("summary","Peta belajar · 10 kendala pembukuan"));
    books.append(text("p","Jalur pendamping untuk “Pembukuan bagi UMKM dan Koperasi” dan “Mengatasi 10 Kendala Utama Pembukuan UMKM”. Pilih kendala untuk menyiapkan sesi. Pemetaan ini contoh demo, menunggu daftar isi penulis."));
    const list=text("ol","");
    const map=[
      ["Bukti tercecer","praktik",0],["Modal bercampur penjualan","praktik",3],
      ["Biaya usaha terlupa","praktik",4],["Penjualan tidak lengkap","praktik",0],
      ["Saldo kas berbeda","praktik",0],["Pelunasan piutang dihitung sebagai omzet baru","praktik",2],
      ["Penerimaan dari beberapa kanal membingungkan","arcade",1],["Dana anggota tercampur","koperasi",5],
      ["Omzet bulanan keliru","praktik",0],["Arsip pajak sulit ditelusuri","pajak",0]
    ];
    map.forEach(([issue,path,idx])=>{
      const li=el("li");li.append(btn(issue,"map-link",()=>{
        mode.value=path;venue.value=idx;describe();
        if(path==="arcade")role=idx;
        books.open=false;name.focus();form.scrollIntoView({block:"center"});
      }));list.append(li);
    });
    books.append(list);box.append(books);
  }
  function worksheet(ep) {
    const wrap=el("div","ledger");wrap.append(text("h3","Buku kas & bank"),text("p","Saldo awal gabungan · "+rp(ep.open)));
    const rows=el("ol","book-rows");let balance=ep.open;
    s.entries.slice(0,4).forEach((a,i)=>{
      balance+=a.dir==="Masuk"?a.amount:-a.amount;
      const li=el("li");li.append(text("span",ep.rows[i].doc+" · "+a.cat),text("b",(a.dir==="Masuk"?"+":"−")+rp(a.amount)),text("small","Saldo "+rp(balance)));rows.append(li);
    });
    wrap.append(rows,el("strong","balance","Saldo buku "+rp(balance)));return wrap;
  }
  function render() {
    if(!s){hub();return;}
    const box=panel(), practical=s.mode==="praktik", ep=Practice.episode(s.profile,s.seed);
    const t=caseTrack(s,ep), length=practical?6:t.lessons.length;
    const title=practical?ep.shop:t.title, npc=practical?ep.npc:t.mentor;
    const stats=Practice.score(s.first);
    if(s.missed)stats.streak=0;
    if(s.closed){report(box,ep,t);return;}
    const i=s.entries.length-(s.ack?1:0);
    box.append(el("span","eyebrow",title+" / "+npc));
    const hud=el("div","hud");hud.append(text("b",stats.points+" poin"),el("span",stats.streak>=2?"fire":"",stats.streak>=2?"🔥 Kombo ×"+stats.streak:"Kombo ×"+stats.streak));
    const bar=el("progress",stats.streak>=2?"hot-track":"");bar.max=length;bar.value=s.entries.length;bar.setAttribute("aria-label","Progres sesi");box.append(hud,bar);
    if(i===length) {
      box.append(text("h1","Siap diserahkan?"),text("p",s.name+", periksa hasilmu sebelum menyerahkan "+(practical?"buku kas dan rekap omzet":"berkas latihan")+" kepada "+npc+"."));
      if(practical)box.append(worksheet(ep),text("p","Omzet bulan berjalan · "+rp(s.entries[5])));
      else box.append(text("p",t.lessons.map(l=>l.title).join(" · ")));
      box.append(btn("Serahkan ke "+npc,"primary",()=>{s.closed=true;save();record();render();}));return;
    }
    const skill=practical?Practice.skills[i]:t.lessons[i].title;
    if(s.mode==="bpr"){
      const timeline=el("ol","bpr-year");
      Bpr.months.forEach((month,j)=>{
        const cell=text("li",month.slice(0,3));cell.title=month;
        if(j===i)cell.setAttribute("aria-current","step");
        if(j<i)cell.className="done";
        timeline.append(cell);
      });
      box.append(timeline,text("h2",Bpr.months[i]+" · "+Bpr.blocks[Math.floor(i/3)]));
      if(i===11){const corrections=Bpr.months.slice(0,i).filter((_,j)=>!s.first[j]);box.append(text("p",corrections.length?"Catatan supervisor: lampirkan koreksi bulan "+corrections.join(", ")+" dalam berkas akhir.":"Catatan supervisor: sebelas berkas sebelumnya tepat pada pemeriksaan pertama."));}
    }
    box.classList.add("vn-class");
    const actor=practical?s.profile:{pajak:6,koperasi:7,komisaris:8,bpr:6}[s.mode];
    const aside=practical?["Coba mulai dari jumlah barang atau jasa di nota, lalu kalikan harga satuannya.","Lihat siapa yang membayar. Uang ini masuk ke usaha atau keluar dari kas kita?","Telusuri asal uangnya dulu. Apakah ini transaksi penjualan hari ini?","Cocokkan nomor di arsip satu per satu dengan nomor di buku kita.","Periksa saldo awal serta arah tiap arus uang.","Cari dua bukti penjualan. Kita perlu menambahkannya ke omzet sebelumnya."][i]:t.lessons[i].evidence;
    const scene=(line,mood)=>Novel.scene({actor,place:title,chapter:"Bab "+(i+1)+"/"+length,title:skill,line,aside,mood});
    let currentScene;
    if(s.ack){
      const good=s.first[i],fb=el("div","feedback "+(good?"success":"corrected"));
      fb.append(text("strong",good?"✓ Langsung tepat!":"✓ Sekarang sudah tepat"),text("p",practical?["Pelanggan sudah menerima pesanannya dan membayar penuh. Jumlah barang dikali harga satuan menjadi penjualan sekaligus uang masuk.","Kita yang membayar biaya ini, jadi uang usaha berkurang sebesar jumlah di bukti.","Uang memang masuk, tetapi asalnya bukan penjualan baru. Karena itu catatannya terpisah dari total penjualan.","Nomor bukti ini belum ada di buku. Menambahkannya satu kali membuat penjualan dan uang masuk ikut tercatat.","Uang awal ditambah uang masuk, lalu dikurangi uang keluar. Hasilnya sama dengan uang yang kita hitung.","Dua nota penjualan hari ini menambah omzet bulan ini. Uang masuk dari sumber lain tetap ada di buku kas."][i]:t.lessons[i].why));
      const reply=fb.querySelector("p");box.append(scene((good?"Pas, ":"Sekarang sudah cocok, ")+s.name+". "+reply.textContent,"happy"));reply.remove();
      box.append(fb,btn(i+1===length?"Periksa hasil kerja":"Lanjutkan","primary",()=>{s.ack=false;save();render();}));return;
    }
    const form=el("form","work-form"), msg=el("div");msg.setAttribute("role","status");
    const submit=el("button","primary",practical?"Cek catatanku":"Cek jawabanku");submit.type="submit";
    let get,expected,hint,proof;
    if(practical) {
      const row=ep.rows[i];
      const guide=["Ini nota pertama hari ini. Masukkan nilainya ke buku.","Kita baru membayar biaya usaha. Catat arus uangnya.","Ada uang masuk ke rekening. Coba lihat siapa yang mengirim dan untuk apa.","Uang yang kita hitung berbeda dari catatan. Coba cari nota yang belum masuk buku.","Kasir sudah menghitung kas dan bank. Berapa saldo akhir buku setelah koreksi?","Berapa total penjualan bulan ini kalau nota hari ini ikut dihitung?"][i];
      currentScene=scene(s.name+", "+guide,s.missed?"think":"talk");box.append(currentScene);
      if(row){
        if(i===3){
          box.append(text("p","Uang di kas dan bank: "+rp(ep.cash)+". Telusuri arsip dan pilih bukti yang belum muncul di buku."));
          proof=select([2,3,0].map(j=>[ep.rows[j].doc,ep.rows[j].doc+" · "+rp(ep.rows[j].amount)]),"Pilih bukti koreksi");
          proof.required=true;form.append(field("Referensi koreksi",proof));
        }
        const doc=el("div","paper");doc.append(el("small",null,"BUKTI  /  "+row.doc),text("p",row.text),text("b",i===0?"Hitung jumlah dari rincian di atas.":rp(row.amount)));box.append(doc);
        const dir=select(["Masuk","Keluar"].map(x=>[x,x]),"Pilih arus uang");
        const cat=select(Practice.categories.map(x=>[x,x]),"Pilih jenis catatan");
        const amount=amountQuestion("Berapa uangnya?",row.amount,[ep.open,row.amount+ep.rows[1].amount]);dir.required=cat.required=true;
        form.append(field("Uang masuk atau keluar?",dir),field("Uang ini untuk apa?",cat),amount.box);
        get=()=>({cat:cat.value,dir:dir.value,amount:amount.value()});
        expected={cat:row.cat,dir:row.dir,amount:row.amount};
        hint="Cek kembali bukti "+row.doc+". Arus "+row.dir.toLowerCase()+", pos "+row.cat.toLowerCase()+", nominal "+rp(row.amount)+".";
      } else {
        expected=i===4?ep.cash:ep.month;
        const a=amountQuestion(i===4?"Berapa sisa uang usaha?":"Berapa total penjualan bulan ini?",expected,i===4?[ep.cash-ep.rows[3].amount,ep.cash+ep.rows[1].amount]:[ep.sales,ep.month+ep.rows[2].amount]);form.append(a.box);
        box.append(text("p",i===4?"Uang di kas dan bank: "+rp(ep.cash):"Omzet sampai kemarin: "+rp(ep.previous)+". Tambahkan hanya pos penjualan hari ini."));
        get=a.value;
        hint=i===4?"Mulai dari saldo awal, tambah semua kas masuk, lalu kurangi kas keluar.":"Jumlahkan omzet hingga kemarin dan dua nota penjualan. Jangan masukkan penerimaan lainnya.";
      }
    } else {
      const lesson=t.lessons[i];
      currentScene=scene(s.name+", "+lesson.brief,s.missed?"think":"talk");
      box.append(currentScene,el("div","paper",lesson.evidence),text("h2",lesson.prompt));
      if(lesson.amount!==undefined){
        const value=amountQuestion("Pilih jumlahnya",lesson.amount,lesson.alternatives);
        form.append(value.box);
        get=()=>value.value()===lesson.amount?lesson.correct:-1;
        expected=lesson.correct;hint=lesson.why;
      }else{
      const choices=el("fieldset","academy-options");choices.append(el("legend","sr-only","Pilih keputusan"));
      let picked;
      lesson.options.forEach((v,j)=>{const label=el("label","academy-choice"),radio=el("input");radio.type="radio";radio.name="decision";radio.required=true;radio.onchange=()=>picked=j;label.append(radio,text("span",v));choices.append(label);});
      form.append(choices);get=()=>picked;expected=lesson.correct;hint=lesson.why;
      }
    }
    form.append(msg,submit);
    if(s.missed){msg.className="feedback miss";msg.textContent="Yuk, cek lagi. "+hint;}
    form.onsubmit=e=>{
      e.preventDefault();if(s.ack)return;
      const answer=get();
      if((proof && proof.value!==ep.rows[i].doc) || JSON.stringify(answer)!==JSON.stringify(expected)){
        Novel.react(currentScene,actor,"Sebentar, "+s.name+". "+hint);
        s.missed=true;save();hud.lastChild.className="";hud.lastChild.textContent="Kombo ×0";bar.classList.remove("hot-track");msg.className="feedback miss";msg.replaceChildren(el("strong","broken impact","Yuk, cek lagi"),text("p",hint));return;
      }
      s.entries.push(answer);s.first.push(!s.missed);s.ack=true;s.missed=false;save();render();
      const fb=document.querySelector(".success");if(fb)confetti(fb);
    };
    box.append(form);
    if(practical){
      const ledger=el("dialog","ledger-popup");
      ledger.setAttribute("aria-label","Buku kas & bank");
      const close=btn("Kembali menjawab","",()=>ledger.close());
      ledger.append(worksheet(ep),close);
      const open=btn("Lihat buku kas & bank","",()=>ledger.showModal());
      open.setAttribute("aria-haspopup","dialog");
      const actions=el("div","report-actions");
      actions.append(submit,open);form.append(actions);box.append(ledger);
    }
  }
  function numberInput(){const x=el("input");x.inputMode="numeric";x.required=true;x.maxLength=15;x.placeholder="Contoh 150.000";x.pattern="([0-9]+|[0-9]{1,3}([.][0-9]{3})+)";return x;}
  const parseAmount=x=>Number(x.replaceAll(".",""));
  function amountQuestion(title,answer,others=[]){
    const box=el("fieldset","amount-question");
    box.append(text("legend",title));
    const choices=el("div","academy-options"),manual=numberInput();
    const manualField=field("Jumlah dalam rupiah",manual);
    manualField.hidden=true;manual.disabled=true;
    const delta=Math.max(1000,Math.round(answer*.1/1000)*1000);
    const values=[...new Set([answer,...others,answer+delta,answer+2*delta])].slice(0,3);
    values.sort((a,b)=>a-b);
    const shift=(s.seed+s.first.length)%values.length;
    const radios=[];
    for(let i=0;i<values.length;i++){
      const v=values[(i+shift)%values.length],label=el("label","academy-choice"),r=el("input");
      r.type="radio";r.name="amount";r.value=v;r.required=true;radios.push(r);label.append(r,text("span",rp(v)));choices.append(label);
    }
    const toggle=btn("Ketik angka sendiri","vn-ask",()=>{
      const typing=manual.disabled;
      manual.disabled=!typing;manualField.hidden=!typing;choices.hidden=typing;
      radios.forEach(r=>r.disabled=typing);toggle.textContent=typing?"Kembali ke pilihan ganda":"Ketik angka sendiri";
      (typing?manual:radios[0]).focus();
    });
    box.append(choices,manualField,toggle);
    return {box,value:()=>manual.disabled?Number(radios.find(r=>r.checked)?.value):parseAmount(manual.value)};
  }
  function record(){
    const saved=read("workRecords");const rows=Array.isArray(saved)?saved.filter(r=>valid(r)&&r.closed):[];
    const combined=[s,...rows.filter(r=>r.seed!==s.seed||r.name!==s.name||r.mode!==s.mode)];
    write("workRecords",combined.slice(0,30));
  }
  function archive(list){
    const saved=read("workRecords");if(!Array.isArray(saved))return;
    const rows=saved.filter(r=>valid(r)&&r.closed);if(!rows.length)return;
    list.append(text("h3","Riwayat kampus"));
    rows.slice(0,10).forEach(r=>{list.append(text("p",r.name+" · "+(r.mode==="praktik"?Practice.profiles[r.profile][0]:trackOf(r.mode).title)+" · "+Practice.score(r.first).points+" poin"));});
  }
  function csv(lines,filename){
    const cells=lines.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF"+cells],{type:"text/csv;charset=utf-8"}));
    const a=el("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function report(box,ep,t) {
    const practical=s.mode==="praktik", title=practical?ep.shop:t.title;
    const skills=practical?Practice.skills:t.lessons.map(l=>l.title);
    const stats=Practice.score(s.first),weak=skills.filter((_,i)=>!s.first[i]);
    box.append(el("span","eyebrow","LAPORAN DISERAHKAN / "+title),text("h1",practical?"Tutup buku.":"Berkas selesai."),text("p",(practical?ep.npc:t.mentor)+" · Terima kasih, "+s.name+". Hasil kerjamu sudah saya terima dalam simulasi ini."));
    const summary=el("div","scoreboard");
    for(const [v,k] of [[stats.points,"Poin"],[stats.hits+"/"+skills.length,"Langsung tepat"],["×"+stats.best,"Kombo terbaik"]]){const d=el("div");d.append(text("strong",v),text("small",k));summary.append(d);} box.append(summary);
    const lines=[];
    if(practical) {
      box.append(worksheet(ep),text("h2","Rekap untuk administrasi pajak"),text("p","Penjualan shift "+rp(ep.sales)+" · Omzet bulan berjalan "+rp(s.entries[5])+". Bukti: N-01 dan N-04."));
      lines.push(["Bukti","Pos","Kas masuk","Kas keluar","Saldo"],["Awal","Saldo awal",0,0,ep.open]);
      let balance=ep.open;s.entries.slice(0,4).forEach((a,i)=>{const incoming=a.dir==="Masuk"?a.amount:0,out=a.dir==="Keluar"?a.amount:0;balance+=incoming-out;lines.push([ep.rows[i].doc,a.cat,incoming,out,balance]);});
      lines.push([],["Omzet sebelumnya","Penjualan shift","Omzet bulanan"],[ep.previous,ep.sales,s.entries[5]]);
    } else {
      box.append(text("h2",s.mode==="bpr"?"Berkas pajak BPR · Januari–Desember":s.mode==="komisaris"?"Memo pengawasan":s.mode==="koperasi"?"Catatan pemeriksaan koperasi":"Berkas administrasi pajak"));
      lines.push(["Kasus","Bukti","Keputusan final","Dasar","Sumber","Pemeriksaan pertama"]);
      t.lessons.forEach((l,i)=>{
        const d=el("details","lesson-map");const label=s.mode==="bpr"?Bpr.months[i]+" · "+l.title:l.title;
        d.append(text("summary",label),text("p",l.evidence),text("b",l.options[s.entries[i]]),text("p",l.why));
        const ref=el("a","source","Baca rujukan resmi");ref.href=l.url||t.url;ref.target="_blank";ref.rel="noopener noreferrer";d.append(ref);box.append(d);
        lines.push([label,l.evidence,l.options[s.entries[i]],l.why,l.url||t.url,s.first[i]?"Tepat":"Dikoreksi"]);
      });
    }
    box.append(text("h2","Langkah berikutnya"),text("p",weak.length?"Ulangi latihan pada bagian "+weak.join(", ")+".":"Semua tugas tepat pada percobaan pertama. Coba sektor atau jalur lain."));
    const actions=el("div","report-actions");
    const wa=el("a","share-link","Bagikan skor");wa.href="https://wa.me/?text="+encodeURIComponent("KasKita · "+s.name+" menyelesaikan "+title+" dengan "+stats.points+" poin. "+stats.hits+"/"+skills.length+" tepat pada percobaan pertama.");wa.target="_blank";wa.rel="noopener noreferrer";
    const status=el("p","hint");status.setAttribute("role","status");
    actions.append(btn("Unduh hasil CSV","",()=>csv(lines,"KasKita-"+s.mode+".csv")),btn("Unduh kartu PNG","",()=>downloadCard({player:s.name,shop:title,score:stats.points,hits:stats.hits,best:stats.best,title:"Sesi tuntas!",skills:skills.map((name,i)=>({name,ok:s.first[i]}))},status)),wa,btn("Pilih latihan berikutnya","primary",()=>{selected=practical?"pajak":"praktik";hub();}));
    if(practical) {
      actions.prepend(btn("Bawa rekap ke meja pajak","primary",()=>{
        s={...s,mode:"pajak",entries:[],first:[],missed:false,ack:false,closed:false};
        save();render();
      }));
      actions.append(btn("Unduh buku kas kosong","",()=>csv([["Tanggal","Nomor bukti","Keterangan","Pos transaksi","Kas masuk","Kas keluar","Saldo"]],"Template-buku-kas.csv")));
    }
    box.append(actions,status,clinic(title,weak));
  }
  function clinic(title,weak) {
    const d=el("details","lesson-map clinic");d.append(text("summary","Tanya pendamping TCC"),text("p","Pendampingan bulanan Rp100.000–Rp500.000. Ruang lingkup dan biaya akhir dikonfirmasi bersama TCC."));
    const draft=el("textarea");draft.rows=4;draft.maxLength=1000;draft.value="Halo TCC, saya "+s.name+". Saya baru menyelesaikan "+title+" di KasKita. Saya ingin bertanya tentang "+(weak[0]||"rekap pembukuan dan administrasi pajak")+" dan pilihan pendampingan bulanan.";
    const f=el("form","work-form");const go=el("button","primary","Buka draf di WhatsApp");go.type="submit";draft.required=true;
    const recipient=/^62[0-9]{8,13}$/.test(tccWhatsApp)?tccWhatsApp:"";
    f.append(field("Pesan untuk ditinjau",draft),text("small",recipient?"Tujuan: kontak TCC.":"Mode demo. Pilih penerima sendiri di WhatsApp; kontak resmi TCC menyusul."),go);
    f.onsubmit=e=>{e.preventDefault();window.open("https://wa.me/"+recipient+"?text="+encodeURIComponent(draft.value),"_blank","noopener,noreferrer");};d.append(f);return d;
  }
  return {hub,render,archive,hasSession:()=>!!s};
})();
document.querySelector("#campus").onclick=Campus.hub;
const lastView=read("view");
if(lastView==="work" && Campus.hasSession()) Campus.render();
else if(run && (lastView==="arcade" || !lastView))play();
else Campus.hub();

const galleryLanguage=new URLSearchParams(location.search).get("lang");
if(galleryLanguage==="en" || galleryLanguage==="id"){
  document.querySelector("#gallery-home").href="../?lang="+galleryLanguage;
}
