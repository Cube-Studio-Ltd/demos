const app=document.querySelector('#app'),el=id=>document.getElementById(id),route=location.hash.slice(1);
let saved;try{saved=localStorage.getItem('cube-language')}catch{}
const requested=new URLSearchParams(location.search).get('lang');
let lang=[requested,saved].find(value=>['en','id'].includes(value))||'en';
const tx=(en,id)=>lang==='id'?id:en;
const menu=document.createElement('select');menu.className='language';menu.setAttribute('aria-label','Language / Bahasa');menu.innerHTML='<option value="id">Bahasa Indonesia</option><option value="en">English</option>';document.querySelector('header span').replaceWith(menu);
menu.value=lang;document.documentElement.lang=lang;
let changeLanguage=()=>location.reload();
function installLanguage(initial,callback){changeLanguage=callback}
menu.onchange=()=>{lang=menu.value;document.documentElement.lang=lang;try{localStorage.setItem('cube-language',lang)}catch{}const u=new URL(location.href);u.searchParams.set('lang',lang);try{window.history.replaceState(null,'',u)}catch{}changeLanguage(lang==='id')};
window.addEventListener('hashchange',()=>location.reload());
function script(path,done){const s=document.createElement('script');s.src=path;s.onload=done;document.body.append(s)}
const cards={
 kaskita:['KasKita finance simulator','KasKita · Simulasi keuangan','Run a shop or spend a year at a rural bank in this Indonesian-language visual novel.','Bantu pemilik usaha menutup buku atau jalani 12 bulan sebagai staf pajak BPR.'],
 marks:['Assessment desk','Meja penilaian','Edit quiz questions, record a late answer and export class marks.','Sunting soal, catat jawaban susulan, lalu unduh rekap kelas.'],
 pavilion:['Pavilion studio','Studio pavilion','Rehearse a product launch and a buyer meeting in the same booth.','Siapkan peluncuran produk dan pertemuan pembeli di satu booth.'],
 estate:['Riyadh residences','Hunian Riyadh','Explore a concept development and compare two three-bedroom homes.','Jelajahi kawasan konsep dan bandingkan dua hunian tiga kamar.'],
 physics:['Physics lab','Lab fisika','Predict a result, run an experiment, then explain what changed.','Buat prediksi, jalankan percobaan, lalu jelaskan hasilnya.'],
 presensi:['Class attendance','Presensi kelas','Register a face and watch the attendance list update.','Daftarkan wajah dan amati daftar hadir diperbarui.'],
 bandul:['Pendulum','Bandul','Which length completes ten swings first?','Panjang tali mana yang lebih dulu menghasilkan sepuluh ayunan?'],
 glb:['Uniform motion','Gerak lurus beraturan','Measure how far a cart coasts in four seconds.','Ukur jarak luncur troli dalam empat detik.'],
 glbb:['Uniform acceleration','Gerak lurus berubah beraturan','Apply a steady force and measure the change in speed.','Berikan gaya tetap dan ukur perubahan kecepatan.']};
function art(key){if(key==='kaskita')return '<img class="thumb photo" src="kaskita/art/warteg.png" alt="">';if(key==='estate'||key==='pavilion')return '<img class="thumb photo" src="'+key+'-preview.jpg" alt="">';const shapes={
 pavilion:'<path fill="#cfaa81" d="M42 101V46l112-23 89 20v56l-98 26z"/><path fill="#394755" d="M42 46l100 22v55L42 101z"/><path fill="#ff7400" d="M160 66l62-14v23l-62 15z"/><path fill="#f7eadb" d="M75 97l44-10 39 8-46 12z"/>',
 estate:'<path d="M25 98l135-68 108 35-139 65z" fill="#bdad90"/>'+[0,1,2,3,4,5].map((v)=>{let x=65+(v%3)*38+Math.floor(v/3)*31,y=79-v%3*15+Math.floor(v/3)*13;return '<g transform="translate('+x+' '+y+')"><path fill="#6f6557" d="M0 0v-26l23 5V5z"/><path fill="#be9672" d="M23 5v-26l16-8v26z"/><path fill="#f8e4c4" d="M0-26l16-8 23 5-16 8z"/></g>'}).join(''),
 presensi:'<rect x="58" y="23" width="78" height="87" rx="8" fill="#354555"/><circle cx="97" cy="53" r="13" fill="#d9ae88"/><path d="M72 89q25-44 50 0" fill="#ff7400"/><path d="M160 48h58m-58 18h41m-41 18h52" stroke="#596c77" stroke-width="7"/>',
 bandul:'<path d="M50 23h175M85 23l-15 44m110-44 26 76" stroke="#334555" stroke-width="4"/><circle cx="70" cy="68" r="11" fill="#354555"/><circle cx="206" cy="100" r="13" fill="#ff7400"/>',
 glb:'',glbb:''};shapes.marks='<rect x="55" y="20" width="166" height="98" rx="6" fill="white"/><path d="M75 48h125m-125 22h125m-125 22h85" stroke="#293646" stroke-width="6"/>';shapes.physics=shapes.bandul;for(const k of ['glb','glbb']) shapes[k]='<path d="M20 99h235" stroke="#475761" stroke-width="3"/>'+[0,1,2,3].map(i=>'<g opacity="'+(.25+i*.24)+'" transform="translate('+(k==='glb'?32+i*60:30+i*i*22)+' 0)"><rect y="69" width="32" height="17" rx="3" fill="#ff7400"/><circle cx="6" cy="92" r="6"/><circle cx="25" cy="92" r="6"/></g>').join('');
 return '<svg class="thumb" viewBox="0 0 280 140" aria-hidden="true">'+shapes[key]+'</svg>'}
function card(k){const [a,b,c,d]=cards[k];return '<a class="card" href="'+(k==='kaskita'?'kaskita/?lang='+lang:'#'+k)+'">'+art(k)+'<h2>'+tx(a,b)+'</h2><p>'+tx(c,d)+'</p></a>'}
function section(name,keys){return '<section><h2>'+name+'</h2><div class="cards">'+keys.map(card).join('')+'</div></section>'}
if(route==='pavilion')script('three.min.js',()=>script('pavilion.js'));
else if(route==='bandul')script('bandul.js');
else if(route==='presensi')script('attendance.js');
else if(route==='estate')script('three.min.js',()=>script('riyadh-imagery.js',()=>script('estate.js',()=>script('housing-block.js',()=>script('residence-tour.js')))));
else if(['glb','glbb'].includes(route))script('experiences.js');
else if(route==='marks')script('marks.js');
else if(route==='physics')app.innerHTML='<h1>'+tx('Physics lab','Lab fisika')+'</h1><p>'+tx('Choose an experiment. Make your prediction before running it.','Pilih percobaan. Buat prediksi sebelum mulai mengamati.')+'</p><div class="cards">'+['bandul','glb','glbb'].map(card).join('')+'</div>';
else app.innerHTML='<section class="hero"><h1>'+tx('Interactive demos','Demo interaktif')+'</h1></section>'+section(tx('Events & real estate','Pameran & properti'),['pavilion','estate'])+section(tx('Teaching & school operations','Pengajaran & operasional sekolah'),['marks','physics','presensi'])+section(tx('Business & finance','Bisnis & keuangan'),['kaskita']);
if(['bandul','glb','glbb'].includes(route)){const nav=document.createElement('nav');nav.className='labnav';nav.innerHTML='<a href="#physics">← '+tx('Physics lab','Lab fisika')+'</a>';app.before(nav);menu.addEventListener('change',()=>nav.querySelector('a').textContent='← '+tx('Physics lab','Lab fisika'))}


