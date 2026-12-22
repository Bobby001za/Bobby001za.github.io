/* Interactive laptop: small WebGL2 renderer, no libraries. Model and room come from Blender (see lab/). */
(function(){
'use strict';
const root=document.getElementById('labstage');if(!root)return;
const BASE=root.dataset.base||'assets/lab/',cv=root.querySelector('canvas'),$q=s=>document.querySelector(s);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fail=()=>{root.classList.add('nogl');const l=root.querySelector('.labload');if(l)l.textContent='3D view needs a newer browser'};
let started=false;
const lazy=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)&&!started){started=true;lazy.disconnect();start().catch(err=>{console.error(err);fail()})}},{rootMargin:'120px'});
lazy.observe(root);
async function start(){
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return fail();
const HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
const pic=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=BASE+u});
const raw=u=>fetch(BASE+u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r});
const faces=['room_px.jpg','room_nx.jpg','room_pz.jpg','room_nz.jpg','room_py.jpg','room_ny.jpg'];
const [J,bin,desk,...cube]=await Promise.all([raw('laptop.json').then(r=>r.json()),raw('laptop.bin').then(r=>r.arrayBuffer()),pic('desk.jpg'),...faces.map(pic)]);
if(document.fonts&&document.fonts.load)await Promise.race([Promise.all(['600 40px Manrope','500 40px "JetBrains Mono"','700 40px Unbounded'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const K=J.keys,NK=K.length;

/* ---------- shaders ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
uniform float uT,uMode,uPower;uniform vec4 uR[8];
vec3 hsv(float h){return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);}
vec3 grad(float x){float u=clamp(x/.356+.5,0.,1.);
  if(uMode>.5&&uMode<1.5)return pow(mix(vec3(1.),hsv(fract(u*.75-uT*.14)),.88),vec3(1.6))*uPower;
  u=clamp(u+.07*sin(uT*.7+u*5.),0.,1.);
  vec3 a=vec3(0.,.78,1.),b=vec3(.20,.16,1.),c=vec3(.95,.16,.92);
  return (u<.48?mix(a,b,smoothstep(0.,.48,u)):mix(b,c,smoothstep(.48,1.,u)))*uPower;}
float ripple(vec2 p){float s=0.;for(int i=0;i<8;i++){float a=uR[i].z;if(a<0.||a>1.3)continue;float d=length(p-uR[i].xy);s+=(exp(-pow((d-a*.22)/.013,2.))*.9+exp(-d*d/.00022)*1.4)*(1.-a/1.3);}return s;}
`;
const ROOM=`uniform samplerCube uEnv;
const vec3 CAP=vec3(0.,0.,.22);
vec3 envc(vec3 d,float l){vec3 c=textureLod(uEnv,d.xzy,l).rgb;return c*(1.+1.3*smoothstep(.62,.8,min(c.r,min(c.g,c.b))));}
/* where does a ray leave the room, seen again from the capture point */
float slab(vec3 p,vec3 d,vec3 lo,vec3 hi){vec3 a=(lo-p)/d,b=(hi-p)/d,n=min(a,b),f=max(a,b);float t=max(n.x,max(n.y,n.z)),e=min(f.x,min(f.y,f.z));return t>0.&&t<e?t:1e9;}
vec3 roomDir(vec3 p,vec3 d){
  /* things standing on the desk get their own simple shape so they keep their form: PC and monitor */
  float s=slab(p,d,vec3(.70,.14,.0),vec3(1.0,.66,.47));
  vec2 m0=vec2(-1.08,.285),mt=normalize(vec2(.58,.195)),mn=vec2(mt.y,-mt.x);float tm=dot(m0-p.xy,mn)/dot(d.xy,mn);vec3 qm=p+d*tm;float um=dot(qm.xy-m0,mt);
  if(tm>0.&&um>0.&&um<.612&&qm.z>.095&&qm.z<.465)s=min(s,tm);
  if(s<1e8)return p+d*s-CAP;
  if(d.z<-1e-4){float t=-p.z/d.z;vec3 q=p+d*t;if(t>0.&&q.x>-1.5&&q.x<1.2&&q.y>-.49&&q.y<.86)return q-CAP;}
  vec3 lo=vec3(-4.9,-7.4,-.735),hi=vec3(4.6,3.2,1.96),t3=max((lo-p)/d,(hi-p)/d);
  float t=min(t3.x,min(t3.y,t3.z));return p+d*t-CAP;}
`;
const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aP;layout(location=1)in vec2 aPM;layout(location=2)in vec4 aN;layout(location=3)in vec2 aUV;layout(location=4)in float aK;
uniform mat4 uVP;uniform mat4 uM;uniform float uLid;uniform vec2 uPiv;uniform vec4 uK[28];uniform float uScl;
out vec3 vP,vW,vN;out vec2 vUV;out float vAO;flat out int vMat,vKey;out float vPr;
void main(){vec3 p=aP*uScl,n=aN.xyz;vP=p;vMat=int(aPM.y+.5);vKey=int(aK+.5);vPr=0.;
  int part=int(aPM.x+.5);
  if(part==2){int k=vKey-1;vPr=uK[k>>2][k&3];p.z-=vPr*.00125;}
  if(part==1){float c=cos(-uLid),s=sin(-uLid);vec2 q=p.yz-uPiv;p.yz=uPiv+vec2(q.x*c-q.y*s,q.x*s+q.y*c);n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);}
  vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=mat3(uM)*n;vUV=aUV;vAO=aN.w*.5+.5;gl_Position=uVP*w;}`;
const FS=COMMON+ROOM+`
in vec3 vP,vW,vN;in vec2 vUV;in float vAO;flat in int vMat,vKey;in float vPr;out vec4 o;
uniform vec3 uCam,uScrC,uScrN,uScrL;uniform float uOpen,uFlip,uCaps;uniform sampler2D uAtlas,uScreen,uLidT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW);if(dot(N,V)<0.&&!gl_FrontFacing)N=-N;
  vec3 bc=vec3(.018,.018,.022);float ro=.42,me=0.,ao=vAO;vec3 em=vec3(0.);vec3 g=grad(vP.x);float rp=0.;
  int m=vMat;float grain=0.;
  if(m==0){bc=vec3(.011,.011,.014);ro=.40;grain=1.;}
  else if(m==1){bc=vec3(.013,.013,.016);ro=.44;grain=1.;}
  else if(m==2){bc=vec3(.003);ro=.6;}
  else if(m==3){bc=vec3(.007);ro=.85;}
  else if(m==4){bc=vec3(.02);ro=.3;em=g*3.4+vec3(.10)*uPower;}
  else if(m==5){
    bc=vec3(.013,.013,.017);ro=.46;rp=ripple(vP.xy);float base=uMode>1.5?.16:1.;
    int k=vKey-1;vec2 cell=vec2(float(k&15),float(k>>4));
    vec2 dx=dFdx(vUV),dy=dFdy(vUV);
    if(N.z>.35||uFlip>.01){float a=textureGrad(uAtlas,(cell+vec2(vUV.x,1.-vUV.y))/vec2(16.,8.),dx*.55/vec2(16.,8.),dy*.55/vec2(16.,8.)).r;
      if(vUV.x+vUV.y>0.)em+=mix(g,vec3(uPower),.22)*a*(1.5*base+rp*1.6+vPr*1.2);}
    float hz=(vP.z-.0213)/.0025;em+=g*exp(-max(hz,0.)*4.2)*(.55*base+rp*1.3+vPr*.9)*(1.-smoothstep(.55,.95,N.z));
    ao*=1.-vPr*.35;}
  else if(m==6){rp=ripple(vP.xy);bc=vec3(.004);ro=.5;em=g*((uMode>1.5?.10:.62)+rp*1.5);}
  else if(m==7){bc=vec3(.002);ro=.07;vec3 s=texture(uScreen,vUV).rgb;em=s*s*1.25*uOpen;}
  else if(m==8){bc=vec3(.30,.30,.34);ro=.32;me=1.;}
  else if(m==9){bc=vec3(.004);ro=.30;}
  else if(m==10){bc=vec3(.011,.011,.015);ro=.38;grain=1.;vec4 d=texture(uLidT,vec2(1.-vUV.x,vUV.y));em=mix(g,vec3(.62,.30,1.)*uPower,.45)*d.r*1.9;bc=mix(bc,vec3(.05),d.g*.5);}
  else if(m==11){bc=vec3(.013,.013,.016);ro=.42;}
  else if(m==12){bc=vec3(.01,.01,.03);ro=.05;}
  else if(m==13){em=vec3(.9,.95,1.)*1.6*max(uPower,.12);}
  else if(m==14){bc=vec3(.42,.20,.09);ro=.35;me=1.;}
  else if(m==15){bc=vec3(.013,.013,.016);ro=.44;vec2 t=vP.z<.01?vec2(1.-vUV.x,1.5-vUV.y):vUV;float a=texture(uAtlas,vec2(t.x*.5+(t.y>.5?.5:0.),.875+.125*(1.-fract(t.y*1.998)))).r;bc=mix(bc,vec3(.16,.16,.19),a);}
  else if(m==16){bc=vec3(.01);em=g*.55;}
  if(grain>0.){float n=h21(floor(vP.xy*9000.)+floor(vP.z*9000.));ro+=(n-.5)*.10;float d=length(uCam-vW);bc*=1.+(n-.5)*.35*smoothstep(.7,.25,d);}
  float cov=1.;                                             /* deck and keys go dark as the lid comes down */
  if((m==1||m==5||m==11||m==6||m==2)&&vP.z>.019&&vP.y<.095)cov=mix(.03,1.,uOpen);
  ao*=cov;
  float nv=max(dot(N,V),.001);vec3 f0=mix(vec3(.04),bc,me);vec3 R=reflect(-V,N);
  vec3 irr=envc(N,8.2)*1.25+envc(normalize(N+vec3(0.,.4,.5)),7.)*.35;
  float occ=clamp(pow(nv+ao,exp2(-12.*ro-1.))-1.+ao,0.,1.);
  vec3 spec=envc(roomDir(vW+N*.002,R),clamp(ro*10.5,0.,7.5));if(ro>.2&&me<.5)spec=min(spec,vec3(.20,.19,.27));
  if(m==7||m==9||m==5||m==1||m==11)spec*=mix(1.,.55,step(0.,-R.y)*0.);
  vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 r4=ro*c0+c1;float a004=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a004+r4.zw;
  vec3 col=bc*(1.-me)*irr*ao+spec*(f0*ab.x+ab.y)*occ*(m==7?.40:.80);
  vec3 Ls[2];Ls[0]=normalize(vec3(.12,.82,.55));Ls[1]=normalize(vec3(-.35,-.30,.90));vec3 Lc[2];Lc[0]=vec3(.95,.80,1.25)*1.5;Lc[1]=vec3(1.,1.02,1.12)*1.15;
  for(int i=0;i<2;i++){vec3 L=Ls[i],H=normalize(L+V);float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);float r2=max(ro,.22);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);col+=(bc*(1.-me)*.32+F*ggx(nh,r2)*.25/max(.35,nl+nv))*nl*Lc[i]*ao*(i==0&&vP.z<.03&&uFlip<.5?mix(1.,.35,uOpen):1.);}
  col+=(bc*(1.-me)*.55+f0*mix(.05,.45,me))*nv*ao*vec3(.85,.88,1.1);                                    /* soft fill from the viewer */
  if(vP.z<.0171&&vP.y<.05)em+=g*exp(-(.0171-vP.z)/.0030)*.10*step(abs(N.z),.6)*(1.-uFlip);  /* strip light spilling down the side */
  if(vP.z>.019&&m!=7){vec3 L=uScrC-vW;float d2=dot(L,L);L/=sqrt(d2);float nl=max(dot(N,L),0.),sl=max(dot(-L,uScrN),0.);vec3 H=normalize(L+V);
    col+=uScrL*uOpen*nl*sl*(bc*1.2+.06*ggx(max(dot(N,H),0.),max(ro,.35)))*ao*.030/(d2+.006);}
  col+=em*(m==7||m==4||m==13?1.:cov*mix(.6,1.,ao));
  o=vec4(col,1.);}`;
const QVS=`#version 300 es
out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,.99999,1.);}`;
const BFS=COMMON+ROOM+`
in vec2 q;out vec4 o;uniform mat4 uIVP;uniform vec3 uCam;uniform sampler2D uDesk;uniform float uFlip;uniform vec4 uHalf;
float rb(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){vec4 a=uIVP*vec4(q*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);
  vec3 r=roomDir(uCam,d);vec3 c=textureLod(uEnv,r.xzy,1.1).rgb;
  if(d.z<0.){float t=-uCam.z/d.z;vec2 p=uCam.xy+d.xy*t;
    if(p.x>-1.5&&p.x<1.2&&p.y>-.48&&p.y<.86){
      vec2 uv=vec2((p.x+.65)/1.3,(p.y+.48)/1.3);float e=smoothstep(.65,.46,abs(p.x))*smoothstep(.82,.55,p.y);
      vec3 k=textureGrad(uDesk,vec2(uv.x,1.-uv.y),dFdx(uv),dFdy(uv)).rgb;c=mix(c,k,clamp(e,0.,1.));
      float s=rb(p-vec2(0.,0.),uHalf.xy,.014),on=1.-uFlip;
      float sh=exp(-max(s,0.)/.012)*.62+exp(-max(s,0.)/.07)*.34;if(s<0.)sh=.96;
      c*=1.-clamp(sh,0.,.97)*mix(.35,1.,on);
      float side=smoothstep(.06,-.03,p.y);float gl=exp(-max(s,0.)/.030)*.55+exp(-max(s,0.)/.10)*.20;
      c+=grad(p.x)*gl*side*step(0.,s)*on*.42*(.6+.4*c/ .25);
      float up=smoothstep(.04,.12,p.y)*0.;c+=up;}}
  o=vec4(c,1.);}`;
const DFS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D uX;uniform vec2 uPx;uniform float uFirst;
vec3 s(vec2 d){return texture(uX,q+d*uPx).rgb;}
void main(){vec3 c=s(vec2(0.))*4.+s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));c/=8.;
  if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.7,l);c=min(c,vec3(6.));}o=vec4(c,1.);}`;
const UFS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D uX;uniform vec2 uPx;
vec3 s(vec2 d){return texture(uX,q+d*uPx).rgb;}
void main(){vec3 c=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))+2.*(s(vec2(-1.,1.))+s(vec2(1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)));o=vec4(c/12.,1.);}`;
const CFS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D uX,uB;uniform float uAmt,uT;
void main(){vec3 c=texture(uX,q).rgb+texture(uB,q).rgb*uAmt;const float a=.68;c=mix(c,a+(1.-a)*(1.-exp(-(c-a)/(1.-a))),step(vec3(a),c));
  float v=length((q-.5)*vec2(1.,.9));c*=1.-.42*smoothstep(.42,.86,v);c=pow(max(c,0.),vec3(1./2.2));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(c,1.);}`;
function prog(v,f){const p=gl.createProgram();for(const [t,s] of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a.replace('[0]','')]=gl.getUniformLocation(p,a)}return{p,u}}
const PM=prog(VS,FS),PB=prog(QVS,BFS),PD=prog(QVS,DFS),PU=prog(QVS,UFS),PC=prog(QVS,CFS);

/* ---------- geometry ---------- */
const vao=gl.createVertexArray(),empty=gl.createVertexArray();gl.bindVertexArray(vao);
const vbytes=J.v*J.stride;gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bin,0,vbytes),gl.STATIC_DRAW);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(bin.slice(vbytes)),gl.STATIC_DRAW);
const at=(i,n,t,nm,off)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,J.stride,off)};
/* normal is signed, occlusion unsigned: occlusion was stored 0..255, read here as signed and folded back below */
{const a=new Uint8Array(bin,0,vbytes);for(let i=11;i<vbytes;i+=J.stride){const v=Math.round(a[i]/255*254-127);a[i]=v<0?v+256:v}gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW)}
at(0,3,gl.SHORT,true,0);at(1,2,gl.UNSIGNED_BYTE,false,6);at(2,4,gl.BYTE,true,8);at(3,2,gl.UNSIGNED_SHORT,true,12);at(4,1,gl.UNSIGNED_BYTE,false,16);gl.bindVertexArray(null);

/* ---------- textures ---------- */
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
function tex2(src,srgb){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
const env=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,env);cube.forEach((im,i)=>gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im));
gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
const tDesk=tex2(desk,true);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/* key legends */
const AS=innerWidth>=700&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?2:1;const [ac,a]=mk(2048*AS,1024*AS);a.scale(AS,AS);a.fillStyle='#000';a.fillRect(0,0,2048,1024);a.fillStyle='#fff';a.strokeStyle='#fff';a.textBaseline='middle';
K.forEach((k,i)=>{const x=(i&15)*128,y=(i>>4)*128,w=k.r[1]-k.r[0],h=k.r[3]-k.r[2],s=h/w;a.save();a.beginPath();a.rect(x+3,y+3,122,122);a.clip();a.translate(x,y);a.scale(s,1);const W=128/s,small=k.l.length>1&&!(k.l.length===2&&!/^[A-Za-z]/.test(k.l));
  const f=h<.0105?1.42:1;
  if(['left','right','up','down'].includes(k.l)&&k.c.startsWith('Arrow')){a.translate(W/2,64);a.rotate({up:0,right:1,down:2,left:3}[k.l]*Math.PI/2);a.lineWidth=9;a.lineCap=a.lineJoin='round';a.beginPath();a.moveTo(-19,10);a.lineTo(0,-10);a.lineTo(19,10);a.stroke()}
  else if(k.l==='win'){for(const[p,q]of[[0,0],[1,0],[0,1],[1,1]])a.fillRect(W/2-21+p*23,43+q*23,19,19)}
  else if(k.l.length===2&&!small){a.font='600 44px Manrope,system-ui,sans-serif';a.textAlign='center';a.fillText(k.l[0],W/2,86);a.font='600 34px Manrope,system-ui,sans-serif';a.fillText(k.l[1],W/2,42)}
  else if(small){a.font=`600 ${Math.round((W<100?22:37)*f)}px Manrope,system-ui,sans-serif`;const wide=W>170;a.textAlign=wide?'left':'center';const mw=W-24;a.fillText(k.l,wide?22:W/2,66,mw)}
  else{a.font='600 60px Manrope,system-ui,sans-serif';a.textAlign='center';a.fillText(k.l,W/2,66)}a.restore()});
a.textAlign='left';a.font='600 60px Unbounded,system-ui,sans-serif';a.save();a.translate(12,960);a.scale(.97,1);a.textAlign='right';a.fillText('BOBBY YANG',1000,0);a.restore();
a.font='500 40px "JetBrains Mono",monospace';a.textAlign='center';a.fillText('DESIGNED IN DURBAN  ·  BY-16',1536,960,980);
const tAtlas=tex2(ac,false);
/* lid: halftone field and monogram (red = light, green = etched edge) */
const [lc,l]=mk(2048,1284);l.fillStyle='#000';l.fillRect(0,0,2048,1284);
for(let j=0;j<43;j++)for(let i=0;i<68;i++){const x=(i+.5+(j&1)*.5)*30,y=(j+.5)*30,u=x/2048,v=y/1284;const w=Math.sin(u*5.2+Math.sin(v*4.)*1.1)*.5+.5;const e=Math.pow(Math.max(0,1-Math.abs(v-(.80-.42*u-.16*w))*2.3),2.2);const r=e*5.4;if(r>.7){l.fillStyle=`rgb(${Math.round(70+185*e)},0,0)`;l.beginPath();l.arc(x,y,r,0,7);l.fill()}}
l.save();l.translate(1500,540);l.fillStyle='#000';l.beginPath();l.arc(0,0,250,0,7);l.filter='blur(30px)';l.fill();l.filter='none';l.lineWidth=30;l.lineJoin='round';l.lineCap='round';l.strokeStyle='rgb(255,60,0)';
l.beginPath();l.moveTo(-170,-130);l.lineTo(-170,130);l.lineTo(-70,130);l.quadraticCurveTo(-8,130,-8,68);l.quadraticCurveTo(-8,6,-70,6);l.lineTo(-120,6);l.moveTo(-70,6);l.quadraticCurveTo(-20,2,-20,-62);l.quadraticCurveTo(-20,-130,-78,-130);l.lineTo(-170,-130);l.stroke();
l.beginPath();l.moveTo(28,-130);l.lineTo(108,-6);l.lineTo(108,130);l.moveTo(188,-130);l.lineTo(134,-46);l.stroke();l.restore();
const tLid=tex2(lc,false);

/* ---------- laptop screen ---------- */
const SWp=1280,SHp=800,[sc,s]=mk(SWp,SHp),[wc,wp]=mk(SWp,SHp);
(function(){const g=wp.createLinearGradient(0,0,SWp,SHp);g.addColorStop(0,'#04102c');g.addColorStop(.5,'#0b0626');g.addColorStop(1,'#1d0532');wp.fillStyle=g;wp.fillRect(0,0,SWp,SHp);wp.globalCompositeOperation='lighter';
  let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<70;i++){const t=R(),y0=120+t*640,h=t<.5?190+R()*30:262+R()*45;wp.strokeStyle=`hsla(${h},95%,${45+R()*20}%,${.03+R()*.10})`;wp.lineWidth=1+Math.pow(R(),3)*26;wp.beginPath();wp.moveTo(-40,y0+(R()-.5)*300);wp.bezierCurveTo(380,y0-260*R(),760,y0+300*(R()-.5),SWp+40,90+R()*560);wp.stroke()}
  for(const[x,y,r,c]of[[230,240,520,'rgba(0,150,255,.30)'],[1080,520,560,'rgba(215,40,230,.28)'],[660,760,420,'rgba(90,60,255,.25)']]){const q=wp.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'transparent');wp.fillStyle=q;wp.fillRect(0,0,SWp,SHp)}})();
let log=['Hi, I\'m Bobby. This keyboard works.','Try: work, skills, about, contact'],line='',cur=true,dirty=true;
function drawScreen(){s.drawImage(wc,0,0);if(power<.5){s.fillStyle='#000';s.fillRect(0,0,SWp,SHp);return}
  s.fillStyle='rgba(8,6,20,.66)';s.strokeStyle='rgba(255,255,255,.22)';s.lineWidth=2;s.beginPath();s.roundRect?s.roundRect(150,150,980,500,30):s.rect(150,150,980,500);s.fill();s.stroke();
  ['#ff5a7a','#ffc14d','#46e08a'].forEach((c,i)=>{s.fillStyle=c;s.beginPath();s.arc(196+i*34,194,9,0,7);s.fill()});
  s.fillStyle='rgba(255,255,255,.6)';s.font='500 26px "JetBrains Mono",monospace';s.textAlign='center';s.textBaseline='middle';s.fillText('bobby@durban',640,195);s.textAlign='left';
  const F='500 38px "JetBrains Mono",monospace',max=38;s.font=F;const L=[];log.slice(-6).forEach(t=>{for(let i=0;i<t.length||i===0;i+=max)L.push([t.slice(i,i+max),t[0]==='>'])});
  const p='> '+line;const pl=[];for(let i=0;i<p.length;i+=max)pl.push(p.slice(i,i+max));const room=7-pl.length,vis=L.slice(-room);let y=266;
  vis.forEach(([t,me])=>{s.fillStyle=me?'rgba(210,200,255,.75)':'#e9e6ff';s.fillText(t,196,y);y+=54});
  pl.forEach((t,i)=>{s.fillStyle='#5ff2ff';s.fillText(t,196,y);if(i===pl.length-1&&cur){s.fillStyle='#ff5fe0';s.fillRect(200+s.measureText(t).width,y-20,20,40)}y+=54})}
const tScr=gl.createTexture();
function upScreen(){drawScreen();gl.bindTexture(gl.TEXTURE_2D,tScr);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,sc);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8)}

/* ---------- state ---------- */
const D2=Math.PI/180;
const VIEWS={front:{fit:0.8,yaw:-27,pitch:20,dist:1.06,lid:108,tz:.086,ty:.005},keys:{fit:1,yaw:0,pitch:63,dist:.60,lid:112,tz:.022,ty:.012},side:{fit:0.92,yaw:-88,pitch:9,dist:.78,lid:108,tz:.075,ty:.01},back:{fit:0.8,yaw:154,pitch:24,dist:.98,lid:100,tz:.075,ty:.03},lid:{fit:0.84,yaw:156,pitch:46,dist:.86,lid:0,tz:.015,ty:0},under:{fit:0.84,yaw:-14,pitch:10,dist:.92,lid:0,tz:.16,ty:0,flip:1}};
const S={fit:.8,yaw:-62,pitch:12,dist:1.25,lid:6,tz:.06,ty:0,flip:0},G={...VIEWS.front,flip:0};let power=1,powerT=1,mode=0,view='front',sound=true,inView=false,touched=false,idle=0;
const press=new Float32Array(112),held=new Float32Array(112),rip=[];for(let i=0;i<8;i++)rip.push([0,0,-1]);let ri=0;
let caps=false,shift=false;

/* ---------- maths ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,as,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const look=(e,t)=>{const f=nrm(sub(t,e)),up=Math.abs(f[2])>.9995?[Math.sin(S.yaw*D2)*-1,Math.cos(S.yaw*D2),0]:[0,0,1],r=nrm(crs(f,up)),u=crs(r,f);return{m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dt(r,e),-dt(u,e),dt(f,e),1]),r,u,f}};
const inv=m=>{const o=new Float32Array(16),a=m;const b=[];b[0]=a[0]*a[5]-a[1]*a[4];b[1]=a[0]*a[6]-a[2]*a[4];b[2]=a[0]*a[7]-a[3]*a[4];b[3]=a[1]*a[6]-a[2]*a[5];b[4]=a[1]*a[7]-a[3]*a[5];b[5]=a[2]*a[7]-a[3]*a[6];b[6]=a[8]*a[13]-a[9]*a[12];b[7]=a[8]*a[14]-a[10]*a[12];b[8]=a[8]*a[15]-a[11]*a[12];b[9]=a[9]*a[14]-a[10]*a[13];b[10]=a[9]*a[15]-a[11]*a[13];b[11]=a[10]*a[15]-a[11]*a[14];
  const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o};
const FOV=29*D2;let cam=null;
function camera(){const as=cv.width/cv.height,fit=Math.max(.86,1.42*(as<1.1?S.fit:1)/Math.min(as,1.65)),d=S.dist*.86*fit,y=S.yaw*D2,p=S.pitch*D2;const t=[0,S.ty,S.tz+S.flip*.02];
  const e=[t[0]+d*Math.sin(y)*Math.cos(p),t[1]-d*Math.cos(y)*Math.cos(p),Math.max(.012,t[2]+d*Math.sin(p))];const v=look(e,t),P=persp(FOV,as,.02,20),vp=mul(P,v.m);cam={e,...v,as,vp,ivp:inv(vp)}}
function ray(cx,cy){const r=cv.getBoundingClientRect(),x=((cx-r.left)/r.width*2-1)*Math.tan(FOV/2)*cam.as,y=(1-(cy-r.top)/r.height*2)*Math.tan(FOV/2);return nrm([0,1,2].map(i=>cam.f[i]+cam.r[i]*x+cam.u[i]*y))}
/* what is under the pointer: a key, the power button, the laptop or the room */
function pick(cx,cy){if(!cam)return{};const d=ray(cx,cy),o=cam.e;if(S.flip>.05){return{hit:true}}
  const c=Math.cos(S.lid*D2),n=Math.sin(S.lid*D2),[py,pz]=J.piv,q=v=>[v[0],v[1]*c-v[2]*n,v[1]*n+v[2]*c];         /* undo the lid rotation */
  const lo=q([o[0],o[1]-py,o[2]-pz]);lo[1]+=py;lo[2]+=pz;const ld=q(d);let tl=1e9;for(const z of[J.lid[3],J.lid[3]+.0068]){const t=(z-lo[2])/ld[2],x=lo[0]+ld[0]*t,y=lo[1]+ld[1]*t;if(t>0&&Math.abs(x)<J.lid[0]/2&&y>J.lid[1]&&y<J.lid[2])tl=Math.min(tl,t)}
  const t=(J.keyTop-o[2])/d[2],x=o[0]+d[0]*t,y=o[1]+d[1]*t;
  if(t>0&&t<tl){const m=.0011;let k=K.findIndex(k=>x>k.r[0]-m&&x<k.r[1]+m&&y>k.r[2]-m&&y<k.r[3]+m);if(k>=0)return{hit:true,key:k};if(Math.hypot((x-.150)/1.6,y-.0855)<.0062)return{hit:true,pow:true}}
  let t0=0,t1=1e9;[[-J.w/2,J.w/2],[-J.d/2,J.d/2],[0,J.deck]].forEach(([a,b],i)=>{const p=(a-o[i])/d[i],r=(b-o[i])/d[i];t0=Math.max(t0,Math.min(p,r));t1=Math.min(t1,Math.max(p,r))});return{hit:tl<1e8||t0<t1}}

/* ---------- sound ---------- */
let AC=null;function click(up){if(!sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();const t=AC.currentTime,n=Math.floor(AC.sampleRate*.05),b=AC.createBuffer(1,n,AC.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*Math.exp(-i/n*(up?16:9));
  const src=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();src.buffer=b;f.type='bandpass';f.frequency.value=(up?3300:1900)*(.92+Math.random()*.16);f.Q.value=.8;g.gain.value=up?.07:.22;src.connect(f).connect(g).connect(AC.destination);src.start(t);
  if(!up){const o=AC.createOscillator(),h=AC.createGain();o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(75,t+.05);h.gain.setValueAtTime(.16,t);h.gain.exponentialRampToValueAtTime(.001,t+.07);o.connect(h).connect(AC.destination);o.start(t);o.stop(t+.08)}}catch(e){}}

/* ---------- typing ---------- */
const say=t=>{log.push(t);if(log.length>14)log=log.slice(-14)};
function run(c){const w=c.trim().toLowerCase();if(!w)return;say('> '+c);const to={work:'work',skills:'skills',about:'about',contact:'contact',home:'top'};
  if(to[w]){say('Opening '+w+'...');setTimeout(()=>{const e=document.getElementById(to[w]);if(e)e.scrollIntoView({behavior:RM?'auto':'smooth'})},650)}
  else if(w==='help')say('work, skills, about, contact, rgb, lid, clear');else if(w==='clear')log=[];else if(w==='rgb'){setMode(mode+1);say('Lights changed.')}
  else if(w==='lid'){say('Closing the lid.');setTimeout(()=>go('lid'),500)}else if(/^(hi|hello|hey|howzit|sawubona)\b/.test(w))say('Howzit! Want to work together? Type contact');else say('I don\'t know "'+c.trim().slice(0,18)+'" yet. Type help')}
function type(code,ch){if(power<.5)return;if(code==='Backspace')line=line.slice(0,-1);else if(code==='Delete')line='';else if(code==='Enter'||code==='NumpadEnter'){run(line);line=''}else if(code==='CapsLock')caps=!caps;else if(ch&&ch.length===1&&line.length<90)line+=ch;cur=true;blink=performance.now();dirty=true}
function charOf(k){const c=k.c;if(c==='Space')return' ';if(/^Key/.test(c))return(caps!==shift)?k.l:k.l.toLowerCase();if(/^Numpad/.test(c))return k.l.length===1?k.l:'';if(k.l.length===2&&!/^[A-Za-z]/.test(k.l))return k.l[shift?1:0];return''}
function down(i){held[i]=1;const k=K[i];rip[ri]=[(k.r[0]+k.r[1])/2,(k.r[2]+k.r[3])/2,0];ri=(ri+1)%8;click(false)}
function up(i){if(held[i]){held[i]=0;click(true)}}
const byCode={};K.forEach((k,i)=>{byCode[k.c]=i});

/* ---------- controls ---------- */
const sA=$q('#labangle'),sL=$q('#lablid'),hint=root.querySelector('.labhint'),chips=[...document.querySelectorAll('[data-view]')],bR=$q('#labrgb'),bS=$q('#labsound');
const touch=()=>{if(!touched){touched=true;if(hint)hint.classList.add('gone')}idle=0};
const mark=()=>chips.forEach(c=>{const on=c.dataset.view===view;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
function go(v){const t=VIEWS[v];if(!t)return;let y=t.yaw;while(y-S.yaw>180)y-=360;while(y-S.yaw<-180)y+=360;Object.assign(G,t,{yaw:y,flip:t.flip||0});view=v;mark();sync()}
function sync(){if(sA&&document.activeElement!==sA||sA)sA.value=Math.round(G.pitch);if(sL)sL.value=Math.round(G.lid);[sA,sL].forEach(e=>e&&e.style.setProperty('--p',((e.value-e.min)/(e.max-e.min)*100)+'%'))}
const free=()=>{view='';if(G.flip){G.flip=0;G.tz=.08}mark()};
function setMode(m){mode=m%3;if(bR)bR.querySelector('span').textContent=['Neon','Wave','Reactive'][mode]}
chips.forEach(c=>c.onclick=()=>{touch();go(c.dataset.view)});
if(sA)sA.oninput=()=>{touch();free();G.pitch=+sA.value;if(G.dist<.7)G.dist=.8;sync()};
if(sL)sL.oninput=()=>{touch();if(G.flip)free();G.lid=+sL.value;sync()};
if(bR)bR.onclick=()=>{touch();setMode(mode+1)};if(bS)bS.onclick=()=>{sound=!sound;bS.setAttribute('aria-pressed',sound);bS.querySelector('span').textContent=sound?'Key sound on':'Key sound off';if(sound)click(false)};
const pts=new Map();let pinch=0,vy=0,vp_=0;
cv.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(e.touches.length>1||pick(t.clientX,t.clientY).hit)e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{if(e.button>0)return;touch();const h=pick(e.clientX,e.clientY);cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,key:h.key,pow:h.pow,drag:false});if(h.key!==undefined)down(h.key);vy=vp_=0;cv.focus({preventScroll:true});
  if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){if(e.pointerType==='mouse'){const h=pick(e.clientX,e.clientY);cv.style.cursor=h.key!==undefined||h.pow?'pointer':'grab'}return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(!p.drag&&Math.hypot(p.x-p.sx,p.y-p.sy)>9){p.drag=true;if(p.key!==undefined){held[p.key]=0;p.key=undefined}p.pow=false;cv.style.cursor='grabbing'}
  if(!p.drag)return;idle=0;
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch>0)G.dist=Math.min(1.35,Math.max(.36,G.dist*pinch/d));pinch=d;return}
  if(view!=='under'||Math.abs(dy)>0){view='';mark()}const k=.34*(innerWidth<700?1.25:1);G.yaw-=dx*k;S.yaw-=dx*k*.55;vy=-dx*k;if(!G.flip)G.pitch=Math.min(88,Math.max(3,G.pitch+dy*.28));sync()});
const end=e=>{const p=pts.get(e.pointerId);if(!p)return;pts.delete(e.pointerId);pinch=0;cv.style.cursor='grab';
  if(p.key!==undefined){up(p.key);if(e.type==='pointerup'){const k=K[p.key];if(/^Shift/.test(k.c))shift=!shift;else{type(k.c,charOf(k));shift=false}}}
  if(p.pow&&e.type==='pointerup'){powerT=powerT?0:1;click(false);dirty=true}
  if(p.drag&&!RM)G.yaw+=Math.max(-32,Math.min(32,vy*6))};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&document.activeElement!==cv)return;if(!e.ctrlKey&&!pts.size&&Math.abs(e.deltaY)<1)return;if(e.ctrlKey){e.preventDefault();G.dist=Math.min(1.35,Math.max(.36,G.dist*Math.exp(e.deltaY*.004)))}},{passive:false});
const zb=(id,f)=>{const b=$q(id);if(b)b.onclick=()=>{touch();G.dist=Math.min(1.35,Math.max(.36,G.dist*f))}};zb('#labin',.82);zb('#labout',1.2);
cv.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab'||e.key==='Escape'){if(e.key==='Escape')cv.blur();return}const i=byCode[e.code];if(i===undefined)return;if(!/^F\d/.test(e.code))e.preventDefault();if(!e.repeat){down(i);touch()}type(e.code,e.key.length===1?e.key:'')});
cv.addEventListener('keyup',e=>{const i=byCode[e.code];if(i!==undefined)up(i)});cv.addEventListener('blur',()=>held.fill(0));

/* ---------- render targets ---------- */
let RT=null,q=Math.min(devicePixelRatio||1,innerWidth<700?1.75:1.6),W=0,H=0;
function targets(){const r=root.getBoundingClientRect();const w=Math.max(2,Math.round(r.width*q)),h=Math.max(2,Math.round(r.height*q));if(RT&&w===W&&h===H)return;W=cv.width=w;H=cv.height=h;
  if(RT){RT.del.forEach(f=>f())}const del=[],fmt=HDR?gl.RGBA16F:gl.RGBA8,ty=HDR?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
  const tx=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,gl.RGBA,ty,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);del.push(()=>{gl.deleteTexture(t);gl.deleteFramebuffer(f)});return{t,f,w,h}};
  const main=tx(W,H),ms=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),n=Math.min(4,gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)[0]||0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,fmt,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);del.push(()=>{gl.deleteFramebuffer(ms);gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(d)});
  const b=[];let w2=W>>1,h2=H>>1;for(let i=0;i<5&&w2>8&&h2>8;i++){b.push(tx(w2,h2));w2>>=1;h2>>=1}RT={main,ms,b,del}}
const use=p=>{gl.useProgram(p.p);return p.u},bind=(u,i,t,k)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(k||gl.TEXTURE_2D,t);gl.uniform1i(u,i)};
let T=0,last=0,blink=0,lidWas=0;
function common(u){gl.uniform1f(u.uT,RM?2:T);gl.uniform1f(u.uMode,mode);gl.uniform1f(u.uPower,power);if(u.uR){const f=new Float32Array(32);rip.forEach((r,i)=>{f[i*4]=r[0];f[i*4+1]=r[1];f[i*4+2]=r[2]});gl.uniform4fv(u.uR,f)}}
function draw(){if(root.clientWidth<40)return;targets();camera();const th=S.lid*D2,open=Math.min(1,Math.max(0,(S.lid-2)/45)),fl=S.flip,fe=fl*fl*(3-2*fl);
  const a=-fe*112*D2,c=Math.cos(a),n=Math.sin(a),lift=fe*.185+Math.sin(fe*Math.PI)*.04;const M=new Float32Array([1,0,0,0,0,c,n,0,0,-n,c,0,0,0,lift,1]);
  gl.bindFramebuffer(gl.FRAMEBUFFER,RT.ms);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  let u=use(PM);common(u);gl.bindVertexArray(vao);gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniformMatrix4fv(u.uM,false,M);gl.uniform1f(u.uLid,th);gl.uniform2fv(u.uPiv,J.piv);gl.uniform1f(u.uScl,J.scl);gl.uniform4fv(u.uK,press);gl.uniform3fv(u.uCam,cam.e);gl.uniform1f(u.uOpen,open);gl.uniform1f(u.uFlip,fe);
  const cy=J.scr[2]+J.scr[1]/2-J.piv[0],cz=J.scr[3]-J.piv[1],lc_=Math.cos(-th),ls=Math.sin(-th);gl.uniform3f(u.uScrC,0,J.piv[0]+cy*lc_-cz*ls,J.piv[1]+cy*ls+cz*lc_);gl.uniform3f(u.uScrN,0,ls,-lc_);gl.uniform3f(u.uScrL,.42*power,.34*power,.95*power);
  bind(u.uEnv,0,env,gl.TEXTURE_CUBE_MAP);bind(u.uAtlas,1,tAtlas);bind(u.uScreen,2,tScr);bind(u.uLidT,3,tLid);gl.drawElements(gl.TRIANGLES,J.i,gl.UNSIGNED_INT,0);
  gl.bindVertexArray(empty);u=use(PB);common(u);gl.uniformMatrix4fv(u.uIVP,false,cam.ivp);gl.uniform3fv(u.uCam,cam.e);gl.uniform1f(u.uFlip,fe);gl.uniform4f(u.uHalf,J.w/2-.004,J.d/2-.004,0,0);bind(u.uEnv,0,env,gl.TEXTURE_CUBE_MAP);bind(u.uDesk,1,tDesk);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);u=use(PD);let src=RT.main;RT.b.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,src.t);gl.uniform2f(u.uPx,1/src.w,1/src.h);gl.uniform1f(u.uFirst,i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);src=b});
  u=use(PU);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=RT.b.length-1;i>0;i--){const b=RT.b[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,RT.b[i].t);gl.uniform2f(u.uPx,.5/RT.b[i].w,.5/RT.b[i].h);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);u=use(PC);bind(u.uX,0,RT.main.t);bind(u.uB,1,RT.b[0].t);gl.uniform1f(u.uAmt,.34);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
let slow=0,frames=0;
function step(dt){T+=dt;const e=(r)=>RM?1:1-Math.exp(-dt*r);if(!touched&&!RM&&inView){idle+=dt;if(idle>2.5)G.yaw=VIEWS.front.yaw+Math.sin((idle-2.5)*.28)*20}
  for(const k of['pitch','dist','tz','ty','fit'])S[k]+=(G[k]-S[k])*e(6);S.yaw+=(G.yaw-S.yaw)*e(touched?7:2.2);S.lid+=(G.lid-S.lid)*e(3.6);S.flip+=(G.flip-S.flip)*e(3.4);if(Math.abs(S.flip-G.flip)<.002)S.flip=G.flip;
  power+=(powerT-power)*e(7);const pw=power>.5;if(pw!==lidWas){lidWas=pw;dirty=true}
  for(let i=0;i<NK;i++)press[i]+=((held[i])-press[i])*(1-Math.exp(-dt*(held[i]?60:22)));rip.forEach(r=>{if(r[2]>=0){r[2]+=dt;if(r[2]>1.3)r[2]=-1}});
  const now=performance.now();if(now-blink>530){blink=now;cur=!cur;dirty=true}if(dirty&&S.lid>4){dirty=false;upScreen()}}
function loop(now){if(!inView||document.hidden){window.__lab3d=false;return}requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt);draw();
  if(frames++>20){slow=slow*.95+(now-(loop.p||now))*.05;if(frames>90&&slow>30&&q>1){q=Math.max(1,q-.3);frames=0;RT&&(W=0)}}loop.p=now}
upScreen();setMode(0);go('front');Object.assign(S,RM?{...G}:{});
const run_=()=>{window.__lab3d=true;last=performance.now();loop.p=0;requestAnimationFrame(loop)};
new IntersectionObserver(e=>{const v=e[0].isIntersecting;if(v&&!inView){inView=true;run_()}else if(!v){inView=false;window.__lab3d=false}},{threshold:.08}).observe(root);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&inView)run_()});addEventListener('resize',()=>{if(inView){W=0}});
step(.001);draw();root.classList.add('ready');
window.__lab={S,G,go,step,draw,pick,K,type,down,up,held,get line(){return line},get log(){return log},setMode,jump(){for(const k in G)S[k]=G[k]},setPower(p){powerT=power=p}};
}})();
