/* Interactive graphics card: takes itself apart and reacts to touch. WebGL2, no libraries. Built in Blender (build_gpu.py). */
(function(){
'use strict';
const root=document.getElementById('gpustage');if(!root)return;
const BASE=root.dataset.base||'assets/lab/',cv=root.querySelector('canvas'),$q=s=>document.querySelector(s);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,SMALL=innerWidth<700;
const fail=()=>{const l=root.querySelector('.labload');if(l)l.textContent='3D view needs a newer browser'};
let started=false;
const lazy=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)&&!started){started=true;lazy.disconnect();start().catch(err=>{console.error(err);fail()})}},{rootMargin:'120px'});
lazy.observe(root);
async function start(){
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return fail();
const HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const CS=SMALL?1024:2048;
const pic=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>{if(CS===i.width)return r(i);const[c,x]=mk(CS,CS);x.imageSmoothingQuality='high';x.drawImage(i,0,0,CS,CS);r(c)};i.onerror=j;i.src=BASE+u});
const raw=u=>fetch(BASE+u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r});
const [J,bin,...cube]=await Promise.all([raw('gpu.json').then(r=>r.json()),raw('gpu.bin').then(r=>r.arrayBuffer()),...['px','nx','pz','nz','py','ny'].map(k=>pic('float_'+k+'.jpg'))]);
if(document.fonts&&document.fonts.load)await Promise.race([Promise.all(['600 40px Manrope','500 40px "JetBrains Mono"','700 40px Unbounded'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const C=J.comp,P=J.parts,NP=P.length;

/* ---------- how it comes apart: offset x,y,z (metres) and when it moves, 0..1 along the bar ---------- */
const EX={shroud:[0,0,.400,0,.34],fan1:[0,0,.300,.13,.46],fan2:[0,0,.300,.16,.49],fan3:[0,0,.300,.19,.52],fins:[0,0,.205,.30,.64],pipes:[0,0,.152,.40,.72],vc:[0,0,.114,.48,.80],pads:[0,0,.084,.58,.87],lm:[0,0,.060,.64,.92],
  gpu:[0,0,.030,.74,1],mem:[0,0,.017,.78,1],vrm:[0,0,.014,.78,1],choke:[0,0,.021,.80,1],plug:[.012,.012,.014,.76,1],pcb:[0,0,0,0,1],brace:[0,0,-.042,.40,.72],ribbon:[0,0,-.072,.34,.66],pcie:[0,-.014,-.100,.28,.60],disp:[-.024,0,-.100,.28,.60],io:[-.062,0,-.100,.24,.56],back:[0,0,-.175,.08,.40],screws:[0,0,-.240,0,.30]};
/* Board view: cooler lifts away, back layers drop down */
const UP=new Set(['shroud','fan1','fan2','fan3','fins','pipes','vc','pads','lm']),ON=new Set(['gpu','mem','vrm','choke','plug','pcb']);
const INFO={shroud:['Shroud','The outer shell. It holds the fans and pushes their air straight down through the metal fins.'],
light:['Lighting','A light ring around each fan and a strip along the top edge. Tap it to change the colour.'],
fan1:['Fan','Nine blades tied together by an outer ring, so they stay stiff and push air down instead of sideways.'],
fins:['Fin stack','Rows of thin metal sheets. Heat spreads across them and the fans blow it away.'],
pipes:['Heat pipes','Five copper pipes. Liquid inside turns to vapour in the middle, travels out to the fins, cools and flows back.'],
vc:['Vapour chamber','One flat, sealed copper plate that touches the GPU, the memory and the power stages all at once.'],
pads:['Thermal pads','Soft pads that fill the tiny gap between the chips and the cooler so heat can cross.'],
lm:['Liquid metal','Used here instead of thermal paste. The black rubber seal around it stops it from leaking.'],
gpu:['GPU chip','GB202, the chip inside the RTX 5090. 92.2 billion transistors on 750 mm\u00b2 of silicon.'],
mem:['Memory','Sixteen GDDR7 chips packed around the GPU. 32 GB in total on a 512-bit bus.'],
mos:['Power stages','Tiny switches that turn 12 volts into the low voltage the GPU needs. The real card has 19 phases for the GPU and 8 for memory.'],
choke:['Chokes','Small coils that smooth out the chopped-up power coming from the power stages.'],
caps:['Ceramic capacitors','Tiny energy stores. They cover sudden jumps in demand faster than the power supply can.'],
tant:['Tantalum capacitors','Bigger energy stores on the back of the board, close to where the power is used.'],
ctrl:['Controllers','Small chips that tell every power stage when to switch.'],
plug:['16-pin power','One connector rated for up to 600 watts. The RTX 5090 is a 575 watt card.'],
pcb:['Main board','Almost square and very dense, which leaves both ends of the card open for air to blow right through.'],
brace:['GPU bracket','Four screws pull this plate in, pressing the GPU flat against the cooler.'],
ribbon:['Ribbon cable','Carries the picture signal from the main board to the display ports.'],
pcie:['PCIe board','The x16 edge that plugs into the motherboard. On this card it is a separate little board.'],
disp:['Display board','Three DisplayPort 2.1b outputs and one HDMI, on a board of their own.'],
io:['Port bracket','The steel plate you see at the back of a PC. The slots let warm air out.'],
back:['Backplate','Stiffens the card. The open slots let air pass all the way through.'],
screws:['Screws','Four hold the GPU against the cooler and eight hold the backplate on.']};
const NAME={};for(const k in C)NAME[C[k]]=k==='fan2'||k==='fan3'?'fan1':k;
const TOUR=['shroud','light','fan1','fins','pipes','vc','pads','lm','gpu','mem','mos','choke','ctrl','plug','pcb','caps','tant','brace','ribbon','pcie','disp','io','back','screws'];
const OUTER=new Set(['shroud','light','fan1','back','io','screws']);

/* ---------- shaders ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
uniform float uT,uMode;
vec3 hsv(float h){return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);}
vec3 grad(float x){float u=clamp(x/.33+.5,0.,1.);
  if(uMode>.5&&uMode<1.5)return pow(mix(vec3(1.),hsv(fract(u*.75-uT*.14)),.88),vec3(1.6));
  if(uMode>1.5)return mix(vec3(1.,.10,.03),vec3(1.,.42,.05),.5+.5*sin(uT*1.3+u*4.))*(.75+.25*sin(uT*2.2));
  u=clamp(u+.07*sin(uT*.7+u*5.),0.,1.);vec3 a=vec3(0.,.78,1.),b=vec3(.20,.16,1.),c=vec3(.95,.16,.92);
  return u<.48?mix(a,b,smoothstep(0.,.48,u)):mix(b,c,smoothstep(.48,1.,u));}
uniform samplerCube uEnv;uniform float uLB;
vec3 envc(vec3 d,float l){vec3 c=textureLod(uEnv,d.xzy,l+uLB).rgb;return c*(1.+1.3*smoothstep(.62,.8,min(c.r,min(c.g,c.b))));}
vec3 roomDir(vec3 p,vec3 d){vec3 lo=vec3(-5.2,-4.69,-1.355),hi=vec3(4.3,4.45,1.34),t3=max((lo-p)/d,(hi-p)/d);return p+d*min(t3.x,min(t3.y,t3.z));}
`;
const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aP;layout(location=1)in vec2 aPM;layout(location=2)in vec4 aN;layout(location=3)in vec2 aUV;layout(location=4)in float aK;
uniform mat4 uVP;uniform float uScl,uPop,uBob,uTilt;uniform vec3 uOff[${NP}];uniform vec4 uFan;uniform int uSel;
out vec3 vP,vW,vN,vL;out vec2 vUV;out float vAO;flat out int vMat,vKey,vPart;
vec3 W(vec3 v){float c=cos(uTilt),s=sin(uTilt);v.xy=vec2(v.x*c-v.y*s,v.x*s+v.y*c);return vec3(v.x,-v.z,v.y);}
void main(){vec3 p=aP*uScl,n=aN.xyz;vMat=int(aPM.y+.5);vKey=int(aK+.5);vPart=int(aPM.x+.5);vP=p;
  if(vPart>0&&vPart<4){float a=vPart==1?uFan.x:vPart==2?uFan.y:uFan.z,fx=float(vPart-2)*.1055,c=cos(a),s=sin(a);p.x-=fx;p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c);p.x+=fx;n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);}
  vL=p;p+=uOff[vPart];if(vKey==uSel)p.z+=uPop*(vPart==17||vPart==19||vPart==15||vPart==16||vPart==14||vPart==21?-1.:1.);
  vW=W(p)+vec3(0.,0.,uBob);vN=W(n);vUV=aUV;vAO=aN.w*.5+.5;gl_Position=uVP*vec4(vW,1.);}`;
const FS=COMMON+`
in vec3 vP,vW,vN,vL;in vec2 vUV;in float vAO;flat in int vMat,vKey,vPart;out vec4 o;
uniform vec3 uCam,uHit;uniform float uSelA,uSelT,uHovA,uE,uDim;uniform int uSel,uHov;uniform sampler2D uDec,uPcb,uBack;
const vec3 BC[28]=vec3[28](vec3(.010,.010,.013),vec3(.003),vec3(.026,.026,.032),vec3(0.),vec3(.16,.16,.18),vec3(.78,.33,.16),vec3(.66,.62,.59),vec3(.60,.59,.55),vec3(.82,.82,.84),vec3(.010),vec3(.010,.012,.016),vec3(.008,.085,.075),vec3(.60,.57,.53),vec3(.035,.075,.19),vec3(.017,.017,.019),vec3(.020,.020,.022),vec3(.015,.015,.017),vec3(.36,.22,.13),vec3(.60,.58,.54),vec3(.028,.028,.032),vec3(.86,.58,.22),vec3(.018,.020,.028),vec3(.46,.46,.49),vec3(.011,.011,.014),vec3(.014,.014,.018),vec3(.010,.012,.016),vec3(.035,.026,.020),vec3(.010,.012,.016));
const float RO[28]=float[28](.40,.60,.36,1.,.36,.24,.30,.80,.10,.70,.42,.38,.42,.10,.50,.48,.55,.50,.35,.45,.26,.45,.32,.38,.40,.42,.40,.42);
const float ME[28]=float[28](0.,0.,0.,0.,1.,1.,1.,0.,1.,0.,0.,0.,1.,.5,0.,0.,0.,0.,1.,0.,1.,0.,1.,0.,0.,0.,0.,0.);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float dec(vec2 c,vec2 dx,vec2 dy){return textureGrad(uDec,c+clamp(vUV,.01,.99)*.25,dx*.25*.6,dy*.25*.6).r;}
vec3 heat(float t){return mix(vec3(.10,.22,1.),mix(vec3(1.,.13,.25),vec3(1.,.55,.10),smoothstep(.5,1.,t)),smoothstep(.0,.55,t));}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW);if(dot(N,V)<0.&&!gl_FrontFacing)N=-N;
  int m=vMat;vec3 bc=BC[m],em=vec3(0.),g=grad(vP.x);float ro=RO[m],me=ME[m],ao=vAO;vec2 dx=dFdx(vUV),dy=dFdy(vUV);
  bool top=abs(vN.y)>.7;float dist=length(uCam-vW);
  if(m==0||m==23||m==2||m==24){float n=h21(floor(vP.xy*9000.)+floor(vP.z*9000.));ro+=(n-.5)*.10;bc*=1.+(n-.5)*.35*smoothstep(.7,.25,dist);}
  if(m==3)em=g*3.4+vec3(.10);
  else if(m==24){float a=vKey==1?textureGrad(uDec,vUV,dx*.6,dy*.6).r:textureGrad(uDec,vUV,dx*.6,dy*.6).r;em=mix(g,vec3(1.),.25)*a*(vKey==1?1.7:1.5);}
  else if(m==13){float a=dec(vec2(.25,0.),dx,dy);bc=mix(bc,vec3(.42,.46,.60),a*.8);vec2 c=vUV*vec2(12.,16.);vec2 e=smoothstep(.0,.10,abs(fract(c)-.5)-.38);bc*=1.-.35*max(e.x,e.y);
    vec3 fl=.5+.5*cos(6.283*(vec3(0.,.33,.67)+dot(N,V)*1.4+vUV.x*.5+vUV.y*.3));bc=mix(bc,fl*vec3(.10,.16,.36),.55);}
  else if(m==14){bc=mix(bc,vec3(.13),dec(vec2(.5,0.),dx,dy));}
  else if(m==19){bc=mix(bc,vec3(.14),dec(vec2(.75,0.),dx,dy));}
  else if(m==15){bc=mix(bc,vec3(.10),dec(vec2(0.,.5),dx,dy));}
  else if(m==16&&top){bc=mix(bc,vec3(.42),dec(vec2(.25,.5),dx,dy));}
  else if(m==22&&vKey==13&&top){bc=mix(bc,vec3(.05),dec(vec2(.5,.5),dx,dy));}
  else if(m==23){vec2 t=vec2(1.-vUV.x,(vUV.y-.5)*2.+.5);vec2 a=textureGrad(uBack,t,dFdx(t)*.6,dFdy(t)*.6).rg;bc=mix(bc,vec3(.30,.30,.36),a.g);em+=grad(vP.x)*a.r*.9;}
  else if(m==6&&vN.y>.9&&false)ro=.3;
  else if(m==4)ao=mix(ao,1.,.12);
  vec4 pc=vec4(0.);
  if(m==10||m==25){vec2 t=m==25?vec2(1.-vUV.x,vUV.y):vUV;pc=textureGrad(uPcb,vec2(t.x,t.y*.5+(m==25?.5:0.)),dFdx(vUV)*vec2(.6,.3),dFdy(vUV)*vec2(.6,.3));bc=mix(bc,vec3(.030,.036,.046),pc.r);bc=mix(bc,vec3(.55),pc.g);ro=mix(ro,.32,pc.r);}
  /* ----- touch: a wave runs out from the finger, the touched part lights up and does its own thing ----- */
  float sel=(vKey==uSel)?uSelA:0.,hov=(vKey==uHov)?uHovA:0.,T=uSelT;vec2 gp=vP.xy-vec2(-.00696,.00029);float gr=length(gp);
  float dw=length(vL-uHit),ring=exp(-pow((dw-T*.30)/.0065,2.))*exp(-T*1.6)*step(.0,T);
  em+=mix(g,vec3(1.),.25)*ring*(.35+1.5*sel);
  float fr=pow(1.-max(dot(N,V),0.),2.5);em+=g*(sel*(.09+1.1*fr+.05*sin(uT*4.))+hov*(.06+.45*fr));
  if(uSel==10||uSel==11||uSel==16){float a=uSelA;                                                  /* data runs along the copper between GPU and memory */
    float w=pow(.5+.5*sin(gr*620.-uT*(uSel==11?-11.:11.)+4.*h21(floor(vP.xy*900.))),6.);em+=mix(vec3(0.,.8,1.),vec3(.6,.3,1.),sin(gr*90.)*.5+.5)*pc.r*w*2.6*a*step(gr,.075);
    if(m==14){float id=floor(vP.y*70.)+floor(vP.x*60.)*3.;float k=pow(.5+.5*sin(uT*7.+id*1.7),4.);em+=vec3(0.,.75,1.)*k*.55*a*(.35+max(abs(vUV.x-.5),abs(vUV.y-.5)));}}
  if(m==13&&(uSel==10||uSel==11||uSel==9)){vec2 c=floor(vUV*vec2(24.,32.));float r=h21(c+floor(uT*5.+h21(c)*7.));em+=mix(vec3(0.,.7,1.),vec3(1.,.2,.8),h21(c+3.))*step(.62,r)*uSelA*1.0;}
  if(uSel==12||uSel==13||uSel==15||uSel==21||uSel==14||uSel==25){                                   /* power runs in from the plug */
    float d=length(vP.xy-vec2(.0395,.052));float w=pow(.5+.5*sin(d*260.-uT*12.),8.);
    if(m==15||m==16||m==17||m==18||m==19||m==20||(m==22&&vKey==13))em+=vec3(1.,.50,.08)*w*(uSel==15?1.3:.9)*uSelA*(sel>0.?1.5:.55);if(pc.r>0.)em+=vec3(1.,.45,.06)*pc.r*w*1.6*uSelA;}
  if(uSel>=5&&uSel<=9){float a=uSelA,hk=0.;                                                        /* heat leaves the chip and spreads */
    if(m==5)hk=clamp(1.15-abs(vP.x)/.150,0.,1.);if(m==6)hk=clamp(1.2-gr/.065,0.,1.);if(m==4)hk=clamp(.9-abs(vP.x)/.17,0.,1.)*.9;if(m==8||m==13)hk=1.;if(m==7)hk=clamp(1.1-gr/.075,.2,1.);
    if(m==4||m==5||m==6||m==7||m==8){float w=.55+.45*sin((m==6||m==7||m==8?gr:abs(vP.x))*170.-uT*7.);em+=heat(hk)*w*a*(m==5?1.15:m==4?.42:m==6?.55:.5)*(sel>0.?1.:.45);}}
  if((uSel==17||uSel==24||uSel==18)&&uSelA>0.){float w=pow(.5+.5*sin((vPart==15?vP.y:vP.x)*420.+uT*13.+floor(vP.x*1000.)*2.4*float(vPart==15)),5.);if(vPart==15||vPart==21||vPart==16)em+=vec3(0.,.8,1.)*w*uSelA*(m==20?1.4:.5);if(vPart==16&&m==1)em+=vec3(.6,.35,1.)*uSelA*.8;}
  if(m==8){N=normalize(N+.16*vec3(sin(vP.x*900.+uT*2.),0.,sin(vP.y*800.-uT*1.6))*(1.+3.*sel*exp(-T)));}
  float dim=mix(1.,(vKey==uSel)?1.:.62,uDim*uSelA);
  bool shell=vPart<4||vPart==17||vPart==18||vPart==19;if(!shell)ao*=mix(vPart==4?.42:.30,1.,smoothstep(0.,.55,uE));
  float nv=max(dot(N,V),.001);vec3 f0=mix(vec3(.04),bc,me),R=reflect(-V,N);
  vec3 irr=envc(N,8.2)*1.15+envc(normalize(N+vec3(0.,.3,.6)),7.)*.35;
  float occ=clamp(pow(nv+ao,exp2(-12.*ro-1.))-1.+ao,0.,1.);
  vec3 spec=envc(roomDir(vW+N*.002,R),clamp(ro*10.5,0.,7.5));if(ro>.2&&me<.5)spec=min(spec,vec3(.22,.21,.30));
  vec4 r4=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a004=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a004+r4.zw;
  vec3 col=bc*(1.-me)*irr*ao+spec*(f0*ab.x+ab.y)*occ*.9;
  vec3 Ls[3];Ls[0]=normalize(vec3(-.50,-.62,.62));Ls[1]=normalize(vec3(.35,.80,.45));Ls[2]=normalize(vec3(.75,-.45,-.15));
  vec3 Lc[3];Lc[0]=vec3(1.,1.,1.08)*1.9;Lc[1]=vec3(.95,.72,1.35)*1.9;Lc[2]=vec3(.35,.60,1.2)*.9;
  for(int i=0;i<3;i++){vec3 L=Ls[i],H=normalize(L+V);float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),r2=max(ro,.24);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);col+=(bc*(1.-me)*.32+F*ggx(nh,r2)*.25/max(.35,nl+nv))*nl*Lc[i]*ao;}
  col+=(bc*(1.-me)*.55+f0*mix(.05,.42,me))*nv*ao*vec3(.85,.88,1.05);
  o=vec4(col*dim+em*mix(.75,1.,ao),1.);}`;
const QVS=`#version 300 es
out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,.99999,1.);}`;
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

const BFS=COMMON+`in vec2 q;out vec4 o;uniform mat4 uIVP;uniform vec3 uCam;uniform float uDim,uSelA,uAs;
void main(){vec4 a=uIVP*vec4(q*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);vec3 r=roomDir(uCam,d);
  vec3 c=textureLod(uEnv,r.xzy,uLB>.5?.6:0.).rgb*.45;c+=(textureLod(uEnv,r.xzy,1.3+uLB).rgb+textureLod(uEnv,(r+vec3(.02,.0,.02)).xzy,1.3+uLB).rgb)*.22;
  vec2 p=(q-.5)*vec2(uAs,1.);float k=exp(-dot(p,p)*2.6);c*=mix(1.,.72,k);c*=1.-.35*uDim*uSelA;o=vec4(c,1.);}`;
/* streaks of air through the fans and fins */
const AVS=`#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uCam;uniform float uT,uE,uTilt,uBob;out float vA,vH;
float h(float n){return fract(sin(n*91.3458)*47453.5453);}
vec3 W(vec3 v){float c=cos(uTilt),s=sin(uTilt);v.xy=vec2(v.x*c-v.y*s,v.x*s+v.y*c);return vec3(v.x,-v.z,v.y)+vec3(0.,0.,uBob);}
void main(){float i=float(gl_InstanceID);float f=floor(h(i)*3.)-1.,an=h(i+.3)*6.283,r=.018+.026*sqrt(h(i+.7));float t=fract(h(i+.9)+uT*(.55+.5*h(i+.2)));
  float za=.07+uE*.27,zb=-.05-uE*.14,z=mix(za,zb,t),sw=an+(za-z)*7.*step(z,.05+uE*.18);vec3 p=vec3(f*.1055+r*cos(sw),r*sin(sw),z);
  vec3 a=W(p),b=W(p+vec3(0.,0.,.020+.012*h(i+.5)));vec2 c=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));vec3 w=mix(a,b,c.y),s=normalize(cross(b-a,uCam-w));w+=s*(c.x-.5)*.0014;
  vA=sin(3.14159*t)*(1.-c.y)*1.5;vH=t;gl_Position=uVP*vec4(w,1.);}`;
const AFS=`#version 300 es
precision highp float;in float vA,vH;out vec4 o;uniform float uA;void main(){o=vec4(mix(vec3(.10,.65,1.),vec3(1.,.38,.18),smoothstep(.35,.8,vH))*vA*uA,0.);}`;
const PM=prog(VS,FS),PB=prog(QVS,BFS),PA=prog(AVS,AFS),PD=prog(QVS,DFS),PU=prog(QVS,UFS),PC=prog(QVS,CFS);

/* ---------- geometry ---------- */
const vao=gl.createVertexArray(),empty=gl.createVertexArray(),vbytes=J.v*J.stride,IX=new Uint32Array(bin.slice(vbytes)),PX=new Float32Array(J.v*3),KY=new Uint8Array(J.v),rng=P.map(()=>[1e9,0]),BB=P.map(()=>[1e9,1e9,1e9,-1e9,-1e9,-1e9]);
{const D=new DataView(bin),part=new Uint8Array(J.v);for(let i=0;i<J.v;i++){const o=i*J.stride,p=D.getUint8(o+6);part[i]=p;KY[i]=D.getUint8(o+16);for(let k=0;k<3;k++){const v=D.getInt16(o+k*2,true)/32767*J.scl;PX[i*3+k]=v;BB[p][k]=Math.min(BB[p][k],v);BB[p][k+3]=Math.max(BB[p][k+3],v)}}
  for(let t=0;t<IX.length;t+=3){const p=part[IX[t]];rng[p][0]=Math.min(rng[p][0],t);rng[p][1]=t+3}}
gl.bindVertexArray(vao);const VB=new Uint8Array(bin.slice(0,vbytes));for(let i=11;i<vbytes;i+=J.stride){const v=Math.round(VB[i]/255*254-127);VB[i]=v<0?v+256:v}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,VB,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IX,gl.STATIC_DRAW);
[[0,3,gl.SHORT,true,0],[1,2,gl.UNSIGNED_BYTE,false,6],[2,4,gl.BYTE,true,8],[3,2,gl.UNSIGNED_SHORT,true,12],[4,1,gl.UNSIGNED_BYTE,false,16]].forEach(([i,n,t,nm,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,J.stride,o)});gl.bindVertexArray(null);

/* ---------- textures ---------- */
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
function tex2(src){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
const env=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,env);cube.forEach((im,i)=>gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im));
gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
function mono(l,s){l.save();l.scale(s,s);l.beginPath();l.moveTo(-170,-130);l.lineTo(-170,130);l.lineTo(-70,130);l.quadraticCurveTo(-8,130,-8,68);l.quadraticCurveTo(-8,6,-70,6);l.lineTo(-120,6);l.moveTo(-70,6);l.quadraticCurveTo(-20,2,-20,-62);l.quadraticCurveTo(-20,-130,-78,-130);l.lineTo(-170,-130);l.moveTo(28,-130);l.lineTo(108,-6);l.lineTo(108,130);l.moveTo(188,-130);l.lineTo(134,-46);l.stroke();l.restore()}
/* labels: 4x4 cells of 512, counted from the bottom left */
const [dc,d]=mk(2048,2048);d.fillStyle='#000';d.fillRect(0,0,2048,2048);d.fillStyle='#fff';d.strokeStyle='#fff';d.textAlign='center';d.textBaseline='middle';d.lineCap=d.lineJoin='round';
const cell=(x,y,f)=>{d.save();d.translate(x*512+256,2048-(y*512+256));f();d.restore()};
cell(0,0,()=>{d.lineWidth=30;mono(d,.62)});
d.font='600 132px Unbounded,system-ui,sans-serif';d.fillText('BOBBY YANG',1024,1408,1500);
cell(1,0,()=>{d.scale(1.31,1);d.font='600 70px Unbounded,sans-serif';d.fillText('GB202',0,-60);d.font='500 30px "JetBrains Mono",monospace';d.fillText('92.2 BILLION',0,30);d.fillText('750 MM\u00b2',0,76)});
cell(2,0,()=>{d.font='600 78px Manrope,sans-serif';d.textAlign='left';d.fillText('GDDR7',-190,-30);d.font='500 54px "JetBrains Mono",monospace';d.fillText('2 GB  28 G',-190,56);d.beginPath();d.arc(-176,-170,20,0,7);d.fill()});
cell(3,0,()=>{d.font='600 120px "JetBrains Mono",monospace';d.fillText('470',0,0);d.fillRect(-230,-230,60,460)});
cell(0,2,()=>{d.font='500 80px "JetBrains Mono",monospace';d.fillText('PWR',0,-20);d.fillText('STAGE',0,70);d.beginPath();d.arc(-180,-180,20,0,7);d.fill()});
cell(1,2,()=>{d.rotate(-Math.PI/2);d.font='700 190px Manrope,sans-serif';d.fillText('R10',0,0)});
cell(2,2,()=>{d.font='700 190px Manrope,sans-serif';d.fillText('4R7',0,0)});
const tDec=tex2(dc);
/* copper traces and print: front in the lower half, back in the upper half. red = copper, green = print */
const TS=SMALL?1024:2048,[pc,p]=mk(TS,TS*2);p.scale(TS/2048,TS/2048);p.fillStyle='#000';p.fillRect(0,0,2048,4096);p.globalCompositeOperation='lighter';
{let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const X=x=>(x+.06)/.12*2048,Y=(y,b)=>(b?0:2048)+(1-(y+.06)/.12)*2048,gx=-.00696,gy=.00029,ph=(a,b)=>[(a-605)/6900,(455-b)/6900];
  const line=(pts,b,w,c)=>{p.strokeStyle=`rgb(${c},0,0)`;p.lineWidth=w;p.beginPath();pts.forEach(([x,y],i)=>p[i?'lineTo':'moveTo'](X(x),Y(y,b)));p.stroke()};
  const M=[];[262,357,453,549,643].forEach(y=>M.push([...ph(265,y),0]));[261,357,453,549,643].forEach(y=>M.push([...ph(846,y),0]));[412,509,603,700].forEach(x=>M.push([...ph(x,207),1]));M.push([...ph(425,692),1],[...ph(690,692),1]);
  for(const[x,y,t]of M)for(let i=0;i<22;i++){const u=(i/21-.5);if(!t){const s=x<gx?-1:1,x0=gx+s*.0310,x1=x-s*.0070,y1=y+u*.0112,y0=gy+(y-gy)*.80+u*.0094,xm=x0+(x1-x0)*(.25+.5*Math.abs(u));line([[x0-s*.004,y0],[x0,y0],[xm,y1],[x1,y1]],0,3.2,200)}
    else{const s=y<gy?-1:1,y0=gy+s*.0278,y1=y-s*.0070,x1=x+u*.0112,x0=gx+(x-gx)*.86+u*.0094,ym=y0+(y1-y0)*(.25+.5*Math.abs(u));line([[x0,y0-s*.004],[x0,y0],[x1,ym],[x1,y1]],0,3.2,200)}}
  for(let b=0;b<2;b++)for(let i=0;i<(b?230:170);i++){let x=(R()-.5)*.108,y=(R()-.5)*.112;const n=2+Math.floor(R()*6);let a=Math.floor(R()*8);const pts=[[x,y]];for(let k=0;k<4;k++){const l=.003+R()*.012;x+=Math.cos(a*Math.PI/4)*l;y+=Math.sin(a*Math.PI/4)*l;pts.push([x,y]);a+=R()<.5?1:-1}
    if(!b&&pts.some(([q,r])=>Math.abs(q-gx)<.044&&Math.abs(r-gy)<.038))continue;for(let k=0;k<n;k++)line(pts.map(([q,r])=>[q+k*.00045,r+k*.00045]),b,2.6,90+R()*70);const[e,f]=pts[4];p.fillStyle='rgb(230,0,0)';p.beginPath();p.arc(X(e),Y(f,b),6,0,7);p.fill()}
  p.fillStyle='rgb(0,235,0)';p.font='600 26px "JetBrains Mono",monospace';p.textAlign='left';p.fillText('BY-90 MAIN BOARD',X(-.0555),Y(-.0275,0)-1000*0,300);
  p.textAlign='center';p.font='600 54px Unbounded,sans-serif';p.fillText('BOBBY YANG',1024,Y(.0262,1));p.font='500 30px "JetBrains Mono",monospace';p.fillText('DESIGNED IN DURBAN',1024,Y(.0228,1));
  p.strokeStyle='rgb(0,170,0)';p.lineWidth=3;for(const[x,y]of[ph(343,193),ph(769,193),ph(343,711),ph(769,711)])for(const b of[0,1]){p.beginPath();p.arc(X(b?-x:x),Y(y,b),62,0,7);p.stroke()}}
const tPcb=tex2(pc);
const [bc,b]=mk(2048,1024);b.fillStyle='#000';b.fillRect(0,0,2048,1024);b.textAlign='center';b.textBaseline='middle';b.lineCap=b.lineJoin='round';b.globalCompositeOperation='lighter';
b.save();b.beginPath();b.rect(600,110,848,804);b.clip();for(let i=0;i<26;i++){b.strokeStyle=`rgba(0,120,0,${.10+.5*Math.pow(1-Math.abs(i-13)/13,2)})`;b.lineWidth=2;b.beginPath();const x=430+i*46;b.moveTo(x,960);b.lineTo(x+330,60);b.stroke()}b.restore();
b.globalCompositeOperation='source-over';b.save();b.translate(1020,440);b.fillStyle='#000';b.beginPath();b.arc(0,0,196,0,7);b.filter='blur(26px)';b.fill();b.filter='none';b.strokeStyle='rgb(255,40,0)';b.lineWidth=30;mono(b,.74);b.restore();
b.fillStyle='rgb(0,235,0)';b.font='600 50px Unbounded,sans-serif';b.fillText('BOBBY YANG',1024,690);
const tBack=tex2(bc);

/* ---------- state ---------- */
const D2=Math.PI/180;
const TALL=innerWidth<innerHeight&&SMALL;
const VIEWS={front:{yaw:-26,pitch:13,dist:.47,e:0},back:{yaw:146,pitch:13,dist:.47,e:0},top:{yaw:-14,pitch:52,dist:.45,e:0},ports:{yaw:-122,pitch:14,dist:.42,e:0},board:{yaw:-18,pitch:20,dist:TALL?.20:.255,e:1,b:1,fz:.012},apart:TALL?{yaw:-43,pitch:30,dist:.68,e:1}:{yaw:-56,pitch:20,dist:.84,e:1}};
const S={yaw:-80,pitch:6,dist:.85,e:0,fz:0,b:0},G={yaw:0,pitch:0,dist:.6,e:0,fz:0,b:0};let view='front',mode=0,sound=true,inView=false,touched=false,idle=0,focus=0;
let sel=0,selA=0,selT=9,selOn=false,hov=0,hovA=0,hovT=0,hit=[0,0,0],pop=0,popV=0,air=0,airT=0;const fan=[0,1,2],fv=[1,1,1],fb=[0,0,0];
const off=new Float32Array(NP*3),se=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(t*6-15)+10)};
const MIDZ=()=>.5*(EX.shroud[2]*se(S.e/.34)+EX.screws[2]*se(S.e/.30))+.014*se(S.e/.4),SPR=e=>se(e/.36);
function offsets(){P.forEach((k,i)=>{const e=EX[k],a=se((S.e-e[3])/(e[4]-e[3]))*(ON.has(k)?1-.8*S.b:1);off[i*3]=e[0]*a;off[i*3+1]=e[1]*a+(UP.has(k)?.9:ON.has(k)?0:-.9)*se(S.b);off[i*3+2]=e[2]*a})}

/* ---------- maths ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,as,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const look=(e,t)=>{const f=nrm(sub(t,e)),up=Math.abs(f[2])>.9995?[Math.sin(S.yaw*D2)*-1,Math.cos(S.yaw*D2),0]:[0,0,1],r=nrm(crs(f,up)),u=crs(r,f);return{m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dt(r,e),-dt(u,e),dt(f,e),1]),r,u,f}};
const inv=m=>{const o=new Float32Array(16),a=m;const b=[];b[0]=a[0]*a[5]-a[1]*a[4];b[1]=a[0]*a[6]-a[2]*a[4];b[2]=a[0]*a[7]-a[3]*a[4];b[3]=a[1]*a[6]-a[2]*a[5];b[4]=a[1]*a[7]-a[3]*a[5];b[5]=a[2]*a[7]-a[3]*a[6];b[6]=a[8]*a[13]-a[9]*a[12];b[7]=a[8]*a[14]-a[10]*a[12];b[8]=a[8]*a[15]-a[11]*a[12];b[9]=a[9]*a[14]-a[10]*a[13];b[10]=a[9]*a[15]-a[11]*a[13];b[11]=a[10]*a[15]-a[11]*a[14];
  const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o};

const FOV=40*D2;let cam=null,bob=0,tilt=0,sh=0;
function camera(){const as=cv.width/cv.height,fit=Math.max(1,1.34/as),dd=S.dist*fit,y=S.yaw*D2,q=S.pitch*D2,t=[0,-S.fz,0];
  const e=[t[0]+dd*Math.sin(y)*Math.cos(q),t[1]-dd*Math.cos(y)*Math.cos(q),t[2]+dd*Math.sin(q)];const v=look(e,t),M=persp(FOV,as,.02,20);M[9]=-sh;const vp=mul(M,v.m);cam={e,...v,as,vp,ivp:inv(vp)}}
function ray(cx,cy){const r=cv.getBoundingClientRect(),x=((cx-r.left)/r.width*2-1)*Math.tan(FOV/2)*cam.as,y=(1-(cy-r.top)/r.height*2-sh)*Math.tan(FOV/2);return nrm([0,1,2].map(i=>cam.f[i]+cam.r[i]*x+cam.u[i]*y))}
const loc=(v,o)=>{const x=v[0],y=v[2]-(o?bob:0),z=-v[1],c=Math.cos(tilt),s=Math.sin(tilt);return[x*c+y*s,-x*s+y*c,z]};
const box=(o,d,a,m)=>{let n=0,f=1e9;for(let k=0;k<3;k++){const i=(a[k]-m-o[k])/d[k],j=(a[k+3]+m-o[k])/d[k];n=Math.max(n,Math.min(i,j));f=Math.min(f,Math.max(i,j))}return n<f?n:1e9};
/* what is under the pointer: real triangles, plus simple shapes so spinning blades and thin fins are easy to hit */
function pick(cx,cy){if(!cam)return null;const O=loc(cam.e,1),D=loc(ray(cx,cy)),B={t:1e9,key:0};let near=false;
  for(let p=0;p<NP;p++){const o=[O[0]-off[p*3],O[1]-off[p*3+1],O[2]-off[p*3+2]];if(box(o,D,BB[p],.012)>1e8)continue;near=true;if(box(o,D,BB[p],0)>=B.t)continue;
    if(p>0&&p<4){const t=(.0372-o[2])/D[2],x=o[0]+D[0]*t-(p-2)*.1055,y=o[1]+D[1]*t;if(t>0&&t<B.t&&x*x+y*y<.0462*.0462){B.t=t;B.key=p+1;B.p=[x+(p-2)*.1055,y,.0372]}continue}
    if(P[p]==='fins')for(const a of[[-.1545,-.064,-.007,-.0625,.064,.029],[.0625,-.064,-.007,.1545,.064,.029],[-.0625,-.064,.0146,.0625,.064,.029]]){const t=box(o,D,a,0);if(t<B.t){B.t=t;B.key=C.fins;B.p=[0,1,2].map(k=>o[k]+D[k]*t)}}
    for(let i=rng[p][0];i<rng[p][1];i+=3){const a=IX[i]*3,b=IX[i+1]*3,c=IX[i+2]*3,ax=PX[a],ay=PX[a+1],az=PX[a+2],e1x=PX[b]-ax,e1y=PX[b+1]-ay,e1z=PX[b+2]-az,e2x=PX[c]-ax,e2y=PX[c+1]-ay,e2z=PX[c+2]-az;
      const hx=D[1]*e2z-D[2]*e2y,hy=D[2]*e2x-D[0]*e2z,hz=D[0]*e2y-D[1]*e2x,A=e1x*hx+e1y*hy+e1z*hz;if(A>-1e-14&&A<1e-14)continue;const f=1/A,sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az,u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(D[0]*qx+D[1]*qy+D[2]*qz);if(v<0||u+v>1)continue;const t=f*(e2x*qx+e2y*qy+e2z*qz);if(t>0&&t<B.t){B.t=t;B.key=KY[IX[i]];B.p=[o[0]+D[0]*t,o[1]+D[1]*t,o[2]+D[2]*t]}}}
  B.near=near;return B}

/* ---------- sound: made in the browser ---------- */
let AC=null;const ac=()=>{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC};
function noise(len,f0,f1,vol,q){const a=ac(),t=a.currentTime,n=Math.floor(a.sampleRate*len),B=a.createBuffer(1,n,a.sampleRate),c=B.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=B;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len*.45);f.frequency.exponentialRampToValueAtTime(f0,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+len*.3);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(a.destination);s.start(t)}
function tone(f,len,vol,type,to){const a=ac(),t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)}
function ping(k){if(!sound)return;try{const i=TOUR.indexOf(k),f=220*Math.pow(2,[0,3,5,7,10,12,15,17,19,22,24][i%11]/12);tone(f*2,.35,.07);tone(f*3.01,.18,.03);
  if(k==='fan1')noise(2,260,1300,.16,.7);else if(k==='plug'||k==='mos'||k==='choke')tone(70,.5,.09,'sawtooth',160);else if(k==='gpu'||k==='mem'||k==='pcb'||k==='pcie')[0,70,130,210].forEach((m,j)=>setTimeout(()=>tone(f*(3+j),.06,.03,'square'),m));else if(k==='screws')noise(.25,2500,5000,.08,4)}catch(e){}}

/* ---------- controls ---------- */
const sE=$q('#gpue'),bE=$q('#gpuplay'),bR=$q('#gpurgb'),bS=$q('#gpusound'),hint=root.querySelector('.labhint'),chips=[...document.querySelectorAll('[data-gview]')],card=root.querySelector('.labinfo'),cN=card.querySelector('b'),cT=card.querySelector('p');
const touch=()=>{if(!touched){touched=true;hint.classList.add('gone')}idle=0};
const mark=()=>chips.forEach(c=>{const on=c.dataset.gview===view;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
let eAnim=false;
function sync(){sE.value=Math.round(G.e*100);sE.style.setProperty('--p',G.e*100+'%');bE.textContent=G.e>.5?'Put it together':'Take it apart';sE.setAttribute('aria-valuetext',G.e<.02?'Assembled':G.e>.98?'Fully apart':Math.round(G.e*100)+'% apart')}
const DAPART=VIEWS.apart.dist,DSHUT=.47;
function go(v){const t=VIEWS[v];if(!t)return;let y=t.yaw;while(y-S.yaw>180)y-=360;while(y-S.yaw<-180)y+=360;if(t.e!==G.e)eAnim=true;Object.assign(G,t,{yaw:y,fz:t.fz||0,b:t.b||0});focus=t.fz?1:0;view=v;mark();sync()}
function setE(e,anim){const a=G.e;G.e=Math.min(1,Math.max(0,e));eAnim=!!anim;if(!focus)G.dist=Math.min(1.3,Math.max(.3,G.dist*(DSHUT+(DAPART-DSHUT)*SPR(G.e))/(DSHUT+(DAPART-DSHUT)*SPR(a))));else if(G.e<.97){focus=0;G.b=0;G.dist=DSHUT+(DAPART-DSHUT)*SPR(G.e)}if(view!=='')view='';mark();sync()}
function apart(){touch();if(G.e>.5)go('front');else go('apart')}
chips.forEach(c=>c.onclick=()=>{touch();go(c.dataset.gview)});sE.oninput=()=>{touch();const e=sE.value/100;if(G.e<.02&&e>0){const y=Math.abs(((S.yaw%360)+360)%360);if(y<20||y>340)G.yaw=S.yaw-34}setE(e)};bE.onclick=apart;
const setMode=m=>{mode=m%3;bR.querySelector('span').textContent=['Neon','Wave','Ember'][mode]};bR.onclick=()=>{touch();setMode(mode+1)};
bS.onclick=()=>{sound=!sound;bS.setAttribute('aria-pressed',sound);bS.querySelector('span').textContent=sound?'Sound on':'Sound off';if(sound)ping('gpu')};
/* touch a part */
function select(key,at){const k=NAME[key];if(!k)return;sel=key;selOn=true;selT=0;selA=Math.max(selA,.35);hit=at||[0,0,.02];popV=.30;ping(k);cN.textContent=INFO[k][0];cT.textContent=INFO[k][1];card.classList.add('show');
  if(k==='fan1'){for(let i=0;i<3;i++)fb[i]=key===C.fan1+i?1:.55;airT=1}else airT=(k==='fins'||k==='back'||k==='shroud')?1:0;if(k==='fins'||k==='shroud')fb.fill(.6);if(k==='light')setMode(mode+1)}
function clear(){selOn=false;airT=0;card.classList.remove('show')}
const mid={};P.forEach((k,i)=>{for(let t=rng[i][0];t<rng[i][1];t+=3){const q=KY[IX[t]],v=IX[t]*3;const m=mid[q]||(mid[q]=[1e9,1e9,1e9,-1e9,-1e9,-1e9]);for(let a=0;a<3;a++){m[a]=Math.min(m[a],PX[v+a]);m[a+3]=Math.max(m[a+3],PX[v+a])}}});
function tour(d){touch();let i=TOUR.indexOf(NAME[sel]);if(!selOn&&i<0)i=d>0?-1:0;i=(i+d+TOUR.length)%TOUR.length;const k=TOUR[i],m=mid[C[k]];if(!OUTER.has(k)&&G.e<.95)go('apart');select(C[k],[(m[0]+m[3])/2,(m[1]+m[4])/2,(m[2]+m[5])/2])}
card.querySelector('.next').onclick=()=>tour(1);card.querySelector('.prev').onclick=()=>tour(-1);card.querySelector('.shut').onclick=clear;
const pts=new Map();let pinch=0,vx=0,vy=0,mouse=null;const ZMIN=.17,ZMAX=1.45;
cv.addEventListener('touchstart',e=>{const t=e.changedTouches[0],h=pick(t.clientX,t.clientY);if(e.touches.length>1||(h&&h.near))e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{if(e.button>0)return;touch();root.classList.add('ptr');cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,drag:false});vx=vy=0;cv.focus({preventScroll:true});if(pts.size===2){const[a,b]=[...pts.values()];a.drag=b.drag=true;pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p){if(e.pointerType==='mouse')mouse=[e.clientX,e.clientY];return}const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(!p.drag&&Math.hypot(p.x-p.sx,p.y-p.sy)>9){p.drag=true;cv.style.cursor='grabbing'}if(!p.drag)return;idle=0;mouse=null;
  if(pts.size===2){const[a,b]=[...pts.values()],q=Math.hypot(a.x-b.x,a.y-b.y);if(pinch>0)G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*pinch/q));pinch=q;return}
  view='';mark();const k=.36*(innerWidth<700?1.3:1);G.yaw-=dx*k;S.yaw-=dx*k*.55;vx=-dx*k;const np=Math.min(89,Math.max(-89,G.pitch+dy*k*.9));S.pitch+=(np-G.pitch)*.5;G.pitch=np});
const end=e=>{const p=pts.get(e.pointerId);if(!p)return;pts.delete(e.pointerId);pinch=0;cv.style.cursor='grab';
  if(!p.drag&&e.type==='pointerup'){const h=pick(e.clientX,e.clientY);if(h&&h.key)select(h.key,h.p);else clear()}else if(p.drag&&!RM)G.yaw+=Math.max(-32,Math.min(32,vx*6))};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);cv.addEventListener('pointerleave',()=>{mouse=null;hovT=0});
cv.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*Math.exp(e.deltaY*.004)))}},{passive:false});
const zb=(id,f)=>{$q(id).onclick=()=>{touch();G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*f))}};zb('#gpuin',.82);zb('#gpuout',1.2);
cv.addEventListener('keydown',e=>{root.classList.remove('ptr');const k=e.key,m={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[k];if(m){e.preventDefault();touch();view='';mark();G.yaw+=m[0];G.pitch=Math.min(89,Math.max(-89,G.pitch+m[1]))}else if(k===' '||k==='Enter'){e.preventDefault();apart()}else if(k==='n')tour(1);else if(k==='p')tour(-1);else if(k==='Escape')clear()});

/* ---------- render targets ---------- */
let RT=null,q=Math.min(devicePixelRatio||1,innerWidth<700?1.75:1.6),W=0,H=0;
function targets(){const r=root.getBoundingClientRect();const w=Math.max(2,Math.round(r.width*q)),h=Math.max(2,Math.round(r.height*q));if(RT&&w===W&&h===H)return;W=cv.width=w;H=cv.height=h;
  if(RT){RT.del.forEach(f=>f())}const del=[],fmt=HDR?gl.RGBA16F:gl.RGBA8,ty=HDR?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
  const tx=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,gl.RGBA,ty,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);del.push(()=>{gl.deleteTexture(t);gl.deleteFramebuffer(f)});return{t,f,w,h}};
  const main=tx(W,H),ms=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),n=Math.min(4,gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)[0]||0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,fmt,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);del.push(()=>{gl.deleteFramebuffer(ms);gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(d)});
  const b=[];let w2=W>>1,h2=H>>1;for(let i=0;i<5&&w2>8&&h2>8;i++){b.push(tx(w2,h2));w2>>=1;h2>>=1}RT={main,ms,b,del}}
const use=p=>{gl.useProgram(p.p);return p.u},bind=(u,i,t,k)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(k||gl.TEXTURE_2D,t);gl.uniform1i(u,i)};

let T=0,last=0;
function common(u){gl.uniform1f(u.uT,RM?2:T);gl.uniform1f(u.uMode,mode);gl.uniform1f(u.uLB,SMALL?0:1);bind(u.uEnv,0,env,gl.TEXTURE_CUBE_MAP)}
const U1=(l,v)=>{if(l)gl.uniform1f(l,v)};
function draw(){if(root.clientWidth<40)return;targets();camera();offsets();
  gl.bindFramebuffer(gl.FRAMEBUFFER,RT.ms);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  let u=use(PM);common(u);gl.bindVertexArray(vao);gl.uniformMatrix4fv(u.uVP,false,cam.vp);U1(u.uScl,J.scl);U1(u.uPop,pop);U1(u.uBob,bob);U1(u.uTilt,tilt);gl.uniform3fv(u.uOff,off);gl.uniform4f(u.uFan,fan[0],fan[1],fan[2],0);gl.uniform1i(u.uSel,sel);gl.uniform1i(u.uHov,hov);
  gl.uniform3fv(u.uCam,cam.e);gl.uniform3fv(u.uHit,hit);U1(u.uSelA,selA);U1(u.uSelT,selT);U1(u.uHovA,hovA);U1(u.uE,S.e);U1(u.uDim,1);bind(u.uDec,1,tDec);bind(u.uPcb,2,tPcb);bind(u.uBack,3,tBack);gl.drawElements(gl.TRIANGLES,J.i,gl.UNSIGNED_INT,0);
  gl.bindVertexArray(empty);u=use(PB);common(u);gl.uniformMatrix4fv(u.uIVP,false,cam.ivp);gl.uniform3fv(u.uCam,cam.e);U1(u.uDim,.8);U1(u.uSelA,selA);U1(u.uAs,cam.as);gl.drawArrays(gl.TRIANGLES,0,3);
  if(air>.01){u=use(PA);gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniform3fv(u.uCam,cam.e);U1(u.uT,T);U1(u.uE,S.e);U1(u.uTilt,tilt);U1(u.uBob,bob);U1(u.uA,air*.9);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,260);gl.depthMask(true);gl.disable(gl.BLEND)}
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);u=use(PD);let src=RT.main;RT.b.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,src.t);gl.uniform2f(u.uPx,1/src.w,1/src.h);U1(u.uFirst,i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);src=b});
  u=use(PU);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=RT.b.length-1;i>0;i--){const b=RT.b[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,RT.b[i].t);gl.uniform2f(u.uPx,.5/RT.b[i].w,.5/RT.b[i].h);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);u=use(PC);bind(u.uX,0,RT.main.t);bind(u.uB,1,RT.b[0].t);U1(u.uAmt,.34);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
let slow=0,frames=0;
function step(dt){T+=dt;const e=r=>RM?1:1-Math.exp(-dt*r);if(!touched&&!RM&&inView){idle+=dt;if(idle>2)G.yaw=VIEWS.front.yaw+Math.sin((idle-2)*.3)*24}
  S.yaw+=(G.yaw-S.yaw)*e(touched?6:2.2);S.b+=(G.b-S.b)*e(4);for(const k of['pitch','dist'])S[k]+=(G[k]-S[k])*e(5);
  const de=G.e-S.e;if(RM)S.e=G.e;else if(eAnim)S.e+=Math.sign(de)*Math.min(Math.abs(de),dt*.52);else S.e+=de*e(9);if(Math.abs(de)<.001){S.e=G.e;eAnim=false}
  const fz=focus?G.fz:MIDZ();S.fz+=(fz-S.fz)*e(6);
  sh+=((TALL&&selOn?.24:TALL?.06:0)-sh)*e(4);selT+=dt;selA+=((selOn?1:0)-selA)*e(selOn?9:4);if(!selOn&&selA<.01)sel=0;popV+=(-pop*260-popV*15)*dt;pop+=popV*dt;if(RM)pop=0;
  if(mouse&&!pts.size){const h=pick(...mouse);mouse=null;hovT=h&&h.key?1:0;if(hovT)hov=h.key;cv.style.cursor=hovT?'pointer':'grab'}hovA+=(hovT-hovA)*e(12);
  bob=RM?0:Math.sin(T*1.1)*.0035;tilt=RM?0:Math.sin(T*.8)*.012;air+=(airT-air)*e(3);
  for(let i=0;i<3;i++){fb[i]=Math.max(0,fb[i]-dt*.16);const t=(selOn&&NAME[sel]==='fan1'&&sel===C.fan1+i?17:0)*1+fb[i]*14+1.2*(1-S.e);fv[i]+=(Math.min(t,19)-fv[i])*e(2.2);if(!RM)fan[i]-=fv[i]*dt*(i===1?-1:1)*1}}
function loop(now){if(!inView||document.hidden){window.__lab3d=false;return}window.__lab3d=true;requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt);draw();
  if(frames++>20){slow=slow*.95+(now-(loop.p||now))*.05;if(frames>90&&slow>30&&q>1){q=Math.max(1,q-.3);frames=0;RT&&(W=0)}}loop.p=now}
setMode(0);go('front');if(RM)Object.assign(S,{...G});
const run_=()=>{last=performance.now();loop.p=0;requestAnimationFrame(loop)};
new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!inView){inView=true;run_()}else if(!v)inView=false},{threshold:.08}).observe(root);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&inView)run_()});addEventListener('resize',()=>{W=0});
step(.001);draw();root.classList.add('ready');
window.__gpu={S,G,C,go,setE,step,draw,pick,select,clear,tour,setMode,apart,jump(){for(const k of['yaw','pitch','dist','e','b'])S[k]=G[k];S.fz=focus?G.fz:MIDZ();offsets()},get sel(){return NAME[sel]},pause(){inView=false},touch,hide(x){for(const k in x)EX[k]=x[k]}};
}})();
