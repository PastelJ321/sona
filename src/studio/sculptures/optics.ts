export const vertexShader = `
attribute float depth;
varying vec3 wn,wp;
varying vec2 st;
varying float thickness;
void main(){
 st=uv;
 thickness=depth;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 wn=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}
`;
export const fragmentShader = `
varying vec3 wn,wp;
varying vec2 st;
varying float thickness;
uniform sampler2D backdrop;
uniform float transmission, mirrorPass, secondary, cutout;
uniform vec2 resolution;
float strip(float x,float w){float aa=min(.06,fwidth(x)*.47);return 1.-smoothstep(.45*w-aa,w+aa,abs(x));}
// Analytic studio light cards reflected in a curved surface.
vec3 studio(vec3 ray){
 float h=ray.y+.23*ray.x;
 vec3 c=mix(vec3(.015,.08,.19),vec3(.41,.81,1.0),smoothstep(-.87,-.1,h));
 c=mix(c,vec3(1.,.96,.91),smoothstep(-.08,.025,h));
 c=mix(c,vec3(.17,.47,.85),smoothstep(.1,.94,h));
 c*=1.-.97*strip(h+.17,.095);
 c+=vec3(3.,3.6,4.)*strip(h-.54,.088);
 c+=vec3(6.)*strip(h-.655,.012);
 c+=vec3(1.,.51,.26)*strip(h+.59,.14);
 c+=vec3(5.,4.8,4.2)*strip(ray.x-.55*ray.z+.27,.098)*smoothstep(-.4,.5,h);
 return c;
}
void main(){
 vec3 n=normalize(wn),v=normalize(cameraPosition-wp);
 if(dot(n,v)<0.) n=-n;
 float nv=max(.001,dot(n,v));
 float rim=smoothstep(.83,1.,abs(st.y));
 float f=.042+.958*pow(1.-nv,5.);
 vec3 r=reflect(-v,n);
 vec3 t=refract(-v,n,1./1.49);
 float lengthInGlass=thickness*(1.+rim*1.3)/max(.17,nv);
 float warm=smoothstep(.52,.76,st.x+.15*st.y)*(1.-smoothstep(.73,.9,st.x));
 warm=mix(warm,.7,secondary);
 vec3 pigment=mix(vec3(6.8,2.4,.12),vec3(.06,3.21,5.8),warm);
 vec3 env=studio(r);
 vec3 through=studio(normalize(t-.51*n));
 if(transmission>0. && mirrorPass<.5){
   vec2 offset=(t.xy+v.xy)*(.09+lengthInGlass*.17);
   vec2 coord=gl_FragCoord.xy/resolution+offset;
   vec3 scene=texture2D(backdrop,coord).rgb;
   if(transmission>.75){
    scene.r=texture2D(backdrop,coord+offset*.016).r;
    scene.b=texture2D(backdrop,coord-offset*.016).b;
   }
   through=mix(through,scene,.74-.37*rim);
 }
 vec3 absorb=exp(-pigment*lengthInGlass);
 if(cutout>.5){
  through=mix(through,vec3(.965,.985,1.),.56-.28*rim);
 }
 vec3 c=mix(through*absorb,env,f);
 c+=env*(.05+rim*.049)+vec3(.45,.65,.7)*strip(r.y+.22*r.x-.34,.03);
 float darkBand=.43*strip(r.y+.15,.04);
 c=mix(c,vec3(.018,.08,.19),darkBand);
 float alpha=1.;
 if(cutout>.5 && cutout<1.5){
  float specLum=clamp(max(env.r,max(env.g,env.b))*.38,0.,1.);
  float tintDensity=1.-min(absorb.r,min(absorb.g,absorb.b));
  alpha=clamp(.66+.26*f+.28*rim+.2*tintDensity+.24*specLum+.35*darkBand,.72,.99);
 }
 gl_FragColor=vec4(c,alpha);
 #include <colorspace_fragment>
}
`;
