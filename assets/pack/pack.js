/* Forest Fairies packaging: the same carousel as the motion work, with a live 3D pack on every card. Hand-written WebGL2, no libraries. */
(()=>{const root=document.getElementById('packrow');if(!root)return;const $=s=>root.querySelector(s),stage=$('.stage'),cv=document.createElement('canvas');
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,BASE='assets/pack/';
/* c = cylinder [radius,height] with a metal lid, b = box [width,height,depth]; sizes follow the print files */
const SH={
 can:{n:'Cans',c:[.465,1],m:[.97,.87,.68],fy:-.1,z:.5,d:[['choc1','Classic Milk Chocolate','Luxury hot chocolate with marshmallows'],['choc2','Salted Caramel','Luxury hot chocolate with fudge crumble'],['choc3','White Chocolate','Luxury hot chocolate with peppermint crumble']]},
 tall:{n:'Tall cans',c:[.297,1],m:[.86,.87,.9],fy:-.18,z:.5,d:[['waffle1','Gourmet Stroopwafels','Tall can, 350g'],['waffle2','Gourmet Waffle Cones','Tall can, 350g'],['waffle3','Gourmet Waffle Rolls','Tall can, 350g'],['dates1','White Chocolate Dates','With dates and almonds, 350g'],['dates2','Milk Chocolate Dates','With dates and almonds, 350g'],['dates3','Caramel & Yoghurt','Chocolate coated dates, no sugar, 350g']]},
 slim:{n:'Slim cans',c:[.1565,1.02],m:[.86,.87,.9],fy:-.2,z:.42,d:[['drops1','Lemon & Lime','Gourmet fruit drops, 350g'],['drops2','Apricot & Peach','Gourmet fruit drops, 350g'],['drops3','Mango & Passionfruit','Gourmet fruit drops, 350g'],['drops4','Jumbleberry & Cherry','Gourmet fruit drops, 350g'],['drops5','Butterscotch & Banana','Gourmet fruit drops, 350g']]},
 gift:{n:'Gift boxes',b:[1.2,.94,.26],fy:-.2,z:.5,d:[['gift1','Peonies','Chocolate gift box, 200g'],['gift2','Dark Florals','Chocolate gift box, 200g'],['gift3','Super Dad',"Father's Day gift box, 200g"]]},
 kit:{n:'Kit boxes',b:[1.27,.96,.31],fy:.12,z:.5,d:[['kit1','Hot Cross Buns','DIY baking kit'],['kit2','Coconut Macaroon Nests','DIY baking kit']]},
 fudge:{n:'Small box',b:[1.05,.7,.3675],fy:0,z:.5,d:[['fudge1','Christmas Cake Fudge','Small box with label']]}};
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl){stage.innerHTML='<p class="packno">3D is not available in this browser</p>';return}

/* ---------- geometry: position, normal, uv, material (0 print, 1 metal, 2 box end) ---------- */
function build(s){const v=[],ix=[];const add=(p,n,u,w,m)=>v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,w,m)/9-1;
 if(s.c){const[R,H]=s.c,h=H/2,SEG=144;
  const round=(pts,r)=>{const o=[];pts.forEach((p,i)=>{const a=pts[i-1],b=pts[i+1];if(!a||!b){o.push(p);return}const da=Math.hypot(a[0]-p[0],a[1]-p[1]),db=Math.hypot(b[0]-p[0],b[1]-p[1]),k=Math.min(p[2]||r,da*.48,db*.48),A=[p[0]+(a[0]-p[0])/da*k,p[1]+(a[1]-p[1])/da*k],B=[p[0]+(b[0]-p[0])/db*k,p[1]+(b[1]-p[1])/db*k];o.push([A[0]+(a[0]-p[0])/da*.0006,A[1]+(a[1]-p[1])/da*.0006]);for(let j=0;j<=5;j++){const t=j/5,q=1-t;o.push([q*q*A[0]+2*q*t*p[0]+t*t*B[0],q*q*A[1]+2*q*t*p[1]+t*t*B[1]])}o.push([B[0]+(b[0]-p[0])/db*.0006,B[1]+(b[1]-p[1])/db*.0006])});return o};
  const lathe=(pr,m)=>{const nn=pr.map((p,i)=>{let x=0,y=0;for(const[a,b]of[[pr[i-1],p],[p,pr[i+1]]])if(a&&b){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;x-=(b[1]-a[1])/l;y+=(b[0]-a[0])/l}const l=Math.hypot(x,y)||1;return[x/l,y/l]});const st=v.length/9;
   pr.forEach((p,i)=>{for(let j=0;j<=SEG;j++){const u=j/SEG,a=(u-.5)*Math.PI*2,sn=Math.sin(a),c=Math.cos(a);add([sn*p[0],p[1],c*p[0]],[sn*nn[i][0],nn[i][1],c*nn[i][0]],u,m?p[0]/R:.5-p[1]/H,m)}});
   for(let i=0;i<pr.length-1;i++)for(let j=0;j<SEG;j++){const a=st+i*(SEG+1)+j,b=a+SEG+1;ix.push(a,b,a+1,a+1,b,b+1)}};
  /* the lid and base are exactly as wide as the can, with a fine groove where they meet the label */
  const L=.105,t=h+L,e=.02;/* lid: stamped rings, raised rim, straight skirt */
  lathe(round([[0,t-e],[R*.3,t-e],[R*.33,t-e+.007],[R*.36,t-e],[R*.66,t-e],[R*.69,t-e+.007],[R*.72,t-e],[R-.034,t-e],[R-.026,t+.004],[R,t+.004,.014],[R,h+.007,.003],[R-.006,h+.004,.002],[R-.006,h]],.005),1);
  lathe([[R,h],[R,-h]],0);
  lathe(round([[R-.006,-h],[R-.006,-h-.004,.002],[R,-h-.007,.003],[R,-h-.022],[R-.014,-h-.022],[R-.022,-h-.006],[R*.62,-h-.006],[R*.6,-h-.011],[R*.57,-h-.006],[0,-h-.006]],.005),1);
  s.half=[R+.002,h+L/2+.01,R+.002];s.off=-(L-.02)/2;
 }else{const[W,H,D]=s.b,h=[W/2,H/2,D/2],r=.011,T=2*(H+D),g=l=>{const a=[-l,-l+r*.15,-l+r*.35,-l+r*.6,-l+r,-l+r*1.6],b=a.map(x=>-x).reverse();return[...a,0,...b]};
  const face=(ax,ay,az,sg,uv,m)=>{const A=g(h[ax]),B=g(h[ay]),st=v.length/9;for(const y of B)for(const x of A){const p=[0,0,0];p[ax]=x;p[ay]=y;p[az]=h[az]*sg;const q=p.map((k,i)=>Math.max(-h[i]+r,Math.min(h[i]-r,k))),d=p.map((k,i)=>k-q[i]),l=Math.hypot(...d),n=d.map(k=>k/l),w=uv(x/h[ax]*.5+.5,y/h[ay]*.5+.5);add(q.map((k,i)=>k+n[i]*r),n,w[0],w[1],m)}
   const c=A.length;for(let j=0;j<B.length-1;j++)for(let i=0;i<c-1;i++){const a=st+j*c+i;ix.push(a,a+1,a+c,a+1,a+c+1,a+c)}};
  /* the sheet wraps top, front, underside, back in one strip, so the fold lines stay joined */
  face(0,2,1,1,(x,z)=>[x,z*D/T],0);face(0,1,2,1,(x,y)=>[x,(D+(1-y)*H)/T],0);face(0,2,1,-1,(x,z)=>[x,(D+H+(1-z)*D)/T],0);face(0,1,2,-1,(x,y)=>[x,(2*D+H+y*H)/T],0);
  face(2,1,0,1,(z,y)=>[1+z,y],2);face(2,1,0,-1,(z,y)=>[z,y],2);s.half=h;s.off=0;s.endA=D/H}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,3,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)});gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);s.vao=vao;s.n_=ix.length}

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
  const g=px.getContext('2d',{willReadFrequently:true}),at=x=>{g.drawImage(im,im.width*x,im.height*.03,4,4,0,0,1,1);return[...g.getImageData(0,0,1,1).data].slice(0,3).map(lin)};ok({t,l:at(.01),r:at(.985),k})};im.onerror=()=>{delete TX[k];no()};im.src=BASE+k+'.webp?v=4'}));

/* ---------- cards ---------- */
const items=Object.keys(SH).map((k,j)=>({k,j,s:SH[k],i:0,A:null,B:null,mix:1,sc:0,yaw:SH[k].b?-14:0,pitch:7,z:1,py:0,vy:0,req:0,G:{yaw:null,pitch:7,z:1,py:0}})),n=items.length;
/* packs wait and arrive facing forward, hold there, then start their slow spin */
const HOLD=2.4,home=it=>{const a=it.s.b?-14:0;return a+360*Math.round((it.yaw-a)/360)},face=it=>{it.vy=0;it.G.yaw=home(it);rest=HOLD};
const many=s=>s.d.length>1?s.d.length+' designs':'1 design';
stage.innerHTML=items.map((it,j)=>`<div class="slide" role="group" aria-roledescription="slide" aria-label="${j+1} of ${n}: ${it.s.n}"><canvas></canvas><div class="shade"></div><span class="dur">${many(it.s)}</span><div class="cap">${it.s.n}</div></div>`).join('');
const slides=[...stage.children];items.forEach((it,j)=>{it.el=slides[j];it.c=it.el.querySelector('canvas');it.x=it.c.getContext('2d',{alpha:false});it.sh=it.el.querySelector('.shade')});
const hint=document.createElement('span');hint.className='labhint';hint.textContent='Loading 3D';const zoomer=$('.labzoom');
const el={txt:$('.txt'),h:$('h4'),p:$('.txt p'),shape:$('#packshape'),num:$('#packnum'),th:$('#packthumbs'),spin:$('#packspin'),bars:$('.timer')},views=[...root.querySelectorAll('[data-kview]')];
el.bars.innerHTML=items.map(it=>`<button aria-label="Show ${it.s.n}"><i></i></button>`).join('');const bars=[...el.bars.children];

let pos=0,tgt=0,front=0,light=document.documentElement.classList.contains('light')?1:0,lt=light,spin=!RM,rest=0,T=0,last=0,inView=false,up=false,tilt=0,drag=null,run=false,rr=0,slow=0,fr=0,dirty=2,q=Math.min(devicePixelRatio||1,innerWidth<700?2:1.6),CW=0,CH=0;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),TAN=Math.tan(13*Math.PI/180),wrapI=x=>((x%n)+n)%n,off=j=>{let d=wrapI(j-pos);return d>n/2?d-n:d},cur=()=>items[front],NEAR=()=>innerWidth<700?1.3:2.1;

/* ---------- artwork in and out of memory: only the cards near the front keep theirs ---------- */
function evict(){const keep=new Set;items.forEach(it=>{if(Math.abs(off(it.j))<NEAR()+.6)keep.add(it.s.d[it.i][0])});const c=cur();keep.add(c.s.d[(c.i+1)%c.s.d.length][0]);
 items.forEach(it=>{if(Math.abs(off(it.j))>=NEAR()+.6&&it.B){it.A=it.B=null;it.sc=0;it.req++;it.busy=false}});
 for(const k in TX)if(!keep.has(k)){const p=TX[k];p.then(o=>{if(TX[k]!==p||items.some(it=>it.A===o||it.B===o))return;delete TX[k];gl.deleteTexture(o.t)},()=>{})}}
async function put(it){const id=++it.req;it.busy=true;let t;try{t=await tex(it.s.d[it.i][0])}catch{it.busy=false;return}if(id!==it.req)return;it.busy=false;if(!it.s.vao)build(it.s);
 if(!it.B){it.A=it.B=t;it.mix=1;if(it===cur()&&!pts.size)face(it)}else if(it.B!==t){it.A=it.mix>.5?it.B:it.A;it.B=t;it.mix=RM?1:0}dirty=2;wake()}
function near(){if(!up)return;items.forEach(it=>{if(!it.B&&!it.busy&&Math.abs(off(it.j))<NEAR())put(it)})}

/* ---------- words, thumbnails and bars ---------- */
function words(it){const d=it.s.d[it.i],m=it.s.d.length;el.h.textContent=d[1];el.p.textContent=d[2];el.num.textContent=m>1?`${it.i+1} of ${m}`:'1 of 1';[...el.th.children].forEach((b,j)=>{b.classList.toggle('on',j===it.i);b.setAttribute('aria-pressed',j===it.i)})}
function setFront(f,first){const o=cur();if(!first)Object.assign(o.G,{yaw:null,pitch:7,z:1,py:0});slides[front].classList.remove('front');o.c.style.touchAction='pan-y';front=f;const it=cur();slides[f].classList.add('front');it.c.style.touchAction='pan-y';slides[f].append(hint,zoomer);mark('');
 bars.forEach((b,j)=>{b.querySelector('i').style.width=j===f?'100%':'0%';b.setAttribute('aria-current',j===f)});el.shape.textContent=it.s.n;
 el.txt.classList.add('swap');setTimeout(()=>{if(front!==f)return;el.th.innerHTML=it.s.d.map(d=>`<button aria-label="${d[1]}" title="${d[1]}"><img src="${BASE}t_${d[0]}.webp?v=4" alt="" width="144" height="144" loading="lazy"></button>`).join('');[...el.th.children].forEach((b,j)=>b.onclick=()=>design(j));words(it);el.txt.classList.remove('swap')},first?0:180);
 face(it);evict();near();if(up&&it.s.d[1])tex(it.s.d[(it.i+1)%it.s.d.length][0]).catch(()=>{})}
function design(i){const it=cur(),m=it.s.d.length;i=(i+m)%m;if(i===it.i)return;it.i=i;words(it);if(!zoomed()&&!views.some(b=>b.classList.contains('on')))face(it);touch(HOLD);put(it).then(()=>{evict();if(it===cur())tex(it.s.d[(i+1)%m][0]).catch(()=>{})})}
function go(dx){tgt=Math.round(tgt)+dx;wake()}
const to=j=>{let d=wrapI(j-Math.round(tgt));if(d>n/2)d-=n;go(d)};

/* ---------- the front pack: views and zoom ---------- */
const mark=v=>views.forEach(b=>b.classList.toggle('on',b.dataset.kview===v)),V={front:[0,3],back:[180,3],top:[0,80],base:[0,-80]},zoomed=()=>cur().G.z<.8,zs=()=>{cur().c.style.touchAction=zoomed()?'none':'pan-y'};
function touch(t=2.5){rest=t;hint.classList.add('gone')}
function view(v){const it=cur(),[a,b]=V[v];touch(6);it.vy=0;let d=(a-it.yaw)%360;if(d>180)d-=360;if(d<-180)d+=360;Object.assign(it.G,{yaw:it.yaw+d,pitch:b,py:0,z:1});zs();mark(v);wake()}
function zoom(f){const it=cur(),G=it.G,was=zoomed();touch(4);G.z=clamp(G.z*f,.24,1.2);if(!was&&zoomed()&&Math.abs(G.pitch)<40&&!G.py)G.py=it.s.fy;if(!zoomed())G.py=0;G.py=clamp(G.py,-it.s.half[1],it.s.half[1]);zs();wake()}

/* ---------- input: on the front card a drag spins the pack; anywhere else it moves the carousel ---------- */
const pts=new Map;let pd=0;const step1=()=>slides[0].offsetWidth*.74,py2=()=>2*(cur().dist||3)*TAN/Math.max(1,slides[0].offsetHeight);
/* side cards sit behind the stage in 3D, so a tap on one can land on the stage itself: find the card by position */
const at=e=>e.target.closest('.slide')||[...slides].sort((a,b)=>b.style.zIndex-a.style.zIndex).find(s=>{const r=s.getBoundingClientRect();return s.style.visibility!=='hidden'&&e.clientX>r.left&&e.clientX<r.right&&e.clientY>r.top&&e.clientY<r.bottom});
stage.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;const s=at(e);
 if(s===slides[front]&&up&&!drag){stage.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()});const it=cur();it.vy=0;it.G.yaw=null;if(pts.size===2){const[a,b]=[...pts.values()];pd=Math.hypot(a.x-b.x,a.y-b.y)}stage.classList.add('drag');touch();wake()}
 else if(!pts.size)drag={x:e.clientX,y:e.clientY,p:pos,v:0,lx:e.clientX,lt:performance.now(),moved:false,id:e.pointerId,s}});
stage.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(p){const it=cur(),G=it.G,dx=e.clientX-p.x,dy=e.clientY-p.y,now=performance.now();p.x=e.clientX;p.y=e.clientY;touch();mark('');
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pd&&d)zoom(pd/d);pd=d;return}
  const k=.5*Math.max(.35,it.z);it.yaw+=dx*k;it.vy=it.vy*.6+dx*k/Math.max(.008,(now-p.t)/1000)*.4;p.t=now;if(zoomed())G.py=clamp(G.py+dy*py2(),-it.s.half[1],it.s.half[1]);else G.pitch=clamp(G.pitch+dy*.35,-85,85);wake();return}
 if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x;if(!drag.moved){if(Math.abs(dx)<6)return;if(Math.abs(e.clientY-drag.y)>Math.abs(dx)){drag=null;return}drag.moved=true;stage.setPointerCapture(drag.id);stage.classList.add('drag')}
 pos=drag.p-dx/step1();const now=performance.now();drag.v=-(e.clientX-drag.lx)/step1()/Math.max(.001,(now-drag.lt)/1000);drag.lx=e.clientX;drag.lt=now;wake()});
const end=e=>{const p=pts.get(e.pointerId);if(p){const it=cur();if(performance.now()-p.t>90)it.vy=0;it.vy=RM?0:clamp(it.vy,-420,420);pts.delete(e.pointerId);pd=0;if(!pts.size)stage.classList.remove('drag');return}
 if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(performance.now()-d.lt>90)d.v=0;stage.classList.remove('drag');if(d.moved)tgt=Math.round(pos+(e.type==='pointerup'?clamp(d.v*.18,-1.5,1.5):0));else if(e.type==='pointerup'&&d.s)to(slides.indexOf(d.s));wake()};
stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
let wt;stage.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoom(Math.exp(e.deltaY*.004));return}if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();pos+=e.deltaX/step1();tgt=pos;wake();clearTimeout(wt);wt=setTimeout(()=>{tgt=Math.round(pos);wake()},140)},{passive:false});
stage.addEventListener('dblclick',e=>{if(!e.target.closest('button')&&at(e)===slides[front])zoom(zoomed()?9:cur().s.z)});
stage.addEventListener('keydown',e=>{if(e.target!==stage)return;const G=cur().G,k=e.key,x={ArrowLeft:-1,ArrowRight:1}[k],y={ArrowUp:10,ArrowDown:-10}[k];
 if(x||y||'+=-'.includes(k)||k==='Enter')e.preventDefault();if(x&&e.shiftKey){touch(4);mark('');G.yaw=(G.yaw??cur().yaw)+x*20}else if(x)go(x);else if(y){touch(4);mark('');G.pitch=clamp(G.pitch+y,-85,85)}else if(k==='Enter')design(cur().i+1);else if(k==='+'||k==='=')zoom(.8);else if(k==='-')zoom(1.25);wake()});
$('.prev').onclick=()=>go(-1);$('.next').onclick=()=>go(1);bars.forEach((b,j)=>b.onclick=()=>to(j));$('#packin').onclick=()=>zoom(.72);$('#packout').onclick=()=>zoom(1.4);views.forEach(b=>b.onclick=()=>view(b.dataset.kview));
const spinUI=()=>{el.spin.setAttribute('aria-pressed',spin);el.spin.querySelector('span').textContent=spin?'Spin on':'Spin off'};el.spin.onclick=()=>{spin=!spin;rest=0;cur().G.yaw=null;mark('');spinUI();wake()};spinUI();
new MutationObserver(()=>{lt=document.documentElement.classList.contains('light')?1:0;wake()}).observe(document.documentElement,{attributeFilter:['class']});

/* ---------- drawing one card: rendered off screen, then copied on to the card ---------- */
function rot(it){const a=it.yaw*Math.PI/180,b=it.pitch*Math.PI/180,c=Math.cos(a),d=Math.sin(a),e=Math.cos(b),f=Math.sin(b);return[c,f*d,-e*d,0,e,f,d,-f*c,e*c]}
function draw(it,k){const w=Math.max(2,Math.round(CW*k)),h=Math.max(2,Math.round(CH*k)),s=it.s;if(!s.vao)build(s);
 const as=w/h,z=it.z,py=it.py,hw=s.c?s.half[0]:Math.hypot(s.half[0],s.half[2]),hh=s.half[1],fit=Math.max(hh*1.36/TAN,hw*1.16/(TAN*as))+hw*.6,d=fit*z,R=rot(it),fl=-hh-.1,ph=it.pitch*Math.PI/180;it.dist=d;
 const ext=s.c?Math.abs(R[4])*hh+Math.hypot(R[1],R[7])*s.half[0]:Math.abs(R[1])*s.half[0]+Math.abs(R[4])*hh+Math.abs(R[7])*s.half[2],lift=Math.max(0,ext-hh)*.75+(RM?0:Math.sin(T*1.1+it.j)*.008);
 const el_=9*Math.PI/180*clamp(z,0,1),ty=py*Math.cos(ph)-.035*z+(z<.8?lift*(1-z):0),c=[0,ty+Math.sin(el_)*d,Math.cos(el_)*d],Z=[0,-Math.sin(el_),-Math.cos(el_)],Y=[0,Math.cos(el_),-Math.sin(el_)],X=[1,0,0];
 const n_=.05,f=30,fx=1/(TAN*as),fy=1/TAN,A_=(f+n_)/(n_-f),B_=2*f*n_/(n_-f),VM=[X,Y,Z.map(x=>-x)],tr=VM.map(r=>-(r[0]*c[0]+r[1]*c[1]+r[2]*c[2])),VP=new Float32Array(16);
 for(let i=0;i<3;i++){VP[i*4]=fx*VM[0][i];VP[i*4+1]=fy*VM[1][i];VP[i*4+2]=A_*VM[2][i];VP[i*4+3]=-VM[2][i]}VP[12]=fx*tr[0];VP[13]=fy*tr[1];VP[14]=A_*tr[2]+B_;VP[15]=-tr[2];
 const S=it.sc,o=[R[3]*s.off*S,R[4]*s.off*S+lift,R[5]*s.off*S];
 gl.viewport(0,cv.height-h,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(PB.p);let u=PB.u;gl.bindVertexArray(none);gl.uniform3fv(u.uCam,c);gl.uniform3fv(u.uX,X);gl.uniform3fv(u.uY,Y);gl.uniform3fv(u.uZ,Z);gl.uniform2f(u.uT,TAN*as,TAN);gl.uniform1f(u.uF,fl);gl.uniform1f(u.uL,light);gl.uniform1f(u.uG,Math.max(.62,hw*1.3));gl.uniform1f(u.uTm,RM?0:T);gl.uniform1f(u.uSp,S*(1-Math.min(.5,lift)));
 const pt=Math.abs(Math.sin(ph)),dz=s.half[2]+(hh-s.half[2])*pt;gl.uniform4f(u.uSh,s.half[0]*S,dz*S,it.yaw*Math.PI/180,s.c?1-pt*.6:.12);gl.drawArrays(gl.TRIANGLES,0,3);
 if(it.B&&S>.001){gl.useProgram(PM.p);u=PM.u;gl.bindVertexArray(s.vao);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix3fv(u.uR,false,R);gl.uniform3fv(u.uO,o);gl.uniform1f(u.uS,S);gl.uniform1f(u.uF,fl);gl.uniform1f(u.uL,light);gl.uniform1f(u.uH,hh);gl.uniform1f(u.uCyl,s.c?1:0);gl.uniform1f(u.uEA,s.endA||1);gl.uniform1f(u.uMix,it.mix);gl.uniform1f(u.uSp,Math.min(1,S*1.6));gl.uniform3fv(u.uCam,c);gl.uniform3fv(u.uMet,s.m||[1,1,1]);gl.uniform3fv(u.uE0,it.A.l);gl.uniform3fv(u.uE1,it.A.r);gl.uniform3fv(u.uE2,it.B.l);gl.uniform3fv(u.uE3,it.B.r);
  [[it.A,'uA',0],[it.B,'uB',1]].forEach(([t,m,i])=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.uniform1i(u[m],i)});gl.activeTexture(gl.TEXTURE0+2);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);for(const m of[1,0]){gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.uMir,m);gl.drawElements(gl.TRIANGLES,s.n_,gl.UNSIGNED_INT,0)}gl.bindVertexArray(null)}
 if(it.c.width!==w||it.c.height!==h){it.c.width=w;it.c.height=h}it.x.drawImage(cv,0,0,w,h,0,0,w,h)}

/* ---------- carousel position, copied from the motion work ---------- */
function layout(){const cw=slides[0].offsetWidth;slides.forEach((s,j)=>{const d=off(j),a=Math.abs(d),sg=Math.sign(d),c=clamp(d,-1,1),x=sg*(a<1?a*cw*.74:cw*.74+(a-1)*cw*.42),op=a<2?1:Math.max(0,1-(a-2)/.4);
  s.style.transform=`translate3d(${x.toFixed(1)}px,0,${(-Math.min(a,2.4)*190).toFixed(1)}px) rotateY(${(-c*50).toFixed(2)}deg)`;s.style.opacity=op.toFixed(3);s.style.zIndex=String(100-Math.round(a*10));s.style.visibility=op<.01?'hidden':'visible';items[j].sh.style.opacity=Math.min(1,a*.62).toFixed(3)});
 const f=wrapI(Math.round(pos));if(f!==front)setFront(f);near()}
function step(dt){T+=dt;const e=r=>RM?1:1-Math.exp(-dt*r);rest=Math.max(0,rest-dt);if(!drag){pos+=(tgt-pos)*e(5);if(Math.abs(tgt-pos)<.0004)pos=tgt}light+=(lt-light)*e(4);
 for(const it of items){const G=it.G,me=it.j===front;if(Math.abs(off(it.j))>2.4)continue;const hold=me&&(rest||pts.size);if(!me){it.vy=0;G.yaw=home(it)}
  if(!(me&&pts.size)){if(G.yaw!==null){it.yaw+=(G.yaw-it.yaw)*e(6);if(Math.abs(G.yaw-it.yaw)<.2&&!rest)G.yaw=null}else{const b=spin&&!hold&&!RM?20*Math.max(.35,it.z):0;it.vy+=(b-it.vy)*e(b?1.3:2.4);it.yaw+=it.vy*dt;if(b&&G.z>=.8)G.pitch+=(7-G.pitch)*e(1.2)}}
  it.pitch+=(G.pitch-it.pitch)*e(7);it.z+=(G.z-it.z)*e(6);it.py+=(G.py-it.py)*e(9);if(it.mix<1)it.mix=Math.min(1,it.mix+dt/.8);if(it.B)it.sc+=(1-it.sc)*e(5)}}
function paint(all){const w=slides[0].offsetWidth,h=slides[0].offsetHeight;if(w<20)return;CW=w;CH=h;const W=Math.round(w*q),H=Math.round(h*q);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;all=true}
 const vis=items.filter(it=>Math.abs(off(it.j))<NEAR()),main=vis.filter(it=>Math.abs(off(it.j))<.75),side=vis.filter(it=>!main.includes(it));main.forEach(it=>draw(it,q));if(all)side.forEach(it=>draw(it,q*.7));else if(side.length)draw(side[rr++%side.length],q*.7)}
function loop(now){if(!inView||document.hidden||!up){run=false;window.__lab3d=false;return}const dt=Math.min(.05,(now-last)/1000||.016);
 if(now>last&&fr++>30){slow=slow*.95+(now-last)*.05;if(fr>90&&slow>30&&q>.8){q=Math.max(.8,q-.3);fr=0;slow=0}}last=now;step(dt);layout();
 const r=stage.getBoundingClientRect(),k=((r.top+r.height/2)-innerHeight/2)/innerHeight;tilt+=(clamp(k,-1,1)*14-tilt)*.15;stage.style.transform=RM||zoomed()&&(tilt=0,1)?'':`rotateX(${tilt.toFixed(2)}deg)`;paint(RM||dirty>0);dirty=Math.max(0,dirty-1);
 if(!RM||dirty||drag||pts.size||pos!==tgt||Math.abs(lt-light)>.001){window.__lab3d=true;requestAnimationFrame(loop)}else{run=false;window.__lab3d=false}}
function wake(){dirty=Math.max(dirty,2);if(run||!inView||!up)return;run=true;last=performance.now();requestAnimationFrame(loop)}
let booting=null;const boot=()=>booting||(booting=(async()=>{try{[PM,PB]=await Promise.all([prog(VS,FS),prog(VB,FB)]);none=gl.createVertexArray();up=true;await put(cur());if(RM)items.forEach(it=>it.sc=1);near();stage.classList.add('ready');hint.textContent=matchMedia('(pointer:coarse)').matches?'Drag to spin, pinch to zoom':'Drag to spin, + and \u2212 to zoom';setTimeout(()=>hint.classList.add('gone'),9000);step(.001);layout();paint(true);wake()}catch(e){booting=null;hint.textContent='The 3D packs could not load';console.warn(e)}})());
setFront(0,1);layout();new IntersectionObserver(e=>{if(e[e.length-1].isIntersecting)boot()},{rootMargin:'900px 0px'}).observe(root);
new IntersectionObserver(e=>{inView=e[e.length-1].isIntersecting;wake()},{threshold:.05}).observe(stage);document.addEventListener('visibilitychange',wake);addEventListener('resize',()=>{layout();wake()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();up=false});cv.addEventListener('webglcontextrestored',()=>{TX={};for(const it of items){it.A=it.B=null;it.busy=false;it.req++;delete it.s.vao}booting=null;boot()});
window.__pack={go,to,design,view,zoom,get st(){const it=cur();return{name:it.k,i:it.i,yaw:it.yaw,pitch:it.pitch,z:it.z,mix:it.mix,sc:it.sc,has:!!it.B,pos,tgt,up,spin,tex:Object.keys(TX).length}},set(o){const it=cur();if('yaw'in o){it.yaw=o.yaw;it.G.yaw=null;it.vy=0}if('pitch'in o)it.pitch=it.G.pitch=o.pitch;rest=9}};
})();
