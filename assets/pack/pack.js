/* Forest Fairies packaging viewer: hand-written WebGL2, no libraries. One 3D shape at a time, several printed designs per shape. */
(()=>{const root=document.getElementById('packstage');if(!root)return;const $=s=>document.querySelector(s),cv=root.querySelector('canvas'),load=root.querySelector('.labload'),hint=root.querySelector('.labhint');
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,BASE='assets/pack/';
/* c = cylinder [radius,height] with a metal lid, b = box [width,height,depth]; sizes follow the print files */
const SH={
 can:{c:[.465,1],m:[.97,.87,.68],fy:-.1,z:.5,d:[['choc1','Classic Milk Chocolate','Luxury hot chocolate with marshmallows'],['choc2','Salted Caramel','Luxury hot chocolate with fudge crumble'],['choc3','White Chocolate','Luxury hot chocolate with peppermint crumble']]},
 tall:{c:[.297,1],m:[.86,.87,.9],fy:-.18,z:.5,d:[['waffle1','Gourmet Stroopwafels','Tall can, 350g'],['waffle2','Gourmet Waffle Cones','Tall can, 350g'],['waffle3','Gourmet Waffle Rolls','Tall can, 350g'],['dates1','White Chocolate Dates','With dates and almonds, 350g'],['dates2','Milk Chocolate Dates','With dates and almonds, 350g'],['dates3','Caramel & Yoghurt','Chocolate coated dates, no sugar, 350g']]},
 slim:{c:[.1565,1.02],m:[.86,.87,.9],fy:-.2,z:.42,d:[['drops1','Lemon & Lime','Gourmet fruit drops, 350g'],['drops2','Apricot & Peach','Gourmet fruit drops, 350g'],['drops3','Mango & Passionfruit','Gourmet fruit drops, 350g'],['drops4','Jumbleberry & Cherry','Gourmet fruit drops, 350g'],['drops5','Butterscotch & Banana','Gourmet fruit drops, 350g']]},
 gift:{b:[1.2,.94,.26],fy:-.2,z:.5,d:[['gift1','Peonies','Chocolate gift box, 200g'],['gift2','Dark Florals','Chocolate gift box, 200g'],['gift3','Super Dad',"Father's Day gift box, 200g"]]},
 kit:{b:[1.27,.96,.31],fy:.12,z:.5,d:[['kit1','Hot Cross Buns','DIY baking kit'],['kit2','Coconut Macaroon Nests','DIY baking kit']]},
 fudge:{b:[1.05,.7,.3675],fy:0,z:.5,d:[['fudge1','Christmas Cake Fudge','Small box with label']]}};
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl){load.textContent='3D is not available in this browser';return}

/* ---------- geometry: position, normal, uv, material (0 print, 1 metal, 2 box end) ---------- */
function build(s){const v=[],ix=[];const add=(p,n,u,w,m)=>v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,w,m)/9-1;
 if(s.c){const[R,H]=s.c,h=H/2,SEG=144;
  const round=(pts,r)=>{const o=[];pts.forEach((p,i)=>{const a=pts[i-1],b=pts[i+1];if(!a||!b){o.push(p);return}const da=Math.hypot(a[0]-p[0],a[1]-p[1]),db=Math.hypot(b[0]-p[0],b[1]-p[1]),k=Math.min(p[2]||r,da*.48,db*.48),A=[p[0]+(a[0]-p[0])/da*k,p[1]+(a[1]-p[1])/da*k],B=[p[0]+(b[0]-p[0])/db*k,p[1]+(b[1]-p[1])/db*k];o.push([A[0]+(a[0]-p[0])/da*.0006,A[1]+(a[1]-p[1])/da*.0006]);for(let j=0;j<=5;j++){const t=j/5,q=1-t;o.push([q*q*A[0]+2*q*t*p[0]+t*t*B[0],q*q*A[1]+2*q*t*p[1]+t*t*B[1]])}o.push([B[0]+(b[0]-p[0])/db*.0006,B[1]+(b[1]-p[1])/db*.0006])});return o};
  const lathe=(pr,m)=>{const nn=pr.map((p,i)=>{let x=0,y=0;for(const[a,b]of[[pr[i-1],p],[p,pr[i+1]]])if(a&&b){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;x-=(b[1]-a[1])/l;y+=(b[0]-a[0])/l}const l=Math.hypot(x,y)||1;return[x/l,y/l]});const st=v.length/9;
   pr.forEach((p,i)=>{for(let j=0;j<=SEG;j++){const u=j/SEG,a=(u-.5)*Math.PI*2,sn=Math.sin(a),c=Math.cos(a);add([sn*p[0],p[1],c*p[0]],[sn*nn[i][0],nn[i][1],c*nn[i][0]],u,m?p[0]/R:.5-p[1]/H,m)}});
   for(let i=0;i<pr.length-1;i++)for(let j=0;j<SEG;j++){const a=st+i*(SEG+1)+j,b=a+SEG+1;ix.push(a,b,a+1,a+1,b,b+1)}};
  const o=.013,L=.105,t=h+L,e=.02;/* lid: stamped rings, raised rim, straight skirt, rolled lower edge */
  lathe(round([[0,t-e],[R*.3,t-e],[R*.33,t-e+.007],[R*.36,t-e],[R*.66,t-e],[R*.69,t-e+.007],[R*.72,t-e],[R-.034,t-e],[R-.026,t+.004],[R+o,t+.004,.012],[R+o,h+.012],[R+o+.006,h+.008],[R+o+.006,h-.004],[R-.004,h-.004]],.005),1);
  lathe([[R,h],[R,-h]],0);
  lathe(round([[R-.002,-h+.002],[R+.009,-h],[R+.009,-h-.02],[R-.014,-h-.02],[R-.022,-h-.006],[R*.62,-h-.006],[R*.6,-h-.011],[R*.57,-h-.006],[0,-h-.006]],.005),1);
  s.half=[R+.02,h+L/2+.01,R+.02];s.off=-(L-.02)/2;
 }else{const[W,H,D]=s.b,h=[W/2,H/2,D/2],r=.011,T=2*(H+D),g=l=>{const a=[-l,-l+r*.15,-l+r*.35,-l+r*.6,-l+r,-l+r*1.6],b=a.map(x=>-x).reverse();return[...a,0,...b]};
  const face=(ax,ay,az,sg,uv,m)=>{const A=g(h[ax]),B=g(h[ay]),st=v.length/9;for(const y of B)for(const x of A){const p=[0,0,0];p[ax]=x;p[ay]=y;p[az]=h[az]*sg;const q=p.map((k,i)=>Math.max(-h[i]+r,Math.min(h[i]-r,k))),d=p.map((k,i)=>k-q[i]),l=Math.hypot(...d),n=d.map(k=>k/l),w=uv(x/h[ax]*.5+.5,y/h[ay]*.5+.5);add(q.map((k,i)=>k+n[i]*r),n,w[0],w[1],m)}
   const c=A.length;for(let j=0;j<B.length-1;j++)for(let i=0;i<c-1;i++){const a=st+j*c+i;ix.push(a,a+1,a+c,a+1,a+c+1,a+c)}};
  /* the sheet wraps top, front, underside, back in one strip, so the fold lines stay joined */
  face(0,2,1,1,(x,z)=>[x,z*D/T],0);face(0,1,2,1,(x,y)=>[x,(D+(1-y)*H)/T],0);face(0,2,1,-1,(x,z)=>[x,(D+H+(1-z)*D)/T],0);face(0,1,2,-1,(x,y)=>[x,(2*D+H+y*H)/T],0);
  face(2,1,0,1,(z,y)=>[1+z,y],2);face(2,1,0,-1,(z,y)=>[z,y],2);s.half=h;s.off=0;s.endA=D/H}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,3,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);s.vao=vao;s.n=ix.length}

/* ---------- shaders ---------- */
const HEAD='#version 300 es\nprecision highp float;\n',ENV=`uniform float uL;
float box(vec3 d,vec3 c,vec3 r,vec3 u,vec2 s,float k){float z=dot(d,c);if(z<=.02)return 0.;vec2 p=abs(vec2(dot(d,r),dot(d,u))/z)-s;return 1.-smoothstep(-k,k,max(p.x,p.y));}
vec3 env(vec3 d,float k){float h=d.y*.5+.5;vec3 c=mix(mix(vec3(.05,.035,.10),vec3(.17,.15,.30),h),mix(vec3(.50,.47,.56),vec3(.90,.90,.98),h),uL);
 c+=vec3(1.9,1.86,1.8)*box(d,normalize(vec3(-.62,.42,.66)),normalize(vec3(.73,0.,.685)),normalize(vec3(-.29,.91,.3)),vec2(.42,.75),k);
 c+=vec3(1.25,1.28,1.35)*box(d,normalize(vec3(.05,.98,.16)),vec3(1.,0.,0.),normalize(vec3(0.,-.16,.98)),vec2(.9,.45),k);
 c+=mix(vec3(.15,1.15,1.35),vec3(.75,1.0,1.1),uL)*box(d,normalize(vec3(.95,.08,.28)),normalize(vec3(-.28,0.,.95)),vec3(0.,1.,0.),vec2(.12,1.3),k);
 c+=mix(vec3(1.3,.25,1.1),vec3(1.05,.8,1.05),uL)*box(d,normalize(vec3(-.96,.02,-.26)),normalize(vec3(.26,0.,-.96)),vec3(0.,1.,0.),vec2(.14,1.3),k);return c;}
`;
const VS=HEAD+`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 t;uniform mat4 uVP;uniform mat3 uR;uniform vec3 uO;uniform float uS,uF,uMir;out vec3 P,N,Q,U;void main(){Q=p;U=t;P=uR*(p*uS)+uO;N=uR*n;if(uMir>.5){P.y=2.*uF-P.y;N.y=-N.y;}gl_Position=uVP*vec4(P,1.);}`;
const FS=HEAD+ENV+`in vec3 P,N,Q,U;uniform sampler2D uA,uB;uniform float uMix,uMir,uF,uH,uCyl,uEA,uSp;uniform vec3 uCam,uMet,uE0,uE1,uE2,uE3;out vec4 o;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 V=normalize(uCam-P),n=normalize(N);if(uMir>.5){V=normalize(vec3(uCam.x,2.*uF-uCam.y,uCam.z)-vec3(P.x,2.*uF-P.y,P.z));n.y=-n.y;}
 float nv=dot(n,V);if(uMir>.5&&nv<0.)discard;nv=max(abs(nv),.02);vec3 r=reflect(-V,n),c;
 float F=pow(1.-nv,5.);vec3 dif=mix(vec3(.68,.665,.69),vec3(.80,.79,.82),uL)+vec3(.40,.395,.385)*max(dot(n,normalize(vec3(-.45,.45,.77))),0.)+.10*max(n.y,0.)+mix(vec3(.02,.12,.15),vec3(.03),uL)*max(n.x,0.)*(1.-abs(n.z));
 if(U.z>.5&&U.z<1.5){vec3 q=env(r,.16)*.75+env(normalize(r+vec3(0.,.12,0.)),.5)*.25;c=uMet*uMet*(q*.92+.05)+F*q*.3;}
 else{float w=(Q.y/uH*.5+.5)*.9+.05+.012*sin(Q.x*22.+Q.z*17.),e=uMix*1.1-.05,k=smoothstep(e-.012,e+.012,w);vec3 a,b;
  if(U.z<.5){a=texture(uA,U.xy).rgb;b=texture(uB,U.xy).rgb;}
  else{bool R=U.x>=1.;vec2 q=vec2(R?U.x-1.:U.x,U.y);a=R?uE1:uE0;b=R?uE3:uE2;/* tucked end flap: a slit and a thumb notch */
   float l=abs(q.y-.945)-.0025,ins=step(.03,q.x)*step(q.x,.97),fw=fwidth(q.y);float s=1.-smoothstep(0.,fw+.003,l);vec2 m=(q-vec2(.5,.945))*vec2(uEA,1.);float d=length(m),nt=(1.-smoothstep(.052-fw,.052+fw,d))*step(q.y,.945);float dk=1.-.45*max(s*ins,nt);a*=dk;b*=dk;}
  c=mix(b,a,k);if(uCyl>.5&&U.z<.5){float s=min(U.x,1.-U.x);c*=1.-.22*(1.-smoothstep(.0008,.0022,s));c*=1.-.22*(smoothstep(.012,.0,U.y)+.7*smoothstep(.988,1.,U.y));}
  c*=1.+(hash(floor(Q.xy*900.)+floor(Q.z*900.))-.5)*.018;c*=dif;c+=(.028+.45*F)*env(r,.34)*(uCyl>.5?1.:.8);
  float g=exp(-abs(w-e)*70.)*step(.001,uMix)*step(uMix,.999);c+=g*mix(vec3(0.,.9,1.),vec3(1.,.15,.8),clamp(Q.x+.5,0.,1.))*1.1;}
 c=c/(1.+max(max(c.r,max(c.g,c.b))-.82,0.));c=pow(max(c,0.),vec3(1./2.2));
 float al=uSp;if(uMir>.5){float d=(uF-P.y);al*=.30*exp(-d*3.4);}o=vec4(c,al);}`;
const VB=HEAD+`out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,1.,1.);}`;
const FB=HEAD+`in vec2 q;uniform vec3 uCam,uX,uY,uZ;uniform vec2 uT;uniform float uF,uL,uG,uTm,uSp;uniform vec4 uSh;out vec4 o;
float rb(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){vec3 d=normalize(uZ+uX*q.x*uT.x+uY*q.y*uT.y);vec2 s=q*vec2(uT.x/uT.y,1.);
 vec3 D=vec3(.032,.024,.072);float a=exp(-dot(s-vec2(-.75,.35),s-vec2(-.75,.35))*1.1),b=exp(-dot(s-vec2(.95,.1),s-vec2(.95,.1))*1.2),m=exp(-dot(s*vec2(.8,1.),s*vec2(.8,1.))*1.5);
 float br=.92+.08*sin(uTm*.5);vec3 c=mix(D+vec3(.0,.17,.21)*a*br+vec3(.21,.03,.17)*b+vec3(.125,.075,.27)*m,vec3(.905,.89,.955)+vec3(-.10,.03,.045)*a+vec3(.05,-.07,.02)*b+vec3(.05)*m,uL);
 if(d.y<-.02){float t=(uF-uCam.y)/d.y;vec2 p=(uCam+d*t).xz;float R=length(p),fd=exp(-max(R-uG,0.)*1.1);vec3 e=mix(vec3(0.,.88,1.),vec3(1.,.17,.84),smoothstep(-uG,uG,p.x+p.y*.3));
  float fw=fwidth(R),in_=1.-smoothstep(uG-fw,uG+fw,R);c+=in_*mix(vec3(.030,.026,.055),vec3(.035,.035,.03),uL);
  float ln=step(R,uG*1.5)*(1.-smoothstep(.004,.004+fw*1.4,abs(R-uG)));vec3 glo=e*(ln*.75+exp(-abs(R-uG)*9.)*.20);c=mix(c+glo,mix(c,e*.85+.1,ln*.55+exp(-abs(R-uG)*9.)*.16),uL);
  vec2 k=vec2(cos(uSh.z),sin(uSh.z)),l=vec2(p.x*k.x-p.y*k.y,p.x*k.y+p.y*k.x);float sd=rb(l,uSh.xy,min(uSh.x,uSh.y)*uSh.w);float sh=1.-smoothstep(-.16,.30,sd);c*=1.-sh*mix(.72,.42,uL)*uSp;}
 c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(c,1.);}`;
const PAR=gl.getExtension('KHR_parallel_shader_compile');const prog=async(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);while(PAR&&!gl.isContextLost()&&!gl.getProgramParameter(p,PAR.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,30));if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('pack '+gl.getProgramInfoLog(p)+gl.getAttachedShaders(p).map(s=>gl.getShaderInfoLog(s)).join());const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
let PM,PB,none;const AN=gl.getExtension('EXT_texture_filter_anisotropic');

/* ---------- artwork ---------- */
let TX={};const px=document.createElement('canvas');px.width=px.height=1;const lin=x=>Math.pow(x/255,2.2);
const tex=k=>TX[k]||(TX[k]=new Promise((ok,no)=>{const im=new Image;im.decoding='async';im.onload=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);if(AN)gl.texParameterf(gl.TEXTURE_2D,AN.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(AN.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  const g=px.getContext('2d',{willReadFrequently:true}),at=x=>{g.drawImage(im,im.width*x,im.height*.03,4,4,0,0,1,1);return[...g.getImageData(0,0,1,1).data].slice(0,3).map(lin)};ok({t,l:at(.01),r:at(.985),k})};im.onerror=()=>{delete TX[k];no()};im.src=BASE+k+'.webp'}));
const evict=keep=>{for(const k in TX)if(!keep.includes(k)){const p=TX[k];delete TX[k];p.then(o=>{if(o!==A&&o!==B)gl.deleteTexture(o.t)},()=>{})}};

/* ---------- state ---------- */
let name='can',s=SH.can,di={},A=null,B=null,mix=1,light=document.documentElement.classList.contains('light')?1:0,lt=light;
let yaw=-28,pitch=7,G={pitch:7,yaw:null,z:1,py:0},z=1,py=0,vy=0,spin=!RM,rest=0,scale=0,target=1,pend=null,T=0,last=0,inView=false,up=false,req=0,W=0,H=0,q=Math.min(devicePixelRatio||1,innerWidth<700?2:1.75);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),TAN=Math.tan(13*Math.PI/180);
const el={name:$('#packname'),sub:$('#packsub'),num:$('#packnum'),next:$('#packnext'),prev:$('#packprev'),dots:$('#packdots'),spin:$('#packspin')};
const tabs=[...document.querySelectorAll('[data-pack]')],views=[...document.querySelectorAll('[data-kview]')];
function label(){const i=di[name]||0,n=s.d.length;el.name.textContent=s.d[i][1];el.sub.textContent=s.d[i][2];el.num.textContent=n>1?`Design ${i+1} of ${n}`:'One design';root.parentElement.classList.toggle('one',n<2);el.dots.innerHTML=s.d.map((_,j)=>`<i${j===i?' class="on"':''}></i>`).join('')}
async function design(i,kick=1){const n=s.d.length;i=(i+n)%n;di[name]=i;label();const id=++req;let t;try{t=await tex(s.d[i][0])}catch{return}if(id!==req)return;if(!A){A=B=t;mix=1}else if(B!==t){A=mix>.5?B:A;B=t;mix=RM?1:0;if(!RM&&kick)vy=Math.max(vy,150)}evictSoon();if(n>1&&up)tex(s.d[(i+1)%n][0]).catch(()=>{});wake()}
const evictSoon=()=>evict(s.d.map(d=>d[0]));
function shape(k){if(!SH[k]||k===name&&!pend&&A)return;tabs.forEach(b=>{const on=b.dataset.pack===k;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});root.parentElement.setAttribute('aria-labelledby','pk-'+k);pend=k;target=0;const d=SH[k].d[di[k]||0];if(up)tex(d[0]).catch(()=>{});[el.name.textContent,el.sub.textContent]=[d[1],d[2]];wake()}
async function swap(){const k=pend;let t;try{t=await tex(SH[k].d[di[k]||0][0])}catch{}if(pend!==k)return;pend=null;name=k;s=SH[k];if(!s.vao)build(s);++req;if(t){A=B=t;mix=1}label();evictSoon();yaw=-70;G.yaw=null;vy=RM?0:120;pitch=G.pitch=7;G.z=1;G.py=0;z=1;py=0;if(RM)yaw=-28;target=1;rest=0;mark('');wake();const n=s.d.length;if(n>1)tex(s.d[((di[k]||0)+1)%n][0]).catch(()=>{})}
const mark=v=>views.forEach(b=>b.classList.toggle('on',b.dataset.kview===v));
const V={front:[0,3],back:[180,3],top:[0,80],base:[0,-80]};
function view(v){const[a,b]=V[v];touch(6);vy=0;let d=(a-yaw)%360;if(d>180)d-=360;if(d<-180)d+=360;G.yaw=yaw+d;G.pitch=b;G.py=0;G.z=1;zs();mark(v);if(RM){yaw=G.yaw;pitch=b}wake()}
const zoomed=()=>G.z<.8,zs=()=>{cv.style.touchAction=zoomed()?'none':'pan-y'};
function zoom(f){touch(4);const was=zoomed();G.z=clamp(G.z*f,.24,1.2);if(!was&&zoomed()&&Math.abs(G.pitch)<40&&!G.py)G.py=s.fy;if(!zoomed())G.py=0;G.py=clamp(G.py,-s.half[1],s.half[1]);zs();wake()}
function touch(t=2.5){rest=t;hint.classList.add('gone')}

/* ---------- input: drag spins, pinch or buttons zoom, vertical drag moves along the pack once zoomed in ---------- */
const pts=new Map;let pd=0;
cv.addEventListener('pointerdown',e=>{root.classList.add('ptr');cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()});vy=0;G.yaw=null;if(pts.size===2){const[a,b]=[...pts.values()];pd=Math.hypot(a.x-b.x,a.y-b.y)}cv.style.cursor='grabbing';touch();wake()});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y,now=performance.now();p.x=e.clientX;p.y=e.clientY;touch();mark('');
 if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pd)zoom(pd/d);pd=d;return}
 const k=.42*Math.max(.35,z);yaw+=dx*k;vy=vy*.6+dx*k/Math.max(.008,(now-p.t)/1000)*.4;p.t=now;if(zoomed())G.py=clamp(G.py+dy*py2(),-s.half[1],s.half[1]);else G.pitch=clamp(G.pitch+dy*.35,-85,85)});
const end=e=>{const p=pts.get(e.pointerId);if(!p)return;if(performance.now()-p.t>90)vy=0;vy=RM?0:clamp(vy,-420,420);pts.delete(e.pointerId);pd=0;if(!pts.size)cv.style.cursor=''};
cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
cv.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoom(Math.exp(e.deltaY*.004))}},{passive:false});
cv.addEventListener('dblclick',()=>zoom(zoomed()?9:s.z));
cv.addEventListener('keydown',e=>{root.classList.remove('ptr');const m={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key];if(m){e.preventDefault();touch(4);mark('');G.yaw=(G.yaw??yaw)+m[0];if(zoomed())G.py=clamp(G.py+m[1]*.01,-s.half[1],s.half[1]);else G.pitch=clamp(G.pitch+m[1],-85,85);if(RM){yaw=G.yaw}wake()}else if(e.key==='n'||e.key==='Enter'){e.preventDefault();design((di[name]||0)+1)}else if(e.key==='p')design((di[name]||0)-1);else if(e.key==='+'||e.key==='=')zoom(.8);else if(e.key==='-')zoom(1.25)});
$('#packin').onclick=()=>zoom(.72);$('#packout').onclick=()=>zoom(1.4);el.next.onclick=()=>design((di[name]||0)+1);el.prev.onclick=()=>design((di[name]||0)-1);
views.forEach(b=>b.onclick=()=>view(b.dataset.kview));tabs.forEach((b,i)=>{b.onclick=()=>shape(b.dataset.pack);b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();const t=tabs[(i+d+tabs.length)%tabs.length];t.focus();t.click()}}});
const spinUI=()=>{el.spin.setAttribute('aria-pressed',spin);el.spin.querySelector('span').textContent=spin?'Spin on':'Spin off'};el.spin.onclick=()=>{spin=!spin;rest=0;G.yaw=null;mark('');spinUI();wake()};spinUI();
addEventListener('themechange',()=>{lt=document.documentElement.classList.contains('light')?1:0;wake()});new MutationObserver(()=>{lt=document.documentElement.classList.contains('light')?1:0;wake()}).observe(document.documentElement,{attributeFilter:['class']});

/* ---------- drawing ---------- */
let cam=null;const py2=()=>2*(cam?cam.d:3)*TAN/Math.max(1,root.clientHeight);
function rot(){const a=yaw*Math.PI/180,b=pitch*Math.PI/180,c=Math.cos(a),d=Math.sin(a),e=Math.cos(b),f=Math.sin(b);return[c,f*d,-e*d,0,e,f,d,-f*c,e*c]}
function draw(){const w=Math.max(2,Math.round(root.clientWidth*q)),h=Math.max(2,Math.round(root.clientHeight*q));if(root.clientWidth<40||!B)return;if(w!==W||h!==H){W=cv.width=w;H=cv.height=h}
 const as=W/H,hw=s.c?s.half[0]:Math.hypot(s.half[0],s.half[2]),hh=s.half[1],fit=Math.max(hh*1.34/TAN,hw*1.22/(TAN*as))+hw*.6,d=fit*z,R=rot(),fl=-hh-.1;cam={d};
 const ext=s.c?Math.abs(R[4])*hh+Math.hypot(R[1],R[7])*s.half[0]:Math.abs(R[1])*s.half[0]+Math.abs(R[4])*hh+Math.abs(R[7])*s.half[2],bob=RM?0:Math.sin(T*1.1)*.008,lift=Math.max(0,ext-hh)*.75+bob;
 const el_=9*Math.PI/180*clamp(z,.0,1),ty=py*Math.cos(pitch*Math.PI/180)-.035*z+(z<.8?lift*(1-z):0),c=[0,ty+Math.sin(el_)*d,Math.cos(el_)*d],Z=[0,-Math.sin(el_),-Math.cos(el_)],Y=[0,Math.cos(el_),-Math.sin(el_)],X=[1,0,0];
 const n=.05,f=30,fx=1/(TAN*as),fy=1/TAN,A_=(f+n)/(n-f),B_=2*f*n/(n-f),VM=[X,Y,Z.map(x=>-x)],tr=VM.map(r=>-(r[0]*c[0]+r[1]*c[1]+r[2]*c[2])),VP=new Float32Array(16);
 for(let i=0;i<3;i++){VP[i*4]=fx*VM[0][i];VP[i*4+1]=fy*VM[1][i];VP[i*4+2]=A_*VM[2][i];VP[i*4+3]=-VM[2][i]}VP[12]=fx*tr[0];VP[13]=fy*tr[1];VP[14]=A_*tr[2]+B_;VP[15]=-tr[2];
 const S=scale*(1+(1-scale)*.0),o=[R[3]*s.off*S,R[4]*s.off*S+lift,R[5]*s.off*S];
 gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(PB.p);let u=PB.u;gl.bindVertexArray(none);gl.uniform3fv(u.uCam,c);gl.uniform3fv(u.uX,X);gl.uniform3fv(u.uY,Y);gl.uniform3fv(u.uZ,Z);gl.uniform2f(u.uT,TAN*as,TAN);gl.uniform1f(u.uF,fl);gl.uniform1f(u.uL,light);gl.uniform1f(u.uG,Math.max(.62,hw*1.3));gl.uniform1f(u.uTm,RM?0:T);gl.uniform1f(u.uSp,scale*(1-Math.min(.5,lift)));
 const pt=Math.abs(Math.sin(pitch*Math.PI/180)),dz=s.half[2]+(hh-s.half[2])*pt;gl.uniform4f(u.uSh,s.half[0]*S,dz*S,yaw*Math.PI/180,s.c?1-pt*.6:.12);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.useProgram(PM.p);u=PM.u;gl.bindVertexArray(s.vao);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix3fv(u.uR,false,R);gl.uniform3fv(u.uO,o);gl.uniform1f(u.uS,S);gl.uniform1f(u.uF,fl);gl.uniform1f(u.uL,light);gl.uniform1f(u.uH,hh);gl.uniform1f(u.uCyl,s.c?1:0);gl.uniform1f(u.uEA,s.endA||1);gl.uniform1f(u.uMix,mix);gl.uniform1f(u.uSp,Math.min(1,scale*1.6));gl.uniform3fv(u.uCam,c);gl.uniform3fv(u.uMet,s.m||[1,1,1]);gl.uniform3fv(u.uE0,A.l);gl.uniform3fv(u.uE1,A.r);gl.uniform3fv(u.uE2,B.l);gl.uniform3fv(u.uE3,B.r);
 [[A,'uA',0],[B,'uB',1]].forEach(([t,k,i])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u[k],i)});gl.activeTexture(gl.TEXTURE0+2);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 for(const m of[1,0]){gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.uMir,m);gl.drawElements(gl.TRIANGLES,s.n,gl.UNSIGNED_INT,0)}gl.bindVertexArray(null)}
function step(dt){T+=dt;const e=r=>RM?1:1-Math.exp(-dt*r);rest=Math.max(0,rest-dt);if(!pts.size){if(G.yaw!==null){yaw+=(G.yaw-yaw)*e(6);if(Math.abs(G.yaw-yaw)<.2&&!rest)G.yaw=null}else{const base=spin&&!rest&&!RM?20*Math.max(.35,z):0;vy+=(base-vy)*e(base?1.3:2.4);yaw+=vy*dt}
  if(spin&&!rest&&!RM&&G.z>=.8&&G.yaw===null){G.pitch+=(7-G.pitch)*e(1.2)}}
 pitch+=(G.pitch-pitch)*e(7);z+=(G.z-z)*e(6);py+=(G.py-py)*e(9);light+=(lt-light)*e(4);if(mix<1)mix=Math.min(1,mix+dt/.8);
 if(target<scale)scale=Math.max(0,scale-(RM?1:dt/.22));else scale+=(target-scale)*e(6);if(pend&&scale<=0&&!swap.b){swap.b=1;swap().finally(()=>swap.b=0)}}
let run=false,slow=0,fr=0;
function loop(now){if(!inView||document.hidden||!up){run=false;window.__lab3d=false;return}const dt=Math.min(.05,(now-last)/1000||.016);if(now>last&&fr++>30){slow=slow*.95+(now-last)*.05;if(fr>90&&slow>30&&q>1){q=Math.max(1,q-.3);fr=0;slow=0}}last=now;step(dt);draw();
 const busy=!RM||pend||Math.abs(G.z-z)+Math.abs(G.pitch-pitch)+Math.abs(lt-light)>.001||pts.size;if(busy){window.__lab3d=true;requestAnimationFrame(loop)}else{run=false;window.__lab3d=false}}
function wake(){if(run||!inView||!up)return;run=true;last=performance.now();requestAnimationFrame(loop)}
let booting=null;const boot=()=>booting||(booting=(async()=>{try{[PM,PB]=await Promise.all([prog(VS,FS),prog(VB,FB)]);none=gl.createVertexArray();if(!s.vao)build(s);A=B=await tex(s.d[di[name]||0][0]);up=true;scale=RM?1:0;label();if(pend)scale=0;step(.001);draw();root.classList.add('ready');wake();setTimeout(()=>hint.classList.add('gone'),9000);if(s.d[1])tex(s.d[1][0]).catch(()=>{})}catch(e){booting=null;load.textContent='The 3D packs could not load';console.warn(e)}})());
if(!matchMedia('(pointer:coarse)').matches)hint.textContent='Drag to spin, + and \u2212 to zoom';label();new IntersectionObserver(e=>{if(e[e.length-1].isIntersecting)boot()},{rootMargin:'900px 0px'}).observe(root);
new IntersectionObserver(e=>{inView=e[e.length-1].isIntersecting;wake()},{threshold:.08}).observe(root);document.addEventListener('visibilitychange',wake);addEventListener('resize',wake);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();up=false;root.classList.remove('ready')});cv.addEventListener('webglcontextrestored',()=>{TX={};A=B=null;for(const k in SH)delete SH[k].vao;W=0;booting=null;boot()});
window.__pack={shape,design,view,zoom,draw,step,get st(){return{name,i:di[name]||0,yaw,pitch,z,py,mix,scale,spin,up,pend,vy}},set(o){if('yaw'in o){yaw=o.yaw;G.yaw=null;vy=0}if('pitch'in o)pitch=G.pitch=o.pitch;if('z'in o)z=G.z=o.z;if('py'in o)py=G.py=o.py;rest=9}};
})();
