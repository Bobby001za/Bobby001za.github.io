/* Interactive white PC: it stands on the desk until the bar is used, then lifts off and comes apart. WebGL2, no libraries. Built in Blender (build_pc.py). */
(function(){
'use strict';
const root=document.getElementById('pcstage');if(!root)return;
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
const [J,bin,monI,...cube]=await Promise.all([raw('pc.json').then(r=>r.json()),raw('pc.bin.gz').then(unzip),one('monitor.webp'),...['px','nx','pz','nz','py','ny'].map(k=>pic('pcroom_'+k+'.jpg'))]);
if(document.fonts&&document.fonts.load)await Promise.race([Promise.all(['600 40px Manrope','700 40px Manrope','500 40px "JetBrains Mono"','600 40px Unbounded'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,1500))]).catch(()=>{});
const P=J.parts.map(p=>p.n),NP=P.length,ID=Object.fromEntries(P.map((k,i)=>[k,i])),GEO=J.parts.map(p=>J.geo[p.g]);

/* ---------- what each part is ---------- */
const INFO={glassS:['Side glass','Tempered glass, 4 mm thick, with a dark printed border. It lifts away first.'],glassF:['Front glass','A second pane, so you see inside from the front corner too.'],base:['Base','Carries the whole build. The vent underneath feeds the bottom fans, and the USB ports sit on the front edge.'],button:['Power button','Tap it to switch the whole PC on or off.'],
top:['Top cover','Frames the mesh that lets hot air out.'],topmesh:['Top mesh','Fine mesh. Air gets through, dust mostly does not.'],railT:['Top rail','Holds the top edge of the side glass.'],rear:['Back panel','Openings for the motherboard ports, the back fan, the graphics card and the power supply.'],side:['Cable side','A solid panel that hides the cables and the power supply.'],tray:['Motherboard tray','The wall the motherboard screws onto. Cables pass through the rubber slots.'],
fan:['120 mm fan','Nine of these move air through the case. Tap one and it speeds up.'],lcd:['Status screen','Live temperatures and frame rate, right inside the case.'],
mb:['Motherboard','Full size ATX, 305 by 244 mm. Everything else plugs into this board.'],vrm:['Power heatsinks','They cool the parts that turn 12 volts into the low voltage the processor needs.'],chip:['Chipset cover','A metal cover that cools the two chips running the USB ports, drives and slots.'],ssdhs:['SSD heatsink','Finned metal that keeps the fast drive from slowing down when it gets hot.'],ssd:['M.2 SSD','A drive the size of a stick of gum: 22 by 80 mm, with a controller, memory cache and two storage chips.'],
cpu:['Processor','The brain. A 40 mm square chip under a metal lid, with gold contacts underneath.'],ramS:['Memory cover','White metal shells with a light bar on top.'],ramP:['Memory stick','DDR5 memory: 133 mm long, with 288 gold contacts and its own power chip in the middle.'],
screen:['Cooler screen','A small display on the pump that shows the temperature.'],pump:['Pump','Pushes liquid around the loop, from the processor to the radiator and back.'],rotor:['Pump wheel','This little wheel spins to keep the liquid moving.'],cold:['Cold plate','Copper with very thin fins. It sits on the processor and passes its heat to the liquid.'],hose:['Cooling hoses','One carries warm liquid up, the other brings cool liquid back.'],rad:['Radiator','397 mm long. Liquid runs through flat tubes while three fans pull the heat out.'],
shelf:['Card shelf','Holds up the weight of the graphics card, with a light along its edge.'],riser:['Riser cable','Links the upright graphics card to its slot on the motherboard.'],
psuC:['Power supply cover','Steel case with the fan grille.'],psuF:['Power supply fan','Pulls cool air in from the side of the case.'],psu:['Power supply','850 watts. The coils, the big capacitor and the transformers turn wall power into clean 12 volts.'],psuT:['Power supply tray','Wall socket and switch on one end, cable sockets on the other.'],
sata:['Storage drive','A 2.5 inch drive for big files, mounted out of sight.'],hub:['Fan and light hub','One small box that controls all nine fans and their lights.'],cabB:['Cables','All the power and fan cables, kept behind the tray.'],cab24:['Main power cable','24 pins that feed the motherboard.'],cabE:['Processor power cables','Two 8 pin cables just for the processor.'],
gShroud:['Graphics card cover','The white front of the card, with the light strips.'],gFan:['Graphics card fan','Three fans push air straight through the fins.'],gCool:['Card heatsink','Stacks of thin fins joined by copper heat pipes.'],gPlate:['Vapor chamber','A flat, sealed metal plate that spreads heat away from the chip.'],gBoard:['Graphics board','The graphics chip in the middle, with its memory and power parts all around it.'],gBrace:['Card frame','Keeps the board from bending under the weight of the cooler.'],gIO:['Card connectors','Display ports at one end and the slot connector at the bottom.'],gBack:['Backplate','Protects and stiffens the back of the card.']};
const KIND=k=>/^[FR]_/.test(k)?'fan':/^ramP/.test(k)?'ramP':/^ramS/.test(k)?'ramS':/^ssd\d/.test(k)?'ssd':/^gF\d/.test(k)?'gFan':k;
const TOUR=['glassS','glassF','topmesh','side','F_top1','rad','hose','screen','pump','rotor','cold','cpu','ramS1','ramP1','ssdhs','ssd1','vrm','chip','mb','gShroud','gF1','gCool','gPlate','gBoard','gBack','riser','psuC','psuF','psu','cab24','cabB','hub','sata','tray','F_side1','F_bot1','lcd','button','base','rear'];
const BEHIND=new Set(['side','psuC','psuF','psu','psuT','hub','sata','cabB','gBack']);
const CASE=new Set(['base','button','top','topmesh','railT','rear','side','tray','glassS','glassF']);
const FANS=P.filter(k=>/^F_/.test(k)).map(k=>k.slice(2));
const grp=i=>i<0?'':/^[FR]_/.test(P[i])?'fan'+P[i].slice(2):P[i];

/* ---------- shaders ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
uniform float uT,uMode,uPow;
vec3 hsv(float h){return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);}
vec3 grad1(float x){float u=clamp(x/620.+.5,0.,1.);
  if(uMode>2.5)return mix(vec3(.10,1.,.72),vec3(.05,.72,1.),.35+.35*sin(uT*.8+u*7.));
  if(uMode>.5&&uMode<1.5)return pow(mix(vec3(1.),hsv(fract(u*.95-uT*.16)),.90),vec3(1.6));
  if(uMode>1.5)return mix(vec3(1.,.10,.03),vec3(1.,.42,.05),.5+.5*sin(uT*1.3+u*5.))*(.75+.25*sin(uT*2.2));
  u=clamp(u+.13*sin(uT*.8+u*6.),0.,1.);vec3 a=vec3(0.,.78,1.),b=vec3(.22,.18,1.),c=vec3(.95,.16,.92);
  return u<.48?mix(a,b,smoothstep(0.,.48,u)):mix(b,c,smoothstep(.48,1.,u));}
vec3 grad(float x){return grad1(x)*uPow;}
uniform samplerCube uEnv;uniform float uLB;
vec3 envc(vec3 d,float l){vec3 c=textureLod(uEnv,d.xzy,l+uLB).rgb;return c*(1.+1.3*smoothstep(.62,.8,min(c.r,min(c.g,c.b))));}
const vec2 M0=vec2(-1.9225,-.1185),MT=vec2(.9511,.3090),MN=vec2(.3090,-.9511);const float DZ=-.26;
vec4 mon(vec3 p,vec3 d){float k=dot(d.xy,MN),t=dot(M0-p.xy,MN)/k;vec3 q=p+d*t;return vec4(dot(q.xy-M0,MT),q.z,t,-k);}
bool onDesk(vec2 k){return k.x>-2.35&&k.x<.35&&(k.y>-.88||k.x<-1.55&&k.y>-2.38)&&k.y<.46;}
vec3 wallDir(vec3 p,vec3 d){vec3 lo=vec3(-5.75,-7.8,-.995),hi=vec3(3.75,1.74,1.70),t3=max((lo-p)/d,(hi-p)/d);return p+d*min(t3.x,min(t3.y,t3.z));}
vec3 roomDir(vec3 p,vec3 d){if(d.z<-1e-4){vec3 k=p+d*((DZ-p.z)/d.z);if(p.z>DZ&&onDesk(k.xy))return k;}return wallDir(p,d);}
`;
const VS=`#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aP;layout(location=1)in float aM;layout(location=2)in vec4 aN;layout(location=3)in vec2 aUV;layout(location=4)in float aI;
uniform mat4 uVP,uM;uniform float uScl;uniform vec4 uPart[5];
out vec3 vP,vW,vN,vL;out vec2 vUV;out float vAO;flat out int vMat;
void main(){vMat=int(aM+.5);vec4 p=vec4(aP*uScl,1.);vP=p.xyz;vec4 a=uPart[0],b=uPart[1],c=uPart[2];
  vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p));vL=q;vec3 n=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));
  vW=(uM*vec4(q,1.)).xyz;vN=mat3(uM)*n;vUV=aUV;vAO=mix(aI,aN.w*.5+.5,uPart[3].y);gl_Position=uVP*vec4(vW,1.);}`;
const FS=COMMON+`
in vec3 vP,vW,vN,vL;in vec2 vUV;in float vAO;flat in int vMat;out vec4 o;
uniform vec4 uPart[5];uniform vec3 uCam,uHit;uniform mat4 uM;uniform float uSelT,uE,uDim,uGlass,uB;uniform vec4 uFan[9];uniform sampler2D uDec,uPcb,uScreen;
const vec3 BC[35]=vec3[35](vec3(.66,.66,.69),vec3(.68,.68,.71),vec3(.014,.014,.018),vec3(.011,.011,.013),vec3(.6,.9,.86),vec3(0.),vec3(.030,.034,.045),vec3(.030,.034,.045),vec3(.66,.67,.70),vec3(.50,.50,.53),vec3(.80,.36,.18),vec3(.90,.62,.24),vec3(.016,.016,.019),vec3(.105,.105,.115),vec3(.020,.020,.024),vec3(.40,.27,.17),vec3(.62,.60,.56),vec3(.004,.008,.018),vec3(.004,.008,.018),vec3(.10,.10,.11),vec3(.34,.34,.37),vec3(.70,.70,.73),vec3(.014,.014,.016),vec3(.50,.016,.02),vec3(.78,.50,.05),vec3(.02,.09,.55),vec3(.015,.13,.085),vec3(.05,.05,.06),vec3(.56,.56,.60),vec3(.72,.74,.78),vec3(.66,.66,.69),vec3(.66,.66,.69),vec3(.36,.36,.39),vec3(.05,.07,.13),vec3(.26,.21,.11));
const float RO[35]=float[35](.40,.42,.46,.80,.05,1.,.42,.42,.30,.26,.24,.26,.44,.52,.30,.50,.36,.12,.12,.55,.42,.72,.50,.42,.42,.42,.42,.42,.34,.30,.40,.40,.70,.12,.50);
const float ME[35]=float[35](0.,0.,0.,0.,0.,0.,0.,0.,.9,1.,1.,1.,0.,.2,0.,0.,1.,0.,0.,.4,.8,0.,0.,0.,0.,0.,0.,0.,1.,0.,0.,0.,0.,.5,0.);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ggx(float nh,float r){float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.14159*d*d);}
void main(){
  vec4 I=uPart[3];float ghost=uPart[4].x,sl=uPart[4].y;int kind=int(uPart[4].z+.5);
  vec3 N=normalize(vN),V=normalize(uCam-vW);if(dot(N,V)<0.&&!gl_FrontFacing)N=-N;
  int m=vMat;vec3 bc=BC[m],em=vec3(0.);float ro=RO[m],me=ME[m],ao=vAO,lit=I.x,dist=length(uCam-vW),al=1.-ghost;vec2 dx=dFdx(vUV),dy=dFdy(vUV),px=dFdx(vP.xy)/vec2(244.,305.),py=dFdy(vP.xy)/vec2(244.,305.);vec3 g=grad(vL.x+vL.y*.45);
  vec3 On=normalize(transpose(mat3(uM))*N);
  if(m<4||m==12||m==29||m==31){float n=h21(floor(vP.xy*4.)+floor(vP.z*4.)*1.7);n-=.5;float f=smoothstep(.9,.25,dist);ro+=n*.08*f;bc*=1.+n*.10*f;}
  if(m==5)em=(kind==4?grad(vL.x+vP.y*1.6):g)*(2.5+lit*2.5)+vec3(.12)*uPow+vec3(.30,.31,.33)*(1.-uPow)*.25;
  if(m==29){em+=g*.10;}
  if(m==19){vec2 q=abs(On.y)>.6?vP.xz:abs(On.x)>.6?vP.zy:vP.xy;q/=3.4;float fw=max(length(dFdx(q)),length(dFdy(q)));vec2 a=mod(q,vec2(1.,1.732))-vec2(.5,.866),b=mod(q-vec2(.5,.866),vec2(1.,1.732))-vec2(.5,.866);float r=sqrt(min(dot(a,a),dot(b,b)));float c=smoothstep(.36-fw*.7,.36+fw*.7,r);al*=mix(c,.58,smoothstep(.35,1.1,fw));bc=vec3(.42,.42,.45);}
  if(m==20){float f=smoothstep(1.6,.5,dist),t=abs(fract((vP.z-55.)/9.)-.5);float tube=smoothstep(.40,.44,t);float w=.5+.5*sin((vP.x+abs(fract(vP.z/9.)-.5)*3.)*4.2);bc*=mix(mix(.55,1.,w),1.5,tube)*mix(1.,.9,f);}
  if(m==21){vec2 q=vec2(vP.x+vP.z,vP.y+vP.z*.5)*1.3;float w=sin(q.x*3.1+q.y*3.1)*sin(q.x*3.1-q.y*3.1);bc*=1.+w*.16*smoothstep(.8,.3,dist);}
  if(m==27&&(vUV.x+vUV.y)>0.){bc=pow(textureGrad(uDec,vec2(vUV.x*.5,vUV.y),dx*vec2(.5,1.)*.6,dy*vec2(.5,1.)*.6).rgb,vec3(2.2));if(vUV.x>.75&&vUV.y<.25){me=1.;ro=.28;bc*=.62;}}
  if(m==30){vec4 k=textureGrad(uDec,vec2(vUV.x*.5+.5,vUV.y),dx*vec2(.5,1.)*.6,dy*vec2(.5,1.)*.6);bc=mix(bc,vec3(.05),k.r);}
  if(m==31){vec2 t=vec2(1.-vUV.x,vUV.y+.25);float k=textureGrad(uDec,vec2(t.x*.5+.5,t.y),dx*vec2(.5,1.)*.6,dy*vec2(.5,1.)*.6).r;bc=mix(bc,vec3(.05),k);}
  vec4 pc=vec4(0.);
  if(m==6&&(kind==2||kind==3)){vec2 t=kind==2?(vP.xy-vec2(-135.5,99.5))/vec2(244.,305.):vUV;if(kind==3){px=dx;py=dy;}pc=textureGrad(uPcb,t,px*.6,py*.6);if(kind==3)pc.g=0.;bc=mix(bc,vec3(.12,.15,.20),pc.r);bc=mix(bc,vec3(.58),pc.g);ro=mix(ro,.30,pc.r);}
  if(m==17){vec3 k=textureGrad(uScreen,vUV*.4375,dx*.27,dy*.27).rgb;em+=pow(k,vec3(2.2))*1.5*uPow;bc*=.3;}
  if(m==18){vec3 k=textureGrad(uScreen,vec2(.4531,.1992)+vUV*vec2(.5469,.2363),dx*vec2(.34,.15),dy*vec2(.34,.15)).rgb;em+=pow(k,vec3(2.2))*1.5*uPow;bc*=.3;}
  float dw=length(vL-uHit),ring=exp(-pow((dw-uSelT*620.)/14.,2.))*exp(-uSelT*1.8)*step(0.,uSelT);
  em+=mix(g,vec3(1.)*uPow,.25)*ring*(.16+.9*sl);float nv=max(dot(N,V),.001),fr=pow(1.-nv,2.5);em+=mix(vec3(.2,.7,1.),g,uPow)*(sl*(.03+.42*fr+.025*sin(uT*4.))+I.w*(.02+.22*fr)+(m==5?0.:lit*(.03+.35*fr)));
  if(kind==2||kind==3){float w=pow(.5+.5*sin(length(vP.xy-vec2(kind==2?-28.:-112.,kind==2?296.:194.))*.16-uT*7.+4.*h21(floor(vP.xy*.3))),7.);em+=mix(vec3(0.,.8,1.),vec3(.6,.3,1.),sin(vP.x*.03)*.5+.5)*pc.r*w*1.6*(sl+uB*.4)*uPow;}
  float dark=mix(1.,.76,uDim*(1.-sl));vec3 f0=mix(vec3(.04),bc,me),R=reflect(-V,N);
  if(m==4){vec3 s=envc(roomDir(vW+N*.002,R),.4);vec4 q=mon(vW,R);if(q.z>0.&&q.w>0.){vec2 t=vec2(q.x/.598,(q.y+.14)/.336);if(all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))){vec3 k=textureLod(uScreen,vec2(t.x,.4375+t.y*.5625),1.5).rgb;s=k*k;}}
    float F=.065+.95*pow(1.-nv,5.);bool edge=max(abs(On.x),abs(On.z))<.8||(uGlass<1.5?abs(On.z)<.8:abs(On.x)<.8);float a=edge?.55:clamp(F+.035,0.,1.);vec3 c=edge?vec3(.10,.30,.27)+s*.2:s*F*1.25/max(a,.02)+vec3(.55,.8,.78)*.10;
    o=vec4(c*dark+em/max(a,.2)*.35,clamp(a+sl*(.05+.4*fr)+max(em.r,max(em.g,em.b))*.18,0.,1.)*(1.-ghost));return;}
  bool shell=kind==1;if(!shell)ao*=mix(.62,1.,I.y);
  else if(all(lessThan(abs(vP-vec3(2.,257.,45.)),vec3(276.,208.,107.)))){vec3 e=vec3(min(vP.x+272.,276.-vP.x),min(vP.y-49.,464.-vP.y),vP.z+60.)+abs(On)*400.;float k=min(e.x,min(e.y,e.z));ao*=mix(1.,.42+.58*smoothstep(-10.,130.,k),(1.-I.y));}
  vec3 irr=envc(N,8.2)*1.15+envc(normalize(N+vec3(-.4,-.3,.6)),7.)*.35;float occ=clamp(pow(nv+ao,exp2(-12.*ro-1.))-1.+ao,0.,1.);
  vec3 spec=envc(roomDir(vW+N*.002,R),clamp(ro*10.5,0.,7.5));if(ro>.2&&me<.5)spec=min(spec,vec3(.24,.23,.32));
  vec4 r4=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a004=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a004+r4.zw;
  vec3 col=bc*(1.-me)*irr*ao+spec*(f0*ab.x+ab.y)*occ*.9;
  vec3 Ls[3];Ls[0]=normalize(vec3(-.55,-.35,.75));Ls[1]=normalize(vec3(-.25,.85,.40));Ls[2]=normalize(vec3(.75,-.35,.30));
  vec3 Lc[3];Lc[0]=vec3(1.,1.,1.07)*1.55;Lc[1]=vec3(.70,.60,1.25)*1.25;Lc[2]=vec3(.62,.66,1.)*.80;
  float vis=shell?1.:mix(.55,1.,I.y);
  for(int i=0;i<3;i++){vec3 L=Ls[i],H=normalize(L+V);float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),r2=max(ro,.24);
    vec3 F=f0+(1.-f0)*pow(1.-vh,5.);col+=(bc*(1.-me)*.32+F*min(ggx(nh,r2),7.)*.25/max(.35,nl+nv))*nl*Lc[i]*ao*vis;}
  col+=(bc*(1.-me)*.24+f0*mix(.05,.40,me))*nv*ao*vec3(.85,.88,1.05);
  /* the fans light up whatever is around them */
  if(uPow>.01){vec3 L=vec3(0.);for(int i=0;i<9;i++){vec3 v=uFan[i].xyz-vL;float d2=dot(v,v)*1e-4;if(d2>9.)continue;vec3 u=v*inversesqrt(max(d2*1e4,1.));int ax=int(uFan[i].w+.5);float f=ax==0?u.y:ax==1?-u.y:-u.z;L+=grad(uFan[i].x+uFan[i].y*.45)*max(dot(On,u)*.85+.15,0.)*max(f*.8+.2,0.)/(.22+d2*1.7);}
    col+=(bc*(1.-me)+f0*.5*me)*L*.30*ao;}
  o=vec4(col*dark+em*mix(.75,1.,ao),al);}`;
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

const BFS=COMMON+`in vec2 q;out vec4 o;uniform mat4 uIVP;uniform vec3 uCam,uEye;uniform float uDim,uAs,uH,uRgb;uniform sampler2D uScreen,uMon;
float erf_(float x){return sign(x)*sqrt(1.-exp(-min(x*x*1.27324,60.)));}
float bx(vec2 p,vec2 h,float s){vec2 a=(p+h)/s,b=(p-h)/s;return .25*(erf_(a.x)-erf_(b.x))*(erf_(a.y)-erf_(b.y));}
void main(){vec4 a=uIVP*vec4(q*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);bool dk=false;vec3 r=vec3(0.);
  if(d.z<0.){vec3 k=uCam+d*((DZ-uCam.z)/d.z);if(onDesk(k.xy)){dk=true;r=k;}}if(!dk)r=wallDir(uEye,d);
  float b=uLB>.5?1.:0.;vec3 c=textureLod(uEnv,r.xzy,.55+b).rgb*.5+(textureLod(uEnv,r.xzy,1.5+b).rgb+textureLod(uEnv,(r+vec3(.004,0.,.004)*length(r)).xzy,1.5+b).rgb)*.25;
  if(dk){vec2 p=r.xy,h=vec2(.146,.2555);float s=.016+uH*.55;c*=1.-(.78/(1.+uH*3.2))*bx(p,h*(1.-min(uH,.5)*.2),s);c*=1.-.42/(1.+uH*4.)*bx(p,h,.085+uH*.5);
    vec2 e=max(abs(p)-h,0.);float l=length(e);c+=grad(-p.y*1000.)*(exp(-l*l/(.012+uH*.05))*(.10+.10*smoothstep(.05,-.3,p.x))/(1.+uH*3.))*uRgb*(.35+c*3.);
    vec2 mp=p-(M0+MT*.299);float md=dot(mp,MN);if(md>0.)c+=vec3(.16,.13,.34)*.55*exp(-md*4.5)*smoothstep(.42,.1,abs(dot(mp,MT)));}
  vec4 mq=mon(uEye,d);vec2 mt=vec2((mq.x+.101)/.8,(mq.y+.36)/.6);vec2 mdx=dFdx(mt),mdy=dFdy(mt);if(mq.z>0.&&mt.x>0.&&mt.x<1.&&mt.y>0.&&mt.y<1.){vec4 k=textureGrad(uMon,mt,mdx,mdy);vec3 h=k.rgb/max(k.a,.02);h*=h;
    if(mq.w>0.){vec2 s=vec2(mq.x/.598,(mq.y+.14)/.336);vec2 e=smoothstep(vec2(-.001),vec2(.002),s)*smoothstep(vec2(-.001),vec2(.002),1.-s);vec3 z=textureLod(uScreen,vec2(clamp(s.x,0.,1.),.4375+clamp(s.y,.002,1.)*.5625),.5).rgb;h=mix(h,z*z*.95+z*.05,e.x*e.y);}else h=vec3(.022,.021,.032);c=mix(c,h,k.a*smoothstep(.0,.06,abs(mq.w)));}
  vec2 p2=(q-.5)*vec2(uAs,1.);float k2=exp(-dot(p2,p2)*2.4);c*=mix(1.,.80,k2*smoothstep(0.,.2,uH));c*=1.-.30*uDim;o=vec4(c,1.);}`;
const PM=prog(VS,FS),PB=prog(QVS,BFS),PD=prog(QVS,DFS),PU=prog(QVS,UFS),PC=prog(QVS,CFS);

/* ---------- geometry ---------- */
const vao=gl.createVertexArray(),empty=gl.createVertexArray(),vbytes=J.v*J.stride,IX=new Uint32Array(bin.slice(vbytes)),PX=new Float32Array(J.v*3),GB={};
{const D=new DataView(bin);for(let i=0;i<J.v;i++)for(let k=0;k<3;k++)PX[i*3+k]=D.getInt16(i*J.stride+k*2,true)/32767*J.scl;
  for(const g in J.geo){const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let t=J.geo[g][0];t<J.geo[g][1];t++)for(let k=0;k<3;k++){const v=PX[IX[t]*3+k];b[k]=Math.min(b[k],v);b[k+3]=Math.max(b[k+3],v)}GB[g]=b}}
const BB=J.parts.map(p=>GB[p.g]);
gl.bindVertexArray(vao);const VB=new Uint8Array(bin.slice(0,vbytes));for(let i=11;i<vbytes;i+=J.stride){const v=Math.round(VB[i]/255*254-127);VB[i]=v<0?v+256:v}
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,VB,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IX,gl.STATIC_DRAW);
[[0,3,gl.SHORT,true,0],[1,1,gl.UNSIGNED_BYTE,false,6],[4,1,gl.UNSIGNED_BYTE,true,7],[2,4,gl.BYTE,true,8],[3,2,gl.UNSIGNED_SHORT,true,12]].forEach(([i,n,t,nm,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nm,J.stride,o)});gl.bindVertexArray(null);

/* ---------- textures ---------- */
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
function tex2(src,t){t=t||gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
const env=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,env);cube.forEach((im,i)=>gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im));
gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
/* labels: left half is printed stickers in colour, right half is the graphics card's lettering */
const [dc,d]=mk(4096,2048),mono='"JetBrains Mono",monospace',ub='Unbounded,sans-serif',mr='Manrope,sans-serif';
const lab=(x,y,w,h,bg,f)=>{d.save();d.beginPath();d.rect(x*2048,2048-(y+h)*2048,w*2048,h*2048);d.clip();if(bg){d.fillStyle=bg;d.fill()}d.translate(x*2048,2048-(y+h)*2048);f(w*2048,h*2048);d.restore()};
const T_=(t,x,y,font,c,al)=>{d.font=font;d.fillStyle=c;d.textAlign=al||'left';d.textBaseline='middle';d.fillText(t,x,y)};
/* BY mark */
const by=(x,y,s,c)=>{d.save();d.translate(x,y);d.scale(s,s);d.lineWidth=36;d.lineCap=d.lineJoin='round';d.strokeStyle=c;d.beginPath();d.moveTo(-170,-130);d.lineTo(-170,130);d.lineTo(-70,130);d.quadraticCurveTo(-8,130,-8,68);d.quadraticCurveTo(-8,6,-70,6);d.lineTo(-120,6);d.moveTo(-70,6);d.quadraticCurveTo(-20,2,-20,-62);d.quadraticCurveTo(-20,-130,-78,-130);d.lineTo(-170,-130);d.moveTo(28,-130);d.lineTo(108,-6);d.lineTo(108,130);d.moveTo(188,-130);d.lineTo(134,-46);d.stroke();d.restore()};
d.fillStyle='#3a3a40';d.fillRect(0,0,2048,2048);d.fillStyle='#000';d.fillRect(2048,0,2048,2048);
lab(0,0,.125,.125,'#d9d9de',(w,h)=>by(w/2,h/2,.30,'#6d6d78'));
lab(.25,0,.5,.125,'#d6d6db',(w,h)=>T_('BOBBY YANG',w/2,h/2,`600 118px ${ub}`,'#3b3b46','center'));
lab(.75,0,.25,.25,'#e8e8ea',(w,h)=>{T_('BY 9-16',w/2,h*.34,`600 74px ${ub}`,'#55555c','center');T_('16 CORES  5.7 GHz',w/2,h*.53,`500 36px ${mono}`,'#606068','center');T_('DESIGNED IN DURBAN',w/2,h*.66,`500 30px ${mono}`,'#6a6a72','center');T_('BY26-2212',w/2,h*.79,`500 26px ${mono}`,'#77777e','center')});
lab(0,.25,.5,.125,'#f1f1f4',(w,h)=>{d.fillStyle='#7b5cff';d.fillRect(0,0,26,h);by(150,h/2,.38,'#22222a');T_('2 TB  NVMe SSD',290,h*.33,`700 70px ${mr}`,'#1c1c24');T_('PCIe 5.0 x4   M.2 2280',290,h*.66,`500 40px ${mono}`,'#50505c');for(let i=0;i<34;i++){d.fillStyle='#22222a';d.fillRect(w-190+i*5,h*.2,(i*7%3)+1,h*.6)}});
lab(.5,.25,.5,.125,'#e6e6ea',(w,h)=>{d.fillStyle='#00b7d8';d.fillRect(0,h-26,w,26);by(150,h/2-10,.36,'#22222a');T_('4 TB  SSD',290,h*.32,`700 72px ${mr}`,'#1c1c24');T_('SATA 2.5"  5 V',290,h*.62,`500 40px ${mono}`,'#50505c')});
lab(0,.375,.5,.125,'#f1f1f4',(w,h)=>{T_('850 W',36,h*.34,`600 96px ${ub}`,'#1c1c24');T_('POWER SUPPLY',36,h*.76,`600 38px ${mr}`,'#50505c');d.strokeStyle='#8a8a94';d.lineWidth=3;const c=['+12 V','+5 V','+3.3 V','-12 V'],v=['70.8 A','20 A','20 A','0.3 A'];c.forEach((t,i)=>{const x=440+i*142;d.strokeRect(x,34,142,94);d.strokeRect(x,128,142,94);T_(t,x+71,82,`500 32px ${mono}`,'#30303a','center');T_(v[i],x+71,176,`500 32px ${mono}`,'#30303a','center')})});
lab(.5,.375,.5,.125,'#1a1a20',(w,h)=>{T_('FAN + LIGHT HUB',40,h*.36,`600 58px ${ub}`,'#e9e9f0');T_('9 CHANNELS  12 V / 5 V',40,h*.7,`500 40px ${mono}`,'#9a9aa8')});
d.save();d.translate(2048,0);lab(0,0,.25,.25,null,(w,h)=>by(w/2,h/2,.62,'#fff'));lab(0,.25,1,.125,null,(w,h)=>T_('BOBBY YANG',w/2,h/2,`600 130px ${ub}`,'#fff','center'));lab(0,.5,1,.5,null,(w,h)=>{T_('BOBBY YANG',w*.40,h/2,`600 118px ${ub}`,'#fff','center');by(w*.80,h/2,.72,'#fff')});d.restore();
let dSrc=dc;if(SMALL){const[c,x]=mk(2048,1024);x.imageSmoothingQuality='high';x.drawImage(dc,0,0,2048,1024);dSrc=c}const tDec=tex2(dSrc);
/* motherboard: copper traces in red, white print in green */
const TS=SMALL?1024:2048,[pcc,p]=mk(TS,TS*1.25);p.scale(TS/244,TS*1.25/305);p.fillStyle='#000';p.fillRect(0,0,244,305);p.globalCompositeOperation='lighter';p.lineJoin=p.lineCap='round';
{let sd=23;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,X=x=>x+135.5,Y=y=>404.5-y;
  const line=(q,w,c)=>{p.strokeStyle=`rgb(${c},0,0)`;p.lineWidth=w;p.beginPath();q.forEach(([x,y],i)=>p[i?'lineTo':'moveTo'](X(x),Y(y)));p.stroke()};
  const bus=(a,b,n,s,c,v)=>{for(let k=0;k<n;k++){const o=(k-n/2)*s;let A,B,C,D_;if(v){A=[a[0]+o,a[1]];D_=[b[0]+o,b[1]];const my=(a[1]+b[1])/2+(b[0]>a[0]?-o:o);const dx_=Math.abs(b[0]-a[0])/2*Math.sign(b[1]-a[1]);B=[A[0],my-dx_];C=[D_[0],my+dx_]}else{A=[a[0],a[1]+o];D_=[b[0],b[1]+o];const mx=(a[0]+b[0])/2+(b[1]>a[1]?-o:o);const dy_=Math.abs(b[1]-a[1])/2*Math.sign(b[0]-a[0]);B=[mx-dy_,A[1]];C=[mx+dy_,D_[1]]}line([A,B,C,D_],.36,c)}};
  for(let i=0;i<10;i++)bus([-6,325-i*6.6],[86,372-i*13.4],7,.62,150+(i%2)*40);
  bus([-30,262],[-22,206],26,.78,190,1);bus([-14,262],[14,226],14,.7,150,1);bus([-44,262],[-60,206],10,.7,150,1);bus([44,176],[44,232],18,.8,150,1);bus([54,186],[96,226],12,.7,160);bus([60,140],[98,154],16,.8,170);bus([54,176],[70,150],14,.7,170,1);bus([34,182],[-6,166],12,.7,150);bus([30,186],[-120,206],10,.7,130);bus([-108,150],[-124,176],8,.6,140,1);bus([62,134],[40,108],18,.8,140,1);bus([58,140],[-40,108],14,.8,130);bus([-104,268],[-122,331],8,.6,140,1);bus([-104,268],[-60,300],10,.6,130);
  for(let i=0;i<190;i++){let x=-133+R()*239,y=102+R()*300,a=Math.floor(R()*8);const n=1+Math.floor(R()*4),q=[[x,y]];for(let k=0;k<4;k++){const l=3+R()*12;x+=Math.cos(a*Math.PI/4)*l;y+=Math.sin(a*Math.PI/4)*l;q.push([x,y]);a+=R()<.5?1:-1}for(let k=0;k<n;k++)line(q.map(([u,v])=>[u+k*.7,v+k*.7]),.32,80+R()*60);p.fillStyle='rgb(220,0,0)';for(const e of[q[0],q[4]]){p.beginPath();p.arc(X(e[0]),Y(e[1]),.55,0,7);p.fill()}}
  p.fillStyle='rgb(200,0,0)';for(let i=0;i<900;i++){p.beginPath();p.arc(X(-133+R()*239),Y(102+R()*300),.32,0,7);p.fill()}
  const say=(t,x,y,s,f,al,r)=>{p.save();p.translate(X(x),Y(y));p.rotate((r||0)*Math.PI/180);p.fillStyle='rgb(0,235,0)';p.textAlign=al||'center';p.textBaseline='middle';p.font=`600 ${s}px ${f||mono}`;p.fillText(t,0,0);p.restore()};
  p.strokeStyle='rgb(0,150,0)';p.lineWidth=.35;const fr=(x,y,w,h)=>p.strokeRect(X(x-w/2),Y(y+h/2),w,h);fr(-28,296,62,78);[220,160].forEach((y,i)=>{fr(i?2:-22,y,86,24)});fr(-46,199.5,94,10);fr(-46,118,94,10);
  say('BOBBY YANG',21,250,4,ub);say('BY-X ATX',21,244.5,2.8,mono);say('DESIGNED IN DURBAN',21,240.5,1.9,mono);['A1','A2','B1','B2'].forEach((t,i)=>say('DIMM_'+t,50.4+i*9.6,234,2.1));
  say('PCIEX16_1',20,191.5,2.4);say('PCIEX16_2',20,110.5,2.4);say('M2_1',-70,220,2.4,mono,'center',-90);say('M2_2',-46,160,2.4,mono,'center',-90);say('CPU',-28,340,2.8);say('ATX_PWR',94,268,2.4,mono,'center',-90);say('BIOS',96,206,1.8);say('CPU_PWR',-105,388,2.2);say('SATA',92,154,2.2,mono,'center',-90);say('AUDIO',-120,186,2.2);say('POWER',89,382,1.8);say('RESET',89,370,1.8)}
const tPcb=tex2(pcc);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);const tMon=tex2(monI);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);

/* ---------- state ---------- */
const D2=Math.PI/180,TALL=innerWidth<innerHeight&&SMALL;
const VIEWS={front:{yaw:36,pitch:13,dist:1.09,e:0},side:{yaw:0,pitch:3,dist:1.02,e:0},back:{yaw:-124,pitch:13,dist:1.14,e:0},top:{yaw:24,pitch:58,dist:1.16,e:0},board:{yaw:-24,pitch:9,dist:.70,e:1,b:1},apart:TALL?{yaw:40,pitch:13,dist:1.5,e:1}:{yaw:38,pitch:11,dist:1.76,e:1}};
const S={yaw:120,pitch:20,dist:1.7,e:0,b:0},G={yaw:0,pitch:0,dist:1.2,e:0,b:0};let view='front',mode=0,sound=true,inView=false,touched=false,idle=0;
let sel=-1,selA=0,selT=9,selOn=false,hit=[0,0,0],hov=-1,sh=0,power=1,powA=1,spin=1,ang=0,gAng=0,focus=false,scrDirty=true;const tg=[0,235,0],tgF=[0,0,0];let fA=0;
const lit=new Float32Array(NP),ghost=new Float32Array(NP),boost={},bang={};
const se=t=>{t=Math.min(1,Math.max(0,t));return t*t*t*(t*(t*6-15)+10)};
const ON=new Set(['mb','cpu','vrm','chip','ssdhs','ssd1','ssd2',...P.filter(k=>/^ram/.test(k))]);
const fanAx=k=>/^top/.test(k)?1:/^bot/.test(k)?0:2;/* 0 blows up, 1 faces down, 2 faces the glass */

/* ---------- maths ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(f,as,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const look=(e,t)=>{const f=nrm(sub(t,e)),up=Math.abs(f[2])>.9995?[Math.sin(S.yaw*D2)*-1,Math.cos(S.yaw*D2),0]:[0,0,1],r=nrm(crs(f,up)),u=crs(r,f);return{m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dt(r,e),-dt(u,e),dt(f,e),1]),r,u,f}};
const inv=m=>{const o=new Float32Array(16),a=m;const b=[];b[0]=a[0]*a[5]-a[1]*a[4];b[1]=a[0]*a[6]-a[2]*a[4];b[2]=a[0]*a[7]-a[3]*a[4];b[3]=a[1]*a[6]-a[2]*a[5];b[4]=a[1]*a[7]-a[3]*a[5];b[5]=a[2]*a[7]-a[3]*a[6];b[6]=a[8]*a[13]-a[9]*a[12];b[7]=a[8]*a[14]-a[10]*a[12];b[8]=a[8]*a[15]-a[11]*a[12];b[9]=a[9]*a[14]-a[10]*a[13];b[10]=a[9]*a[15]-a[11]*a[13];b[11]=a[10]*a[15]-a[11]*a[14];
  const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o};

const PT=new Float32Array(NP*20),OF=P.map(()=>[0,0,0]),SC=.9126e-3,LIFT=212,YS=.8,uF=new Float32Array(36);
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],I3=[1,0,0,0,1,0,0,0,1];
const m3=(a,b)=>{const o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)o.push(a[r*3]*b[c]+a[r*3+1]*b[3+c]+a[r*3+2]*b[6+c]);return o};
const rz=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,-s,0,s,c,0,0,0,1]},rot=(ax,a)=>{const[x,y,z]=ax,c=Math.cos(a),s=Math.sin(a),k=1-c;return[c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]};
const about=(R,c)=>[0,1,2].map(r=>c[r]-(R[r*3]*c[0]+R[r*3+1]*c[1]+R[r*3+2]*c[2]));
const away=J.parts.map(q=>{const e=q.ex[0]||[0,0,0];return Math.abs(e[0])>100?[Math.sign(e[0]),0]:Math.abs(e[1])>=60?[0,Math.sign(e[1])]:/^(psu|glass|gS|gF|gC|gP|gB|gI|shelf|riser|cabB|hub|sata)/.test(q.n)?[0,-1]:[0,1]});
const lift=()=>LIFT*se(S.e/.32);
function pose(){const L=lift(),b=se(S.b);P.forEach((k,i)=>{const q=J.parts[i],o=OF[i];o[0]=o[2]=0;o[1]=L;let sep=0;for(const e of q.ex){const a=se((S.e-e[3])/(e[4]-e[3]));o[0]+=e[0]*a;o[1]+=e[1]*YS*a;o[2]+=e[2]*a;sep=Math.max(sep,se((S.e-e[3])/(e[4]-e[3])*1.6))}
  if(b>0&&!ON.has(k)){o[0]+=away[i][0]*1500*b;o[1]+=away[i][1]*1500*b}
  let R=q.base?q.base[0]:I3,t=q.base?add(q.base[1],o):o;
  if(/^R_/.test(k))R=m3(R,rz(-(bang[k.slice(2)]||0)-ang));else if(/^gF\d/.test(k)){R=rz(-gAng);t=add(o,about(R,[J.gfan[+k[2]],J.gfan[3],0]))}else if(k==='psuF'){R=rz(ang*.6);t=add(o,about(R,[...J.psuf,0]))}else if(k==='rotor'){R=rz(ang*1.3);t=add(o,about(R,[...J.cpu,0]))}
  const n=i*20;for(let r=0;r<3;r++){PT[n+r*4]=R[r*3];PT[n+r*4+1]=R[r*3+1];PT[n+r*4+2]=R[r*3+2];PT[n+r*4+3]=t[r]}
  PT[n+12]=lit[i];PT[n+13]=sep;PT[n+14]=0;PT[n+15]=hov>=0&&grp(hov)===grp(i)?1:0;PT[n+16]=ghost[i];PT[n+17]=sel>=0&&grp(sel)===grp(i)?selA:0;PT[n+18]=CASE.has(k)?1:k==='mb'?2:k==='gBoard'?3:/^[FR]_/.test(k)?4:0});
  FANS.forEach((k,i)=>{const n=ID['F_'+k]*20,a=fanAx(k);uF[i*4]=PT[n+3]+PT[n+2]*13;uF[i*4+1]=PT[n+7]+PT[n+6]*13;uF[i*4+2]=PT[n+11]+PT[n+10]*13;uF[i*4+3]=a})}
const FOV=34*D2;let cam=null,OM=null;const SPR=e=>se(e/.55),DS=VIEWS.front.dist,DA=VIEWS.apart.dist,lerpD=e=>DS+(DA-DS)*SPR(e);
/* local millimetres to office metres: x runs to the front glass, z out of the side glass */
const W0=q=>[-q[2]*SC,-q[0]*SC,DZ_+q[1]*SC],DZ_=-.26;
function camera(){const as=cv.width/cv.height,fit=Math.max(1,(S.e>.3?1.12:1.26)/as),fb=se(S.b),a=SPR(S.e),dd=S.dist*fit;
  const base=[20*a*(1-fb)-8*fb,(235+255*a)*(1-fb)+(LIFT+252)*fb,30*fb],t=[0,1,2].map(k=>base[k]+(tgF[k]-base[k])*se(fA));for(let k=0;k<3;k++)tg[k]=t[k];
  const tw=W0(t),lim=Math.asin(Math.max(-.95,Math.min(.6,(DZ_+.05-tw[2])/dd)))/D2,cp=Math.max(S.pitch,lim),tilt=(cp-S.pitch)*D2,y=S.yaw*D2,q=cp*D2;
  const u=[-Math.cos(y)*Math.cos(q),-Math.sin(y)*Math.cos(q),Math.sin(q)],e=tw.map((v,k)=>v+u[k]*dd),v=look(e,tw),M=persp(FOV,as,.03,24);M[9]=-sh;const vp=mul(M,v.m);
  cam={e,...v,as,vp,ivp:inv(vp),eye:[Math.max(-2.2,Math.min(2.2,e[0])),Math.max(-3,Math.min(1.24,e[1])),Math.max(-.2,Math.min(1.45,e[2]))],dd};
  const R=rot(v.r,tilt),X=[[0,-SC,0],[0,0,SC],[-SC,0,0]].map(c=>[0,1,2].map(r=>R[r*3]*c[0]+R[r*3+1]*c[1]+R[r*3+2]*c[2])),o0=[0,0,DZ_+(RM?0:Math.sin(T*1.1)*.005*se(S.e/.2))],dv=sub(o0,tw),o=[0,1,2].map(r=>tw[r]+R[r*3]*dv[0]+R[r*3+1]*dv[1]+R[r*3+2]*dv[2]);
  OM=new Float32Array([...X[0],0,...X[1],0,...X[2],0,...o,1])}
const toObj=(v,pt)=>{const d=pt?[v[0]-OM[12],v[1]-OM[13],v[2]-OM[14]]:v;return[0,1,2].map(c=>(d[0]*OM[c*4]+d[1]*OM[c*4+1]+d[2]*OM[c*4+2])/(SC*SC))};
const toW=q=>[0,1,2].map(k=>OM[k]*q[0]+OM[4+k]*q[1]+OM[8+k]*q[2]+OM[12+k]);
const toScr=q=>{const w=toW(q),m=cam.vp,W_=m[3]*w[0]+m[7]*w[1]+m[11]*w[2]+m[15],r=cv.getBoundingClientRect();return[r.left+((m[0]*w[0]+m[4]*w[1]+m[8]*w[2]+m[12])/W_*.5+.5)*r.width,r.top+(.5-(m[1]*w[0]+m[5]*w[1]+m[9]*w[2]+m[13])/W_*.5)*r.height,W_]};
function ray(cx,cy){const r=cv.getBoundingClientRect(),x=((cx-r.left)/r.width*2-1)*Math.tan(FOV/2)*cam.as,y=(1-(cy-r.top)/r.height*2-sh)*Math.tan(FOV/2);return nrm([0,1,2].map(i=>cam.f[i]+cam.r[i]*x+cam.u[i]*y))}
const box=(o,d,a,m)=>{let n=0,f=1e9;for(let k=0;k<3;k++){const i=(a[k]-m-o[k])/d[k],j=(a[k+3]+m-o[k])/d[k];n=Math.max(n,Math.min(i,j));f=Math.min(f,Math.max(i,j))}return n<f?n:1e9};
const inP=(i,v,pt)=>{const o=i*20,d=pt?[v[0]-PT[o+3],v[1]-PT[o+7],v[2]-PT[o+11]]:v;return[PT[o]*d[0]+PT[o+4]*d[1]+PT[o+8]*d[2],PT[o+1]*d[0]+PT[o+5]*d[1]+PT[o+9]*d[2],PT[o+2]*d[0]+PT[o+6]*d[1]+PT[o+10]*d[2]]};
const mid=i=>{const b=BB[i],c=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],o=i*20;return[0,1,2].map(r=>PT[o+r*4]*c[0]+PT[o+r*4+1]*c[1]+PT[o+r*4+2]*c[2]+PT[o+r*4+3])};
const rad=BB.map(b=>Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2);
const GLS=new Set([ID.glassS,ID.glassF]);
/* what is under the finger; glass only counts when nothing behind it was hit or it has moved away */
function pick(cx,cy,slop){if(!cam)return null;const O=toObj(cam.e,1),D=toObj(ray(cx,cy)),B={t:1e9,part:-1};let near=false;
  for(let i=0;i<NP;i++){if(ghost[i]>.5||(GLS.has(i)&&S.e<.3))continue;const o=inP(i,O,1),dr=inP(i,D),bb=BB[i];if(box(o,dr,bb,14)>1e8)continue;near=true;if(box(o,dr,bb,0)>=B.t)continue;
    for(let q=GEO[i][0];q<GEO[i][1];q+=3){const a=IX[q]*3,b=IX[q+1]*3,c=IX[q+2]*3,ax=PX[a],ay=PX[a+1],az=PX[a+2],e1x=PX[b]-ax,e1y=PX[b+1]-ay,e1z=PX[b+2]-az,e2x=PX[c]-ax,e2y=PX[c+1]-ay,e2z=PX[c+2]-az;
      const hx=dr[1]*e2z-dr[2]*e2y,hy=dr[2]*e2x-dr[0]*e2z,hz=dr[0]*e2y-dr[1]*e2x,A=e1x*hx+e1y*hy+e1z*hz;if(A>-1e-9&&A<1e-9)continue;const f=1/A,sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az,u=f*(sx*hx+sy*hy+sz*hz);if(u<0||u>1)continue;
      const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=f*(dr[0]*qx+dr[1]*qy+dr[2]*qz);if(v<0||u+v>1)continue;const t=f*(e2x*qx+e2y*qy+e2z*qz);if(t>0&&t<B.t){B.t=t;B.part=i}}}
  /* fan gaps count as the fan, and the small power button forgives a near miss */
  if(B.part<0||!/^[FR]_|^gF/.test(P[B.part]))for(let i=0;i<NP;i++)if(/^F_|^gF/.test(P[i])&&ghost[i]<.5){const o=inP(i,O,1),dr=inP(i,D),z=P[i][0]==='F'?8:BB[i][5]-4,t=(z-o[2])/dr[2],c=P[i][0]==='F'?[0,0]:[J.gfan[+P[i][2]],J.gfan[3]];if(t>0&&t<B.t+(P[i][0]==='F'?26:0)&&Math.hypot(o[0]+dr[0]*t-c[0],o[1]+dr[1]*t-c[1])<(P[i][0]==='F'?57:50)){B.t=t;B.part=i}}
  B.near=near;if(slop){const c=mid(ID.button),s=toScr(c),v=sub(cam.e,toW(c));if(v[1]*-1>0.02&&Math.hypot(s[0]-cx,s[1]-cy)<slop&&(B.part<0||CASE.has(P[B.part]))){B.part=ID.button;B.t=dt(sub(c,O),D)/dt(D,D);B.near=true}}
  if(B.part>=0)B.q=[O[0]+D[0]*B.t,O[1]+D[1]*B.t,O[2]+D[2]*B.t];B.k=P[B.part];return B}

/* ---------- sound ---------- */
let AC=null,NB=null;const ac=()=>{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();if(!NB){NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const c=NB.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}return AC};
function burst(f,q,len,vol,at){const a=ac(),t=a.currentTime+(at||0),s=a.createBufferSource(),b=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;b.type='bandpass';b.frequency.value=f*(.95+Math.random()*.1);b.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(g).connect(a.destination);s.start(t,Math.random()*.1,len)}
function sweep(f0,f1,len,vol){const a=ac(),t=a.currentTime,s=a.createBufferSource(),b=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;b.type='bandpass';b.Q.value=1.1;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+len*.55);b.frequency.exponentialRampToValueAtTime(f0,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+len*.4);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(g).connect(a.destination);s.start(t,0,len)}
function tone(f,len,vol,to,at,type){const a=ac(),t=a.currentTime+(at||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)}
const snd=f=>{if(sound)try{f()}catch(e){}},click=()=>{if(navigator.vibrate)try{navigator.vibrate(8)}catch(e){}snd(()=>{burst(2200,1.6,.022,.4);tone(170,.045,.18,85)})};
const land=()=>snd(()=>{burst(260,.8,.09,.5);tone(88,.16,.28,48);burst(1500,2,.02,.2,.03)});

/* ---------- controls ---------- */
const sE=$q('#pce'),bE=$q('#pcplay'),bR=$q('#pcrgb'),bS=$q('#pcsound'),bP=$q('#pcpower'),hint=root.querySelector('.labhint'),chips=[...document.querySelectorAll('[data-pview]')],card=root.querySelector('.labinfo'),cN=card.querySelector('b'),cT=card.querySelector('p');
const touch=()=>{if(!touched){touched=true;hint.classList.add('gone')}idle=0};
const mark=()=>chips.forEach(c=>{const on=c.dataset.pview===view;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)});
let eAnim=false;
function sync(){sE.value=Math.round(G.e*100);sE.style.setProperty('--p',G.e*100+'%');bE.textContent=G.e>.5?'Put it together':'Take it apart';sE.setAttribute('aria-valuetext',G.e<.02?'Assembled on the desk':G.e>.98?'Fully apart':Math.round(G.e*100)+'% apart')}
const near_=(y)=>{while(y-S.yaw>180)y-=360;while(y-S.yaw<-180)y+=360;return y};
const whoosh=()=>snd(()=>sweep(240,1100,1.5,.10));
function go(v){const t=VIEWS[v];if(!t)return;if(t.e!==G.e){eAnim=true;whoosh()}Object.assign(G,t,{yaw:near_(t.yaw),b:t.b||0});focus=false;view=v;mark();sync()}
function setE(e){const a=G.e;G.e=Math.min(1,Math.max(0,e));eAnim=false;focus=false;if(G.b&&G.e<.97){G.b=0;G.dist=lerpD(G.e)}else if(!G.b)G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*lerpD(G.e)/lerpD(a)));if(a<.02&&G.e>=.02)whoosh();if(G.e<.05&&G.pitch<2)G.pitch=2;view='';mark();sync()}
function apart(){touch();go(G.e>.5?'front':'apart')}
chips.forEach(c=>c.onclick=()=>{touch();clear();go(c.dataset.pview)});sE.oninput=()=>{touch();setE(sE.value/100)};bE.onclick=()=>{clear();apart()};
const MODES=['Neon','Wave','Ember','Mint'];function setMode(m){mode=m%4;bR.querySelector('span').textContent=MODES[mode];scrDirty=true}bR.onclick=()=>{touch();if(!power)setPower(1);setMode(mode+1);snd(()=>tone(520+mode*90,.2,.05))};
bS.onclick=()=>{sound=!sound;bS.setAttribute('aria-pressed',sound);bS.querySelector('span').textContent=sound?'Sound on':'Sound off';if(sound)click()};
function setPower(p_){power=p_?1:0;bP.setAttribute('aria-pressed',!!power);bP.querySelector('span').textContent=power?'Power on':'Power off';click();lit[ID.button]=1;scrDirty=true;snd(()=>power?[523,784,1047].forEach((f,i)=>tone(f,.35,.05,0,.05+i*.09,'triangle')):tone(420,.4,.06,140,.03,'triangle'))}bP.onclick=()=>{touch();setPower(!power)};
function select(i,q,quiet){const k=P[i];if(!k)return;const n=INFO[KIND(k)];sel=i;selOn=true;selT=0;selA=Math.max(selA,.35);hit=q||mid(i);cN.textContent=n[0];cT.textContent=n[1];card.classList.add('show');if(KIND(k)==='fan'){boost[k.slice(2)]=1;if(!quiet)snd(()=>sweep(300,900,.9,.07))}else if(!quiet)snd(()=>{tone(420+37*(i%12),.22,.05);tone(840+60*(i%12),.12,.025)});lit[i]=1}
function clear(){selOn=false;focus=false;if(!G.b&&G.e>.95)G.dist=Math.max(G.dist,DA*.8);card.classList.remove('show')}
function aim(i){focus=true;const c=mid(i);const k=P[i];for(let a=0;a<3;a++)tgF[a]=c[a];G.dist=Math.min(DA,Math.max(.26,rad[i]*SC*(TALL?3.6:4.4)));G.yaw=near_(BEHIND.has(k)?(k==='gBack'?148:150):k==='rear'?-128:/^gF|^gS|^gC|^gP|^gB/.test(k)?28:34);G.pitch=k==='topmesh'||k==='rad'?30:k==='base'?28:/^F_bot/.test(k)?34:14}
let tourQ=-1;function tour(d_){touch();let i=TOUR.indexOf(P[sel]);if(i<0)i=d_>0?-1:0;i=(i+d_+TOUR.length)%TOUR.length;const id=ID[TOUR[i]];if(G.e<.95||G.b)go('apart');select(id,null);view='';mark();if(S.e>.97&&S.b<.03){aim(id);hit=mid(id);tourQ=-1}else tourQ=id}
card.querySelector('.next').onclick=()=>tour(1);card.querySelector('.prev').onclick=()=>tour(-1);card.querySelector('.shut').onclick=clear;
const pts=new Map();let pinch=0,vx=0,mouse=null;const ZMIN=.24,ZMAX=2.7;
cv.addEventListener('touchstart',e=>{const t=e.changedTouches[0],h=pick(t.clientX,t.clientY,20);if(e.touches.length>1||(h&&h.near))e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{if(e.button>0)return;touch();root.classList.add('ptr');cv.setPointerCapture(e.pointerId);cv.focus({preventScroll:true});const h=pick(e.clientX,e.clientY,e.pointerType==='touch'?24:12)||{};pts.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,drag:false,h});vx=0;const act=[...pts.values()];if(act.length===2){act.forEach(q=>q.drag=true);pinch=Math.hypot(act[0].x-act[1].x,act[0].y-act[1].y)}});
cv.addEventListener('pointermove',e=>{const p_=pts.get(e.pointerId);if(!p_){if(e.pointerType==='mouse')mouse=[e.clientX,e.clientY];return}const dx=e.clientX-p_.x,dy=e.clientY-p_.y;p_.x=e.clientX;p_.y=e.clientY;
  if(!p_.drag&&Math.hypot(p_.x-p_.sx,p_.y-p_.sy)>8){p_.drag=true;cv.style.cursor='grabbing'}if(!p_.drag)return;idle=0;mouse=null;
  const act=[...pts.values()];if(act.length===2){const q=Math.hypot(act[0].x-act[1].x,act[0].y-act[1].y);if(pinch>0)G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*pinch/q));pinch=q;return}
  view='';mark();const k=.29*(innerWidth<700?1.3:1);G.yaw-=dx*k;S.yaw-=dx*k*.55;vx=-dx*k;const np=Math.min(84,Math.max(S.e>.25?-84:2,G.pitch+dy*k));S.pitch+=(np-G.pitch)*.5;G.pitch=np});
const end=e=>{const p_=pts.get(e.pointerId);if(!p_)return;pts.delete(e.pointerId);pinch=0;cv.style.cursor='grab';const h=p_.h;if(!p_.drag&&e.type==='pointerup'){if(h.k==='button'){setPower(!power);select(h.part,h.q,true)}else if(h.part>=0)select(h.part,h.q);else clear();return}if(p_.drag&&!RM)G.yaw+=Math.max(-34,Math.min(34,vx*6))};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);cv.addEventListener('pointerleave',()=>{mouse=null;hov=-1});
cv.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*Math.exp(e.deltaY*.004)))}},{passive:false});
const zb=(id,f)=>{$q(id).onclick=()=>{touch();G.dist=Math.min(ZMAX,Math.max(ZMIN,G.dist*f))}};zb('#pcin',.8);zb('#pcout',1.25);
cv.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase(),f={arrowleft:()=>G.yaw-=15,arrowright:()=>G.yaw+=15,arrowup:()=>G.pitch=Math.min(84,G.pitch+10),arrowdown:()=>G.pitch=Math.max(S.e>.25?-84:2,G.pitch-10),'+':()=>G.dist=Math.max(ZMIN,G.dist*.85),'=':()=>G.dist=Math.max(ZMIN,G.dist*.85),'-':()=>G.dist=Math.min(ZMAX,G.dist*1.18),enter:apart,' ':apart,n:()=>tour(1),b:()=>tour(-1),p:()=>setPower(!power),l:()=>bR.click(),escape:clear}[k];if(!f)return;e.preventDefault();root.classList.remove('ptr');touch();f()});

/* ---------- the screens: pump, status panel and the monitor on the desk ---------- */
const [sc,s]=mk(1024,1024),tScr=gl.createTexture();const hist=[];let gT=62,cT_=48,fps=144;
function drawScreen(){const c1=['#35e4ff','#ff5fe0','#ffb35a','#5fffd8'][mode],c2=['#a58bff','#7dffb0','#ff6a4c','#48c8ff'][mode];s.globalAlpha=1;s.fillStyle='#03060d';s.fillRect(0,0,1024,1024);if(powA<.4)return;s.textBaseline='middle';
  const tx=(t,x,y,f,c,al)=>{s.font=f;s.fillStyle=c;s.textAlign=al||'left';s.fillText(t,x,y)};
  /* monitor */const G_=s.createLinearGradient(0,0,1024,576);G_.addColorStop(0,'#071024');G_.addColorStop(.55,'#0c0826');G_.addColorStop(1,'#1c0730');s.fillStyle=G_;s.fillRect(0,0,1024,576);
  tx('System',54,64,`600 40px ${ub}`,'#ece8ff');tx(MODES[mode]+' lights',970,64,`500 24px ${mono}`,c1,'right');[['GPU',gT,c1],['CPU',cT_,c2]].forEach(([n,v,c],i)=>{const x=190+i*270,y=270;s.lineWidth=20;s.lineCap='round';s.strokeStyle='rgba(255,255,255,.10)';s.beginPath();s.arc(x,y,96,2.36,7.07);s.stroke();s.strokeStyle=c;s.beginPath();s.arc(x,y,96,2.36,2.36+4.71*v/100);s.stroke();tx(Math.round(v)+'°',x+6,y,`600 58px ${ub}`,'#fff','center');tx(n,x,y+92,`700 28px ${mr}`,'rgba(255,255,255,.7)','center')});
  tx('Frames per second',620,170,`700 26px ${mr}`,'rgba(255,255,255,.7)');tx(String(Math.round(fps)),620,240,`600 84px ${ub}`,'#fff');s.beginPath();hist.forEach((v,i)=>s[i?'lineTo':'moveTo'](620+i*350/59,400-(v-110)*1.6));s.strokeStyle=c1;s.lineWidth=5;s.stroke();
  tx('Fans',54,480,`700 26px ${mr}`,'rgba(255,255,255,.7)');FANS.forEach((k,i)=>{const v=.45*spin+.5*(boost[k]||0);s.fillStyle='rgba(255,255,255,.10)';s.fillRect(150+i*92,462,76,36);s.fillStyle=c2;s.fillRect(150+i*92,462,76*Math.min(1,v),36)});
  /* pump */const cx=224,cy=800;s.lineCap='round';s.lineWidth=14;s.strokeStyle='rgba(255,255,255,.10)';s.beginPath();s.arc(cx,cy,164,0,7);s.stroke();s.strokeStyle=c1;s.shadowColor=c1;s.shadowBlur=16;s.beginPath();const a0=T*(RM?0:.9);s.arc(cx,cy,164,a0,a0+4.2);s.stroke();s.shadowBlur=0;tx(Math.round(cT_)+'°',cx+8,cy-8,`600 108px ${ub}`,'#fff','center');tx('LIQUID',cx,cy+78,`500 26px ${mono}`,c1,'center');
  /* status panel */const X0=464,Y0=578,W_=560,H_=242;s.fillStyle='#060b16';s.fillRect(X0,Y0,W_,H_);[['GPU',gT/100,Math.round(gT)+'°C'],['CPU',cT_/100,Math.round(cT_)+'°C'],['FPS',fps/165,String(Math.round(fps))]].forEach(([n,v,t],i)=>{const y=Y0+48+i*72;tx(n,X0+34,y,`700 34px ${mr}`,'#fff');s.fillStyle='rgba(255,255,255,.12)';s.fillRect(X0+140,y-9,250,18);s.fillStyle=i===2?c1:c2;s.fillRect(X0+140,y-9,250*Math.min(1,v),18);tx(t,X0+W_-28,y,`700 34px ${mr}`,'#fff','right')})}
let scT=0,stT=0;function upScreen(){drawScreen();tex2(sc,tScr)}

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
function draw(){if(root.clientWidth<40)return;targets();pose();camera();
  gl.bindFramebuffer(gl.FRAMEBUFFER,RT.ms);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const dimOn=S.e>.2?1:.0;
  const main=()=>{const u=use(PM);common(u);gl.bindVertexArray(vao);gl.uniformMatrix4fv(u.uVP,false,cam.vp);gl.uniformMatrix4fv(u.uM,false,OM);U1(u.uScl,J.scl);gl.uniform3fv(u.uCam,cam.e);gl.uniform3fv(u.uHit,hit);U1(u.uSelT,selT);U1(u.uE,S.e);U1(u.uDim,dimOn*selA);U1(u.uB,S.b);gl.uniform4fv(u.uFan,uF);bind(u.uDec,1,tDec);bind(u.uPcb,2,tPcb);bind(u.uScreen,3,tScr);return u};
  const part=(u,i)=>{if(ghost[i]>.97)return;gl.uniform4fv(u.uPart,PT.subarray(i*20,i*20+20));gl.drawElements(gl.TRIANGLES,GEO[i][1]-GEO[i][0],gl.UNSIGNED_INT,GEO[i][0]*4)};
  let u=main();U1(u.uGlass,0);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);for(let i=0;i<NP;i++)if(!GLS.has(i))part(u,i);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.bindVertexArray(empty);u=use(PB);common(u);gl.uniformMatrix4fv(u.uIVP,false,cam.ivp);gl.uniform3fv(u.uCam,cam.e);gl.uniform3fv(u.uEye,cam.eye);U1(u.uDim,dimOn*selA);U1(u.uAs,cam.as);U1(u.uH,(lift()-215*YS*se((S.e-.1)/.36))*SC*(1-S.b)+.6*S.b);U1(u.uRgb,1);bind(u.uScreen,3,tScr);bind(u.uMon,5,tMon);gl.drawArrays(gl.TRIANGLES,0,3);
  u=main();gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);[...GLS].map(i=>[i,Math.hypot(...sub(cam.e,toW(mid(i))))]).sort((a,b)=>b[1]-a[1]).forEach(([i])=>{U1(u.uGlass,i===ID.glassS?1:2);part(u,i)});gl.disable(gl.BLEND);gl.bindVertexArray(empty);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.disable(gl.DEPTH_TEST);u=use(PD);let src=RT.main;RT.b.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,src.t);gl.uniform2f(u.uPx,1/src.w,1/src.h);U1(u.uFirst,i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);src=b});
  u=use(PU);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=RT.b.length-1;i>0;i--){const b=RT.b[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(u.uX,0,RT.b[i].t);gl.uniform2f(u.uPx,.5/RT.b[i].w,.5/RT.b[i].h);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);u=use(PC);bind(u.uX,0,RT.main.t);bind(u.uB,1,RT.b[0].t);U1(u.uAmt,.30);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindVertexArray(null)}
/* parts that stand between you and the one you are looking at fade away */
function fades(e){if(!cam)return;const on=focus&&selOn&&sel>=0&&fA>.3;let c=null,dc_=0,rs=0,ax=null;if(on){c=toW(mid(sel));const v=sub(c,cam.e);dc_=Math.hypot(...v);ax=v.map(x=>x/dc_);rs=rad[sel]*SC}
  for(let i=0;i<NP;i++){let g=0;if(on&&grp(i)!==grp(sel)){const w=sub(toW(mid(i)),cam.e),z=dt(w,ax),r=rad[i]*SC,p_=Math.sqrt(Math.max(0,dt(w,w)-z*z));if(z<dc_+.01&&p_<r*.8+rs*.8)g=1;if(z<r*1.1&&p_<r*1.2)g=1}ghost[i]+=(g-ghost[i])*e(7)}}
let slow=0,frames=0;
function step(dt_){T+=dt_;const e=r=>RM?1:1-Math.exp(-dt_*r);if(!touched&&!RM&&inView){idle+=dt_;if(idle>2)G.yaw=VIEWS.front.yaw+Math.sin((idle-2)*.35)*24}
  S.yaw+=(G.yaw-S.yaw)*e(touched?5:2.4);for(const k of['pitch','dist'])S[k]+=(G[k]-S[k])*e(4.5);S.b+=(G.b-S.b)*e(3.5);const was=S.e,de=G.e-S.e;if(RM)S.e=G.e;else if(eAnim)S.e+=Math.sign(de)*Math.min(Math.abs(de),dt_*.42);else S.e+=de*e(9);if(Math.abs(de)<.001){S.e=G.e;eAnim=false}if(was>.012&&S.e<=.012)land();
  if(S.e<.25&&G.pitch<2)G.pitch=2;if(tourQ>=0&&S.e>.97&&S.b<.05){aim(tourQ);hit=mid(tourQ);selT=0;tourQ=-1}
  fA+=((focus?1:0)-fA)*e(4.5);if(!focus&&fA<.005)fA=0;if(focus&&sel>=0){const c=mid(sel);for(let a=0;a<3;a++)tgF[a]+=(c[a]-tgF[a])*e(5)}fades(e);
  powA+=(power-powA)*e(power?4:6);spin+=(power-spin)*e(power?1.1:.7);if(!RM){ang=(ang+dt_*spin*13.5)%(2*Math.PI*30);gAng=(gAng+dt_*spin*12)%(2*Math.PI*30);for(const k of FANS){const b=boost[k]||0;if(b>.002){bang[k]=(bang[k]||0)+dt_*b*9*spin;const keep=selOn&&grp(sel)==='fan'+k;boost[k]+=((keep?1:0)-b)*e(keep?4:1)}}}
  for(let i=0;i<NP;i++)lit[i]*=Math.exp(-dt_*4);
  sh+=((TALL&&selOn?.20:TALL?.02:0)-sh)*e(4);selT+=dt_;selA+=((selOn?1:0)-selA)*e(selOn?9:4);if(!selOn&&selA<.01)sel=-1;
  if(mouse&&!pts.size){const h=pick(...mouse,10);mouse=null;hov=h&&S.e<=1?h.part:-1;cv.style.cursor=hov>=0?'pointer':'grab'}
  stT+=dt_;if(stT>.5){stT=0;const cool=Object.values(boost).reduce((a,b)=>a+b,0);gT+=(62-cool*3+Math.random()*2.4-1.2-gT)*.4;cT_+=(48-cool*2+Math.random()*2.4-1.2-cT_)*.4;fps+=(144+Math.random()*10-5-fps)*.5;hist.push(fps);if(hist.length>60)hist.shift()}
  scT+=dt_;if(scT>(SMALL?.12:.06)){scT=0;upScreen()}}
for(let i=0;i<60;i++)hist.push(144+Math.sin(i*.7)*4+Math.random()*3);
function loop(now){if(!inView||document.hidden){window.__lab3d=false;return}window.__lab3d=true;requestAnimationFrame(loop);const dt_=Math.min(.05,(now-last)/1000||.016);last=now;step(dt_);draw();
  if(frames++>20){slow=slow*.95+(now-(loop.p||now))*.05;if(frames>90&&slow>30&&q>1){q=Math.max(1,q-.3);frames=0;RT&&(W=0)}}loop.p=now}
setMode(0);go('front');eAnim=false;if(RM)Object.assign(S,{...G});upScreen();
const run_=()=>{last=performance.now();loop.p=0;requestAnimationFrame(loop)};
new IntersectionObserver(e=>{const v=e[e.length-1].isIntersecting;if(v&&!inView){inView=true;run_()}else if(!v)inView=false},{threshold:.08}).observe(root);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&inView)run_()});addEventListener('resize',()=>{W=0});
pose();step(.001);draw();root.classList.add('ready');
window.__pc={S,G,P,ID,J,go,setE,step,draw,pick,select,clear,tour,setMode,setPower,apart,toScr,mid,OF,TOUR,lit,ghost,boost,INFO,KIND,BB,PT,get sel(){return P[sel]},get power(){return power},get mode(){return mode},get spin(){return spin},get ang(){return ang},get focus(){return focus},get cam(){return cam},jump(){Object.assign(S,G);if(tourQ<0)fA=focus?1:0},pause(){inView=false},touch,VIEWS};
}
})();
