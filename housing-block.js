/* Control points digitised in the bundled 768 px aerial, just inside the curb. */
const tractPixels=[[55,350],[286,251],[335,340],[101,449]];
const mapScale=833.22/768,anchorPixel=[183,350];
const bearing=Math.atan2(tractPixels[1][1]-350,tractPixels[1][0]-55);
function parcelPoint(px,py){
 const x=(px-anchorPixel[0])*mapScale,z=(py-anchorPixel[1])*mapScale;
 return [x*Math.cos(bearing)+z*Math.sin(bearing),-x*Math.sin(bearing)+z*Math.cos(bearing)]
}
const parcel=tractPixels.map(p=>parcelPoint(...p));
function neighbourhood(scene){
 const parts=new Map(),matrix=new THREE.Matrix4();
 function block(x,y,z,w,h,d,color){
  if(!parts.has(color))parts.set(color,[]);
  matrix.makeScale(w,h,d).setPosition(x,y,z);parts.get(color).push(matrix.clone())
 }
 const outline=new THREE.Shape();parcel.forEach(([x,z],i)=>i?outline.lineTo(x,-z):outline.moveTo(x,-z));outline.closePath();
 const surface=new THREE.Mesh(new THREE.ShapeGeometry(outline),material(0xcfbc9f));surface.rotation.x=-Math.PI/2;surface.position.y=-.16;scene.add(surface);
 // Streets and pavements are inset from the satellite boundary.
 for(const z of [-34,14,42]){
  block(1,-.09,z,225,.09,6.8,0xc1b5a2);block(1,-.03,z,225,.05,4.8,0x79746e)
 }
 for(const x of [-108,108])block(x,-.025,4,4.8,.055,81,0x79746e);
 // Eastern entrance connects the internal spine to the bounding street.
 const east=parcel[1][0]+(14-parcel[1][1])*(parcel[2][0]-parcel[1][0])/(parcel[2][1]-parcel[1][1]);
 block((108+east)/2,-.035,14,east-108,.05,4.8,0x79746e);
 for(const [row,z] of [-42,-22,5,28].entries())for(let col=0;col<10;col++){
  const x=6+(col-5)*20;
  if(row===2&&col===5)continue;
  const shade=[0xdac6a5,0xe6d6b9,0xc8ad8c][(row+col)%3];
  block(x,.0,z,18,.1,17,0xc4b394);block(x,1.5,z,12,3,10,shade);
  block(x,3.12,z,12.4,.24,10.4,0xf0e0c4);block(x,3.34,z-5.1,12.4,.3,.18,shade);
  block(x-3,3.48,z-1,4,.53,4.8,shade);
  for(const off of [-3.8,0,3.8])block(x+off,1.55,z+5.07,2.25,1.4,.12,0x696e66);
  block(x-3,.15,z-6.8,7,.22,2.8,0x8c9773)
 }
 for(const [color,items] of parts){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material(color),items.length);items.forEach((mat,i)=>m.setMatrixAt(i,mat));m.receiveShadow=m.castShadow=true;scene.add(m)}
}
