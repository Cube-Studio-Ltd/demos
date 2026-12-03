const questions=[
 {text:tx('Which fraction is equal to one half?','Pecahan mana yang senilai dengan setengah?'),choices:['2/4','1/4','3/4'],key:0},
 {text:tx('What is 25% of 80?','Berapa 25% dari 80?'),choices:['10','20','40'],key:1}
];
const roster=[['Ayu',0,1],['Bima',1,1],['Citra',2,null]];
app.innerHTML='<h1>'+tx('From quiz to mark sheet','Dari soal ke rekap nilai')+'</h1><p>'+tx('A student submits a late answer. Update it once and export the revised marks. This sample class stays in this tab.','Satu siswa menyusulkan jawaban. Catat sekali, lalu unduh rekap yang sudah diperbarui. Contoh kelas ini tersimpan selama tab terbuka.')+'</p><details class="panel"><summary>'+tx('Edit the questions and answer keys','Sunting soal dan kunci jawaban')+'</summary><div id="bank"></div><button id="apply">'+tx('Apply and recalculate','Terapkan dan hitung ulang')+'</button><p role="status" id="feedback"></p></details><section class="panel"><h2>'+tx('Class mark sheet','Rekap kelas')+'</h2><p>'+tx('Choose an answer for Citra on Q2. Incomplete submissions stay ungraded. Each correct answer is worth 50 points.','Pilih jawaban susulan Citra pada soal 2. Nilai akhir menunggu kedua jawaban lengkap. Setiap jawaban benar bernilai 50.')+'</p><div style="overflow-x:auto"><table class="roster"><thead><tr id="head"></tr></thead><tbody id="scores"></tbody></table></div><p id="summary" aria-live="polite"></p><button class="primary" id="csv">'+tx('Export mark sheet (CSV)','Unduh rekap nilai (CSV)')+'</button></section>';
const field=(label,node)=>{const wrap=document.createElement('label');wrap.textContent=label;wrap.append(node);return wrap};
const inputs=questions.map((q,i)=>{
 const box=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=tx('Question ','Soal ')+(i+1);box.append(legend);
 const input=v=>{const n=document.createElement('input');n.type='text';n.maxLength=180;n.value=v;return n};
 const prompt=input(q.text);box.append(field(tx('Prompt','Pertanyaan'),prompt));
 const answers=q.choices.map((s,j)=>{const n=input(s);box.append(field('ABC'[j],n));return n});
 const key=document.createElement('select');for(const c of 'ABC')key.add(new Option(c));key.selectedIndex=q.key;box.append(field(tx('Answer key','Kunci'),key));el('bank').append(box);return {prompt,answers,key}
});
const headers=[tx('Student','Siswa'),tx('Question 1','Soal 1'),tx('Question 2','Soal 2'),tx('Score / 100','Nilai / 100')];
headers.forEach(h=>{const th=document.createElement('th');th.textContent=h;el('head').append(th)});
function score(row){if(row.slice(1).includes(null))return null;return questions.reduce((sum,q,i)=>sum+(row[i+1]===q.key?50:0),0)}
function render(){
 el('scores').replaceChildren();
 roster.forEach(row=>{const tr=el('scores').insertRow();tr.insertCell().textContent=row[0];questions.forEach((q,i)=>{const menu=document.createElement('select');menu.setAttribute('aria-label',row[0]+' · '+q.text);menu.add(new Option(tx('Missing','Belum masuk'),''));q.choices.forEach((s,j)=>menu.add(new Option('ABC'[j]+'. '+s,j)));menu.value=row[i+1]??'';menu.onchange=()=>{row[i+1]=menu.value===''?null:Number(menu.value);render()};tr.insertCell().append(menu)});tr.insertCell().textContent=score(row)??'—'});
 el('summary').textContent=roster.filter(r=>score(r)!==null).length+' / '+roster.length+' '+tx('ready to report','nilai siap dilaporkan')
}
el('apply').onclick=()=>{
 const draft=inputs.map(x=>({text:x.prompt.value.trim(),choices:x.answers.map(a=>a.value.trim()),key:x.key.selectedIndex}));
 if(draft.some(q=>!q.text||q.choices.some(c=>!c)||new Set(q.choices).size!==3)){el('feedback').textContent=tx('Enter a question and three distinct answers.','Isi pertanyaan dan tiga opsi yang berbeda.');return}
 questions.splice(0,2,...draft);render();el('feedback').textContent=tx('Answer keys applied. Scores updated.','Kunci diterapkan. Nilai diperbarui.')
};
el('csv').onclick=()=>{
 const quote=s=>{let v=String(s);if(/^[=+@\-\t\r]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 const rows=[[headers[0],...questions.map(q=>q.text),headers[3]],...roster.map(r=>[r[0],...questions.map((q,i)=>r[i+1]===null?'':q.choices[r[i+1]]),score(r)??''])];
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='cube-class-marks.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
};render();
