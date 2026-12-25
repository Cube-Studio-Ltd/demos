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
 shadow:['Shadow Foundry','Shadow Foundry','Grab hunters, throw missiles back and mutate your powers in a free solo or co-op WebGPU game.','Tangkap pemburu, lempar balik misil, dan pilih mutasi dalam game WebGPU gratis. Main solo atau berdua.'],
 snack:['Snack Rally','Snack Rally','Race four animals in snack-built karts across three tracks. An Unreal Engine 5 game that runs in your browser with WebGPU.','Balapan empat hewan dengan kart camilan di tiga trek. Game Unreal Engine 5 yang berjalan langsung di browser dengan WebGPU.'],
 kaskita:['KasKita finance simulator','KasKita · Simulasi keuangan','Run a shop or spend a year at a rural bank in this Indonesian-language visual novel.','Bantu pemilik usaha menutup buku atau jalani 12 bulan sebagai staf pajak BPR.'],
 marks:['Assessment desk','Meja penilaian','Edit quiz questions, record a late answer and export class marks.','Sunting soal, catat jawaban susulan, lalu unduh rekap kelas.'],
 pavilion:['Pavilion studio','Studio pavilion','Rehearse a product launch and a buyer meeting in the same booth.','Siapkan peluncuran produk dan pertemuan pembeli di satu booth.'],
 estate:['Riyadh residences','Hunian Riyadh','Explore a concept development and compare two three-bedroom homes.','Jelajahi kawasan konsep dan bandingkan dua hunian tiga kamar.'],
 physics:['Physics lab','Lab fisika','Predict a result, run an experiment, then explain what changed.','Buat prediksi, jalankan percobaan, lalu jelaskan hasilnya.'],
 presensi:['Class attendance','Presensi kelas','Register a face and watch the attendance list update.','Daftarkan wajah dan amati daftar hadir diperbarui.'],
 bandul:['Pendulum','Bandul','Which length completes ten swings first?','Panjang tali mana yang lebih dulu menghasilkan sepuluh ayunan?'],
 glb:['Uniform motion','Gerak lurus beraturan','Measure how far a cart coasts in four seconds.','Ukur jarak luncur troli dalam empat detik.'],
 glbb:['Uniform acceleration','Gerak lurus berubah beraturan','Apply a steady force and measure the change in speed.','Berikan gaya tetap dan ukur perubahan kecepatan.']};
function art(key){if(key==='shadow')return '<img class="thumb photo" src="shadow-foundry/cover.jpg" alt="">';if(key==='snack')return '<img class="thumb photo" src="snack-rally/cover.jpg" alt="">';if(key==='kaskita')return '<img class="thumb photo" src="kaskita/art/warteg.png" alt="">';if(key==='estate'||key==='pavilion')return '<img class="thumb photo" src="'+key+'-preview.jpg" alt="">';const shapes={
 pavilion:'<path fill="#cfaa81" d="M42 101V46l112-23 89 20v56l-98 26z"/><path fill="#394755" d="M42 46l100 22v55L42 101z"/><path fill="#ff7400" d="M160 66l62-14v23l-62 15z"/><path fill="#f7eadb" d="M75 97l44-10 39 8-46 12z"/>',
 estate:'<path d="M25 98l135-68 108 35-139 65z" fill="#bdad90"/>'+[0,1,2,3,4,5].map((v)=>{let x=65+(v%3)*38+Math.floor(v/3)*31,y=79-v%3*15+Math.floor(v/3)*13;return '<g transform="translate('+x+' '+y+')"><path fill="#6f6557" d="M0 0v-26l23 5V5z"/><path fill="#be9672" d="M23 5v-26l16-8v26z"/><path fill="#f8e4c4" d="M0-26l16-8 23 5-16 8z"/></g>'}).join(''),
 presensi:'<rect x="58" y="23" width="78" height="87" rx="8" fill="#354555"/><circle cx="97" cy="53" r="13" fill="#d9ae88"/><path d="M72 89q25-44 50 0" fill="#ff7400"/><path d="M160 48h58m-58 18h41m-41 18h52" stroke="#596c77" stroke-width="7"/>',
 bandul:'<path d="M50 23h175M85 23l-15 44m110-44 26 76" stroke="#334555" stroke-width="4"/><circle cx="70" cy="68" r="11" fill="#354555"/><circle cx="206" cy="100" r="13" fill="#ff7400"/>',
 glb:'',glbb:''};shapes.marks='<rect x="55" y="20" width="166" height="98" rx="6" fill="white"/><path d="M75 48h125m-125 22h125m-125 22h85" stroke="#293646" stroke-width="6"/>';shapes.physics=shapes.bandul;for(const k of ['glb','glbb']) shapes[k]='<path d="M20 99h235" stroke="#475761" stroke-width="3"/>'+[0,1,2,3].map(i=>'<g opacity="'+(.25+i*.24)+'" transform="translate('+(k==='glb'?32+i*60:30+i*i*22)+' 0)"><rect y="69" width="32" height="17" rx="3" fill="#ff7400"/><circle cx="6" cy="92" r="6"/><circle cx="25" cy="92" r="6"/></g>').join('');
 return '<svg class="thumb" viewBox="0 0 280 140" aria-hidden="true">'+shapes[key]+'</svg>'}
function card(k){const [a,b,c,d]=cards[k];if(k==='snack')return '<a class="card" href="snack-rally/">'+art(k)+'<h2>'+tx(a,b)+'</h2><p>'+tx(c,d)+'</p></a>';if(k==='shadow')return '<a class="card" href="shadow-foundry/">'+art(k)+'<h2>'+tx(a,b)+'</h2><p>'+tx(c,d)+'</p></a>';return '<a class="card" href="'+(k==='kaskita'?'kaskita/index.html?lang='+lang:'#'+k)+'">'+art(k)+'<h2>'+tx(a,b)+'</h2><p>'+tx(c,d)+'</p></a>'}
function section(name,keys){return '<section><h2>'+name+'</h2><div class="cards">'+keys.map(card).join('')+'</div></section>'}
if(route==='pavilion')script('three.min.js',()=>script('pavilion.js'));
else if(route==='bandul')script('bandul.js');
else if(route==='presensi')script('attendance.js');
else if(route==='estate')script('three.min.js',()=>script('riyadh-imagery.js',()=>script('estate.js',()=>script('housing-block.js',()=>script('residence-tour.js')))));
else if(['glb','glbb'].includes(route))script('experiences.js');
else if(route==='marks')script('marks.js');
else if(route==='physics')app.innerHTML='<h1>'+tx('Physics lab','Lab fisika')+'</h1><p>'+tx('Choose an experiment. Make your prediction before running it.','Pilih percobaan. Buat prediksi sebelum mulai mengamati.')+'</p><div class="cards">'+['bandul','glb','glbb'].map(card).join('')+'</div>';
else renderShowroom();
if(['bandul','glb','glbb'].includes(route)){const nav=document.createElement('nav');nav.className='labnav';nav.innerHTML='<a href="#physics">← '+tx('Physics lab','Lab fisika')+'</a>';app.before(nav);menu.addEventListener('change',()=>nav.querySelector('a').textContent='← '+tx('Physics lab','Lab fisika'))}




function projectLink(key){
  const demo=cards[key][lang==='id'?1:0];
  const subject=tx('Pilot enquiry','Diskusi pilot')+' · '+demo;
  const body=tx('I tried ','Saya sudah mencoba ')+demo+tx('. I would like to explore a pilot for my team.\n\nAudience: \nScenario to simulate: \nWhat a successful pilot would show: ','. Saya ingin membahas pilot untuk tim kami.\n\nPengguna sasaran: \nSkenario yang ingin dicoba: \nHasil yang ingin dilihat dari pilot: ');
  return 'mailto:info@cubestudio.hk?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
}

function renderShowroom(){
  const paths=[
    {key:'shadow', sector:tx('Arcade','Arkade'), title:tx('Shadow Foundry','Shadow Foundry'), task:tx('Throw the city back at its hunters. Play solo or team up online.','Lempar balik misil dan lawan pemburu kota. Main solo atau berdua online.'), action:tx('Play Shadow Foundry','Main Shadow Foundry')},
    {key:'pavilion', sector:tx('Exhibitions','Pameran'), title:tx('One booth. Which layout earns the floor space?','Satu booth. Layout mana yang layak dibangun?'), task:tx('Stand in the aisle, then switch from a product launch to a meeting for four buyers. See what each layout gives up.','Lihat dari lorong, lalu ubah booth peluncuran produk menjadi ruang temu empat pembeli. Bandingkan apa yang terlihat dan ruang yang tersisa.'), action:tx('Compare booth layouts','Bandingkan layout booth')},
    {key:'estate', sector:tx('Real estate','Properti'), title:tx('Which home fits your buyer?','Hunian mana yang cocok untuk pembeli Anda?'), task:tx('Explore the Riyadh concept development and compare two three-bedroom homes as you would in a sales meeting.','Jelajahi konsep kawasan Riyadh, lalu bandingkan dua hunian tiga kamar seperti saat mendampingi calon pembeli.'), action:tx('Explore the residences','Jelajahi hunian')},
    {key:'physics', sector:tx('Education','Pendidikan'), title:tx('Can your students predict the next swing?','Bisakah siswa menebak bandul mana yang lebih cepat?'), task:tx('Predict which pendulum finishes ten swings first. Run the experiment and see whether the result supports your prediction.','Tebak bandul mana yang lebih dulu menyelesaikan sepuluh ayunan. Jalankan percobaan dan cek prediksi Anda.'), action:tx('Try the pendulum lab','Coba lab bandul')},
    {key:'kaskita', sector:tx('Business & finance','Bisnis & keuangan'), title:tx('Can your trainee close the books?','Bisakah peserta pelatihan Anda menutup buku?'), task:tx('Take a shift at a small Indonesian business. Work through its transactions in KasKita, a finance game in Bahasa Indonesia.','Ambil satu shift di usaha kecil. Ajak peserta menangani transaksinya sendiri lewat permainan keuangan KasKita.'), action:tx('Play a shift','Mainkan satu shift')}
  ];
  app.classList.add('showroom');
  app.innerHTML='<div class="showroom-head"><h1>'+tx('Find a simulation for your team','Pilih simulasi untuk tim Anda')+'</h1><p>'+tx('What field do you work in?','Anda bergerak di bidang apa?')+'</p></div><div class="sector-picker" role="group" aria-label="'+tx('Field','Bidang')+'"></div><section id="spotlight" aria-live="polite"></section><h2 class="catalog-title">'+tx('All demos','Semua demo')+'</h2>'+section(tx('Events & real estate','Pameran & properti'),['pavilion','estate'])+section(tx('Teaching & school operations','Pengajaran & operasional sekolah'),['marks','physics','presensi'])+section(tx('Business & finance','Bisnis & keuangan'),['kaskita']);
  app.insertAdjacentHTML('beforeend',section(tx('Games','Permainan'),['shadow','snack']));
  const picker=app.querySelector('.sector-picker');
  function choose(item){
    for(const button of picker.children)button.setAttribute('aria-pressed',String(button.dataset.key===item.key));
    const target=item.key==='shadow'?'shadow-foundry/':item.key==='kaskita'?'kaskita/index.html?lang='+lang:item.key==='physics'?'#bandul':'#'+item.key;
    el('spotlight').innerHTML='<div class="spot-copy"><h2>'+item.title+'</h2><p>'+item.task+'</p><a class="spot-action" href="'+target+'">'+item.action+' →</a><a class="pilot-link" href="'+projectLink(item.key)+'">'+tx('Discuss a pilot by email','Diskusikan pilot via email')+'</a></div>'+art(item.key);
  }
  for(const item of paths){
    const button=document.createElement('button');
    button.textContent=item.sector;
    button.dataset.key=item.key;
    button.onclick=()=>choose(item);
    picker.append(button);
  }
  choose(paths[0]);
}

if(Object.hasOwn(cards,route)){
  const footer=document.createElement('footer');
  footer.className='pilot-footer';
  function localizeFooter(){
    footer.innerHTML='<strong>'+tx('Try this with your own scenario','Coba dengan skenario tim Anda')+'</strong><a href="'+projectLink(route)+'">'+tx('Discuss a pilot by email','Diskusikan pilot via email')+' →</a>';
  }
  localizeFooter();
  app.after(footer);
  menu.addEventListener('change',localizeFooter);
}
