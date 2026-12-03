let indonesian=lang==='id';
const tr=(id,en)=>indonesian?id:en;
const people=[], models={tiny_face_detector_model:'tinyFaceDetector',face_landmark_68_tiny_model:'faceLandmark68TinyNet',face_recognition_model:'faceRecognitionNet'};
let ready, stream, mode='idle', token=0, busy=false;
function loadJS(file){return new Promise((ok,fail)=>{const tag=document.createElement('script');tag.src='face-models/'+file+'.js';tag.onload=ok;tag.onerror=()=>fail(Error('model'));document.head.append(tag)})}
async function loadModels(){
 window.faceWeights={};await loadJS('face-api.min');
 for(const [file,net] of Object.entries(models)){
  await loadJS(file);const [spec,data]=faceWeights[file];
  const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
  const tensors=faceapi.tf.io.decodeWeights(bytes.buffer,spec);
  faceapi.nets[net].loadFromWeightMap(tensors);delete faceWeights[file];
 }
}
app.innerHTML='<h1 id="title"></h1><p id="intro"></p><div class="grid"><section><video id="video" class="camera" autoplay muted playsinline></video><p id="message" role="status"></p></section><section class="panel"><h2 id="registerTitle"></h2><label><span id="nameLabel"></span><input id="person" type="text" maxlength="70" autocomplete="off"></label><button id="register"></button><h2 id="takeTitle"></h2><button class="primary" id="start"></button><button id="stop"></button></section></div><section class="panel"><h2 id="total"></h2><table class="roster"><thead><tr id="titles"></tr></thead><tbody id="list"></tbody></table></section>';
let sampleMode=true;
const example=['Ayu','Bima','Citra'].map(name=>({name,time:null,method:''}));
const activeRoster=()=>sampleMode?example:people;
const modes=document.createElement('div');modes.className='actions';
modes.innerHTML='<button id="example"></button><button id="live"></button>';
el('intro').after(modes);
const scenario=document.createElement('section');scenario.className='panel';scenario.innerHTML='<h2 id="scenarioTitle"></h2><p id="scenarioText"></p><button id="simulate"></button>';modes.after(scenario);
const download=document.createElement('button');el('list').closest('section').append(download);
function exportRoster(){
 const fields=[[tr('Nama','Name'),tr('Status','Status'),tr('Waktu','Time'),tr('Metode','Method')],...activeRoster().map(p=>[p.name,p.time?tr('Hadir','Present'):tr('Belum hadir','Not marked'),p.time?.toISOString()||'',p.method||''])];
 const quote=x=>'"'+String(x).replace(/^[=+@-]/,v=>"'"+v).replace(/"/g,'""')+'"';
 const url=URL.createObjectURL(new Blob(['\uFEFF'+fields.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download=sampleMode?'sample-attendance.csv':'attendance.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
download.onclick=exportRoster;
function switchMode(sample){stop();sampleMode=sample;el('message').textContent='';labels()}
el('example').onclick=()=>switchMode(true);el('live').onclick=()=>switchMode(false);
el('simulate').onclick=()=>{for(const [i,p] of example.entries()){p.time=i===1?null:new Date();p.method=i===1?'':'demo'}roster()};
function labels(){
 document.documentElement.lang=indonesian?'id':'en';
 for(const [k,id,en] of [['title','Presensi kelas','Class attendance'],['intro','Daftarkan setiap peserta dengan persetujuannya, lalu mulai absen. Nama dan ciri wajah hanya disimpan di memori tab ini sampai halaman ditutup atau dimuat ulang.','Register each participant with their consent, then start attendance. Names and face descriptors stay in tab memory until you close or reload the page.'],['registerTitle','1. Daftarkan peserta','1. Register a participant'],['nameLabel','Nama peserta','Participant name'],['register','Daftarkan wajah','Register face'],['takeTitle','2. Catat kehadiran','2. Take attendance'],['start','Mulai absen','Start attendance'],['stop','Matikan kamera','Stop camera']])el(k).textContent=tr(id,en);
 el('example').textContent=tr('Coba tanpa kamera','Try without camera');el('live').textContent=tr('Gunakan kamera saya','Use my camera');
 el('example').setAttribute('aria-pressed',sampleMode);el('live').setAttribute('aria-pressed',!sampleMode);
 scenario.hidden=!sampleMode;el('video').closest('.grid').hidden=sampleMode;
 el('scenarioTitle').textContent=tr('Latihan operator · roster fiktif','Operator practice · fictional roster');
 el('scenarioText').textContent=tr('Jalankan contoh. Ayu dikenali, Bima hadir tetapi perlu verifikasi manual, dan Citra salah tercatat meski tidak hadir. Perbaiki dua baris lalu unduh rekap.','Run the example. Ayu matches, Bima is present but needs manual verification, and Citra was marked in error. Correct both rows and download the recap.');
 el('simulate').textContent=tr('Jalankan contoh','Run example');download.textContent=tr('Unduh rekap CSV','Download attendance CSV');
 if(sampleMode)el('intro').textContent=tr('Coba tiga kejadian kelas dengan data contoh. Anda juga dapat mendaftarkan wajah di tab ini dengan kamera.','Try three classroom events using sample data, or enrol a face in this tab using your camera.');
 roster();buttons()
}
function roster(){
 const rows=activeRoster();const count=rows.filter(p=>p.time).length;el('total').textContent=tr('Rekap kehadiran','Attendance recap')+' · '+count+' / '+rows.length;
 el('titles').replaceChildren();for(const title of [tr('Nama','Name'),tr('Status','Status'),tr('Waktu','Time'),tr('Koreksi','Correct')]){let th=document.createElement('th');th.textContent=title;el('titles').append(th)}
 el('list').replaceChildren();for(const p of rows){let row=el('list').insertRow();for(const text of [p.name,p.time?tr('Hadir','Present'):tr('Belum hadir','Not marked'),p.time?p.time.toLocaleTimeString(): '—'])row.insertCell().textContent=text;
 const b=document.createElement('button');b.textContent=p.time?tr('Batalkan hadir','Undo present'):tr('Tandai hadir','Mark present');b.onclick=()=>{if(!sampleMode&&mode==='scan')stop();p.time=p.time?null:new Date();p.method=p.time?'manual':'';roster()};row.insertCell().append(b)}
 if(!rows.length)el('list').insertRow().insertCell().textContent=tr('Belum ada peserta.','No participants yet.')
}
function buttons(){el('register').disabled=busy||mode==='scan';el('person').disabled=busy||mode==='scan';el('start').disabled=!people.length||busy||mode==='scan';el('stop').disabled=mode==='idle'}
function stop(){token++;stream?.getTracks().forEach(t=>t.stop());stream=null;el('video').srcObject=null;mode='idle';busy=false;buttons()}
const say=(a,b)=>el('message').textContent=tr(a,b);
async function begin(scan){
 const name=el('person').value.trim();if(!scan&&!name){el('person').focus();say('Isi nama peserta dulu.','Enter the participant name first.');return}
 if(!scan&&people.some(p=>p.name.toLowerCase()===name.toLowerCase())){say('Nama sudah terdaftar. Gunakan nama pembeda.','Name already registered. Use a distinct name.');return}
 const run=++token;mode=scan?'scan':'register';busy=true;buttons();
 try{
  say('Menyiapkan model dan kamera…','Preparing models and camera…');ready??=loadModels().catch(e=>{ready=null;throw e});await ready;if(run!==token)return;
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:false});
  if(run!==token){media.getTracks().forEach(t=>t.stop());return}
  stream=media;const video=el('video');video.srcObject=stream;await video.play();let key=null,streak=0,samples=[];
  while(run===token){
   const faces=await faceapi.detectAllFaces(video,new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.55})).withFaceLandmarks(true).withFaceDescriptors();
   if(run!==token)return;
   if(faces.length!==1){samples=[];key=null;streak=0;say('Hadapkan satu wajah ke kamera.','Look at the camera, one person at a time.')}
   else {
    const desc=faces[0].descriptor;
    const ranked=people.map(p=>({p,d:Math.min(...p.samples.map(s=>faceapi.euclideanDistance(s,desc)))})).sort((a,b)=>a.d-b.d);
    if(!scan){
     if(ranked[0]?.d<.48){stop();say('Wajah sudah terdaftar.','This face is already registered.');return}
     if(samples.length&&faceapi.euclideanDistance(samples[0],desc)>.45)samples=[];
     samples.push(desc);say('Tahan posisi sebentar…','Hold still for a moment…');
     if(samples.length===3){people.push({name,samples,time:null});stop();el('person').value='';roster();say(name+' terdaftar. Tambahkan peserta atau mulai absen.',name+' registered. Add another participant or start attendance.');return}
    }else{
     const match=ranked[0]?.d<.48&&(!ranked[1]||ranked[1].d-ranked[0].d>.05)?ranked[0].p:null;
     streak=match&&key===match?streak+1:1;key=match;
     if(match&&streak>=2){if(!match.time){match.time=new Date();match.method='camera';roster()}say(match.name+' · Hadir',match.name+' · Present')}
     else if(!match)say('Wajah belum dikenali.','Face not recognised.');
     else say('Mencocokkan…','Matching…')
    }
   }
   await new Promise(resolve=>setTimeout(resolve,180))
  }
 }catch(e){if(run!==token)return;stop();say('Kamera atau model tidak tersedia. Izinkan kamera dan periksa perangkat. ','Camera or model unavailable. Allow camera access and check your device. ');el('message').append(e.message)}
}
el('register').onclick=()=>begin(false);el('start').onclick=()=>begin(true);el('stop').onclick=()=>{stop();say('Kamera dimatikan.','Camera stopped.')};window.addEventListener('pagehide',stop);
installLanguage(indonesian,value=>{indonesian=value;labels();el('message').textContent=''});labels();

