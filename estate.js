/* All coordinates are metres: x east, z south. North terrace starts at z=0. */
const layout={
 width:12, depth:10, height:3.05, thickness:.18,
 // Each run specifies a wall axis, its fixed coordinate, start/end and openings.
 walls:[
 ['x',0,0,12,[[.9,3.2,'window'],[5.3,9.6,'slider']]],
 ['x',10,0,12,[[1,3,'window'],[4.6,5.8,'entry'],[8.7,10.8,'window']]],
 ['z',0,0,10,[[1,3.4,'window'],[7,8.6,'window']]],
 ['z',12,0,10,[[1.2,3.1,'window'],[6.4,8.5,'window']]],
 ['x',4,0,4,[[2.9,3.8,'door']]],['z',4,4,10,[[5,6,'door'],[8.65,9.65,'door']]],
 ['x',6.5,0,4,[]],['x',4,8,12,[[8.4,9.4,'door']]],
 ['z',8,4,10,[[7.2,8.2,'door']]],['x',6,8,12,[]],
 ['x',6.5,4,5.9,[[4.75,5.65,'door']]],['z',5.9,6.5,8.4,[]],['x',8.4,4,5.9,[]]
 ],
 rooms:[[2,2,'Kitchen','Dapur'],[7.7,2,'Dining','Makan'],[1.9,5.55,'Study / bed 3','Kerja / tidur 3'],[1.9,8.55,'Bedroom 1','Kamar 1'],[10,4.95,'Bath','Mandi'],[10,8.25,'Bedroom 2','Kamar 2'],[4.95,7.65,'WC','WC'],[6.8,9.1,'Entry','Foyer']],
 stops:[
 ['City','Kota',[75,202,140],[0,0,0]],['Street','Jalan',[8,1.65,19],[5,1.5,9]],
 ['Kitchen','Dapur',[1.4,1.58,2.7],[7.9,1.05,1.2]],['Dining','Ruang makan',[9.9,1.65,3.35],[7,1,-2]],
 ['Garden','Taman',[10.4,2.6,-4.5],[6.1,1,1.15]],['Cutaway','Potongan',[18,20,18],[6,0,4]]]
};
const depths=[4,2];
function furnishing(depth){
 const items=[];
 const add=(type,x,z,w,d,h,base=0)=>items.push({type,x,z,w,d,h,base});
 add('counter',.65,1.8,.85,3.1,.92);add('counter',2.35,.55,2.65,.8,.92);
 add('bed',1.35,8.5,1.55,2.05,.5);add('bed',10.7,8.5,1.55,2.05,.5);add('bed',1.1,5.2,1,1.95,.46);
 add('basin',11.05,4.65,1.3,.65,.83);add('basin',4.47,7.56,.52,.65,.79);
 add('sofa',10.6,2.4,2.1,.92,.69);
 const tz=-depth/2;add('table',7.4,tz,2.1,.92,.76);
 for(const side of [-1,1])for(const x of [6.72,7.4,8.08])add(side<0?'chairN':'chairS',x,tz+side*.74,.47,.49,.47);
 return items
}
function wallParts(visit){
 for(const [axis,fixed,start,end,openings] of layout.walls){
 let at=start;for(const [a,b,type] of openings){if(a>at)visit(axis,fixed,at,a,'wall');visit(axis,fixed,a,b,type);at=b}if(end>at)visit(axis,fixed,at,end,'wall')
 }
}
function planSVG(depth){
 const parts=[];const line=(x,z,w,d,fill)=>'<rect x="'+x+'" y="'+z+'" width="'+w+'" height="'+d+'" fill="'+fill+'"/>';
 parts.push(line(0,-depth,12,depth,'#c3cbaa'),line(0,0,12,10,'#f3ebdd'));
 furnishing(depth).forEach(o=>parts.push(line(o.x-o.w/2,o.z-o.d/2,o.w,o.d,'#c69c76')));
 wallParts((axis,f,a,b,type)=>{const thick=type==='wall'?.16:.055;if(type==='door'||type==='entry'){
 const size=b-a;
 parts.push('<g transform="translate('+(axis==='x'?a:f)+' '+(axis==='x'?f:a)+') rotate('+(axis==='x'?0:90)+')"><path d="M0 0v-'+size+' M0 -'+size+' A'+size+' '+size+' 0 0 1 '+size+' 0" stroke="#927b62" stroke-width=".035" fill="none"/></g>');return
 }parts.push(line(axis==='x'?a:f-thick/2,axis==='x'?f-thick/2:a,axis==='x'?b-a:thick,axis==='x'?thick:b-a,type==='wall'?'#263535':'#459394'))});
 for(const [x,z,en,id] of layout.rooms)parts.push('<text x="'+x+'" y="'+z+'" text-anchor="middle" font-size=".33">'+tx(en,id)+'</text>');
 parts.push('<path d="M5.2 10.7V9.15H6.6V3.1H2.2V2.5M2.2 2.5H6.9V-0.65" fill="none" stroke="#c3561a" stroke-width=".09" stroke-dasharray=".19 .12"/>');
 return '<svg viewBox="-1 -5.2 15 17" aria-label="'+tx('Dimensioned single-storey plan','Denah satu lantai berdimensi')+'">'+parts.join('')+'<g font-size=".4" fill="#293646"><text x=".2" y="-4.55">12 m　×　10 m　·　N ↑</text><text x="0" y="11.25">'+tx('Dashed line: entry → kitchen → terrace','Garis putus: masuk → dapur → teras')+'</text><text x=".2" y="-.5">'+depth+' m · '+tx('garden depth','kedalaman taman')+'</text></g></svg>'
}
app.innerHTML='<h1>'+tx('Dinner in the garden','Makan malam di taman')+'</h1><p>'+tx('Can you serve six outside without crossing a bedroom? Follow the kitchen-to-table route in this single-storey Riyadh concept.','Bisakah Anda menjamu enam orang di luar tanpa melewati kamar? Ikuti rute dapur ke meja di vila konsep satu lantai di Riyadh.')+'</p><div id="stops" class="tourbar"></div><div class="res-frame"><div id="rescanvas"></div></div><div class="tourbar"><button id="next" class="primary"></button><label>'+tx('Garden depth','Kedalaman taman')+' <select id="depth"><option>A · 4 m</option><option>B · 2 m</option></select></label><label>'+tx('Appearance','Tampilan')+' <select id="lightMode"><option>Model</option><option>Daylight</option><option>Evening</option></select></label></div><p id="place"></p><small>Esri World Imagery · Esri, Maxar, Earthstar Geographics and the GIS User Community · <a href="https://www.openstreetmap.org/#map=17/24.716/46.6745">24.716° N, 46.6745° E</a></small><section id="floor"><h2>'+tx('Inside the house','Denah rumah')+'</h2><div class="cards"><div class="panel property" id="plan"></div><div class="panel property"><h2>'+tx('Trace the serving route','Telusuri rute penyajian')+'</h2><p>'+tx('Enter through the south foyer, turn into the open kitchen and carry dinner through the north sliding door. Select a space to see it in the model.','Masuk dari foyer selatan, belok ke dapur terbuka lalu bawa hidangan melewati pintu geser utara. Pilih ruang untuk melihatnya di model.')+'</p><div class="actions" id="rooms"></div></div></div></section><section id="compare"><h2>'+tx('Same table, two gardens','Satu meja, dua taman')+'</h2><div class="cards" id="sheets"></div><button id="print">'+tx('Save comparison / Print','Simpan perbandingan / Cetak')+'</button></section>';

