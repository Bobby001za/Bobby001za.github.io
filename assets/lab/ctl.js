/* Interactive controller: every button presses, sticks tilt, tension rings turn, and it comes apart. WebGL2, no libraries. Built in Blender (build_controller.py). */
(function(){
'use strict';
const root=document.getElementById('ctlstage');if(!root)return;
const BASE=root.dataset.base||'assets/lab/',cv=root.querySelector('canvas'),$q=s=>document.querySelector(s);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,SMALL=innerWidth<700;
const fail=()=>{const l=root.querySelector('.labload');if(l)l.textContent='3D view needs a newer browser'};
let started=false;
const lazy=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)&&!started){started=true;lazy.disconnect();start().catch(err=>{console.error(err);fail()})}},{rootMargin:'120px'});
lazy.observe(root);
async function start(){
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl||!window.DecompressionStream)return fail();
const HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
const CS=SMALL?1024:2048;
const pic=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>{if(CS===i.width)return r(i);const[c,x]=mk(CS,CS);x.imageSmoothingQuality='high';x.drawImage(i,0,0,CS,CS);r(c)};i.onerror=j;i.src=BASE+u});
const raw=u=>fetch(BASE+u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r});
const unzip=async r=>{const b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);return h[0]===31&&h[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b};
const one=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=BASE+u});
const [J,bin,monI,...cube]=await Promise.all([raw('ctl.json').then(r=>r.json()),raw('ctl.bin.gz').then(unzip),one('monitor.webp'),...['px','nx','pz','nz','py','ny'].map(k=>pic('desk_'+k+'.jpg'))]);
if(document.fonts&&document.fonts.load)await Promise.race([Promise.all(['600 40px Manrope','700 40px Manrope','500 40px "JetBrains Mono"','600 40px Unbounded'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const P=J.parts,NP=P.length,ID=Object.fromEntries(P.map((k,i)=>[k,i])),EX=J.ex,ZF=J.zf;

/* ---------- what each part is ---------- */
const INFO={front:['Front shell','The face of the controller. It lifts off to show the frame that carries the buttons.'],spine:['Centre plate','Clips over the middle and hides the power button, profile lights and screws.'],chassis:['Inner frame','Holds every button straight above its switch.'],rear:['Back shell','Carries the paddles, the trigger switches and three gold contacts for a charging dock.'],
grip:['Rubber grip','Soft textured rubber, so it stays put in your hands.'],seam:['Light bar','A strip of light that runs around the seam. Tap Lights to change it.'],cap:['Thumbstick','Drag it in any direction. A magnet and sensor read the angle without touching, so nothing wears out.'],
ring:['Tension ring','Turn it to make the stick lighter or heavier, from 40 to 100 grams of force.'],gear:['Tension gear','The ring turns this little gear, and the gear winds the spring.'],lever:['Tension lever','The gear pushes this arm against the spring, which sets how hard the stick pushes back.'],mod:['Stick module','The hall sensors around the stick. They read magnets instead of rubbing contacts.'],
dpad:['D-pad','Rocks on a pivot, with a small switch under each direction.'],face:['Face button','Clicks on its own mechanical switch, like a mouse button.'],extra:['Extra button','Two spare buttons on the front that you can map to anything.'],pill:['View and Menu','Small front buttons for game menus.'],power:['Power button','Turns the lights and the screen behind it on and off.'],turbo:['Turbo','Repeats a button quickly while you hold it.'],fn:['Function','Switches lighting, profiles and other settings.'],
bumper:['Bumper','The shoulder button above each trigger.'],trigger:['Trigger','Pull it. The little switch on the back changes it from a long smooth pull to a short click.'],mini:['Mini shoulder','A small extra button beside each bumper.'],paddle:['Back paddle','Four of them, under your fingers, so your thumbs never leave the sticks.'],lock:['Trigger switch','Swaps the trigger between a 9 mm pull and a 0.7 mm click. Tap it, then try the trigger.'],mode:['Mode switch','Chooses between wireless and Bluetooth.'],
pcb:['Main board','One board carries the processor, the radio and a switch under every button.'],usb:['USB-C port','For charging and for playing over a cable.'],batt:['Battery','A flat 1000 mAh pack that sits behind the main board.'],mot:['Grip motor','Spins an off-centre weight to make the rumble.'],wgt:['Rumble weight','Heavier on one side. That is what shakes the grip when it spins.'],trg:['Trigger unit','A magnet sensor for long pulls, a micro switch for short ones, a spring, and its own small motor.'],wires:['Cables','They link the triggers and battery to the main board.'],screws:['Screws','Four close the shell and seven hold the main board.']};
const KIND=k=>/^grip/.test(k)?'grip':/^cap/.test(k)?'cap':/^ring/.test(k)?'ring':/^gear/.test(k)?'gear':/^lever/.test(k)?'lever':/^mod[LR]/.test(k)?'mod':/^[ABXY]$/.test(k)?'face':/^[CZ]$/.test(k)?'extra':k==='view'||k==='menu'?'pill':/^[LR]B$/.test(k)?'bumper':/^[LR]T$/.test(k)?'trigger':/^[LR]M$/.test(k)?'mini':/^M\d$/.test(k)?'paddle':/^lock/.test(k)?'lock':/^mot/.test(k)?'mot':/^wgt/.test(k)?'wgt':/^trg/.test(k)?'trg':k;
const PRESS=new Set(['A','B','X','Y','C','Z','view','menu','power','turbo','fn','LB','RB','LM','RM','M1','M2','M3','M4','LT','RT']);
const LABEL={A:'A',B:'B',X:'X',Y:'Y',C:'C',Z:'Z',view:'View',menu:'Menu',power:'Power',turbo:'Turbo',fn:'Fn',LB:'LB',RB:'RB',LM:'LM',RM:'RM',M1:'M1',M2:'M2',M3:'M3',M4:'M4',LT:'LT',RT:'RT',capL:'L3',capR:'R3',up:'Up',down:'Down',left:'Left',right:'Right'};
const TOUR=['front','spine','capL','ringL','gearL','leverL','modL','dpad','A','C','chassis','LB','LM','LT','trgL','lockL','pcb','usb','batt','wires','motL','wgtL','M3','gripL','rear','seam','screws'];

/* ---------- shaders ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
uniform float uT,uMode,uPow;
vec3 hsv(float h){return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);}
vec3 grad1(float x){float u=clamp(x/150.+.5,0.,1.);
  if(uMode>.5&&uMode<1.5)return pow(mix(vec3(1.),hsv(fract(u*.75-uT*.14)),.88),vec3(1.6));
  if(uMode>1.5)return mix(vec3(1.,.10,.03),vec3(1.,.42,.05),.5+.5*sin(uT*1.3+u*4.))*(.75+.25*sin(uT*2.2));
  u=clamp(u+.07*sin(uT*.7+u*5.),0.,1.);vec3 a=vec3(0.,.78,1.),b=vec3(.20,.16,1.),c=vec3(.95,.16,.92);
  return u<.48?mix(a,b,smoothstep(0.,.48,u)):mix(b,c,smoothstep(.48,1.,u));}
vec3 grad(float x){return grad1(x)*mix(.05,1.,uPow);}
uniform samplerCube uEnv;uniform float uLB;
vec3 envc(vec3 d,float l){vec3 c=textureLod(uEnv,d.xzy,l+uLB).rgb;return c*(1.+1.3*smoothstep(.62,.8,min(c.r,min(c.g,c.b))));}
float slab(vec3 p,vec3 d,vec3 lo,vec3 hi){vec3 a=(lo-p)/d,b=(hi-p)/d,n=min(a,b),f=max(a,b);float t=max(n.x,max(n.y,n.z)),e=min(f.x,min(f.y,f.z));return t>0.&&t<e?t:1e9;}
const vec2 M0=vec2(-.4025,.2415),MT=vec2(.9511,.3090),MN=vec2(.3090,-.9511);
/* where a ray lands in the office, seen again from the spot it was captured: monitor, PC and desk keep their shape */
vec3 mon(vec3 p,vec3 d){float t=dot(M0-p.xy,MN)/dot(d.xy,MN);vec3 q=p+d*t;return vec3(dot(q.xy-M0,MT),q.z,t>0.&&dot(d.xy,MN)<0.?t:-1.);}
vec3 roomDir(vec3 p,vec3 d){float s=slab(p,d,vec3(1.37,.10,-.24),vec3(1.67,.62,.23));
  if(s<1e8)return p+d*s;
  if(d.z<-1e-4){float t=(-.24-p.z)/d.z;vec3 k=p+d*t;if(t>0.&&k.x>-.83&&k.x<1.87&&(k.y>-.52||k.x<-.03&&k.y>-2.02)&&k.y<.82)return k;}
  vec3 lo=vec3(-4.23,-7.44,-.975),hi=vec3(5.27,2.1,1.72),t3=max((lo-p)/d,(hi-p)/d);return p+d*min(t3.x,min(t3.y,t3.z));}
`;
const VS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(location=0)in vec3 aP;layout(location=1)in vec2 aPM;layout(location=2)in vec4 aN;layout(location=3)in vec2 aUV;
uniform mat4 uVP,uM;uniform float uScl;uniform sampler2D uPart;
out vec3 vP,vW,vN,vL;out vec2 vUV;out float vAO;flat out int vMat,vPart;flat out vec4 vI;
void main(){int k=int(aPM.x+.5);vMat=int(aPM.y+.5);vPart=k;vec4 p=vec4(aP*uScl,1.);vP=p.xyz;
  vec4 a=texelFetch(uPart,ivec2(0,k),0),b=texelFetch(uPart,ivec2(1,k),0),c=texelFetch(uPart,ivec2(2,k),0);vI=texelFetch(uPart,ivec2(3,k),0);
  vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p));vL=q;vec3 n=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));
  vW=(uM*vec4(q,1.)).xyz;vN=mat3(uM)*n;vUV=aUV;vAO=aN.w*.5+.5;gl_Position=uVP*vec4(vW,1.);}`;
const FS=COMMON+`
in vec3 vP,vW,vN,vL;in vec2 vUV;in float vAO;flat in int vMat,vPart;flat in vec4 vI;out vec4 o;
uniform vec3 uCam,uHit;uniform mat4 uM;uniform float uSelA,uSelT,uE,uDim,uAlpha,uB,uVib;uniform vec2 uTen;uniform int uSel;uniform sampler2D uDec,uPcb,uScreen;
const vec3 BC[25]=vec3[25](vec3(.026,.026,.036),vec3(.24,.24,.30),vec3(.012,.012,.015),vec3(.012,.012,.015),vec3(.050,.050,.065),vec3(.50,.47,.62),vec3(.52,.52,.56),vec3(.011,.011,.014),vec3(0.),vec3(.010,.016,.024),vec3(.016,.016,.019),vec3(.86,.58,.22),vec3(.30,.31,.35),vec3(.72,.33,.04),vec3(.50,.015,.02),vec3(.010,.010,.012),vec3(.017,.017,.022),vec3(.030,.028,.045),vec3(.74,.31,.15),vec3(.60,.58,.54),vec3(.36,.22,.13),vec3(.60,.58,.54),vec3(.014,.014,.018),vec3(.50,.47,.62),vec3(.010,.016,.024));
const float RO[25]=float[25](.37,.30,.74,.46,.12,.26,.26,.58,1.,.42,.46,.26,.34,.30,.42,.42,.46,.09,.32,.50,.50,.35,.26,.30,.42);
const float ME[25]=float[25](0.,.85,0.,0.,0.,1.,1.,0.,0.,0.,0.,1.,.7,0.,0.,0.,0.,0.,1.,0.,0.,1.,0.,1.,0.);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
float cellT(float id,vec2 t,vec2 dx,vec2 dy){vec2 c=vec2(mod(id,8.),floor(id/8.));return textureGrad(uDec,(c+clamp(t,.01,.99))/8.,dx/8.*.6,dy/8.*.6).r;}
float hexh(vec2 p){p*=vec2(.92,.8);vec2 q=mod(p,vec2(1.,1.732))-vec2(.5,.866),r=mod(p-vec2(.5,.866),vec2(1.,1.732))-vec2(.5,.866);float d=min(dot(q,q),dot(r,r));return 1.-smoothstep(.02,.24,d);}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW);if(dot(N,V)<0.&&!gl_FrontFacing)N=-N;
  int m=vMat;vec3 bc=BC[m],em=vec3(0.),g=grad(vL.x);float ro=RO[m],me=ME[m],ao=vAO;vec2 dx=dFdx(vUV),dy=dFdy(vUV);float dist=length(uCam-vW);
  vec3 On=normalize(transpose(mat3(uM))*N);float press=vI.y,lit=vI.x;
  if(m==0||m==1||m==16||m==22||m==3){float n=h21(floor(vP.xy*9.)+floor(vP.z*9.));ro+=(n-.5)*.10;bc*=1.+(n-.5)*.34*smoothstep(.55,.15,dist);}
  if(m==2){vec2 q=abs(On.z)>.62?vP.xy:abs(On.x)>abs(On.y)?vP.yz:vP.xz;float f=smoothstep(.62,.2,dist);float e=.05;float h=hexh(q*1.05);vec2 gH=vec2(hexh((q+vec2(e,0.))*1.05)-h,hexh((q+vec2(0.,e))*1.05)-h)/e;
    vec3 t=abs(On.z)>.62?vec3(gH,0.):abs(On.x)>abs(On.y)?vec3(0.,gH):vec3(gH.x,0.,gH.y);N=normalize(N-mat3(uM)*t*uM[0][0]*0.-normalize(mat3(uM)*t+1e-5)*length(t)*.16*f);ao*=mix(1.,.65+.35*h,f);}
  if(m==8)em=g*(3.0+lit*2.)+vec3(.10)*uPow;
  float id=vI.z;
  if(id>=0.){
    if((m==4||m==22||m==6)&&(vUV.x+vUV.y)>0.){float a=cellT(id,vUV,dx,dy);if(m==6)bc=mix(bc,vec3(.02),a);else em+=mix(g,vec3(mix(.12,1.,uPow)),.45)*a*(1.25+lit*2.2);if(m==4){float r=length(vUV-.5);em+=g*.10*smoothstep(.75,.2,r);}}
    else if((m==16||m==17)&&vPart!=${ID.dpad}){vec2 t=(vUV-.5)*8.+.5;float fc=vPart>=${ID.M1}&&vPart<=${ID.M4}?-On.z:On.y;if(fc>.45&&t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){if(fc==On.y)t=1.-t;float a=cellT(id,t,dx*8.,dy*8.);em+=mix(g,vec3(mix(.12,1.,uPow)),.35)*a*(.85+lit*2.);}}}
  if(m==4){float fr0=pow(1.-max(dot(N,V),0.),2.);em+=g*(.05+.25*fr0)*(.5+lit*2.);}
  if(m==23){vec2 t=vec2(.5)+vUV*.5;float a=textureGrad(uDec,t,dx*.3,dy*.3).r;bc=mix(bc,vec3(.02),a);}
  if(m==10&&(vUV.x+vUV.y)>0.)bc=mix(bc,vec3(.14),cellT(24.,vUV,dx,dy));
  if(m==12&&(vUV.x+vUV.y)>0.)bc=mix(bc,vec3(.04),cellT(25.,vUV,dx,dy));
  if(m==17){float fr0=pow(1.-max(dot(N,V),0.),2.2);em+=g*fr0*.10;}
  if(vPart==${ID.front}&&On.z>.6){vec2 q=vP.xy-vec2(-40.,3.1);float a=max(abs(q.x)*1.5+q.y*.9,-q.y*1.)-.75;vec2 r=vP.xy-vec2(21.5,9.9);float b=max(abs(r.x)*1.5-r.y*.9,r.y)-.75;bc=mix(bc,vec3(.5),smoothstep(.12,-.05,min(a,b)));}
  vec4 pc=vec4(0.);
  if(m==9||m==24){vec2 t=m==24?vec2(1.-vUV.x,vUV.y):vUV;pc=textureGrad(uPcb,vec2(t.x,t.y*.5+(m==24?.5:0.)),dFdx(vUV)*vec2(.6,.3),dFdy(vUV)*vec2(.6,.3));bc=mix(bc,vec3(.030,.040,.056),pc.r);bc=mix(bc,vec3(.55),pc.g);ro=mix(ro,.32,pc.r);}
  float sel=(vPart==uSel)?uSelA:0.,T=uSelT;float dw=length(vL-uHit),ring=exp(-pow((dw-T*150.)/3.4,2.))*exp(-T*2.)*step(0.,T);
  em+=mix(g,vec3(1.),.25)*ring*(.30+1.2*sel);float fr=pow(1.-max(dot(N,V),0.),2.5);em+=g*(sel*(.07+1.0*fr+.05*sin(uT*4.))+vI.w*(.03+.32*fr)+lit*(.05+.55*fr)*(m==8?0.:1.));
  if(vPart==${ID.pcb}||vPart==${ID.modL}||vPart==${ID.modR}){float w=pow(.5+.5*sin(length(vP.xy-vec2(3.5,-9.))*.55-uT*9.+4.*h21(floor(vP.xy*.8))),6.);em+=mix(vec3(0.,.8,1.),vec3(.6,.3,1.),sin(vP.x*.09)*.5+.5)*pc.r*w*2.*(uSelA*(uSel==${ID.pcb}?1.:.35)+uB*.25);}
  if(vPart==${ID.leverL}||vPart==${ID.gearL})em+=vec3(1.,.42,.05)*uTen.x*.12;if(vPart==${ID.leverR}||vPart==${ID.gearR})em+=vec3(1.,.42,.05)*uTen.y*.12;
  if((vPart>=${ID.motL}&&vPart<=${ID.wgtR}))em+=g*uVib*.35*fr;
  bool shell=vPart==${ID.front}||vPart==${ID.spine}||vPart==${ID.rear}||vPart==${ID.gripL}||vPart==${ID.gripR}||vPart==${ID.seam}||(vPart>=${ID.capL}&&vPart<=${ID.ringR})||(vPart>=${ID.dpad}&&vPart<=${ID.mode});
  if(!shell)ao*=mix(.32,1.,smoothstep(0.,.5,uE));
  float dim=mix(1.,(vPart==uSel)?1.:.62,uDim*uSelA);
  float nv=max(dot(N,V),.001);vec3 f0=mix(vec3(.04),bc,me),R=reflect(-V,N);
  vec3 irr=envc(N,8.2)*1.15+envc(normalize(N+vec3(0.,.3,.6)),7.)*.35;float occ=clamp(pow(nv+ao,exp2(-12.*ro-1.))-1.+ao,0.,1.);
  vec3 spec=envc(roomDir(vW+N*.002,R),clamp(ro*10.5,0.,7.5));vec3 mq=mon(vW,R);if(mq.z>0.){vec2 t=vec2(mq.x/.598,(mq.y+.12)/.336);vec2 e=smoothstep(vec2(-.02-ro*.3),vec2(.02+ro*.3),t)*smoothstep(vec2(-.02-ro*.3),vec2(.02+ro*.3),1.-t);vec3 k=textureLod(uScreen,clamp(t,0.,1.),ro*9.).rgb;spec=mix(spec,k*k*1.5+k*.10,e.x*e.y);}if(ro>.2&&me<.5)spec=min(spec,vec3(.24,.23,.32));
  vec4 r4=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a004=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a004+r4.zw;
  vec3 col=bc*(1.-me)*irr*ao+spec*(f0*ab.x+ab.y)*occ*.9;
  vec3 Ls[3];Ls[0]=normalize(vec3(-.30,-.62,.72));Ls[1]=normalize(vec3(-.55,.75,.35));Ls[2]=normalize(vec3(.90,.10,.25));
  vec3 Lc[3];Lc[0]=vec3(1.,1.,1.08)*3.1;Lc[1]=vec3(.72,.62,1.35)*3.4;Lc[2]=vec3(.30,.70,1.2)*2.0;
  for(int i=0;i<3;i++){vec3 L=Ls[i],H=normalize(L+V);float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),r2=max(ro,.24);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);col+=(bc*(1.-me)*.32+F*min(ggx(nh,r2),7.)*.25/max(.35,nl+nv))*nl*Lc[i]*ao;}
  col+=(bc*(1.-me)*.60+f0*mix(.05,.42,me))*nv*ao*vec3(.85,.88,1.05);
  float al=uAlpha<1.?clamp(mix(uAlpha,.95,pow(1.-nv,3.))+max(em.r,max(em.g,em.b))*.4,0.,1.):1.;
  o=vec4(col*dim+em*mix(.75,1.,ao),al);}`;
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

const BFS=COMMON+`in vec2 q;out vec4 o;uniform mat4 uIVP;uniform vec3 uCam,uEye,uFwd;uniform float uDim,uSelA,uAs,uSh;uniform sampler2D uScreen,uMon;
void main(){vec4 a=uIVP*vec4(q*2.-1.,1.,1.);vec3 d=a.xyz/a.w-uCam;d=normalize(d+(d-uFwd*dot(d,uFwd))*.32);vec3 r=roomDir(uEye,d);
  float b=uLB>.5?1.:0.;vec3 c=textureLod(uEnv,r.xzy,.55+b).rgb*.5+(textureLod(uEnv,r.xzy,1.5+b).rgb+textureLod(uEnv,(r+vec3(.004,0.,.004)*length(r)).xzy,1.5+b).rgb)*.25;
  if(d.z<0.){float t=(-.24-uEye.z)/d.z;vec2 p=uEye.xy+d.xy*t;if(abs(r.z+.24)<.002){float l=length(p*vec2(1.,1.25));c*=1.-.55*uSh*exp(-l*l/.022)-.25*uSh*exp(-l*l/.10);c+=grad(p.x*500.)*.05*exp(-l*l/.03)*uSh;
      vec2 mp=p-(M0+MT*.299);float md=dot(mp,MN);if(md>0.)c+=vec3(.16,.13,.34)*.55*exp(-md*4.5)*smoothstep(.42,.1,abs(dot(mp,MT)))*(1.-uDim*.3);}}
  vec3 mq=mon(uEye,d);vec2 mt=vec2((mq.x+.101)/.8,(mq.y+.34)/.6);vec2 mdx=dFdx(mt),mdy=dFdy(mt);if(mq.z>0.&&mt.x>0.&&mt.x<1.&&mt.y>0.&&mt.y<1.){vec4 k=textureGrad(uMon,mt,mdx,mdy);vec3 h=k.rgb/max(k.a,.02);h*=h;
    vec2 s=vec2(mq.x/.598,(mq.y+.12)/.336);vec2 e=smoothstep(vec2(-.001),vec2(.002),s)*smoothstep(vec2(-.001),vec2(.002),1.-s);vec3 z=textureLod(uScreen,clamp(s,0.,1.),1.).rgb;h=mix(h,z*z*.95+z*.05,e.x*e.y);c=mix(c,h,k.a);}
  vec2 p2=(q-.5)*vec2(uAs,1.);float k2=exp(-dot(p2,p2)*2.6);c*=mix(1.,.74,k2);c*=1.-.35*uDim*uSelA;o=vec4(c,1.);}`;
const PM=prog(VS,FS),PB=prog(QVS,BFS),PD=prog(QVS,DFS),PU=prog(QVS,UFS),PC=prog(QVS,CFS);

/* ---------- geometry ---------- */
const vao=gl.createVertexArray(),empty=gl.createVertexArray(),vbytes=J.v*J.stride,IX=new Uint32Array(bin.slice(vbytes)),PX=new Float32Array(J.v*3),rng=P.map(()=>[1e9,0]),BB=P.map(()=>[1e9,1e9,1e9,-1e9,-1e9,-1e9]);
{const D=new DataView(bin),part=new Uint8Array(J.v);for(let i=0;i<J.v;i++){const o=i*J.stride,p=D.getUint8(o+6);part[i]=p;for(let k=0;k<3;k++){const v=D.getInt16(o+k*2,true)/32767*J.scl;PX[i*3+k]=v;BB[p][k]=Math.min(BB[p][k],v);BB[p][k+3]=Math.max(BB[p][k+3],v)}}
  for(let t=0;t<IX.length;t+=3){const p=part[IX[t]];rng[p][0]=Math.min(rng[p][0],t);rng[p][1]=t+3}}
gl.bindVertexArray(vao);const VB=new Uint8Array(bin.slice(0,vbytes));for(let i=11;i<vbytes;i+=J.stride){const v=Math.round(VB[i]/255*254-127);VB[i]=v<0?v+256:v}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,VB,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IX,gl.STATIC_DRAW);
[[0,3,gl.SHORT,true,0],[1,2,gl.UNSIGNED_BYTE,false,6],[2,4,gl.BYTE,true,8],[3,2,gl.UNSIGNED_SHORT,true,12]].forEach(([i,n,t,nm,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,J.stride,o)});gl.bindVertexArray(null);

/* ---------- textures ---------- */
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
function tex2(src,t){t=t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
const env=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,env);cube.forEach((im,i)=>gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im));
gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
/* legends: 8x8 cells of 256 from the bottom left; the top right quarter is the ring scale */
const [dc,d]=mk(2048,2048),CELL={};d.fillStyle='#000';d.fillRect(0,0,2048,2048);d.fillStyle=d.strokeStyle='#fff';d.textAlign='center';d.textBaseline='middle';d.lineCap=d.lineJoin='round';
const cell=(i,f)=>{d.save();d.translate((i%8)*256+128,2048-(Math.floor(i/8)*256+128));f();d.restore()};
const word=(i,t,px,f)=>cell(i,()=>{d.font=`700 ${px}px ${f||'Manrope'},system-ui,sans-serif`;d.fillText(t,0,8,238)});
['A','B','X','Y'].forEach((t,i)=>{CELL[t]=i;word(i,t,188)});['C','Z'].forEach((t,i)=>{CELL[t]=4+i;word(4+i,t,170)});
CELL.view=6;cell(6,()=>{d.lineWidth=17;d.strokeRect(-52,-34,58,58);d.beginPath();d.moveTo(30,-6);d.lineTo(52,-6);d.lineTo(52,50);d.lineTo(-4,50);d.lineTo(-4,40);d.stroke()});
CELL.menu=7;cell(7,()=>{d.lineWidth=17;for(const y of[-34,0,34]){d.beginPath();d.moveTo(-46,y);d.lineTo(46,y);d.stroke()}});
CELL.power=8;cell(8,()=>{d.lineWidth=21;d.save();d.scale(.56,.56);d.lineWidth=36;d.beginPath();d.moveTo(-170,-130);d.lineTo(-170,130);d.lineTo(-70,130);d.quadraticCurveTo(-8,130,-8,68);d.quadraticCurveTo(-8,6,-70,6);d.lineTo(-120,6);d.moveTo(-70,6);d.quadraticCurveTo(-20,2,-20,-62);d.quadraticCurveTo(-20,-130,-78,-130);d.lineTo(-170,-130);d.moveTo(28,-130);d.lineTo(108,-6);d.lineTo(108,130);d.moveTo(188,-130);d.lineTo(134,-46);d.stroke();d.restore()});
CELL.turbo=9;cell(9,()=>{d.beginPath();d.moveTo(24,-96);d.lineTo(-58,16);d.lineTo(-6,16);d.lineTo(-24,96);d.lineTo(58,-18);d.lineTo(6,-18);d.closePath();d.fill()});CELL.fn=10;word(10,'fn',150);
['LB','RB','LT','RT','LM','RM','M1','M2','M3','M4'].forEach((t,i)=>{CELL[t]=11+i;word(11+i,t,130)});
cell(24,()=>{d.font='600 50px "JetBrains Mono",monospace';d.fillText('BY-32',0,-22);d.font='500 30px "JetBrains Mono",monospace';d.fillText('216 MHz',0,34);d.beginPath();d.arc(-92,-92,10,0,7);d.fill()});
cell(25,()=>{d.font='700 40px Manrope,sans-serif';d.fillText('1000 mAh',0,-34);d.font='500 21px "JetBrains Mono",monospace';d.fillText('Li-Po  3.7 V  3.7 Wh',0,14);d.fillText('BOBBY YANG  DURBAN',0,48)});
const SWEEP=200;d.save();d.translate(1536,512);const R0=11.75/12*512,R1=10.75/12*512,RMd=(R0+R1)/2;for(let i=0;i<=20;i++){const a=-(i/20*SWEEP)*Math.PI/180;d.save();d.rotate(a);d.lineWidth=i%5?5:9;d.beginPath();d.moveTo(0,-R0+4);d.lineTo(0,-(i%5?RMd:R1)-4);d.stroke();d.restore()}
d.font='700 27px Manrope,sans-serif';for(const[t,g]of[['MIN',12],['MAX',-SWEEP-13]]){d.save();d.rotate(g*Math.PI/180);d.fillText(t,0,-RMd+1);d.restore()}d.restore();
const tDec=tex2(dc);
const TS=SMALL?1024:2048,[pcc,p]=mk(TS,TS*2);p.scale(TS/2048,TS/2048);p.fillStyle='#000';p.fillRect(0,0,2048,4096);p.globalCompositeOperation='lighter';
{let sd=23;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,Xp=x=>(x/150+.5)*2048,Yp=(y,b)=>(b?0:2048)+(1-(y/75+.40))*2048;
  const line=(q,b,w,c)=>{p.strokeStyle=`rgb(${c},0,0)`;p.lineWidth=w;p.beginPath();q.forEach(([x,y],i)=>p[i?'lineTo':'moveTo'](Xp(x),Yp(y,b)));p.stroke()};
  const hub=[3.5,-9],T=[...Object.values(J.bt),...Object.values(J.pill),...Object.values(J.sp).map(v=>v.slice(0,2)),J.ls,J.rs,[J.dp[0]+6,J.dp[1]],[J.dp[0]-6,J.dp[1]],[J.dp[0],J.dp[1]+6],[J.dp[0],J.dp[1]-6],[-55,-6],[57,-8],[-8,26.5],[0,30]];
  T.forEach(([x,y],i)=>{const n=/** bus width */3;for(let k=0;k<n;k++){const o=k*.55,mx=hub[0]+(x-hub[0])*(.3+.4*R()),dd=Math.abs(y-hub[1])*Math.sign(x-mx||1);line([[hub[0]+o,hub[1]+o],[mx+o,hub[1]+o*(y>hub[1]?1:-1)],[mx+dd*.6+o,y-(y-hub[1])*.4+o],[x-dd*.05+o,y+o*.4]],0,3.4,170)}p.fillStyle='rgb(230,0,0)';p.beginPath();p.arc(Xp(x),Yp(y,0),9,0,7);p.fill()});
  for(let b=0;b<2;b++)for(let i=0;i<(b?150:110);i++){let x=(R()-.5)*122,y=-18+R()*50,a=Math.floor(R()*8);const n=1+Math.floor(R()*5),q=[[x,y]];for(let k=0;k<4;k++){const l=3+R()*13;x+=Math.cos(a*Math.PI/4)*l;y+=Math.sin(a*Math.PI/4)*l;q.push([x,y]);a+=R()<.5?1:-1}for(let k=0;k<n;k++)line(q.map(([u,v])=>[u+k*.5,v+k*.5]),b,2.8,85+R()*60);p.fillStyle='rgb(220,0,0)';p.beginPath();p.arc(Xp(q[4][0]),Yp(q[4][1],b),6,0,7);p.fill()}
  p.fillStyle='rgb(0,235,0)';p.textAlign='center';p.font='600 30px "JetBrains Mono",monospace';for(const[k,c]of Object.entries(J.bt))p.fillText(k,Xp(c[0]+(k==='Y'||k==='B'?-5.6:5.6)),Yp(c[1]-4.5,0));p.fillText('BY-PAD MAIN',Xp(-27),Yp(-16.8,0));
  p.font='600 46px Unbounded,sans-serif';p.fillText('BOBBY YANG',1024,Yp(-15.8,1));p.font='500 26px "JetBrains Mono",monospace';['M4','M3'].forEach((t,i)=>p.fillText(t,Xp(i?31:-31),Yp(17,1)));['M2','M1'].forEach((t,i)=>p.fillText(t,Xp(i?31:-31),Yp(-14.5,1)))}
const tPcb=tex2(pcc);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);const tMon=tex2(monI);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);

/* ---------- state ---------- */
const D2=Math.PI/180,TALL=innerWidth<innerHeight&&SMALL;
const VIEWS={front:{yaw:-20,pitch:-34,dist:.265,e:0},face:{yaw:0,pitch:-4,dist:.265,e:0},top:{yaw:-16,pitch:62,dist:.25,e:0},back:{yaw:196,pitch:-14,dist:.265,e:0},board:{yaw:-14,pitch:-22,dist:.235,e:1,b:1},apart:TALL?{yaw:-34,pitch:46,dist:.53,e:1}:{yaw:-64,pitch:-20,dist:.52,e:1}};
const S={yaw:-90,pitch:-10,dist:.5,e:0,b:0},G={yaw:0,pitch:0,dist:.3,e:0,b:0};let view='front',mode=0,sound=true,inView=false,touched=false,idle=0;
let sel=-1,selA=0,selT=9,selOn=false,hit=[0,0,0],pop=0,popV=0,hov=-1,vib=0,sh=0,last_='',lastT=9,pad=false,scrDirty=true;
const down={},pr={},lit=new Float32Array(NP),stick={L:{x:0,y:0,vx:0,vy:0,tx:0,ty:0,hold:false},R:{x:0,y:0,vx:0,vy:0,tx:0,ty:0,hold:false}},ten={L:.25,R:.6},tenV={L:.25,R:.6},lock={L:0,R:0},lockA={L:0,R:0},dp={x:0,y:0,tx:0,ty:0};let md=0,mdA=0,ph=0,power=1,powA=1;
[...PRESS,'capL','capR'].forEach(k=>{down[k]=0;pr[k]=0});
const se=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(t*6-15)+10)},gf=k=>Math.round(40+60*ten[k]);
const ON=new Set(['pcb','modL','modR','leverL','leverR','gearL','gearR','usb']),BACK=new Set(['rear','gripL','gripR','M1','M2','M3','M4','lockL','lockR','mode','screws','batt','motL','motR','wgtL','wgtR','wires','seam']);

/* ---------- maths ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,as,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const look=(e,t)=>{const f=nrm(sub(t,e)),up=Math.abs(f[2])>.9995?[Math.sin(S.yaw*D2)*-1,Math.cos(S.yaw*D2),0]:[0,0,1],r=nrm(crs(f,up)),u=crs(r,f);return{m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dt(r,e),-dt(u,e),dt(f,e),1]),r,u,f}};
const inv=m=>{const o=new Float32Array(16),a=m;const b=[];b[0]=a[0]*a[5]-a[1]*a[4];b[1]=a[0]*a[6]-a[2]*a[4];b[2]=a[0]*a[7]-a[3]*a[4];b[3]=a[1]*a[6]-a[2]*a[5];b[4]=a[1]*a[7]-a[3]*a[5];b[5]=a[2]*a[7]-a[3]*a[6];b[6]=a[8]*a[13]-a[9]*a[12];b[7]=a[8]*a[14]-a[10]*a[12];b[8]=a[8]*a[15]-a[11]*a[12];b[9]=a[9]*a[14]-a[10]*a[13];b[10]=a[9]*a[15]-a[11]*a[13];b[11]=a[10]*a[15]-a[11]*a[14];
  const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o};

/* each part: 3 rows of a rigid transform in the controller's own millimetres */
const XM=1.55,PT=new Float32Array(NP*16),OF=P.map(()=>[0,0,0]);
function setT(i,R,t){const o=i*16;for(let r=0;r<3;r++){PT[o+r*4]=R?R[r*3]:r===0?1:0;PT[o+r*4+1]=R?R[r*3+1]:r===1?1:0;PT[o+r*4+2]=R?R[r*3+2]:r===2?1:0;PT[o+r*4+3]=t[r]}}
const rot=(ax,a)=>{const[x,y,z]=ax,c=Math.cos(a),s=Math.sin(a),k=1-c;return[c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]};
const about=(R,c)=>[0,1,2].map(r=>c[r]-(R[r*3]*c[0]+R[r*3+1]*c[1]+R[r*3+2]*c[2])),add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
function pose(){const b=se(S.b);P.forEach((k,i)=>{const e=EX[k],a=se((S.e-e[3])/(e[4]-e[3])),up=ON.has(k)?0:BACK.has(k)?-230:230;const o=OF[i];o[0]=e[0]*a;o[1]=e[1]*a+up*b*(1);o[2]=e[2]*XM*a*(1-.75*b*(ON.has(k)?1:0));if(i===sel){const q=BACK.has(k)?-1:1;o[2]+=pop*q}
  let R=null,t=o;const q=pr[k]||0;
  if(k==='capL'||k==='capR'){const s=stick[k[3]],c=J[k==='capL'?'ls':'rs'],m=Math.hypot(s.x,s.y);if(m>.001){R=rot([-s.y/m,s.x/m,0],m*20*D2);t=add(o,about(R,[c[0],c[1],J.pz]))}t=add(t,[0,0,-.9*q])}
  else if(k==='ringL'||k==='ringR'){const s=k[4],c=J[s==='L'?'ls':'rs'],w=(s==='L'?180:0)-SWEEP*tenV[s];R=rot([0,0,1],w*D2);t=add(o,about(R,[...c,0]))}
  else if(k==='gearL'||k==='gearR'){const s=k[4];R=rot([0,0,1],SWEEP*tenV[s]*48/14*D2);t=add(o,about(R,[...J.gear[s],0]))}
  else if(k==='leverL'||k==='leverR'){const s=k[5];R=rot([0,0,1],(tenV[s]-.5)*(s==='L'?.16:-.16));t=add(o,about(R,[...J.gear[s],0]))}
  else if(k==='LT'||k==='RT'){R=rot([1,0,0],-q*(.236*(1-lockA[k[0]])+.030*lockA[k[0]]));t=add(o,about(R,[0,J.pv[0],J.pv[1]]))}
  else if(k==='dpad'){const m=Math.hypot(dp.x,dp.y);if(m>.001){R=rot([-dp.y/m,dp.x/m,0],m*6.5*D2);t=add(o,about(R,[...J.dp,ZF.stickL-6]));t=add(t,[0,0,-.35*m])}}
  else if(k==='lockL'||k==='lockR')t=add(o,[0,lockA[k[4]]*2.6,0]);else if(k==='mode')t=add(o,[mdA*4,0,0]);
  else if(k==='wgtL'||k==='wgtR'){const a_=ZF['ax'+k[3]];R=rot(a_.slice(3),ph*(k==='wgtL'?1:-1));t=add(o,about(R,a_.slice(0,3)))}
  else if(q){const n=KIND(k);t=add(o,n==='bumper'||n==='mini'?[0,-1.0*q,-.35*q]:n==='paddle'?[0,0,1.5*q]:n==='face'?[0,0,-1.5*q]:n==='extra'?[0,0,-1.0*q]:[0,0,-.65*q])}
  setT(i,R,t);const g=i*16+12;PT[g]=lit[i];PT[g+1]=q;PT[g+2]=CELL[k]===undefined?-1:CELL[k];PT[g+3]=i===hov?1:0})}
const tPart=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tPart);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
const FOV=30*D2,CY=18.5;let cam=null,bob=0,OM=null;
const ry=a=>rot([0,1,0],a),m3=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)o.push(a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c]);return o};
function camera(){const as=cv.width/cv.height,fit=Math.max(1,1.34/as),dd=S.dist*fit,y=(CY-7*Math.sin(S.yaw*D2)*(1-.4*S.e))*D2,q=(13+3.5*Math.sin(S.pitch*D2))*D2;
  const u=[Math.sin(y)*Math.cos(q),-Math.cos(y)*Math.cos(q),Math.sin(q)],e=u.map(v=>v*dd);const v=look(e,[0,0,0]),M=persp(FOV,as,.02,20);M[9]=-sh;const vp=mul(M,v.m);
  const er=.80+dd*.35;cam={e,...v,as,vp,ivp:inv(vp),eye:[u[0]*er,u[1]*er,Math.max(-.02,u[2]*er)],dd};
  /* the controller turns in front of the camera, so the monitor always stays behind it */
  const R=m3(rot([1,0,0],S.pitch*D2),ry(S.yaw*D2)),w=1e-3,mz=.5*XM*(EX.capL[2]*se(S.e/.30)+EX.screws[2]*se(S.e/.28))*(1-se(S.b)),my=(6*se(S.e/.6)-3)*(1-se(S.b))+7*se(S.b),j=vib*.35;
  const B=[v.r,v.u,v.f.map(x=>-x)],X=[];for(let c=0;c<3;c++)X.push([0,1,2].map(k=>(B[0][k]*R[c]+B[1][k]*R[3+c]+B[2][k]*R[6+c])*w));const o=[0,1,2].map(k=>-(X[1][k]*my+X[2][k]*mz)+(k===2?bob:0)+(j?Math.sin(T*(91+k*17))*j*w:0));
  OM=new Float32Array([...X[0],0,...X[1],0,...X[2],0,...o,1])}
const toObj=(v,pt)=>{const d=pt?[v[0]-OM[12],v[1]-OM[13],v[2]-OM[14]]:v;return[0,1,2].map(c=>(d[0]*OM[c*4]+d[1]*OM[c*4+1]+d[2]*OM[c*4+2])*1e6)};
const toScr=q=>{const w=[0,1,2].map(k=>OM[k]*q[0]+OM[4+k]*q[1]+OM[8+k]*q[2]+OM[12+k]),m=cam.vp,W_=m[3]*w[0]+m[7]*w[1]+m[11]*w[2]+m[15],r=cv.getBoundingClientRect();return[r.left+((m[0]*w[0]+m[4]*w[1]+m[8]*w[2]+m[12])/W_*.5+.5)*r.width,r.top+(.5-(m[1]*w[0]+m[5]*w[1]+m[9]*w[2]+m[13])/W_*.5)*r.height]};
function ray(cx,cy){const r=cv.getBoundingClientRect(),x=((cx-r.left)/r.width*2-1)*Math.tan(FOV/2)*cam.as,y=(1-(cy-r.top)/r.height*2-sh)*Math.tan(FOV/2);return nrm([0,1,2].map(i=>cam.f[i]+cam.r[i]*x+cam.u[i]*y))}
const box=(o,d,a,m)=>{let n=0,f=1e9;for(let k=0;k<3;k++){const i=(a[k]-m-o[k])/d[k],j=(a[k+3]+m-o[k])/d[k];n=Math.max(n,Math.min(i,j));f=Math.min(f,Math.max(i,j))}return n<f?n:1e9};
const inP=(i,v,pt)=>{const o=i*16,d=pt?[v[0]-PT[o+3],v[1]-PT[o+7],v[2]-PT[o+11]]:v;return[PT[o]*d[0]+PT[o+4]*d[1]+PT[o+8]*d[2],PT[o+1]*d[0]+PT[o+5]*d[1]+PT[o+9]*d[2],PT[o+2]*d[0]+PT[o+6]*d[1]+PT[o+10]*d[2]]};
/* spots a finger can aim for: a near miss on a small button still counts */
const AIM={};for(const k of PRESS){const b=BB[ID[k]],n=KIND(k);AIM[k]={c:[(b[0]+b[3])/2,(b[1]+b[4])/2,n==='paddle'?b[2]:n==='bumper'||n==='mini'||n==='trigger'?(b[2]+b[5])/2:b[5]],n:n==='paddle'?[0,0,-1]:n==='bumper'||n==='mini'||n==='trigger'?[0,1,0]:[0,0,1]}}
for(const k of['lockL','lockR','mode']){const b=BB[ID[k]];AIM[k]={c:[(b[0]+b[3])/2,(b[1]+b[4])/2,b[2]],n:[0,0,-1]}}
function pick(cx,cy,slop){if(!cam)return null;const O=toObj(cam.e,1),D=toObj(ray(cx,cy)),B={t:1e9,part:-1};let near=false;
  for(let i=0;i<NP;i++){const o=inP(i,O,1),dr=inP(i,D),bb=BB[i];if(box(o,dr,bb,5)>1e8)continue;near=true;if(box(o,dr,bb,0)>=B.t)continue;
    for(let q=rng[i][0];q<rng[i][1];q+=3){const a=IX[q]*3,b=IX[q+1]*3,c=IX[q+2]*3,ax=PX[a],ay=PX[a+1],az=PX[a+2],e1x=PX[b]-ax,e1y=PX[b+1]-ay,e1z=PX[b+2]-az,e2x=PX[c]-ax,e2y=PX[c+1]-ay,e2z=PX[c+2]-az;
      const hx=dr[1]*e2z-dr[2]*e2y,hy=dr[2]*e2x-dr[0]*e2z,hz=dr[0]*e2y-dr[1]*e2x,A=e1x*hx+e1y*hy+e1z*hz;if(A>-1e-9&&A<1e-9)continue;const f=1/A,sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az,u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dr[0]*qx+dr[1]*qy+dr[2]*qz);if(v<0||u+v>1)continue;const t=f*(e2x*qx+e2y*qy+e2z*qz);if(t>0&&t<B.t){B.t=t;B.part=i;B.p=[o[0]+dr[0]*t,o[1]+dr[1]*t,o[2]+dr[2]*t]}}}
  B.near=near;if(B.part>=0)B.q=[O[0]+D[0]*B.t,O[1]+D[1]*B.t,O[2]+D[2]*B.t];
  const k=P[B.part];if(slop&&S.e<.2&&(B.part<0||/^(front|spine|chassis|rear|grip.|seam|pcb|screws)$/.test(k))){let bd=slop,bk=null;const vd=toObj(cam.e,1);for(const n in AIM){const a=AIM[n],w=[vd[0]-a.c[0],vd[1]-a.c[1],vd[2]-a.c[2]];if(dt(w,a.n)/Math.hypot(...w)<.3)continue;const s=toScr(add(a.c,OF[ID[n]])),e=Math.hypot(s[0]-cx,s[1]-cy);if(e<bd){bd=e;bk=n}}if(bk){B.part=ID[bk];B.p=AIM[bk].c;B.q=add(B.p,OF[B.part]);B.near=true}}
  B.k=P[B.part];return B}

/* ---------- sound: made in the browser, a press and a release for every switch ---------- */
let AC=null,NB=null;const ac=()=>{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();if(!NB){NB=AC.createBuffer(1,AC.sampleRate*.2,AC.sampleRate);const c=NB.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}return AC};
function burst(f,q,len,vol,at){const a=ac(),t=a.currentTime+(at||0),s=a.createBufferSource(),b=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;b.type='bandpass';b.frequency.value=f*(.95+Math.random()*.1);b.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(g).connect(a.destination);s.start(t,Math.random()*.1,len)}
function tone(f,len,vol,to,at,type){const a=ac(),t=a.currentTime+(at||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)}
const CLK={face:[3400,190,.5,1],extra:[1500,150,.34,.5],pill:[2600,240,.3,.7],power:[2200,170,.4,.8],turbo:[2700,240,.28,.7],fn:[2700,240,.28,.7],bumper:[2300,130,.5,.9],mini:[2900,200,.34,.8],paddle:[2500,150,.42,.9],trigger:[900,85,.34,.2],snap:[3900,210,.5,1],dpad:[2900,170,.42,.9],cap:[1900,110,.5,.8],lock:[1700,150,.45,1],ring:[4200,0,.10,.6]};
function click(k,up){if(navigator.vibrate&&!up)try{navigator.vibrate(k==='ring'?3:9)}catch(e){}if(!sound)return;try{const c=CLK[k]||CLK.face,v=c[2]*(up?.55:1);burst(c[0]*(up?1.25:1),1.6,.022,v*c[3]);burst(c[0]*2.1,3,.009,v*.6*c[3]);if(c[1]){tone(c[1]*(up?1.3:1),.045,v*.42,c[1]*.5);burst(500,.8,.03,v*.35)}}catch(e){}}
const chime=()=>{if(sound)try{[523,784,1047].forEach((f,i)=>tone(f,.35,.06,0,i*.09,'triangle'))}catch(e){}};

/* ---------- pressing things ---------- */
const note=k=>{last_=k;lastT=0;scrDirty=true};
function press(k){if(down[k])return;down[k]=1;lit[ID[k]]=1;const n=KIND(k);click(n==='trigger'?(lock[k[0]]?'snap':'trigger'):n);note(k);if(k==='power'){power=power?0:1;chime()}if(k==='fn')setMode(mode+1)}
function release(k){if(!down[k])return;down[k]=0;const n=KIND(k);click(n==='trigger'?(lock[k[0]]?'snap':'trigger'):n,true);scrDirty=true}
function dir(x,y){const t=x===dp.tx&&y===dp.ty;dp.tx=x;dp.ty=y;if(t)return;click('dpad',!x&&!y);lit[ID.dpad]=x||y?1:0;if(x||y)note(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'up':'down'));scrDirty=true}
function turn(s,t){t=Math.min(1,Math.max(0,t));const a=Math.round(ten[s]*20),b=Math.round(t*20);ten[s]=t;if(a!==b){click('ring');note('ring'+s)}scrDirty=true;if(selOn&&P[sel]==='ring'+s)cN.textContent='Tension ring: '+gf(s)+' g'}
function flip(k){if(k==='mode'){md^=1;click('lock')}else{const s=k[4];lock[s]^=1;click('lock')}note(k);lit[ID[k]]=1}

/* ---------- controls ---------- */
const sE=$q('#ctle'),bE=$q('#ctlplay'),bR=$q('#ctlrgb'),bS=$q('#ctlsound'),hint=root.querySelector('.labhint'),chips=[...document.querySelectorAll('[data-cview]')],card=root.querySelector('.labinfo'),cN=card.querySelector('b'),cT=card.querySelector('p');
const touch=()=>{if(!touched){touched=true;hint.classList.add('gone')}idle=0};
const mark=()=>chips.forEach(c=>{const on=c.dataset.cview===view;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
let eAnim=false;
function sync(){sE.value=Math.round(G.e*100);sE.style.setProperty('--p',G.e*100+'%');bE.textContent=G.e>.5?'Put it together':'Take it apart';sE.setAttribute('aria-valuetext',G.e<.02?'Assembled':G.e>.98?'Fully apart':Math.round(G.e*100)+'% apart')}
const DS=.265,DA=VIEWS.apart.dist,SPR=e=>se(e/.5),lerpD=e=>DS+(DA-DS)*SPR(e);
function go(v){const t=VIEWS[v];if(!t)return;let y=t.yaw;while(y-S.yaw>180)y-=360;while(y-S.yaw<-180)y+=360;if(t.e!==G.e)eAnim=true;Object.assign(G,t,{yaw:y,b:t.b||0});view=v;mark();sync()}
function setE(e){const a=G.e;G.e=Math.min(1,Math.max(0,e));eAnim=false;if(G.b&&G.e<.97){G.b=0;G.dist=lerpD(G.e)}else if(!G.b)G.dist=Math.min(.9,Math.max(.14,G.dist*lerpD(G.e)/lerpD(a)));view='';mark();sync()}
function apart(){touch();go(G.e>.5?'front':'apart')}
chips.forEach(c=>c.onclick=()=>{touch();go(c.dataset.cview)});sE.oninput=()=>{touch();const e=sE.value/100;if(G.e<.02&&e>0){let y=((S.yaw%360)+540)%360-180;if(Math.abs(y)<40)G.yaw=S.yaw-(y+56)}setE(e)};bE.onclick=apart;
function setMode(m){mode=m%3;bR.querySelector('span').textContent=['Neon','Wave','Ember'][mode];scrDirty=true}bR.onclick=()=>{touch();setMode(mode+1)};
bS.onclick=()=>{sound=!sound;bS.setAttribute('aria-pressed',sound);bS.querySelector('span').textContent=sound?'Clicks on':'Clicks off';if(sound)click('face')};
function select(i,q,quiet){const k=P[i];if(!k)return;const n=INFO[KIND(k)];sel=i;selOn=true;selT=0;selA=Math.max(selA,.35);hit=q||OF[i];popV=S.e>.5?70:0;cN.textContent=n[0]+(KIND(k)==='ring'?': '+gf(k[4])+' g':'');cT.textContent=n[1];card.classList.add('show');if(!quiet&&sound)try{tone(420+37*(i%12),.22,.05);tone(840+60*(i%12),.12,.025)}catch(e){}}
function clear(){selOn=false;card.classList.remove('show')}
const mid=i=>add([(BB[i][0]+BB[i][3])/2,(BB[i][1]+BB[i][4])/2,(BB[i][2]+BB[i][5])/2],OF[i]);
function tour(d_){touch();let i=TOUR.indexOf(P[sel]);if(i<0)i=d_>0?-1:0;i=(i+d_+TOUR.length)%TOUR.length;if(G.e<.95||G.b)go('apart');select(ID[TOUR[i]],mid(ID[TOUR[i]]))}
card.querySelector('.next').onclick=()=>tour(1);card.querySelector('.prev').onclick=()=>tour(-1);card.querySelector('.shut').onclick=clear;
const pts=new Map();let pinch=0,vx=0,mouse=null;const ZMIN=.13,ZMAX=.95;
const LIVE=k=>PRESS.has(k)||/^(cap|ring|lock|gear|lever)[LR]$/.test(k)||k==='dpad'||k==='mode';
cv.addEventListener('touchstart',e=>{const t=e.changedTouches[0],h=pick(t.clientX,t.clientY,22);if(e.touches.length>1||(h&&h.near))e.preventDefault()},{passive:false});
const ang=(p_,s)=>{const c=J[s==='L'?'ls':'rs'],o=toScr(add([c[0],c[1],12],OF[ID['ring'+s]]));return Math.atan2(-(p_.y-o[1]),p_.x-o[0])};
/* how far across the controller's face a finger has moved, in millimetres */
const across=(dx,dy)=>{const r=cv.getBoundingClientRect(),k=2*Math.tan(FOV/2)*cam.dd/r.height,w=[0,1,2].map(i=>(cam.r[i]*dx-cam.u[i]*dy)*k);return toObj(w).map(v=>v)};
cv.addEventListener('pointerdown',e=>{if(e.button>0)return;touch();root.classList.add('ptr');cv.setPointerCapture(e.pointerId);cv.focus({preventScroll:true});const h=pick(e.clientX,e.clientY,e.pointerType==='touch'?20:7)||{},p_={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,drag:false,h,act:'turn'};pts.set(e.pointerId,p_);vx=0;const k=h.k;
  if(k&&LIVE(k)){if(PRESS.has(k)){p_.act='press';press(k)}else if(/^cap/.test(k)){p_.act='stick';p_.s=k[3];stick[k[3]].hold=true}else if(/^(ring|gear|lever)/.test(k)){p_.act='ring';p_.s=k.slice(-1);p_.a=ang(p_,p_.s);lit[ID['ring'+p_.s]]=1}
    else if(k==='dpad'){p_.act='dpad';const x=h.p[0]-J.dp[0],y=h.p[1]-J.dp[1];Math.abs(x)>Math.abs(y)?dir(Math.sign(x),0):dir(0,Math.sign(y))}else{p_.act='flip';flip(k)}}
  const act=[...pts.values()];if(act.length===2&&act.every(q=>q.act==='turn')){act.forEach(q=>q.drag=true);pinch=Math.hypot(act[0].x-act[1].x,act[0].y-act[1].y)}});
const letGo=p_=>{const k=p_.h.k;if(p_.act==='press')release(k);if(p_.act==='stick'){const s=stick[p_.s];s.hold=false;s.tx=s.ty=0}if(p_.act==='dpad')dir(0,0)};
cv.addEventListener('pointermove',e=>{const p_=pts.get(e.pointerId);if(!p_){if(e.pointerType==='mouse')mouse=[e.clientX,e.clientY];return}const dx=e.clientX-p_.x,dy=e.clientY-p_.y;p_.x=e.clientX;p_.y=e.clientY;const far=Math.hypot(p_.x-p_.sx,p_.y-p_.sy);
  if(p_.act==='stick'){if(far>4)p_.drag=true;if(p_.drag){const s=stick[p_.s],w=across(p_.x-p_.sx,p_.y-p_.sy);let x=w[0]/7,y=w[1]/7;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}s.tx=x;s.ty=y;note('stick'+p_.s)}return}
  if(p_.act==='ring'){if(far>3)p_.drag=true;const a=ang(p_,p_.s);let da=a-p_.a;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;p_.a=a;const f=toObj(cam.e,1)[2]-12>0?1:-1;turn(p_.s,ten[p_.s]-da*f/(SWEEP*D2));return}
  if(p_.act==='press'||p_.act==='dpad'||p_.act==='flip'){if(far>26&&e.pointerType!=='mouse'||far>60){letGo(p_);p_.act='turn';p_.drag=true}return}
  if(!p_.drag&&far>8){p_.drag=true;cv.style.cursor='grabbing'}if(!p_.drag)return;idle=0;mouse=null;
  const act=[...pts.values()].filter(q=>q.act==='turn');if(act.length===2){const q=Math.hypot(act[0].x-act[1].x,act[0].y-act[1].y);if(pinch>0)G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*pinch/q));pinch=q;return}
  view='';mark();const k=.42*(innerWidth<700?1.3:1),fl=Math.cos(S.pitch*D2)<0?-1:1;G.yaw+=dx*k*fl;S.yaw+=dx*k*fl*.55;vx=dx*k*fl;const np=Math.min(100,Math.max(-100,G.pitch+dy*k));S.pitch+=(np-G.pitch)*.5;G.pitch=np});
const end=e=>{const p_=pts.get(e.pointerId);if(!p_)return;pts.delete(e.pointerId);pinch=0;cv.style.cursor='grab';letGo(p_);const h=p_.h,up=e.type==='pointerup';
  if(p_.act==='stick'&&!p_.drag&&up){const k='cap'+p_.s;press(k);setTimeout(()=>release(k),110)}
  else if(p_.act==='turn'){if(!p_.drag&&up){if(h.part>=0)select(h.part,h.q);else clear();return}if(p_.drag&&!RM)G.yaw+=Math.max(-34,Math.min(34,vx*6))}
  if(h.part>=0&&p_.act!=='turn'&&up&&(S.e>.2||/^(ring|lock|mode|gear|lever)/.test(h.k)))select(p_.act==='ring'&&S.e<.2?ID['ring'+p_.s]:h.part,h.q,true)};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);cv.addEventListener('pointerleave',()=>{mouse=null;hov=-1});
cv.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*Math.exp(e.deltaY*.004)))}},{passive:false});
const zb=(id,f)=>{$q(id).onclick=()=>{touch();G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*f))}};zb('#ctlin',.82);zb('#ctlout',1.2);
/* keyboard while the view is focused, and a real controller if one is plugged in */
const KEY={k:'A',l:'B',j:'X',i:'Y',n:'C',m:'Z',q:'LB',e:'RB',u:'LT',o:'RT','[':'LM',']':'RM','1':'M1','2':'M2','3':'M3','4':'M4',v:'view',b:'menu',p:'power',t:'turbo',f:'fn'},held=new Set();
const wasd=()=>{const x=(held.has('d')?1:0)-(held.has('a')?1:0),y=(held.has('w')?1:0)-(held.has('s')?1:0),m=Math.hypot(x,y)||1,s=stick.L;s.hold=!!(x||y);s.tx=x/m;s.ty=y/m;if(s.hold)note('stickL');const ax=(held.has('arrowright')?1:0)-(held.has('arrowleft')?1:0),ay=(held.has('arrowup')?1:0)-(held.has('arrowdown')?1:0);dir(ax,ax?0:ay)};
cv.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return;root.classList.remove('ptr');const k=e.key.toLowerCase();if(k==='escape'){clear();return}if(k==='enter'||k===' '){e.preventDefault();if(!e.repeat)apart();return}if(KEY[k]){e.preventDefault();if(!e.repeat){touch();press(KEY[k])}}else if(/^(w|a|s|d|arrow(up|down|left|right))$/.test(k)){e.preventDefault();if(!held.has(k)){touch();held.add(k);wasd()}}});
cv.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(KEY[k])release(KEY[k]);if(held.delete(k))wasd()});cv.addEventListener('blur',()=>{for(const k of Object.values(KEY))release(k);if(held.size){held.clear();wasd()}});
const GP=['A','B','X','Y','LB','RB','LT','RT','view','menu','capL','capR',0,0,0,0,'power'],gpWas=[];let gpD='';
function gamepad(){let g=null;try{g=[...navigator.getGamepads()].find(x=>x&&x.connected)}catch(e){}if(!g){pad=false;return}if(!pad){pad=true;scrDirty=true;hint.textContent='Your controller is connected';hint.classList.remove('gone');setTimeout(()=>hint.classList.add('gone'),3500);touched=true}
  GP.forEach((k,i)=>{if(!k||!g.buttons[i])return;const v=g.buttons[i].value>.12||g.buttons[i].pressed;if(v!==!!gpWas[i]){gpWas[i]=v;v?press(k):release(k)}});const b=i=>g.buttons[i]&&g.buttons[i].pressed?1:0,x=b(15)-b(14),y=b(12)-b(13);if(gpD!==x+','+y){gpD=x+','+y;dir(x,x?0:y)}
  [['L',0],['R',2]].forEach(([s,a])=>{const u=g.axes[a]||0,v=-(g.axes[a+1]||0),st=stick[s],on=Math.hypot(u,v)>.09;if(on){st.hold=true;st.gp=true;st.tx=u;st.ty=v;note('stick'+s)}else if(st.gp){st.gp=false;st.hold=false;st.tx=st.ty=0}})}

/* ---------- the monitor behind it shows what you press ---------- */
const [sc,s]=mk(1024,576),tScr=gl.createTexture();const hist=[];
function drawScreen(){const G_=s.createLinearGradient(0,0,1024,576);G_.addColorStop(0,'#071024');G_.addColorStop(.55,'#0c0826');G_.addColorStop(1,'#1c0730');s.globalAlpha=1;s.fillStyle=G_;s.fillRect(0,0,1024,576);if(power<.5){s.fillStyle='#04040a';s.fillRect(0,0,1024,576);s.fillStyle='rgba(255,255,255,.35)';s.font='600 30px Manrope,sans-serif';s.textAlign='center';s.fillText('Press the power button',512,120);return}
  const c1=['#35e4ff','#ff5fe0','#ffb35a'][mode],c2=['#9a7bff','#7dff9a','#ff5a3c'][mode],hue=k=>pr[k]>.4||down[k]?c1:null;s.textBaseline='middle';s.textAlign='left';s.font='600 26px Unbounded,sans-serif';s.fillStyle='#ece8ff';s.fillText('',46,50);s.textAlign='right';s.font='500 20px "JetBrains Mono",monospace';s.fillStyle=pad?c1:'rgba(255,255,255,.5)';
  const circ_=(x,y,r,on,t,f)=>{s.beginPath();s.arc(x,y,r,0,7);s.fillStyle=on||'rgba(255,255,255,.07)';s.fill();s.lineWidth=2;s.strokeStyle=on?'#fff':'rgba(255,255,255,.28)';s.stroke();if(t){s.fillStyle=on?'#0a0618':'rgba(255,255,255,.75)';s.font=`700 ${f||22}px Manrope,sans-serif`;s.textAlign='center';s.fillText(t,x,y+1)}};
  const pill_=(x,y,w,h,on,t)=>{s.beginPath();s.roundRect?s.roundRect(x,y,w,h,h/2):s.rect(x,y,w,h);s.fillStyle=on||'rgba(255,255,255,.07)';s.fill();s.lineWidth=2;s.strokeStyle=on?'#fff':'rgba(255,255,255,.24)';s.stroke();s.fillStyle=on?'#0a0618':'rgba(255,255,255,.7)';s.font='700 19px Manrope,sans-serif';s.textAlign='center';s.fillText(t,x+w/2,y+h/2+1)};
  [['L',150],['R',874]].forEach(([k,x])=>{const t=stick[k],y=340;circ_(x,y,92);s.beginPath();s.moveTo(x-92,y);s.lineTo(x+92,y);s.moveTo(x,y-92);s.lineTo(x,y+92);s.strokeStyle='rgba(255,255,255,.12)';s.stroke();s.beginPath();s.arc(x,y,104,-Math.PI/2,-Math.PI/2+Math.PI*2*(.08+.92*ten[k]));s.strokeStyle=c2;s.lineWidth=7;s.stroke();s.beginPath();s.moveTo(x,y);s.lineTo(x+t.x*80,y-t.y*80);s.strokeStyle=c1;s.lineWidth=5;s.stroke();circ_(x+t.x*80,y-t.y*80,18,c1);
    s.font='700 26px Manrope,sans-serif';s.fillStyle='#ece8ff';s.textAlign='center';s.fillText(gf(k)+' g',x,y+136);s.font='500 17px "JetBrains Mono",monospace';s.fillStyle='rgba(255,255,255,.55)';s.fillText('tension',x,y+164);
    const tk=k+'T',bx=x-92,v=pr[tk]||0;s.fillStyle='rgba(255,255,255,.08)';s.fillRect(bx,176,184,20);s.fillStyle=c1;s.fillRect(bx,176,184*Math.min(1,v),20);s.fillStyle='rgba(255,255,255,.75)';s.font='700 19px Manrope,sans-serif';s.textAlign='left';s.fillText(tk,bx,156);s.textAlign='right';s.fillStyle='rgba(255,255,255,.5)';s.font='500 17px "JetBrains Mono",monospace';s.fillText(lock[k]?'click':'9 mm',bx+184,156);pill_(bx,96,112,38,hue(k+'B'),k+'B');pill_(bx+122,96,62,38,hue(k+'M'),k+'M')});
  const q=(k,x,y,r,t)=>circ_(x,y,r||25,hue(k),t||k);q('Y',650,226);q('X',604,272);q('B',696,272);q('A',650,318);q('C',628,392,21);q('Z',682,392,21);
  [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]].forEach(([k,x,y])=>{const on=dp.tx===x&&x||dp.ty===-y&&y;s.fillStyle=on?c1:'rgba(255,255,255,.12)';s.fillRect(374+x*44-20,272+y*44-20,40,40)});
  pill_(420,186,58,30,hue('view'),'View');pill_(546,186,58,30,hue('menu'),'Menu');['M1','M2','M3','M4'].forEach((k,i)=>pill_(322+i*62,374,54,34,hue(k),k));
  s.textAlign='center';const nm=/^ring/.test(last_)?gf(last_[4])+' g':/^stick/.test(last_)?(last_[5]==='L'?'Left stick':'Right stick'):/^lock/.test(last_)?(lock[last_[4]]?'Click mode':'Long pull'):last_==='mode'?(md?'Bluetooth':'Wireless'):LABEL[last_]||'';if(!nm){s.globalAlpha=.8;s.fillStyle='#ece8ff';s.font='600 34px Unbounded,sans-serif';s.fillText(pad?'Your controller is live':'Press a button',512,84)}const a=Math.max(.35,1-lastT*.4);s.globalAlpha=nm?a:0;s.fillStyle='#fff';s.font=`600 ${nm.length>5?46:78}px Unbounded,sans-serif`;s.fillText(nm,512,84);s.globalAlpha=1}
let scT=0;function upScreen(){drawScreen();tex2(sc,tScr)}

/* ---------- render targets ---------- */
let T=0,last=0;
let RT=null,q=Math.min(devicePixelRatio||1,innerWidth<700?1.75:1.6),W=0,H=0;
function targets(){const r=root.getBoundingClientRect();const w=Math.max(2,Math.round(r.width*q)),h=Math.max(2,Math.round(r.height*q));if(RT&&w===W&&h===H)return;W=cv.width=w;H=cv.height=h;
  if(RT){RT.del.forEach(f=>f())}const del=[],fmt=HDR?gl.RGBA16F:gl.RGBA8,ty=HDR?gl.HALF_FLOAT:gl.UNSIGNED_BYTE;
  const tx=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,gl.RGBA,ty,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);del.push(()=>{gl.deleteTexture(t);gl.deleteFramebuffer(f)});return{t,f,w,h}};
  const main=tx(W,H),ms=gl.createFramebuffer(),c=gl.createRenderbuffer(),d=gl.createRenderbuffer(),n=Math.min(4,gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)[0]||0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms);gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,fmt,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);del.push(()=>{gl.deleteFramebuffer(ms);gl.deleteRenderbuffer(c);gl.deleteRenderbuffer(d)});
  const b=[];let w2=W>>1,h2=H>>1;for(let i=0;i<5&&w2>8&&h2>8;i++){b.push(tx(w2,h2));w2>>=1;h2>>=1}RT={main,ms,b,del}}
const use=p=>{gl.useProgram(p.p);return p.u},bind=(u,i,t,k)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(k||gl.TEXTURE_2D,t);gl.uniform1i(u,i)};

function common(u){gl.uniform1f(u.uT,RM?2:T);gl.uniform1f(u.uMode,mode);gl.uniform1f(u.uPow,powA);gl.uniform1f(u.uLB,SMALL?0:1);bind(u.uEnv,0,env,gl.TEXTURE_CUBE_MAP)}
const U1=(l,v)=>{if(l)gl.uniform1f(l,v)};
const A0=rng[ID.LT][0],A1=rng[ID.RT][1];
function draw(){if(root.clientWidth<40)return;targets();camera();pose();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tPart);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,4,NP,0,gl.RGBA,gl.FLOAT,PT);
  gl.bindFramebuffer(gl.FRAMEBUFFER,RT.ms);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const main=()=>{const u=use(PM);common(u);gl.bindVertexArray(vao);gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniformMatrix4fv(u.uM,false,OM);U1(u.uScl,J.scl);gl.uniform1i(u.uSel,selA>.01?sel:-1);gl.uniform3fv(u.uCam,cam.e);gl.uniform3fv(u.uHit,hit);U1(u.uSelA,selA*(S.e>.2?1:.55));U1(u.uSelT,selT);U1(u.uE,S.e);U1(u.uDim,S.e>.2?1:0);U1(u.uB,S.b);U1(u.uVib,vib);if(u.uTen)gl.uniform2f(u.uTen,tenV.L,tenV.R);bind(u.uDec,1,tDec);bind(u.uPcb,2,tPcb);bind(u.uScreen,3,tScr);bind(u.uPart,4,tPart);return u};
  let u=main();U1(u.uAlpha,1);gl.drawElements(gl.TRIANGLES,A0,gl.UNSIGNED_INT,0);gl.drawElements(gl.TRIANGLES,J.i-A1,gl.UNSIGNED_INT,A1*4);
  gl.bindVertexArray(empty);u=use(PB);common(u);gl.uniformMatrix4fv(u.uIVP,false,cam.ivp);gl.uniform3fv(u.uCam,cam.e);gl.uniform3fv(u.uEye,cam.eye);gl.uniform3fv(u.uFwd,cam.f);U1(u.uDim,.8);U1(u.uSelA,selA*(S.e>.2?1:0));U1(u.uAs,cam.as);U1(u.uSh,1-.4*S.e);bind(u.uScreen,3,tScr);bind(u.uMon,5,tMon);gl.drawArrays(gl.TRIANGLES,0,3);
  u=main();U1(u.uAlpha,.62);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.drawElements(gl.TRIANGLES,A1-A0,gl.UNSIGNED_INT,A0*4);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.bindVertexArray(empty);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);u=use(PD);let src=RT.main;RT.b.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,src.t);gl.uniform2f(u.uPx,1/src.w,1/src.h);U1(u.uFirst,i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);src=b});
  u=use(PU);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=RT.b.length-1;i>0;i--){const b=RT.b[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,RT.b[i].t);gl.uniform2f(u.uPx,.5/RT.b[i].w,.5/RT.b[i].h);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);u=use(PC);bind(u.uX,0,RT.main.t);bind(u.uB,1,RT.b[0].t);U1(u.uAmt,.34);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
let slow=0,frames=0;
function step(dt){T+=dt;const e=r=>RM?1:1-Math.exp(-dt*r);gamepad();if(!touched&&!RM&&inView){idle+=dt;if(idle>2)G.yaw=VIEWS.front.yaw+Math.sin((idle-2)*.35)*26}
  S.yaw+=(G.yaw-S.yaw)*e(touched?6:2.4);for(const k of['pitch','dist'])S[k]+=(G[k]-S[k])*e(5);S.b+=(G.b-S.b)*e(4);const de=G.e-S.e;if(RM)S.e=G.e;else if(eAnim)S.e+=Math.sign(de)*Math.min(Math.abs(de),dt*.52);else S.e+=de*e(9);if(Math.abs(de)<.001){S.e=G.e;eAnim=false}
  let mv=false;for(const k in pr){const a=pr[k];pr[k]+=((down[k]||0)-pr[k])*(1-Math.exp(-dt*(KIND(k)==='trigger'&&!lock[k[0]]?(down[k]?13:16):down[k]?70:32)));if(Math.abs(a-pr[k])>.004)mv=true;const i=ID[k];if(!down[k])lit[i]*=Math.exp(-dt*7)}
  for(const k of['ringL','ringR','lockL','lockR','mode'])if(![...pts.values()].some(p_=>p_.act==='ring'&&'ring'+p_.s===k))lit[ID[k]]*=Math.exp(-dt*5);
  /* a loose stick wobbles back, a tight one snaps */
  for(const s_ of['L','R']){const s=stick[s_],w=18+30*ten[s_],z=s.hold?1:.42+.4*ten[s_];if(RM||(s.hold)){const f=1-Math.exp(-dt*(s.gp?40:34-14*ten[s_]));s.x+=(s.tx-s.x)*f;s.y+=(s.ty-s.y)*f;s.vx=s.vy=0}else{for(let i=0;i<4;i++){const h=dt/4;s.vx+=(-s.x*w*w-2*z*w*s.vx)*h;s.vy+=(-s.y*w*w-2*z*w*s.vy)*h;s.x+=s.vx*h;s.y+=s.vy*h}}if(Math.hypot(s.vx,s.vy)>.02||s.hold)mv=true;tenV[s_]+=(ten[s_]-tenV[s_])*e(30);lockA[s_]+=(lock[s_]-lockA[s_])*e(24);lit[ID['cap'+s_]]=Math.max(lit[ID['cap'+s_]],s.hold?.7:0)}
  mdA+=(md-mdA)*e(24);powA+=(power-powA)*e(6);dp.x+=(dp.tx-dp.x)*e(dp.tx||dp.ty?60:30);dp.y+=(dp.ty-dp.y)*e(dp.tx||dp.ty?60:30);if(!dp.tx&&!dp.ty)lit[ID.dpad]*=Math.exp(-dt*7);
  const vt=(pr.LT>.85&&down.LT?.7:0)+(pr.RT>.85&&down.RT?.7:0);vib+=(Math.min(1,vt)-vib)*e(9);if(RM)vib=0;ph+=dt*vib*70;
  sh+=((TALL&&selOn?.24:TALL?.04:0)-sh)*e(4);selT+=dt;selA+=((selOn?1:0)-selA)*e(selOn?9:4);if(!selOn&&selA<.01)sel=-1;popV+=(-pop*260-popV*15)*dt;pop+=popV*dt;if(RM)pop=0;
  if(mouse&&!pts.size){const h=pick(...mouse,7);mouse=null;hov=h?h.part:-1;const l=h&&h.k&&LIVE(h.k);cv.style.cursor=l?'pointer':'grab'}
  bob=RM?0:Math.sin(T*1.1)*.0022;const wasT=lastT;lastT+=dt;scT+=dt;if((scrDirty||mv||wasT<2.6)&&scT>1/30){scT=0;scrDirty=false;upScreen()}}
function loop(now){if(!inView||document.hidden){window.__lab3d=false;return}window.__lab3d=true;requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt);draw();
  if(frames++>20){slow=slow*.95+(now-(loop.p||now))*.05;if(frames>90&&slow>30&&q>1){q=Math.max(1,q-.3);frames=0;RT&&(W=0)}}loop.p=now}
setMode(0);go('front');if(RM)Object.assign(S,{...G});upScreen();
const run_=()=>{last=performance.now();loop.p=0;requestAnimationFrame(loop)};
new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!inView){inView=true;run_()}else if(!v)inView=false},{threshold:.08}).observe(root);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&inView)run_()});addEventListener('resize',()=>{W=0});
step(.001);draw();root.classList.add('ready');
window.__ctl={S,G,P,ID,J,go,setE,step,draw,pick,select,clear,tour,setMode,apart,press,release,turn,flip,dir,stick,ten,pr,down,lock,toScr,AIM,OF,EX,get sel(){return P[sel]},get last(){return last_},get md(){return md},jump(){Object.assign(S,G)},pause(){inView=false},touch,VIEWS};
}})();
