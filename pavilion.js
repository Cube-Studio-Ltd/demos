const controls=[['brief','Client brief',['Product launch','Buyer meetings']],['view','Camera',['From the aisle','Inside the booth','Floor plan']],['side','Counter position',['Right','Left']],['wall','Partition height',['Low · 1.1 m','High · 1.8 m']],['finish','Wall finish',['Oak','Graphite','Ivory']],['lighting','Light study',['Daylight','Evening','Model']]];
const translations={'Light study':'Studi cahaya','Daylight':'Siang','Evening':'Senja','Model':'Model','Client brief':'Brief klien','Product launch':'Peluncuran produk','Buyer meetings':'Pertemuan pembeli','Camera':'Sudut pandang','From the aisle':'Dari lorong','Inside the booth':'Di dalam booth','Floor plan':'Denah','Counter position':'Posisi meja','Right':'Kanan','Left':'Kiri','Partition height':'Tinggi partisi','Low · 1.1 m':'Rendah · 1,1 m','High · 1.8 m':'Tinggi · 1,8 m','Wall finish':'Material dinding','Oak':'Kayu ek','Graphite':'Grafit','Ivory':'Gading'};
const local=s=>tx(s,translations[s]||s);
app.innerHTML='<h1>'+tx('One booth, two briefs','Satu booth, dua kebutuhan')+'</h1><p>'+tx('A lighting brand can approve one 6 × 6 m layout. Compare product visibility from the aisle with seating for four buyers, then save both options for your client.','Klien merek lampu akan memilih satu layout booth 6 × 6 m. Bandingkan visibilitas produk dari lorong dengan kebutuhan empat kursi pembeli, lalu simpan kedua opsi untuk klien.')+'</p><div class="grid"><div class="stage" id="stage" style="aspect-ratio:1.38;align-self:start"></div><aside class="panel">'+controls.map(([id,title,items])=>'<label>'+local(title)+'<select id="'+id+'">'+items.map(s=>'<option>'+local(s)+'</option>').join('')+'</select></label>').join('')+'<button class="primary" id="save">'+tx('Download layout comparison','Unduh perbandingan layout')+'</button></aside></div><p id="summary" aria-live="polite"></p>';
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch(e){}
const stage=el('stage'),idx=id=>el(id).selectedIndex;
// Each preset stores a complete brief, camera, reception, partition, finish and lighting configuration.
const presets=[
 ['Gallery opening','Pembukaan galeri',[0,0,0,0,0,0],'#28352f'],
 ['Midnight launch','Peluncuran malam',[0,0,1,0,1,1],'#29335b'],
 ['Coastal showroom','Showroom pesisir',[0,1,0,0,2,0],'#186974'],
 ['Terracotta salon','Salon terakota',[1,1,1,1,0,0],'#9d4c37'],
 ['Executive lounge','Lounge eksekutif',[1,0,0,1,1,1],'#57374f'],
 ['Buyer workshop','Lokakarya pembeli',[1,2,1,0,2,2],'#315c4d'],
 ['Retail walkthrough','Tur ritel',[0,1,1,1,0,1],'#644835'],
 ['Floor plan review','Tinjauan denah',[0,2,0,0,2,2],'#40464d']
];
const setup=document.createElement('div');setup.className='tourbar';
setup.innerHTML='<label>Preset <select id="preset">'+presets.map(([en,id],i)=>'<option value="'+i+'">'+tx(en,id)+'</option>').join('')+'<option value="custom" disabled>'+tx('Custom','Kustom')+'</option></select></label><label>'+tx('Brand colour','Warna merek')+' <input type="color" id="brandColour" value="#28352f"></label>';
app.querySelector('.grid').before(setup);
function render(){
 const meeting=idx('brief'),side=idx('side')?-1:1,h=idx('wall')?1.8:1.1,wood=[0xb58c66,0x40464b,0xe9ddcb][idx('finish')];
 el('summary').textContent=meeting?tx('Meeting layout · Four seats behind a privacy partition. Reception faces the open aisle.','Layout pertemuan · Empat kursi di balik partisi. Meja penerima tamu menghadap lorong.'):tx('Launch layout · Two product islands face the aisle. The rear display stays visible across the demonstration floor.','Layout peluncuran · Dua meja produk menghadap lorong. Layar belakang terlihat dari area demo.');
 if(!renderer){stage.innerHTML='<svg viewBox="0 0 400 330"><rect x="65" y="20" width="270" height="270" fill="#ddd2c2" stroke="#293646"/><rect x="'+(side>0?250:82)+'" y="220" width="60" height="28" fill="#ff7400"/><text x="80" y="60">6 × 6 m · '+local('Floor plan')+'</text><text x="95" y="140">'+(meeting?tx('Meeting table + 4 seats','Meja + 4 kursi'):tx('Product islands','Meja produk'))+'</text><text x="85" y="310">'+tx('Open aisle · schematic view','Lorong terbuka · denah skematis')+'</text></svg>';el('save').disabled=true;return}
 const dark=idx('lighting')===1,flat=idx('lighting')===2;const scene=new THREE.Scene();scene.background=new THREE.Color(dark?0x192329:0xc5c8c8);scene.fog=new THREE.FogExp2(scene.background,0.045);const camera=new THREE.PerspectiveCamera(39,1,.04,90);
 function mesh(geo,color,x,y,z,metal=0){const m=new THREE.Mesh(geo,flat?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,metalness:metal,roughness:.58}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m}
 const box=(x,y,z,w,h,d,c)=>mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z);
 const cyl=(x,y,z,r,h,c)=>mesh(new THREE.CylinderGeometry(r,r,h,36),c,x,y,z);
 box(0,-.2,0,60,.12,60,0xc7cacf);box(0,-.07,0,6,.14,6,0x484749);
 for(let i=0;i<25;i++)box(-2.88+i*.24,.015,0,.236,.03,6,i%3===0?0xc1ab91:0xcbb8a2);
 box(0,1.58,-2.93,6,3.16,.14,wood);box(-2.93,1.58,-1.55,.14,3.16,2.8,wood);
 for(let i=0;i<22;i++)box(-2.82+i*.088,1.56,-2.79,.042,3.08,.09,wood);
 // A printed backing panel identifies the lighting collection from the aisle.
 const panel=document.createElement('canvas');panel.width=1024;panel.height=320;const pen=panel.getContext('2d');
 const brand=el('brandColour').value;pen.fillStyle=brand;pen.fillRect(0,0,1024,320);
 const rgb=[1,3,5].map(i=>parseInt(brand.slice(i,i+2),16));pen.fillStyle=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>155?'#202020':'#fff1d5';pen.font='88px Georgia';pen.fillText('ATELIER  LUMEN',55,142);pen.font='26px Arial';pen.fillText(tx('LIGHTING COLLECTION','KOLEKSI PENCAHAYAAN'),60,216);
 const ink=new THREE.CanvasTexture(panel);ink.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1),new THREE.MeshBasicMaterial({map:ink}));sign.position.set(.65,2.26,-2.84);scene.add(sign);
 function luminous(m){if(!flat&&m.material.emissive){m.material.emissive.setHex(0xffbc76);m.material.emissiveIntensity=dark?2:.6}return m}
 function light(x,y,z,power){const glow=new THREE.PointLight(0xffca91,power,4,2);glow.position.set(x,y,z);scene.add(glow)}
 // Three pendant diffusers suspended at staggered heights.
 for(let i=0;i<3;i++){const x=-1.8+i*.65,y=2.25+i*.16;cyl(x,(3.13+y)/2,-1.42,.011,3.13-y,0x383934);cyl(x,y,-1.42,.115,.16,0x9b7951);
 const shade=luminous(mesh(new THREE.SphereGeometry(.23,32,20),0xffe5b9,x,y-.22,-1.42));shade.scale.set(1,.82,1);if(i===1)light(x,y-.4,-1.35,dark?15:4)}
 // Neighbour stands and lane striping establish the trade-show context.
 for(const x of [-9,9]){box(x,1.35,-5,4,2.7,.16,0xb1b6b1);box(x-2,1.35,-4,.12,2.7,2,0x959e9a)}
 box(0,-.095,4.65,33,.05,2.65,0x686b68);for(let x=-12;x<=12;x+=2)box(x,-.055,5.7,.7,.015,.045,0xc9c6b8);
 box(-.2,3.14,-2.67,5.56,.08,.42,0x30363c);box(-.2,3.08,-2.45,5.5,.035,.035,0xffc680);
 box(side*1.85,.54,1.85,1.55,1.04,.65,wood);box(side*1.85,.58,2.19,1.4,.72,.026,parseInt(brand.slice(1),16));box(side*1.85,1.1,1.85,1.65,.08,.76,0xf6f3ea);
 box(-side*1.66,h/2,-.05,1.9,h,.085,wood);
 if(meeting){cyl(0,.82,-1.15,.76,.08,0xeee5d8);cyl(0,.4,-1.15,.14,.8,0x42474a);for(let i=0;i<4;i++){let a=i*Math.PI/2,x=Math.cos(a),z=-1.15+Math.sin(a);cyl(x,.45,z,.29,.12,0xbd6942);cyl(x,.22,z,.09,.44,0x353a40);box(x+.22*Math.cos(a),.65,z+.22*Math.sin(a),.12+.37*Math.abs(Math.sin(a)),.4,.12+.37*Math.abs(Math.cos(a)),0xbd6942)}}
 else {
 for(const [x,z] of [[-1.25,.8],[.78,-.65]]){
 cyl(x,.47,z,.54,.9,0xbeb6a4);cyl(x,.95,z,.55,.06,0xeee6d8);
 cyl(x,1.02,z,.19,.075,0x78664e);cyl(x,1.3,z,.026,.54,0x685447);
 mesh(new THREE.CylinderGeometry(.12,.31,.27,48),0x9c7650,x,1.63,z,.35);
 luminous(cyl(x,1.49,z,.295,.025,0xffdda4));light(x,1.43,z,dark?7:2)
 }
 }
 const wash=new THREE.SpotLight(0xffc286,dark?55:17,6,.72,.68);wash.position.set(-2.2,.12,-2.32);wash.target.position.set(-2.25,2.05,-2.91);scene.add(wash,wash.target);
 // Stylised visitor at human scale, outside the booth boundary.
 cyl(-3.6,.46,3.15,.105,.84,0x596364);cyl(-3.6,1.15,3.15,.18,.6,0x717d78);mesh(new THREE.SphereGeometry(.134,16,12),0xbca58a,-3.6,1.62,3.15);
 const planterX = -side * 2.3; // Keep the planter across the aisle from reception.
 cyl(planterX,.32,1.95,.29,.6,0x434c53);for(let j=0;j<7;j++){let a=j*2.4;const leaf=mesh(new THREE.SphereGeometry(.25,12,8),0x566d4c,planterX+.17*Math.cos(a),.86+j*.055,1.95+.17*Math.sin(a));leaf.scale.set(.65,1.7,.7)}
 const sun=new THREE.DirectionalLight(dark?0x8cabc9:0xffecd2,dark?.65:2.5);sun.position.set(4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;scene.add(sun,new THREE.HemisphereLight(0xffffff,0xb7a38d,dark?.48:1.42));
 let v=idx('view');camera.position.fromArray([[5.5,1.65,8.4],[2.58,1.65,2.85],[0,11,.001]][v]);camera.lookAt(0,v===2?0:1,-.45);
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;if(camera.aspect<1.2&&v===0)camera.zoom=.78;camera.updateProjectionMatrix();renderer.shadowMap.enabled=true;stage.replaceChildren(renderer.domElement);renderer.render(scene,camera);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});sun.shadow.map?.dispose();ink.dispose();
}
function customized(){el('preset').value='custom';render()}
controls.forEach(([id])=>el(id).onchange=customized);
el('brandColour').oninput=customized;
el('preset').onchange=()=>{
 const preset=presets[Number(el('preset').value)];
 controls.forEach(([id],i)=>el(id).selectedIndex=preset[2][i]);
 el('brandColour').value=preset[3];render()
};
new ResizeObserver(render).observe(stage);render();

const briefControl=el('brief').closest('label');
app.querySelector('.grid').before(briefControl);
briefControl.style.maxWidth='420px';
el('save').onclick=()=>{
 const currentBrief=idx('brief'),currentView=idx('view');
 const sheet=document.createElement('canvas');sheet.width=1440;sheet.height=1060;
 const g=sheet.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1440,1060);
 function caption(text,x,y,size){g.fillStyle='#293646';g.font=size+'px Arial';g.fillText(text,x,y)}
 caption('CUBE STUDIO   /   6 × 6 m',36,52,30);
 try{
 for(let brief=0;brief<2;brief++){
 const x=36+brief*700;el('brief').selectedIndex=brief;
 caption(el('brief').value,x,102,27);
 for(const [row,view] of [0,2].entries()){
 el('view').selectedIndex=view;render();let im=renderer.domElement;
 const scale=Math.min(660/im.width,308/im.height);
 g.drawImage(im,x+(660-im.width*scale)/2,125+row*375,im.width*scale,im.height*scale);
 caption(el('view').value+(view===2?' · 6 × 6 m':''),x,458+row*375,20);
 }
 caption(brief?tx('1 table · 4 chairs','1 meja · 4 kursi'):tx('2 product islands · standing demo','2 meja produk · demo berdiri'),x,905,21);
 caption(local('Counter position')+' · '+el('side').value,x,944,20);
 caption(el('finish').value+'   /   '+el('wall').value+'   /   '+el('brandColour').value,x,982,20);
 }
 }finally{el('brief').selectedIndex=currentBrief;el('view').selectedIndex=currentView;render()}
 const link=document.createElement('a');link.href=sheet.toDataURL();link.download='Cube-Studio-layouts.png';link.click()
};

