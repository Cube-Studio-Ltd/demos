let id=lang==='id',T=(en,indo)=>id?indo:en;document.documentElement.lang=id?'id':'en';
let length=100,step=0,guess='',time=0,last=null,paused=false,rate=1,frame=0,history=[];
const period=cm=>2*Math.PI*Math.sqrt(cm/100/9.81),num=n=>n.toLocaleString(id?'id-ID':'en-US',{maximumFractionDigits:2,minimumFractionDigits:2});
const choices=()=>['A','B',T('Together','Bersamaan')], correct=()=>length===50?choices()[2]:length>50?'A':'B';
function show(){
 cancelAnimationFrame(frame);const labels=[T('Predict','Prediksi'),T('Observe','Amati'),T('Compare','Bandingkan'),T('Teacher view','Tampilan guru')];
 app.innerHTML='<div class="actions"><small>'+T('Physics lab','Lab fisika')+' / '+labels[step]+'</small></div><h1>'+[T('Which finishes first?','Mana yang selesai dulu?'),T('Watch ten swings','Amati sepuluh ayunan'),T('Compare the results','Bandingkan hasilnya'),T('Session recap','Rekap sesi')][step]+'</h1><p>'+[T('Both start at the same angle. Predict which pendulum completes ten full swings first.','Keduanya mulai dari sudut yang sama. Prediksi bandul mana yang menyelesaikan sepuluh ayunan penuh lebih dulu.'),T('One full swing returns to the starting side. Watch the counters below.','Satu ayunan penuh kembali ke sisi awal. Perhatikan penghitung di bawah.'),T('Compare your prediction with the time for ten swings.','Bandingkan prediksimu dengan waktu untuk sepuluh ayunan.'),T('Responses from this browser session.','Jawaban dari sesi browser ini.')][step]+'</p><div id="labview"></div>';
 const view=el('labview');if(step===3){const hits=history.filter(v=>v.g===v.c).length;
 view.innerHTML='<section class="panel"><h2>'+hits+' / '+history.length+' '+T('correct predictions','prediksi benar')+'</h2><p>'+T('Time to complete ten swings, in seconds. Shorter bars mean faster swings.','Waktu untuk sepuluh ayunan dalam detik. Batang lebih pendek berarti ayunan lebih cepat.')+'</p>'+history.map((v,i)=>'<article class="trial"><strong>'+T('Trial','Percobaan')+' '+(i+1)+'</strong><p>'+T('Prediction','Prediksi')+' · '+v.g+'　'+T('Observed','Hasil')+' · '+v.c+'</p>'+[50,v.l].map((l,j)=>'<div class="barrow"><span>'+('AB'[j])+' · '+l+' cm</span><i style="width:'+100*period(l)/period(125)+'%;background:'+(j?'#ff7400':'#293646')+'"></i><b>'+num(10*period(l))+' s</b></div>').join('')+'</article>').join('')+'</section>'+classExample();button(view,T('Back to results','Kembali ke hasil'),()=>{step=2;show()});return}
 view.innerHTML='<div class="grid"><div class="stage"><svg viewBox="0 0 560 285" role="img" aria-label="'+T('Pendulum positions and swing counts','Posisi bandul dan jumlah ayunan')+'"><path d="M55 45H505" stroke="#293646" stroke-width="7"/>'+[0,1].map(i=>'<g><line id="rod'+i+'" stroke="#293646" stroke-width="3"/><circle id="bob'+i+'" r="13" fill="'+(i?'#ff7400':'#293646')+'"/><text x="'+(i?395:150)+'" y="239" text-anchor="middle">'+(i?'B · '+length:'A · 50')+' cm</text><text id="cnt'+i+'" x="'+(i?395:150)+'" y="265" text-anchor="middle"></text></g>').join('')+'</svg></div><aside class="panel" id="actions"></aside></div>';
 const panel=el('actions');paint();
 if(step===0){panel.innerHTML='<h2>'+T('Your prediction','Prediksimu')+'</h2>';choices().forEach(c=>button(panel,c,()=>{guess=c;show()}));const release=button(panel,T('Release both','Lepaskan keduanya'),()=>{step=1;time=0;last=null;paused=false;show()});release.disabled=!guess;for(const b of panel.querySelectorAll('button'))if(b.textContent===guess)b.style.background='#ff7400'}
 if(step===1){panel.innerHTML='<h2 id="timer">0 s</h2>';button(panel,paused?T('Resume','Lanjutkan'):T('Pause','Jeda'),()=>{paused=!paused;last=null;show()});button(panel,rate===1?'4×':'1×',()=>{rate=rate===1?4:1;last=null;show()});if(!paused)frame=requestAnimationFrame(tick)}
 if(step===2){panel.innerHTML='<h2>'+T('Prediction','Prediksi')+' · '+guess+'</h2><p>A · '+num(10*period(50))+' s<br>B · '+num(10*period(length))+' s</p><p>'+T('Period ratio (B/A)','Rasio periode (B/A)')+' = √('+length+'/50) = '+num(Math.sqrt(length/50))+'.</p><label>'+T('Try a new length for B','Uji panjang B yang baru')+' <output id="nextlen">'+length+' cm</output><input type="range" id="slider" min="25" max="125" step="5" value="'+length+'"></label>';el('slider').oninput=e=>el('nextlen').textContent=e.target.value+' cm';button(panel,T('Predict again','Prediksi lagi'),()=>{length=+el('slider').value;step=0;guess='';time=0;show()});button(panel,T('Teacher view','Tampilan guru'),()=>{step=3;show()})}
}
function button(parent,label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;parent.append(b);return b}
function paint(){[50,length].forEach((cm,i)=>{let p=period(cm),t=Math.min(time,10*p),a=.18*Math.cos(2*Math.PI*t/p),x=i?395:150,l=cm*1.3,y=45+l*Math.cos(a),end=x+l*Math.sin(a);for(const [k,v] of Object.entries({x1:x,y1:45,x2:end,y2:y}))el('rod'+i).setAttribute(k,v);el('bob'+i).setAttribute('cx',end);el('bob'+i).setAttribute('cy',y);el('cnt'+i).textContent=Math.min(10,Math.floor(t/p+.000001))+' / 10'})}
function tick(now){if(last!==null)time+=Math.min(.12,(now-last)/1000)*rate;last=now;paint();el('timer').textContent=num(time)+' s';if(time>=10*Math.max(period(50),period(length))){history.push({l:length,g:guess,c:correct()});step=2;show()}else frame=requestAnimationFrame(tick)}
show();

installLanguage(id, value=>{
 const old=choices()[2];id=value;const next=choices()[2];
 if(guess===old)guess=next;
 history.forEach(v=>{if(v.g===old)v.g=next;if(v.c===old)v.c=next});
 document.documentElement.lang=id?'id':'en';show()
});

function classExample(){
 const title=tx('Example class · fictional responses','Contoh kelas · jawaban fiktif');
 return '<details class="panel"><summary>'+title+'</summary><h2>'+tx('What needs another discussion?','Apa yang perlu dibahas lagi?')+'</h2><p>'+tx('Prediction: double the string length. How does the period change? 24 fictional students answered.','Prediksi: gandakan panjang tali. Bagaimana periode berubah? Contoh jawaban 24 siswa.')+'</p>'+
 [[tx('Doubles','Dua kali'),12],[tx('× 1.41','× 1,41'),9],[tx('Unchanged','Tetap'),3]].map(([label,n])=>'<div class="barrow"><span>'+label+'</span><i style="width:'+100*n/24+'%;background:#ff7400"></i><b>'+n+'/24</b></div>').join('')+
 '<p>'+tx('Example reasoning: “Twice as long means twice as slow.” Ask pairs to compare the measured time ratio with the length ratio. What string length would actually double the period?','Contoh alasan: “Tali dua kali lebih panjang berarti ayunan dua kali lebih lambat.” Minta siswa membandingkan rasio waktu dengan rasio panjang. Berapa kali panjang tali agar periodenya menjadi dua kali?')+'</p></details>'
}

