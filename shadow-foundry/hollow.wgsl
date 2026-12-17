struct View {vp:mat4x4f, eye:vec4f, env:vec4f}
@group(0) @binding(0) var<uniform> view:View;
struct Obj{model:mat4x4f,tint:vec4f}
@group(0) @binding(1) var<storage,read> objs:array<Obj>;
struct Vary{@builtin(position) pos:vec4f,@location(0) n:vec3f,@location(1) p:vec3f,@location(2) col:vec4f}
@vertex fn vert(@location(0) pos:vec3f,@location(1) normal:vec3f,@builtin(instance_index)i:u32)->Vary{
 let o=objs[i];var p=o.model*vec4f(pos,1);var v:Vary;
 if(o.tint.a<0.){
  let wave=sin(p.x*.64+p.z*.41+view.eye.w*2.7);
  p.x+=pos.y*(.35+.36*wave);p.z+=pos.y*.2*wave;
 }
 v.pos=view.vp*p;v.p=p.xyz;
 v.n=normalize((o.model*vec4f(normal,0)).xyz);v.col=o.tint;
 if(o.tint.a<0.){
  v.n=vec3f(0.,1.,0.);
  v.col=vec4f(mix(vec3f(.17,.42,.19),vec3f(.85,.93,.36),pos.y*1.05),0.);
 }
 return v;
}
@fragment fn frag(v:Vary)->@location(0) vec4f{
 let light=dot(normalize(v.n),normalize(vec3f(-.58,.78,.35)));
 let diffuse=select(select(.48,.72,light>-.2),1.12,light>.38);
 let d=length(v.p-view.eye.xyz);
 let edge=pow(1.-abs(dot(normalize(v.n),normalize(view.eye.xyz-v.p))),3.);
 var c=v.col.rgb*diffuse+vec3f(.19,.055,.10)*edge;
 if(view.env.z>.5){
  let variation=noise(v.p.xz*.09)*.15+noise(v.p.xz*.34)*.06;
  c=v.col.rgb*(.72+max(0.,light)*.44)+vec3f(.03,.05,.08);
  if(abs(v.p.y)<.012){c*=.86+variation;}
  c=mix(c,v.col.rgb*1.34,v.col.a);
  return vec4f(mix(c,vec3f(.85,.94,.93),smoothstep(32.,295.,d)*.96),1.);
 }
 c=mix(c,v.col.rgb*(1.2+.18*sin(view.eye.w*3.+v.p.y)),v.col.a);
 c+=vec3f(.12,.05,.20)*max(0.,v.n.y);c=mix(c,vec3f(.40,.18,.32),1.-exp(-d*.0032));
 return vec4f(c,1);
}
struct Sky{@builtin(position) pos:vec4f,@location(0) uv:vec2f}
@vertex fn skyV(@builtin(vertex_index)i:u32)->Sky{let xy=vec2f(f32((i<<1u)&2u),f32(i&2u));var v:Sky;v.pos=vec4f(xy*2.-1.,.99999,1);v.uv=xy;return v;}
fn hash(p:vec2f)->f32{return fract(sin(dot(p,vec2f(127.1,311.7)))*43758.545);}
fn noise(p:vec2f)->f32{let a=floor(p);let f=fract(p);let b=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2f(1,0)),b.x),mix(hash(a+vec2f(0,1)),hash(a+1.),b.x),b.y);}
@fragment fn skyF(v:Sky)->@location(0) vec4f{
 let uv=v.uv;let t=view.eye.w;let x=uv.x*view.env.x+view.env.y*.23;
 let fog=noise(vec2f(x*3.+t*.033,uv.y*7.))*.65+noise(vec2f(x*9.,uv.y*20.+t*.05))*.35;
 if(view.env.z>.5){
  var day=mix(vec3f(.99,.92,.72),vec3f(.20,.61,.88),smoothstep(.32,1.,uv.y));
  day=mix(day,vec3f(1.,.98,.91),smoothstep(.57,.73,fog)*.88);
  let sun=length(vec2f((uv.x-.73)*view.env.x,uv.y-.84));
  return vec4f(day+vec3f(.44,.29,.10)*exp(-sun*7.)+.52*(1.-smoothstep(.048,.051,sun)),1.);
 }
 var c=mix(vec3f(.78,.33,.35),vec3f(.078,.035,.15),smoothstep(.18,.99,uv.y));
 let q=vec2f((uv.x-.71)*view.env.x,uv.y-.76);let r=length(q);
 c+=vec3f(.64,.23,.11)*exp(-r*7.);
 c=mix(c,vec3f(1.,.69,.42)-fog*.13,1.-smoothstep(.082,.083,r));
 c+=vec3f(.18,.10,.20)*fog;c+=vec3f(.9,.49,.40)*exp(-abs(r-.099)*520.);
 let veil=smoothstep(.49,.85,fog);c=mix(c,vec3f(.27,.14,.29),veil*.57);
 let stars=fract(vec2f(x,uv.y)*113.);c+=vec3f(.8,.72,.8)*step(.983,hash(floor(vec2f(x,uv.y)*113.)))*(1.-smoothstep(.015,.10,length(stars-.5)));
 return vec4f(c,1);
}
