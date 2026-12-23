/* Yin control center: plays full-body pixel animations from WebP sprite sheets (4 columns, 640 x 675 per frame).
   To add an action: put <view>_<action>.webp in this folder, then add its name and frame count to CLIPS and a button to GROUPS. */
(function(){
'use strict';
const root=document.getElementById('yinstage');if(!root)return;
const BASE='assets/yin/',V='1',W=640,H=675,cv=root.querySelector('canvas'),g=cv.getContext('2d'),$=id=>document.getElementById(id);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
/* frames per action, for each drawn view */
const every='idle talking explaining pointing thinking waving nod_yes headshake_no shrug surprised happy laughing sad angry evil blushing heart_eyes flirting'.split(' ');
const set=(names,extra)=>Object.assign(Object.fromEntries(names.map(n=>[n,16])),extra);
const CLIPS={
  front:set([...every,'present','counting','talking_neutral','thumbs_up','thumbs_down','facepalm','holding','typing','arms_crossed'],{jump:8,turnaround:8}),
  '3q_left':set([...every,'walk','sit']),
  side_left:set([...every,'walk'])};
/* the right-facing angles are mirrored */
const ANGLES=[['side_left',0,'Left','Facing left'],['3q_left',0,'3/4 left','Three-quarter left'],['front',0,'Front','Front'],['3q_left',1,'3/4 right','Three-quarter right'],['side_left',1,'Right','Facing right']];
const GROUPS=[
  ['Move',[['idle','Idle'],['walk','Walk'],['jump','Jump'],['sit','Sit'],['turnaround','Turn around']]],
  ['Talk',[['talking','Talk'],['talking_neutral','Talk, hands down'],['explaining','Explain'],['present','Present'],['pointing','Point'],['counting','Count to 3'],['thinking','Think']]],
  ['React',[['waving','Wave'],['nod_yes','Nod yes'],['headshake_no','Shake no'],['thumbs_up','Thumbs up'],['thumbs_down','Thumbs down'],['shrug','Shrug'],['facepalm','Facepalm'],['arms_crossed','Arms crossed'],['surprised','Surprised']]],
  ['Feel',[['happy','Happy'],['laughing','Laugh'],['sad','Sad'],['angry','Angry'],['evil','Evil'],['blushing','Blush'],['heart_eyes','Heart eyes'],['flirting','Flirt']]],
  ['Do',[['typing','Type'],['holding','Check phone']]]];
const NAME=Object.fromEntries(GROUPS.flatMap(x=>x[1]));
const KEEP=new Set(['idle','walk','sit','typing','talking_neutral']); /* these carry on until another button is pressed */
/* play order for clips with drawings to skip: in these walk frames the arms swing the wrong way (remove once redrawn) */
const ORDER={side_left_walk:[0,1,2,3,4,5,7,8,9,10,11,13,14,15],'3q_left_walk':[0,1,2,3,4,5,6,7,8,9,10,11,13,14]};
const FPS={walk:14,jump:10,turnaround:7};

let want={act:'idle',ang:2},now=null,f=0,acc=0,last=0,floor=0,loop=false,slow=false,close=false,seen=false,dirty=true,ticket=0,asked=false,hinted=false;
const cache=new Map();
function sheet(view,act){
  const k=view+'_'+act;let p=cache.get(k);
  if(p){cache.delete(k);cache.set(k,p);return p}
  const im=new Image();im.src=BASE+k+'.webp?v='+V;
  p=im.decode().then(()=>im);p.catch(()=>cache.delete(k));cache.set(k,p);
  /* keep memory low on phones: only the last few sheets stay decoded */
  while(cache.size>7)cache.delete(cache.keys().next().value);
  return p}

/* ---------- control center ---------- */
$('yinangles').innerHTML=ANGLES.map((a,i)=>`<button data-a="${i}" aria-label="${a[3]}">${a[2]}</button>`).join('');
$('yinacts').innerHTML=GROUPS.map(([n,l])=>`<div class="yingroup" role="group" aria-label="${n}"><h3>${n}</h3><div>${l.map(([k,t])=>`<button data-k="${k}">${t}</button>`).join('')}</div></div>`).join('');
const total=Object.entries(CLIPS).reduce((t,[v,c])=>t+Object.values(c).reduce((a,b)=>a+b,0)*(v==='front'?1:2),0);
$('yincount').textContent=total.toLocaleString('en-US')+' frames so far';
function paint(){
  document.querySelectorAll('#yinangles button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.a===want.ang));
  document.querySelectorAll('#yinacts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===want.act));
  $('yinnow').textContent=NAME[want.act]}
function go(act,ang){
  /* an action that was not drawn for this angle turns her to the closest angle that has it */
  if(!CLIPS[ANGLES[ang][0]][act]){
    const pick=[0,1,2,3,4].filter(i=>CLIPS[ANGLES[i][0]][act]).sort((a,b)=>Math.abs(a-ang)-Math.abs(b-ang)||b-a);ang=pick[0]}
  want={act,ang};paint();
  const my=++ticket,[view,flip]=ANGLES[ang],slowload=setTimeout(()=>root.classList.add('busy'),180);
  sheet(view,act).then(im=>{if(my!==ticket)return;const order=ORDER[view+'_'+act];now={im,act,flip,order,n:order?order.length:CLIPS[view][act],view};if(!hinted){hinted=true;setTimeout(()=>root.querySelector(".labhint").classList.add("gone"),3800)}f=0;acc=0;dirty=true;root.classList.add('ready');if(act!=='idle'&&!KEEP.has(act))sheet(view,'idle').catch(()=>{})})
    .catch(()=>{if(my===ticket&&!now)root.querySelector('.labload').textContent='Yin could not load. Check your connection and try again.'})
    .finally(()=>{clearTimeout(slowload);if(my===ticket)root.classList.remove('busy')})}
$('yinacts').onclick=e=>{const b=e.target.closest('button');if(b){asked=true;root.querySelector('.labhint').classList.add('gone');go(b.dataset.k,want.ang)}};
$('yinangles').onclick=e=>{const b=e.target.closest('button');if(!b)return;asked=true;const i=+b.dataset.a;go(CLIPS[ANGLES[i][0]][want.act]?want.act:'idle',i)};
const toggle=(id,fn)=>{$(id).onclick=e=>{const b=e.currentTarget,on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);fn(on);dirty=true}};
toggle('yinloop',on=>{loop=on;if(on&&now&&want.act==='idle'&&prev)go(prev,want.ang)});
toggle('yinslow',on=>slow=on);toggle('yinclose',on=>close=on);
let prev=null;$('yinacts').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&b.dataset.k!=='idle')prev=b.dataset.k});

/* keyboard, when the stage is selected: hold left or right to walk, space to jump */
cv.onkeydown=e=>{const d={ArrowLeft:0,ArrowRight:4}[e.key];
  if(d!==undefined){e.preventDefault();asked=true;if(!e.repeat)go('walk',d)}else if(e.key===' '){e.preventDefault();asked=true;if(!e.repeat)go('jump',2)}};
cv.onkeyup=e=>{if(/^Arrow(Left|Right)$/.test(e.key)&&want.act==='walk')go('idle',want.ang)};
/* drag or swipe sideways to turn her */
let sx=null;
cv.onpointerdown=e=>{sx=e.clientX;cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(sx===null)return;const d=e.clientX-sx;if(Math.abs(d)<46)return;sx=e.clientX;asked=true;
  const i=Math.max(0,Math.min(4,want.ang+(d>0?1:-1)));if(i!==want.ang)go(CLIPS[ANGLES[i][0]][want.act]?want.act:'idle',i);root.querySelector('.labhint').classList.add('gone')};
cv.onpointerup=cv.onpointercancel=()=>{sx=null};

/* ---------- drawing ---------- */
let cw=0,ch=0,dpr=1;
new ResizeObserver(()=>{dpr=Math.min(2,devicePixelRatio||1);cw=root.clientWidth;ch=root.clientHeight;cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);dirty=true}).observe(root);
function draw(){
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cw,ch);if(!now||!cw)return;
  /* the strip under her feet is kept free for the action name */
  const foot=ch-64,size=close?ch*2.15:Math.min(foot/.93,cw*1.5),fw=size*W/H,x=cw/2-fw/2,y=close?ch*.1-size*.075:foot-size*(1050/1080);
  if(!close){
    const hz=foot-ch*.115,gap=cw/9;g.lineWidth=1;
    for(let i=-14;i<=14;i++){const b=i*gap+((floor*fw)%gap);g.strokeStyle='rgba(220,205,255,.20)';g.beginPath();g.moveTo(cw/2+b*.62,hz);g.lineTo(cw/2+b*1.25,ch);g.stroke()}
    for(let i=0;i<5;i++){const yy=hz+(ch-hz)*(i/5)**1.5;g.strokeStyle=`rgba(220,205,255,${.1+i*.035})`;g.beginPath();g.moveTo(0,yy);g.lineTo(cw,yy);g.stroke()}
    g.save();g.translate(cw/2,foot);g.scale(1,.16);const s=g.createRadialGradient(0,0,0,0,0,fw*.24);s.addColorStop(0,'rgba(14,6,34,.55)');s.addColorStop(1,'rgba(14,6,34,0)');g.fillStyle=s;g.beginPath();g.arc(0,0,fw*.24,0,7);g.fill();g.restore()}
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.save();
  if(now.flip){g.translate(cw,0);g.scale(-1,1)}
  const c=now.order?now.order[f]:f;g.drawImage(now.im,c%4*W,(c>>2)*H,W,H,x,y,fw,size);g.restore()}
function tick(t){
  if(!seen)return;
  const dt=Math.min(.1,(t-last)/1000);last=t;
  if(now&&(!RM||asked)){
    const sp=slow?.4:1,step=1/((FPS[now.act]||14)*sp);
    if(now.act==='walk'){floor+=(now.flip?-1:1)*dt*sp*(now.view==='side_left'?.62:.4);dirty=true}
    acc+=dt;
    while(acc>=step){acc-=step;dirty=true;
      if(f+1<now.n)f++;
      else if(now.act==='sit')f=8;            /* frames 9 to 16 loop while she is seated */
      else{f=0;if(!loop&&!KEEP.has(now.act)&&now.act===want.act){acc=0;go('idle',want.ang);f=now.n-1;break}}}
  }
  if(dirty){dirty=false;draw()}
  requestAnimationFrame(tick)}
paint();
let begun=false;
new IntersectionObserver(es=>{const v=es[es.length-1].isIntersecting;if(v&&!begun){begun=true;go(RM?'idle':'waving',2)}
  if(v&&!seen){seen=true;last=performance.now();requestAnimationFrame(tick)}else if(!v)seen=false},{rootMargin:'120px'}).observe(root);
})();
