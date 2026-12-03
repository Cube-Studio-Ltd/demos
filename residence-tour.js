const host=el('rescanvas'), plan=el('plan');
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})}catch{}
let stopIndex=0,depth=4,mode=1,frame=0,scene,roof,siteMark,staticMap;
const camera=new THREE.PerspectiveCamera(54,1,.08,1300);
const modes=()=>({flat:mode===0,night:mode===2});
const tvec=a=>new THREE.Vector3(...a);
const focus=new THREE.Vector3();
function draw(){if(!renderer||!scene)return;camera.lookAt(focus);renderer.render(scene,camera)}
function material(color,opts={}){
 return mode===0?new THREE.MeshBasicMaterial({color}):new THREE.MeshStandardMaterial({color,roughness:.72,...opts})
}
function mesh(group,geometry,mat,x,y,z){
 const obj=new THREE.Mesh(geometry,mat);obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;group.add(obj);return obj
}
function box(group,x,y,z,w,h,d,c,opts){
 const geo=new THREE.BoxGeometry(w,h,d),obj=mesh(group,geo,material(c,opts),x,y,z);
 if(mode===0&&w+h+d<60)obj.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0x776d60,transparent:true,opacity:.52})));
 return obj
}
function build(){
 if(scene){scene.traverse(m=>{if(m.isSprite)m.material.map?.dispose();else m.geometry?.dispose();m.material?.dispose();m.shadow?.map?.dispose()})}
 scene=new THREE.Scene();const {night}=modes();
 scene.background=new THREE.Color(night?0x424e68:0xd8dfdf);scene.fog=new THREE.FogExp2(scene.background,.002);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(833.22,833.22),new THREE.MeshBasicMaterial({map:staticMap,color:night?0x798296:0xffffff}));ground.rotation.x=-Math.PI/2;
 // Place the illustrative parcel on the open tract west of the main road in the aerial.
 const centre=parcelPoint(384,384);ground.rotateOnWorldAxis(new THREE.Vector3(0,1,0),bearing);
 ground.position.set(centre[0],-.23,centre[1]);scene.add(ground);neighbourhood(scene);
 const b=(...args)=>box(scene,...args);const plaster=0xe4d5bc,metal=0x514e44,stone=0xc3ab8e,wood=0x937052;
 b(6,-.11,4,20,.2,28,0xbda888);b(6,-.02,13.9,26,.08,4.3,0x76736e);
 b(6,.04,5,12,.08,10,0xd8c9b7);b(6,.005,-depth/2,12,.12,depth,0xc6b59c);
 for(let z=-.5;z>-depth;z-=.5)b(6,.068,z,12,.006,.012,0xab9c88);
 for(let x=.75;x<12;x+=.75)b(x,.068,-depth/2,.012,.006,depth,0xab9c88);
 b(6,.24,-depth-.06,12,.48,.12,stone);for(const x of [-.12,12.12])b(x,.43,-depth/2,.16,.86,depth,stone);
 b(5.2,.06,11,1.6,.1,2,0xd8c6ab);
 // Walls are assembled around actual voids, including the open sliding leaf.
 wallParts((axis,f,a,end,type)=>{
  function part(lo,hi,y,h,t,c,opts){let mid=(lo+hi)/2,len=hi-lo;return b(axis==='x'?mid:f,y,axis==='x'?f:mid,axis==='x'?len:t,h,axis==='x'?t:len,c,opts)}
  const H=layout.height;
  if(type==='wall'){part(a,end,H/2,H,.18,plaster);return}
  const top=type==='window'?2.45:2.55;part(a,end,(H+top)/2,H-top,.18,plaster);
  if(type==='window'||type==='slider'){
   const sill=type==='window'?.81:.08;
   if(type==='window')part(a,end,sill/2,sill,.18,plaster);
   const half=type==='slider'?(a+end)/2:a;
   part(half,end,(sill+top)/2,top-sill,.035,0xbed2ce,{transparent:true,opacity:.19,depthWrite:false,metalness:.25});
   for(const u of [half,end-.045])part(u,u+.045,(sill+top)/2,top-sill,.12,metal);
   for(const y of [sill,top-.04])part(a,end,y,.055,.12,metal)
  }else if(type==='entry'){const door=b(a+.09,1.24,f-.56,.09,2.46,1.12,wood);door.rotation.y=-.18}
 });
 roof=new THREE.Group();scene.add(roof);
 box(roof,6,3.16,5,12.4,.22,10.4,0xebe1ce);for(const z of [-.15,10.15])box(roof,6,3.39,z,12.4,.26,.15,plaster);
 for(const x of [-.13,12.13])box(roof,x,3.39,5,.16,.26,10.3,plaster);
 function furniture(o){
 const {type,x,z,w,d,h}=o;
 if(type==='table'||type.startsWith('chair')){
  b(x,h,z,w,.09,d,type==='table'?wood:0xb08260);for(const sx of [-1,1])for(const sz of [-1,1])b(x+sx*(w/2-.07),h/2,z+sz*(d/2-.07),.055,h,.055,metal);
  if(type!=='table')b(x,.68,z+(type==='chairN'?-1:1)*.22,w,.36,.06,wood);
  else for(const dx of [-.68,0,.68])for(const dz of [-.23,.23])mesh(scene,new THREE.CylinderGeometry(.13,.12,.028,24),material(0xf4e9d6),x+dx,h+.065,z+dz)
 }else{
  b(x,h/2,z,w,h,d,type==='bed'?0xb3b5a6:type==='sofa'?0x829085:wood);
  if(type==='counter'||type==='basin')b(x,h+.025,z,w+.04,.065,d+.03,0xe7ddcc);
  if(type==='bed')b(x,h+.08,z-.62,w*.7,.14,.42,0xf2ebe1)
 }
 }
 furnishing(depth).forEach(furniture);
 // Kitchen appliances, terrace framing and exterior planting give the route scale.
 b(.66,.98,1.7,.51,.03,.76,metal);b(.72,1.18,1.99,.045,.38,.045,metal);b(.8,1.36,1.99,.19,.04,.04,metal);
 for(let i=0;i<14;i++)b(4.6+i*.42,2.78,-.92,.10,.17,2.04,wood);
 for(const x of [4.6,10.04])b(x,1.34,-1.88,.12,2.68,.12,wood);
 for(const x of [.7,2,3.25,11.3]){b(x,.29,-.68,.83,.48,.84,stone);const shrub=mesh(scene,new THREE.IcosahedronGeometry(.52,1),material(0x778261),x,.78,-.68);shrub.scale.y=.8}
 function fixture(x,y,z,power){
  const shell=mesh(scene,new THREE.ConeGeometry(.24,.23,32),material(0x796248),x,y,z);
  mesh(scene,new THREE.CylinderGeometry(.215,.215,.025,32),material(0xffedc2,{emissive:0xffc87b,emissiveIntensity:night?2:.3}),x,y-.125,z);
  b(x,(2.98+y)/2,z,.014,2.98-y,.014,metal);
  if(night){const light=new THREE.PointLight(0xffd393,power,7,2);light.position.set(x,y-.18,z);light.castShadow=true;light.shadow.mapSize.set(256,256);light.shadow.bias=-.002;scene.add(light)}
 }
 fixture(7.4,2.42,-depth/2,35);fixture(2,2.67,1.55,22);fixture(8.7,2.64,2.5,24);
 for(const x of [4.3,6.3]){b(x,.42,10.92,.12,.84,.12,metal);b(x,.86,10.92,.14,.08,.14,0xffdfa6,{emissive:0xffcd82,emissiveIntensity:1});if(night){const l=new THREE.PointLight(0xffcb80,4,3);l.position.set(x,.92,10.92);scene.add(l)}}
 const sun=new THREE.DirectionalLight(night?0xb4cdff:0xffead3,night?.38:2.9);sun.position.set(-14,18,-10);sun.target.position.set(6,0,4);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,far:75});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;scene.add(sun,sun.target,new THREE.HemisphereLight(night?0x899abb:0xf3f4eb,0xa79071,night?.55:1.6));
 siteMark=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(parcel.map(([x,z])=>new THREE.Vector3(x,.5,z))),new THREE.LineBasicMaterial({color:0xff7400}));scene.add(siteMark)
 // A camera-facing marker keeps the furnished villa identifiable within the block.
 const badge=document.createElement('canvas');badge.width=384;badge.height=96;
 const ctx=badge.getContext('2d');ctx.fillStyle='#253541';ctx.fillRect(0,0,384,82);
 ctx.beginPath();ctx.moveTo(172,81);ctx.lineTo(192,96);ctx.lineTo(212,81);ctx.fill();
 ctx.fillStyle='white';ctx.font='bold 40px Arial';ctx.textAlign='center';
 ctx.fillText(tx('Show home','Rumah contoh'),192,54);
 const labelMap=new THREE.CanvasTexture(badge);labelMap.colorSpace=THREE.SRGBColorSpace;
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:labelMap,transparent:true,depthTest:false}));
 label.position.set(6,7,5);label.center.set(.5,0);label.scale.set(38,9.5,1);label.renderOrder=5;siteMark.add(label)

}
function applyView(i,animate){
 const [, ,pos,aim]=layout.stops[i],end=tvec(pos),target=tvec(aim);
 if(i===0){end.set(0,210,155).multiplyScalar(Math.max(1,1.4/camera.aspect));target.set(0,0,0)}
 if(i===4)end.z=-depth-1.2;
 roof.visible=i!==5;siteMark.visible=i===0;
 const from=camera.position.clone(),look=focus.clone(),started=performance.now();
 cancelAnimationFrame(frame);
 function move(now){
  const t=animate?Math.min(1,(now-started)/850):1,e=t*t*(3-2*t);
  camera.position.lerpVectors(from,end,e);focus.lerpVectors(look,target,e);draw();
  if(t<1)frame=requestAnimationFrame(move)
 }move(started)
}
function snapshot(d){
 depth=d;build();applyView(4,false);
 // Compare from exactly the same position, including the shallow-garden option.
 camera.position.set(11,3,-5.8);focus.set(7,1,-.9);draw();
 return renderer.domElement.toDataURL('image/jpeg',.88)
}
function compare(){
 const prev=depth,shots=renderer?[snapshot(4),snapshot(2)]:[];
 el('sheets').innerHTML=depths.map((d,i)=>'<article class="panel property">'+(shots[i]?'<img class="garden-shot" src="'+shots[i]+'" alt="'+tx('Garden view','Tampilan taman')+' '+d+' m">':'')+'<h2>'+('AB'[i])+' · 12 × '+d+' m</h2><p>'+tx('Clearance behind pulled-in chairs','Jarak dari belakang kursi yang dirapatkan ke batas taman')+' ≈ '+(d/2-.985).toFixed(2)+' m</p>'+planSVG(d)+'</article>').join('');
 depth=prev;if(renderer){build();applyView(stopIndex,false)}
}
const instructions=[
 tx('Explore a concept neighbourhood of 40 villas within the orange block. Follow the internal street to the furnished show home.','Kelilingi blok oranye berisi 40 vila konsep di atas citra satelit. Ikuti jalan lingkungan menuju rumah contoh berperabot.'),
 tx('Enter from the south through the timber door. The foyer connects directly to the living area.','Masuk dari selatan melalui pintu kayu. Foyer langsung terhubung dengan ruang keluarga.'),
 tx('From the counter, carry the plates east into the open dining space. All bedroom doors stay outside the serving route.','Dari meja dapur, bawa piring ke timur menuju ruang makan terbuka. Semua pintu kamar tidur berada di luar rute penyajian.'),
 tx('Look through the open half of the sliding door to the terrace. The chairs and table are the same pieces shown on the plan.','Lihat meja teras melalui sisi pintu geser yang terbuka. Kursi dan meja sama dengan yang terlihat pada denah.'),
 tx('Switch between 4 m and 2 m. The table stays the same size; watch the space behind the chairs. Try Evening to see the pendant over dinner.','Ganti antara 4 m dan 2 m. Ukuran meja tetap; perhatikan ruang di belakang kursi. Coba Senja untuk melihat penerangan meja.'),
 tx('Roof removed. Follow the route from the south door through the kitchen to the north terrace.','Atap dibuka. Telusuri rute dari pintu selatan melalui dapur ke teras utara.')
];
function update(animate=false){
 el('plan').innerHTML=planSVG(depth);
 [...el('stops').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===stopIndex));
 el('place').textContent=instructions[stopIndex];
 el('next').textContent=stopIndex<5?tx('Next','Lanjut')+' · '+tx(...layout.stops[stopIndex+1].slice(0,2)):tx('Compare gardens','Bandingkan taman');
 if(renderer)applyView(stopIndex,animate)
}
function go(i){stopIndex=i;update(!matchMedia('(prefers-reduced-motion: reduce)').matches)}
layout.stops.forEach(([en,id],i)=>{
 const button=document.createElement('button');button.textContent=tx(en,id);button.onclick=()=>go(i);el('stops').append(button);
 if(i>0){const jump=button.cloneNode(true);jump.onclick=()=>{go(i);host.scrollIntoView({block:'center'})};el('rooms').append(jump)}
});
el('next').onclick=()=>stopIndex<5?go(stopIndex+1):el('compare').scrollIntoView();
el('lightMode').options[1].text=tx('Daylight','Siang');el('lightMode').options[2].text=tx('Evening','Senja');el('lightMode').selectedIndex=1;
el('depth').onchange=e=>{depth=depths[e.target.selectedIndex];if(renderer)build();update()};
el('lightMode').onchange=e=>{mode=e.target.selectedIndex;compare();update()};
el('print').onclick=async()=>{await Promise.all([...el('sheets').querySelectorAll('img')].map(im=>im.decode().catch(()=>{})));window.print()};
if(renderer){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 host.append(renderer.domElement);
 staticMap=new THREE.TextureLoader().load(cityTextureURL,draw);staticMap.colorSpace=THREE.SRGBColorSpace;
 function size(){camera.aspect=host.clientWidth/host.clientHeight;camera.fov=camera.aspect<1.2?67:52;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(host.clientWidth,host.clientHeight,false)}
 size();new ResizeObserver(()=>{size();draw()}).observe(host)
}else host.textContent=tx('3D unavailable on this device. Explore the dimensioned plans below.','3D tidak tersedia di perangkat ini. Telusuri denah berdimensi di bawah.');
compare();update();
