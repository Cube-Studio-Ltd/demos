"use strict";
// Render at native game resolution so the cast stays crisp at every viewport.
const Novel = (() => {
  const cast=[
    ["Bu Sari","#ab503c","#ead18b","kerudung"],["Mas Bima","#385b58","#c39b6e","quiff"],
    ["Mbak Rani","#9c464b","#f0d2a1","bun"],["Pak Dedi","#47746a","#ede0ae","cap"],
    ["Bu Tika","#486783","#dfa257","band"],["Bu Maya","#916346","#e7ca83","bob"],
    ["Dina","#40736b","#f1d49f","kerudung"],["Bu Nuri","#91614d","#cfad77","bun"],
    ["Pak Surya","#455064","#d4b285","silver"]
  ];
  function portrait(index,mood) {
    const node=el("canvas","vn-actor");node.width=128;node.height=144;node.setAttribute("aria-hidden","true");
    const c=node.getContext("2d");if(!c)return node;
    const [,coat,trim,style]=cast[index], ink="#372129",hair=style==="silver"?"#7d736a":"#442e30";
    const skin=["#ca8969","#b77954","#cb8863","#b87851","#c9845d","#bd825f","#d59470","#bd8160","#ad775b"][index];
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function poly(color,pts,edge=false) {
      c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();
      if(edge){c.strokeStyle=ink;c.lineWidth=2;c.lineJoin="round";c.stroke();}
    }
    const hood=style==="kerudung";
    if(style==="bun")poly(hair,[[75,12],[88,8],[98,15],[99,27],[90,33],[77,29]],true);
    poly(hood?coat:hair,[[37,79],[32,52],[34,28],[45,14],[62,9],[77,12],[89,24],[93,44],[86,83]],true);
    poly(coat,[[12,144],[15,118],[22,104],[49,92],[77,91],[102,102],[113,118],[120,144]],true);
    poly("#a26b52",[[53,78],[72,76],[75,96],[66,105],[51,99]],true);
    poly(skin,[[39,37],[47,23],[68,20],[84,30],[86,48],[82,62],[79,73],[69,84],[56,85],[45,77],[38,61]],true);
    poly("#e5aa7f",[[45,38],[55,29],[71,29],[77,35],[68,44],[60,45],[49,48],[43,56]]);
    poly("#a76b53",[[76,54],[81,51],[79,66],[72,75],[63,80],[70,79],[78,71]]);
    if(hood) {
      poly(coat,[[28,99],[34,70],[33,42],[40,24],[54,15],[73,17],[84,28],[86,42],[75,32],[62,27],[53,32],[45,45],[44,63],[51,77],[63,87],[76,79],[86,62],[83,85],[95,102],[80,114],[57,106],[42,112]],true);
      poly(trim,[[36,95],[49,86],[65,94],[79,87],[68,99],[58,100],[48,96],[40,102]]);
    }else{
      poly(hair,[[36,54],[34,28],[43,16],[63,11],[77,16],[87,27],[86,39],[77,33],[71,27],[60,34],[46,38],[42,54]],true);
      if(style==="quiff")poly(hair,[[36,32],[38,13],[52,17],[63,6],[79,10],[85,24],[61,26]]);
      if(style==="bob")poly(hair,[[34,38],[43,36],[43,72],[48,85],[35,79],[30,66]]);
      if(style==="cap"||style==="band")poly(trim,[[33,34],[37,22],[49,15],[68,15],[80,22],[84,29],[96,33],[94,36],[74,32],[52,32]],true);
      poly(trim,[[45,94],[54,91],[65,102],[73,91],[83,96],[72,111],[65,104],[57,112]],true);
    }
    const eye=mood==="happy"?-1:mood==="think"?1:0;
    for(const x of [49,69]){
      poly(hair,[[x,46+eye],[x+8,45-eye],[x+9,47-eye],[x,48+eye]]);
      if(mood==="happy"){rect(x,54,2,2,ink);rect(x+2,52,5,2,ink);rect(x+7,54,2,2,ink);}
      else {rect(x,52,8,4,"#ffe5bd");rect(x+2,52,4,5,ink);rect(x+2,52,1,1,"#fff0cb");}
    }
    if(index===1||index===5||index===8){c.strokeStyle=ink;c.lineWidth=1.5;c.strokeRect(46,49,14,11);c.strokeRect(66,49,14,11);rect(60,51,6,2,ink);}
    poly("#a06550",[[63,53],[61,62],[65,64],[67,62],[64,61]]);
    if(mood==="happy"){poly(ink,[[54,67],[61,69],[72,65],[69,71],[63,74],[58,72]]);rect(60,69,7,2,"#ffeac4");}
    else poly("#864d42",mood==="think"?[[56,70],[64,66],[71,68],[65,69],[57,72]]:[[55,68],[63,69],[70,66],[67,70],[61,71]]);
    poly("#39253155",[[20,113],[29,108],[33,119],[29,144],[15,144]]);
    poly("#39253155",[[98,106],[105,112],[115,144],[97,144]]);
    if(index<=2){poly(trim,[[39,104],[43,103],[47,119],[80,119],[85,103],[90,104],[85,124],[87,144],[41,144],[43,122]],true);rect(55,130,19,3,coat);}
    else {rect(80,119,11,2,trim);rect(62,119,2,2,trim);rect(62,130,2,2,trim);}
    return node;
  }
  function backdrop(index){
    if(index<3)return art(index);
    const n=el("canvas","scene");n.width=320;n.height=115;n.setAttribute("aria-hidden","true");
    const c=n.getContext("2d");if(!c)return n;
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    rect(0,0,320,115,"#735245");rect(0,8,320,85,"#986e54");rect(0,87,320,28,"#462f32");
    for(let x=0;x<320;x+=46)rect(x,8,2,80,"#825c49");
    rect(12,17,91,56,"#402f32");rect(16,21,83,48,"#c89c74");rect(17,22,80,16,"#9c8582");
    for(let j=0;j<9;j++){rect(16+j*9,48-(j*7)%17,8,23+(j*7)%17,"#896d65");}
    rect(52,18,3,54,"#5a4140");rect(16,45,83,3,"#5a4140");
    rect(168,14,132,61,"#543a37");rect(172,18,124,54,"#795649");
    const colors=["#c6a16c","#b06950","#708477","#ae826a"];
    for(let j=0;j<2;j++)for(let k=0;k<10;k++){
      const x=175+k*12,y=22+j*25;
      if(index===4){rect(x+4,y,3,14,"#b5a18a");rect(x+1,y,8,4,"#8e9184");}
      else {const h=10+(k*7+j)%10;rect(x,y+19-h,8,h,colors[(k+j+index)%4]);rect(x+1,y+14,6,2,"#e0c99a");}
    }
    rect(170,42,128,4,"#432f30");rect(0,88,320,6,"#c08f64");rect(0,95,320,17,"#77503f");
    for(let x=5;x<320;x+=27)rect(x,96,2,16,"#644338");return n;
  }
  function scene({actor,place,chapter,title,line,mood="talk",aside}){
    const frame=el("section","vn-frame vn-"+mood);
    const stage=el("div","vn-stage");
    stage.append(backdrop(actor),el("span","vn-place",place),portrait(actor,mood));
    const dialog=el("div","vn-dialog");dialog.append(el("strong","vn-name",cast[actor][0]),el("span","vn-chapter",chapter+" · "+title),el("p","vn-line",line));
    if(aside && mood==="talk"){
      const speech=dialog.querySelector(".vn-line");speech.setAttribute("aria-live","polite");
      let asking=false;
      const ask=btn("Tanya "+cast[actor][0],"vn-ask",()=>{
        asking=!asking;speech.textContent=asking?aside:line;
        ask.textContent=asking?"Kembali ke percakapan":"Tanya "+cast[actor][0];
        stage.querySelector(".vn-actor").replaceWith(portrait(actor,asking?"think":"talk"));
      });dialog.append(ask);
    }
    frame.append(stage,dialog);return frame;
  }
  function react(frame,actor,line) {
    frame.className="vn-frame vn-think";frame.querySelector(".vn-actor").replaceWith(portrait(actor,"think"));
    frame.querySelector(".vn-ask")?.remove();
    frame.querySelector(".vn-line").textContent=line;
  }
  const openings=[
    "Warung hampir tutup. Ada nota di bawah toples kerupuk. Itu sudah kita catat, belum?",
    "Es kopi terakhir sudah keluar. Bantu aku cocokkan struk dengan setoran kedai, ya?",
    "Rantang sudah diantar, tapi uang mukanya baru sebagian. Kita periksa tagihannya?",
    "Sebentar, lacinya jangan ditutup dulu. Ada uang dari pemilik di antara hasil penjualan.",
    "Motor terakhir sudah diambil. Pelanggan tadi bayar servis hari ini atau utang bulan lalu?",
    "Dua setoran masuk bersamaan. Yuk, kita pisahkan belanja dan simpanan anggota.",
    "Berkas bulan ini sudah di meja. Mulai dari dua nota yang membentuk angka omzet, ya?",
    "Rapat anggota sebentar lagi. Ada satu setoran yang belum kutemukan di buku.",
    "Penjualan naik, tapi piutang menumpuk. Apa yang perlu kita tanyakan kepada direksi?"
  ];
  function preview(actor,place){
    return scene({actor,place,chapter:"Prolog",title:"Sebelum mulai",line:openings[actor]});
  }
  return {scene,react,preview};
})();
