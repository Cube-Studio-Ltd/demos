struct Scene {
  view:vec4f, birds:vec4f, goal:vec4f, mode:vec4f, spark:vec4f, wave:vec4f, rite:vec4f
}
@group(0) @binding(0) var<uniform> u:Scene;
@vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
  let x=f32((i<<1u)&2u); let y=f32(i&2u);
  return vec4f(x*2.-1.,y*2.-1.,0.,1.);
}
fn hash(p:vec2f)->f32 {return fract(sin(dot(p,vec2f(127.1,311.7)))*43758.5453);}
fn noise(p:vec2f)->f32 {
 let i=floor(p);let f=fract(p);let w=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2f(1,0)),w.x),mix(hash(i+vec2f(0,1)),hash(i+vec2f(1,1)),w.x),w.y);
}
fn cloud(p:vec2f)->f32 {return noise(p)*.55+noise(p*2.07)*.3+noise(p*4.21)*.15;}
fn seg(p:vec2f,a:vec2f,b:vec2f)->f32 {let d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
fn tri(p:vec2f,a:vec2f,b:vec2f,c:vec2f)->f32 {
 let ab=b-a;let bc=c-b;let ca=a-c;
 let s=sign(ab.x*(c.y-a.y)-ab.y*(c.x-a.x));
 let e=min(min(s*(ab.x*(p.y-a.y)-ab.y*(p.x-a.x))/length(ab),s*(bc.x*(p.y-b.y)-bc.y*(p.x-b.x))/length(bc)),s*(ca.x*(p.y-c.y)-ca.y*(p.x-c.x))/length(ca));
 return smoothstep(-.0007,.0007,e);
}
fn plumage(c0:vec3f,p:vec2f,t:f32,tint:vec3f)->vec3f {
 var c=c0;let flap=.040*sin(t*6.)+.026;
 let head=vec2f(.032,.009);let tail=vec2f(-.035,-.009);
 let wing=vec2f(-.028,flap);let tip=vec2f(-.084,flap+.024);
 let farWing=vec2f(.028,flap*.72+.022);
 c=mix(c,tint*.58,tri(p,vec2f(-.012,0),farWing,head));
 c=mix(c,tint*.34,tri(p,farWing,vec2f(.043,flap+.043),head));
 c=mix(c,vec3f(.048,.092,.16),tri(p,tail,head,wing));
 c=mix(c,tint*.84,tri(p,tail,wing,tip));
 c=mix(c,tint*.59,tri(p,tail,head,vec2f(.009,-.016)));
 c=mix(c,tint*.44,tri(p,tail,vec2f(-.064,-.026),vec2f(-.012,-.009)));
 c=mix(c,vec3f(.05,.10,.15),tri(p,tail,vec2f(-.062,-.006),vec2f(-.009,.003)));
 c=mix(c,tint,tri(p,head,vec2f(.045,.005),vec2f(.027,.004)));
 return c;
}
fn motes(p:vec2f,t:f32,n:f32)->f32 {
 let g=p*n;let cell=floor(g);let seed=hash(cell);
 let pos=vec2f(.5+.33*sin(seed*43.+t*.34),.5+.33*cos(seed*28.+t*.45));
 return (1.-smoothstep(.012,.046,length(fract(g)-pos)))*smoothstep(.70,.99,seed)*(.65+.35*sin(seed*99.+t));
}
@fragment fn frag(@builtin(position) f:vec4f)->@location(0) vec4f {
 let uv=vec2f(f.x/u.view.x,1.-f.y/u.view.y);let aspect=u.view.x/u.view.y;
 let t=u.view.z;let p=vec2f(uv.x*aspect,uv.y);let chapter=u.goal.w;
 let warm=u.mode.w;let horizon=.30;
 let sun=vec2f(.72*aspect,.67);let d=length(p-sun);
 var c=mix(vec3f(.94,.54,.39),vec3f(.084,.16,.29),smoothstep(.25,1.,uv.y));
 c=mix(c,vec3f(.26,.38,.49),.17*chapter);
 let haze=cloud(p*vec2f(2.3,8.)+vec2f(t*.012,0));
 c=mix(c,vec3f(.91,.72,.61),smoothstep(.43,.81,haze)*.45);
 let aurora=sin(p.x*3.8+t*.18)*.065+sin(p.x*7.1-t*.12)*.022;
 let curtain=exp(-abs(uv.y-.74-aurora)*15.)*(.55+.45*noise(vec2f(p.x*34.,t*.15)));
 c+=vec3f(.14,.47,.38)*curtain*(.13+.48*chapter+warm*.4);
 c+=vec3f(.40,.24,.09)*exp(-d*8.);
 c=mix(c,vec3f(1.,.86,.63),1.-smoothstep(.058,.059,d));
 let stars=motes(p+vec2f(.3,.2),t*.14,49.)*smoothstep(.50,.9,uv.y);
 c+=stars*vec3f(.92,.81,.65);
 let ridge1=.39+.10*cloud(vec2f(p.x*3.,1.))+.043*sin(p.x*8.);
 let ridge2=.32+.09*cloud(vec2f(p.x*5.,3.))+.025*cos(p.x*12.);
 c=mix(c,vec3f(.46,.41,.48),1.-smoothstep(ridge1-.001,ridge1+.001,uv.y));
 c=mix(c,vec3f(.25,.32,.39),1.-smoothstep(ridge2-.001,ridge2+.001,uv.y));
 if(uv.y<horizon){
   let depth=(horizon-uv.y)/horizon;
   c=mix(vec3f(.49,.54,.57),vec3f(.063,.18,.24),pow(depth,.66));
   let wave=noise(vec2f(p.x*87.+sin(uv.y*77.+t),uv.y*287.-t*1.4));
   let reflect=exp(-abs(p.x-sun.x+sin(uv.y*145.+t)*.018)/(depth*.22+.018));
   c+=vec3f(1.,.68,.33)*reflect*smoothstep(.36,.79,wave)*.85;
   c+=vec3f(.17,.32,.32)*smoothstep(.76,.96,wave);
 }
 let lx=.78*aspect;let island=.29+.06*exp(-abs(p.x-lx)*5.)+.016*noise(vec2f(p.x*40.,3.));
 let shore=abs(p.x-lx);
 if(shore<.28 && uv.y<island && uv.y>.273+shore*.11){
   c=mix(vec3f(.11,.16,.20),vec3f(.31,.34,.30),smoothstep(island-.018,island,uv.y));
 }
 let tower=p-vec2f(lx,.34);
 if(tower.y>0. && tower.y<.16 && abs(tower.x)<.021-.054*tower.y){
   let stripe=select(1.,.55,tower.y>.076 && tower.y<.105);
   c=mix(vec3f(.45,.32,.29),vec3f(.95,.81,.63),smoothstep(-.019,.020,tower.x))*stripe;
   if(abs(tower.x-.002)<.003 && abs(tower.y-.126)<.009){c=vec3f(.11,.19,.24);}
 }
 let lamp=p-vec2f(lx,.507);let beacon=.18+warm*.8;
 if(abs(lamp.x)<.020 && abs(lamp.y)<.010){c=vec3f(1.,.75,.34);}
 c=mix(c,vec3f(.17,.22,.26),tri(lamp,vec2f(-.027,.010),vec2f(.027,.010),vec2f(0,.034)));
 let beam=abs(lamp.y-.08*lamp.x*sin(t*.83));
 c+=vec3f(.86,.54,.22)*beacon*(1.-smoothstep(.001,.006+abs(lamp.x)*.105,beam))*exp(-abs(lamp.x)*2.7);
 c+=vec3f(.75,.45,.14)*beacon*exp(-length(lamp)*40.);
 if(warm>.98){
   let a=atan2(lamp.y,lamp.x);let rays=pow(max(0.,cos(a*7.+t*.5)),18.);
   c+=vec3f(1.,.68,.29)*rays*exp(-length(lamp)*6.)*.7;
   for(var j=0;j<7;j++){
     let k=f32(j);let bird=vec2f(fract(t*.046+k*.137)*aspect,.62+.12*sin(k*4.+t*.43));
     c=plumage(c,(p-bird)*3.5,t*.78+k,vec3f(.93,.74,.46));
   }
 }
 // Paper-cut pines and a sloping foreground headland.
 let ground=.075+.13*pow(1.-uv.x,4.)+.038*noise(vec2f(p.x*10.,8.));
 if(uv.y<ground){c=vec3f(.052,.124,.145)+.024*noise(p*48.);}
 let treeCell=floor(p.x*46.);let h=hash(vec2f(treeCell,7.))*.062+.018;
 let tx=abs(fract(p.x*46.)-.5)/46.;let ty=uv.y-ground;
 if(ty>-.005 && ty<h && tx<(h-ty)*.19){c=vec3f(.068,.15,.17);}
 c+=motes(p,t,18.)*vec3f(.91,.72,.33);
 if(u.mode.x>.5 && u.mode.x<1.5 && u.rite.x<.5){
   let r=(uv-u.goal.xy)*vec2f(aspect,1.);let radius=.048+.003*sin(t*4.);
   let a=atan2(r.y,r.x);let edge=abs(length(r)-radius);
   let tint=mix(vec3f(1.,.66,.22),vec3f(.35,.97,.90),u.goal.z);
   c+=tint*(.30*exp(-length(r)*22.)+.8*exp(-edge*680.)*(.52+.48*pow(cos(a*3.-t),2.)));
   let diamond=abs(r.x)+abs(r.y)*.66;
   c=mix(c,tint,.94*(1.-smoothstep(.010,.012,diamond)));
 }
 let birds=i32(u.mode.y);
 for(var k=0;k<2;k++){if(k>=birds){break;}
   var b=u.birds.xy;var pulse=u.wave.x;var tint=vec3f(1.,.71,.35);
   if(k==1){b=u.birds.zw;tint=vec3f(.35,.91,.90);pulse=u.wave.y;}
   let bp=(uv-b)*vec2f(aspect,1.);
   let tail=vec2f(bp.x,bp.y+.009*sin(bp.x*48.+t*4.)-.04*bp.x);
   if(bp.x<0.){c+=tint*.47*exp(bp.x*19.)*exp(-abs(tail.y)*175.);}
   c+=tint*.16*exp(-length(bp)*37.);
   if(pulse>=0. && pulse<.65){c+=tint*exp(-abs(length(bp)-pulse*.29)*240.)*(1.-pulse/.65);}
   c=plumage(c,bp,t+f32(k),tint);
 }
 let age=u.spark.z;
 if(age>=0. && age<1.5){
   let q=(uv-u.spark.xy)*vec2f(aspect,1.);let dist=length(q);
   let origin=u.spark.xy*vec2f(aspect,1.);let destination=vec2f(lx,.507);
   // A captured lantern follows a high arc back to the lens.
   let along=clamp(age*.95,0.,1.);let curve=mix(origin,destination,along)+vec2f(0.,.18*sin(along*3.14159));
   c+=vec3f(1.,.80,.39)*exp(-length(p-curve)*130.)*(1.-age/1.5)*1.7;
   for(var j=1;j<=6;j++){let z=max(0.,along-f32(j)*.024);
     let tail=mix(origin,destination,z)+vec2f(0.,.18*sin(z*3.14159));
     c+=vec3f(.67,.49,.23)*exp(-length(p-tail)*220.)*(1.-f32(j)/7.)*(1.-age/1.5);
   }
   let rays=pow(.5+.5*cos(atan2(q.y,q.x)*18.+.4*sin(t)),12.);
   c+=vec3f(1.,.77,.40)*exp(-dist*9.)*(1.-age/1.5)*(rays*.85+exp(-abs(dist-.25*age)*190.));
   let sector=floor((atan2(q.y,q.x)+3.14159)*3.8197);
   let dir=(sector+.5)/3.8197-3.14159;
   let seed=hash(vec2f(sector,3.));let speed=.11+.18*seed;
   let particle=vec2f(cos(dir),sin(dir))*age*speed+vec2f(0.,-.045*age*age);
   c+=mix(vec3f(1.,.60,.29),vec3f(.43,.95,.88),seed)*exp(-length(q-particle)*330.)*(1.5-age);
 }
 if(u.rite.x>.5 && u.mode.x==1.){
   let center=vec2f(.52*aspect,.54);let q=p-center;
   let amber=vec3f(1.,.49,.12);let jade=vec3f(.19,.96,.87);
   let power=u.rite.y;let age=u.rite.z;
   if(u.rite.x<2.5){
     c*=1.-.36*power;
     for(var j=0;j<2;j++){
       let second=j==1;let b=select(u.birds.xy,u.birds.zw,second)*vec2f(aspect,1.);
       let tint=select(amber,jade,second);
       let on=f32((u32(u.rite.w)>>u32(j))&1u);
       let ab=center-b;let axis=normalize(ab+vec2f(.00001));let side=vec2f(-axis.y,axis.x);
       let h=clamp(dot(p-b,ab)/max(dot(ab,ab),.0001),0.,1.);
       let offset=sin(h*16.-t*6.+f32(j)*2.)*.022*sin(h*3.14159);
       let line=length(p-mix(b,center,h)-side*offset);
       c+=tint*(.12+.9*on)*exp(-line*(185.+80.*power));
     }
     let d=length(q);let angle=atan2(q.y,q.x);
     let rune=abs(d-(.092-.042*power+.005*sin(angle*6.+t)));
     c+=mix(amber,jade,.5+.5*sin(angle+t))*exp(-rune*410.)*(.5+power);
     c+=vec3f(1.,.85,.54)*exp(-d*(31.-power*8.))*(.45+power);
   }else{
     let fade=1.-smoothstep(2.65,3.6,age);
     let scale=(.12+.88*smoothstep(0.,.85,age))*min(aspect,1.45)*(.87+.085*chapter);
     let birdCenter=center+vec2f(.07*sin(age*1.7),.04+age*.035);
     let bird=(p-birdCenter)/scale;let v=vec2f(abs(bird.x),bird.y);
     let beat=sin(age*5.)*.12;let tint=mix(amber,jade,smoothstep(-.085,.085,bird.x));
     c*=1.-.33*fade;c+=tint*.45*exp(-length(bird)*6.)*fade;
     // Layered flight feathers unfold from the shoulders on both sides.
     for(var j=0;j<8;j++){
       let k=f32(j)/7.;let root=vec2f(.012+.045*k,.022-.075*k);
       let elbow=vec2f(.16-.056*k,.11+beat-.14*k);
       let tip=vec2f(.34-.112*k,.192+beat*(1.+k*.28)-.29*k);
       let ridge=elbow+vec2f(.018,-.036);
       let foil=max(tri(v,root,elbow,ridge),tri(v,elbow,tip,ridge));
       c=mix(c,tint*(.47+.49*(1.-k)),foil*fade);
       c+=tint*exp(-seg(v,elbow,tip)*640.)*.73*fade;
     }
     let body=tri(v,vec2f(0,.092),vec2f(.033,.004),vec2f(0,-.115));
     c=mix(c,vec3f(1.,.92,.71),body*fade);
     let neck=tri(bird,vec2f(-.020,.029),vec2f(.010,.112),vec2f(.018,.050));
     let head=tri(bird,vec2f(.010,.112),vec2f(.049,.088),vec2f(.002,.077));
     let crest=tri(bird,vec2f(.016,.104),vec2f(-.023,.144),vec2f(.002,.087));
     c=mix(c,vec3f(1.,.84,.43),max(neck,max(head,crest))*fade);
     for(var j=0;j<3;j++){
       let k=f32(j);let trailX=.015+k*.025+.024*sin(bird.y*16.+age*3.+k*.9);
       let width=abs(v.x-trailX*smoothstep(.04,.25,-bird.y));
       let lengthMask=smoothstep(.05,.10,-bird.y)*(1.-smoothstep(.15+k*.038,.22+k*.04,-bird.y));
       c+=tint*exp(-width*280.)*lengthMask*fade;
     }
     let tail=abs(v.x-(.018+.014*sin(bird.y*30.+age*5.))*(-bird.y*6.));
     if(bird.y<-.06){c+=tint*exp(-tail*170.)*exp((bird.y+.06)*11.)*fade;}
     let dist=length(q);let angle=atan2(q.y,q.x);
     c+=tint*exp(-abs(dist-age*.65)*100.)*fade;
     if(chapter>1.5){
       let crown=.34+.032*cos(angle*12.-age*2.);
       c+=mix(jade,amber,.5+.5*cos(angle*3.))*exp(-abs(dist-crown)*250.)*fade*smoothstep(.35,1.,age);
     }
     let spoke=floor((angle+3.14159)*7.64);let seed=hash(vec2f(spoke,8.));
     let a=(spoke+.5)/7.64-3.14159;let shard=vec2f(cos(a),sin(a))*(.08+.33*seed)*age;
     c+=tint*exp(-length(q-shard)*180.)*fade;
     c+=vec3f(.50,.39,.28)*exp(-dist*4.-age*6.);
   }
 }
 c*=1.-.24*smoothstep(.37,.77,length(uv-vec2f(.5)));
 if(u.mode.x<.5){c*=.67+.33*smoothstep(.1,.72,uv.x);}
 c+=(hash(floor(f.xy))-.5)*.018;
 return vec4f(c,1.);
}
