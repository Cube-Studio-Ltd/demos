struct Scene{view:vec4f,birds:vec4f,goal:vec4f,mode:vec4f,spark:vec4f,wave:vec4f,rite:vec4f}
@group(0) @binding(0) var<uniform> u:Scene;
@vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0,1);
}
fn hash(p:vec2f)->f32{return fract(sin(dot(p,vec2f(127.1,311.7)))*43758.5453);}
fn noise(p:vec2f)->f32{let a=floor(p);let b=fract(p);let w=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2f(1,0)),w.x),mix(hash(a+vec2f(0,1)),hash(a+1.),w.x),w.y);}
fn mist(p:vec2f)->f32{return .55*noise(p)+.3*noise(p*2.1)+.15*noise(p*4.4);}
@fragment fn frag(@builtin(position) f:vec4f)->@location(0) vec4f {
 let uv=f.xy/u.view.xy;let aspect=u.view.x/u.view.y;let t=u.view.z;
 let center=select(vec2f(.75,.43),vec2f(.53,.32),u.mode.x>.5);
 let q=(uv-center)*vec2f(aspect,1.);let r=length(q);let a=atan2(q.y,q.x);
 let tint=mix(vec3f(.79,.19,.51),vec3f(.12,.78,.86),u.goal.z);
 var c=mix(vec3f(.04,.046,.12),vec3f(.19,.13,.24),uv.y)+tint*.18*mist(uv*4.+vec2f(t*.04,0.));
 let rot=a+t*.16;let edge=.117+.01*sin(a*5.-t)+.009*sin(a*9.+t*.8);
 c+=tint*(exp(-abs(r-edge)*240.)*.9+exp(-abs(r-edge)*24.)*.29);
 c+=vec3f(1.,.68,.35)*exp(-abs(r-edge-.014)*480.)*(.4+.6*pow(cos(rot*6.),2.));
 if(r<edge){c*=.26+.43*smoothstep(0.,edge,r);c+=tint*.19*pow(.5+.5*sin(8.*a+36.*r-t*2.),6.);}
 let star=fract(q*81.);let sd=hash(floor(q*81.));c+=vec3f(.85,.84,1.)*smoothstep(.967,1.,sd)*(1.-smoothstep(.02,.12,length(star-.5)));
 let hills=.69+.10*mist(vec2f(uv.x*4.,5.))+.025*sin(uv.x*14.);if(uv.y>hills){c=mix(c,vec3f(.09,.12,.18),.85);}
 if(uv.y>.82){let z=uv.y-.82;c=mix(vec3f(.24,.18,.30),vec3f(.065,.074,.13),z*5.);c+=tint*.35*noise(vec2f(uv.x*95.,uv.y*400.-t))*exp(-abs(uv.x-center.x)*8.);}
 let offset=uv.x*.99;let nearHill=.95-.06*sin(offset*7.)-.035*noise(vec2f(offset*20.,2.));if(uv.y>nearHill){c=vec3f(.035,.052,.084);}
 let cell=floor(uv.x*65.);let tree=.025+.06*hash(vec2f(cell,9.));let side=abs(fract(uv.x*65.)-.5)/65.;
 if(uv.y<nearHill && uv.y>nearHill-tree && side<(uv.y-nearHill+tree)*.12){c=vec3f(.045,.064,.094);}
 let impact=max(0.,1.-u.spark.z*1.6);let hit=(uv-u.spark.xy)*vec2f(aspect,1.);
 c+=tint*impact*exp(-abs(length(hit)-u.spark.z*.85)*70.);
 c*=1.-.35*smoothstep(.32,.76,length(uv-.5));return vec4f(c,1);
}
