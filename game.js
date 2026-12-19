(()=>{
let W=960,H=600;const cv=document.getElementById('c'),ctx=cv.getContext('2d'),wrap=document.getElementById('wrap');
const $=id=>document.getElementById(id);
let S=1,DPR=1;const TOUCH=matchMedia('(pointer:coarse)').matches;
if(TOUCH)document.documentElement.classList.add('touch');
function resize(){
 const vv=window.visualViewport,vw=vv?vv.width:innerWidth,vh=vv?vv.height:innerHeight;
 const portrait=vh>vw*1.05,nw=portrait?600:960,nh=portrait?960:600,changed=nw!==W;
 W=nw;H=nh;S=Math.min(vw/W,vh/H)*(TOUCH?.97:.98);DPR=Math.min(devicePixelRatio||1,TOUCH?1.75:2);
 cv.style.width=W*S+'px';cv.style.height=H*S+'px';cv.width=Math.round(W*S*DPR);cv.height=Math.round(H*S*DPR);
 wrap.style.width=W*S+'px';wrap.style.height=H*S+'px';
 if(changed||!bgStars)mkBg();
 if(changed){P.forEach(p=>{p.x=Math.min(p.x,W-26);p.y=Math.min(p.y,H-26)});hearts=[];clouds=[];star=null;for(const k in touch)delete touch[k]}
}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));
if(window.visualViewport)visualViewport.addEventListener('resize',resize);

const R=Math.random,TAU=Math.PI*2;
let best=0;try{best=+localStorage.getItem('twohearts-best')||0}catch(e){}
let NET=null,caught=0,tTog=0,kisses=0,scene='menu',t=0,score=0,lives=5,shake=0,hitFlash=0,nextHeart=0,nextCloud=2,nextStar=12,heartSpark=0,msgT=0,msg='';
let hearts=[],clouds=[],star=null,parts=[],pops=[];
const P=[
 {x:300,y:380,vx:0,vy:0,inv:0,c1:'#ff9bbb',c2:'#ff3d78',name:1,label:'Phoool',hurt:0,blink:2},
 {x:660,y:380,vx:0,vy:0,inv:0,c1:'#9fe0ff',c2:'#1f9be0',name:2,label:'Bhondu',hurt:0,blink:3}];
const keys={};const touch={};
let bgStars,bgHearts;function mkBg(){bgStars=Array.from({length:70},()=>({x:R()*W,y:R()*H*.7,r:R()*1.6+.4,p:R()*TAU}));
bgHearts=Array.from({length:14},()=>({x:R()*W,y:R()*H,s:6+R()*14,v:8+R()*16,p:R()*TAU}));}
resize();

// audio
let ac=null,muted=false;
function unlock(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}
function tone(f,d=.12,type='sine',vol=.07,slide=0){if(muted)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();
 const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),ac.currentTime+d);
 g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d);}catch(e){}}
const sCollect=tog=>{tone(tog?880:660,.12,'triangle');if(tog)setTimeout(()=>tone(1175,.12,'triangle'),70)};
const sHurt=()=>tone(220,.35,'sawtooth',.08,-150);
const sWin=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.2,'triangle',.08),i*90));

// input
addEventListener('keydown',e=>{
 if(e.target.isContentEditable||e.target.tagName==='INPUT')return;
 const k=e.key.toLowerCase();
 if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
 keys[k]=true;
 if(k==='p'||k==='escape'){togglePause()}
 if(k==='m'){muted=!muted}
 if((k==='enter'||k===' ')&&scene!=='play'&&scene!=='pause'&&scene!=='lobby'&&!NET)start();
});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
addEventListener('blur',()=>{if(scene==='play')togglePause()});
function wpos(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{e.preventDefault();const p=wpos(e),i=p.x<W/2?0:1;if(Object.values(touch).some(o=>o.i===i))return;touch[e.pointerId]={i,ax:p.x,ay:p.y,x:p.x,y:p.y};try{cv.setPointerCapture(e.pointerId)}catch(_){}unlock()});
cv.addEventListener('pointermove',e=>{const o=touch[e.pointerId];if(o){const p=wpos(e);o.x=p.x;o.y=p.y}});
const up=e=>{delete touch[e.pointerId]};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

function togglePause(){if(NET)return;if(scene==='play'){scene='pause';$('pause').classList.remove('hide')}else if(scene==='pause'){scene='play';$('pause').classList.add('hide');last=performance.now()}}
function start(){
 unlock();netStart();scene='play';t=0;score=0;caught=0;tTog=0;kisses=0;lives=5;shake=0;nextHeart=0;nextCloud=2;nextStar=12;hearts=[];clouds=[];star=null;parts=[];pops=[];msg='';
 P[0].x=W/2-110;P[1].x=W/2+110;P.forEach(p=>{p.y=H*.68;p.vx=p.vy=0;p.inv=0});
 ['menu','over','pause','lobby'].forEach(i=>$(i).classList.add('hide'));if(!NET)$('pbtn').classList.remove('hide');$('again').textContent='Play again';for(const k in touch)delete touch[k];last=performance.now();tone(660,.15,'triangle');
}
$('go').onclick=start;$('again').onclick=()=>{if(NET&&!NET.host){NET.room.presence({rq:Date.now()}).catch(()=>{});$('again').textContent='Asking your partner…'}else start()};
$('online').onclick=goOnline;$('r0').onclick=()=>pick(0);$('r1').onclick=()=>pick(1);
$('lback').onclick=()=>{if(NET){NET.room.presence({role:null,p:null,w:null,rq:null}).catch(()=>{});NET=null}if(PEERO){try{PEERO.destroy()}catch(e){}PEERO=null}scene='menu';$('lobby').classList.add('hide');$('menu').classList.remove('hide')};$('resume').onclick=togglePause;$('pbtn').onclick=togglePause;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='play')togglePause()});

// helpers
function pop(x,y,txt,col='#fff'){pops.push({x,y,txt,col,t:0})}
function burst(x,y,n,cols,kind='heart',sp=220){for(let i=0;i<n;i++){const a=R()*TAU,s=sp*(.3+R()*.8);
 parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:0,max:.7+R()*.7,c:cols[(R()*cols.length)|0],s:4+R()*7,kind})}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

function update(dt){
 t+=dt;const together=dist(P[0],P[1])<150;if(together)tTog+=dt;
 // move players
 const maps=[{u:'w',d:'s',l:'a',r:'d'},{u:'arrowup',d:'arrowdown',l:'arrowleft',r:'arrowright'}];
 P.forEach((p,i)=>{
  if(NET&&i!==NET.me){remote(p,dt);return}
  let ax=0,ay=0;const m=maps[i],m2=NET?maps[1-i]:m;
  if(keys[m.l]||keys[m2.l])ax--;if(keys[m.r]||keys[m2.r])ax++;if(keys[m.u]||keys[m2.u])ay--;if(keys[m.d]||keys[m2.d])ay++;
  for(const id in touch){const o=touch[id];if(NET||o.i===i){const dx=o.x-o.ax,dy=o.y-o.ay,d=Math.hypot(dx,dy);if(d>8){const k=Math.min(1,d/55);ax=dx/d*k;ay=dy/d*k}}}
  const l=Math.hypot(ax,ay);if(l>1){ax/=l;ay/=l}
  p.vx+=ax*2000*dt;p.vy+=ay*2000*dt;
  const f=Math.min(1,7*dt);p.vx-=p.vx*f;p.vy-=p.vy*f;
  const sp=Math.hypot(p.vx,p.vy),mx=320;if(sp>mx){p.vx*=mx/sp;p.vy*=mx/sp}
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  p.x=Math.max(26,Math.min(W-26,p.x));p.y=Math.max(60,Math.min(H-26,p.y));
  p.inv=Math.max(0,p.inv-dt);p.hurt=Math.max(0,p.hurt-dt);p.blink-=dt;if(p.blink<-.12)p.blink=2+R()*3;
 });
 if(NET&&!NET.host){guestStep(dt);return}
 // spawn hearts
 nextHeart-=dt;
 if(nextHeart<=0&&hearts.length<9){nextHeart=.9+R()*.8;const gold=R()<.08;
  hearts.push({x:60+R()*(W-120),y:100+R()*(H-160),t:0,life:9,gold,ph:R()*TAU})}
 // spawn clouds
 nextCloud-=dt;
 if(nextCloud<=0){nextCloud=Math.max(.85,2.8-t*.022);
  const side=(R()*4)|0,r=30+R()*18,sp=70+Math.min(90,t*1.1)+R()*40;let x,y,a;
  if(side===0){x=-r;y=R()*H;a=0}else if(side===1){x=W+r;y=R()*H;a=Math.PI}else if(side===2){x=R()*W;y=-r;a=Math.PI/2}else{x=R()*W;y=H+r;a=-Math.PI/2}
  const tg=P[(R()*2)|0];a=Math.atan2(tg.y-y,tg.x-x)+(R()-.5)*.8;
  clouds.push({x,y,r,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,ph:R()*TAU,age:0})}
 // star
 nextStar-=dt;
 if(nextStar<=0&&!star){nextStar=15;star={x:200+R()*(W-400),y:150+R()*(H-300),t:0,life:10,prog:0};E(4,star.x,star.y);pop(star.x,star.y-60,'Phoool + Bhondu, quick!','#ffc94d');tone(988,.25,'triangle')}
 // hearts collect
 for(let i=hearts.length-1;i>=0;i--){const h=hearts[i];h.t+=dt;
  if(h.t>h.life){hearts.splice(i,1);continue}
  for(const p of P){if(Math.hypot(p.x-h.x,p.y-h.y)<40){
    const v=(h.gold?50:10)*(together?2:1);score+=v;caught++;sCollect(together);
    E(1,h.x,h.y,v,together?1:0);pop(h.x,h.y-10,'+'+v+(together?' ×2':''),together?'#ffd0e0':'#fff');
    burst(h.x,h.y,together?18:10,h.gold?['#ffc94d','#fff3b0']:[p.c2,p.c1,'#fff']);hearts.splice(i,1);break}}}
 // clouds
 for(let i=clouds.length-1;i>=0;i--){const c=clouds[i];c.age+=dt;c.x+=c.vx*dt+Math.sin(c.age*2+c.ph)*30*dt;c.y+=c.vy*dt;
  if(c.x<-120||c.x>W+120||c.y<-120||c.y>H+120){clouds.splice(i,1);continue}
  for(const p of P){const d=Math.hypot(p.x-c.x,p.y-c.y);
   if(p.inv<=0&&d<c.r*.85+20){p.inv=1.8;p.hurt=.6;lives--;shake=14;hitFlash=.35;sHurt();
    const a=Math.atan2(p.y-c.y,p.x-c.x);p.vx=Math.cos(a)*520;p.vy=Math.sin(a)*520;E(2,p.x,p.y,P.indexOf(p),Math.round(a*100));
    burst(p.x,p.y,16,['#7a2a4a','#ff3d78','#3a1a5a'],'dot',260);pop(p.x,p.y-40,'Ouch!','#ff9bbb');
    if(lives<=0){end();return}}}}
 // star logic
 if(star){star.t+=dt;const both=P.every(p=>Math.hypot(p.x-star.x,p.y-star.y)<70);
  star.prog=both?Math.min(1,star.prog+dt/1.6):Math.max(0,star.prog-dt*.6);
  if(star.prog>=1){score+=150;kisses++;lives=Math.min(5,lives+1);sWin();shake=8;
   clouds.forEach(c=>burst(c.x,c.y,10,['#fff','#ffe9a8'],'dot',200));clouds=[];
   burst(star.x,star.y,60,['#ffc94d','#ff5d8f','#4cc3ff','#fff'],'heart',360);
   E(3,star.x,star.y);pop(star.x,star.y-50,'Kiss! +150','#ffc94d');msg='Sky cleared!';msgT=1.8;star=null}
  else if(star.t>star.life){star=null}}
 // together sparkles
 heartSpark-=dt;
 if(together&&heartSpark<=0){heartSpark=.28;const mx=(P[0].x+P[1].x)/2,my=(P[0].y+P[1].y)/2;
  parts.push({x:mx,y:my,vx:(R()-.5)*40,vy:-50-R()*30,life:0,max:1.1,c:'#ff8fb3',s:6,kind:'heart'})}
 score+=0;msgT-=dt;
 if(hitFlash>0)hitFlash-=dt;
 shake=Math.max(0,shake-dt*30);
}
// ---------- online play (two devices) ----------
function E(ty,x,y,a,b){if(!NET||!NET.host)return;NET.evs.push([++NET.eid,ty,x|0,y|0,a|0,b|0]);if(NET.evs.length>10)NET.evs.shift()}
function netStart(){if(!NET)return;NET.started=true;NET.lost=0;
 if(NET.host){NET.g=Date.now()%1000000000;NET.evs=[];NET.eid=0;NET.over=0;NET.lrq=(NET.peer&&NET.peer.presence.rq)||0}
 else{NET.evs=[];NET.le=0;NET.lw=null}}
function remote(p,dt){const q=NET.peer&&NET.peer.presence.p;if(!q)return;const f=Math.min(1,14*dt);
 p.x+=(q[0]-p.x)*f;p.y+=(q[1]-p.y)*f;p.vx=q[2];p.vy=q[3];p.inv=Math.max(0,p.inv-dt);p.hurt=Math.max(0,p.hurt-dt);p.blink-=dt;if(p.blink<-.12)p.blink=2+R()*3}
function applyEv(e){const ty=e[1],x=e[2],y=e[3],a=e[4],b=e[5];
 if(ty===1){pop(x,y-10,'+'+a+(b?' ×2':''),b?'#ffd0e0':'#fff');burst(x,y,b?18:10,['#ff9bbb','#9fe0ff','#fff']);sCollect(!!b)}
 else if(ty===2){shake=14;hitFlash=.35;sHurt();burst(x,y,16,['#7a2a4a','#ff3d78','#3a1a5a'],'dot',260);pop(x,y-40,'Ouch!','#ff9bbb');const p=P[a];
  if(p){p.hurt=.6;if(a===NET.me){const an=b/100;p.vx=Math.cos(an)*520;p.vy=Math.sin(an)*520}}}
 else if(ty===3){shake=8;sWin();burst(x,y,60,['#ffc94d','#ff5d8f','#4cc3ff','#fff'],'heart',360);pop(x,y-50,'Kiss! +150','#ffc94d');msg='Sky cleared!';msgT=1.8}
 else if(ty===4){pop(x,y-60,'Phoool + Bhondu, quick!','#ffc94d');tone(988,.25,'triangle')}}
function guestStep(dt){
 const w=NET.hp&&NET.hp.presence.w;
 if(w&&w!==NET.lw&&w.g===NET.g){NET.lw=w;score=w.s;lives=w.l;t=w.t/10;
  hearts=w.h.map((a,i)=>({x:a[0],y:a[1],t:a[2]/10,life:9,gold:!!a[3],ph:i}));
  clouds=w.c.map((a,i)=>({x:a[0],y:a[1],r:a[2],vx:a[3],vy:a[4],ph:i,age:t}));
  star=w.st?{x:w.st[0],y:w.st[1],prog:w.st[2]/100,t:0,life:10}:null;
  P.forEach((p,i)=>{p.inv=w.iv[i]/10});
  w.e.forEach(e=>{if(e[0]>NET.le){NET.le=e[0];applyEv(e)}})}
 hearts.forEach(h=>h.t+=dt);clouds.forEach(c=>{c.x+=c.vx*dt;c.y+=c.vy*dt;c.age+=dt});if(star)star.t+=dt;
 shake=Math.max(0,shake-dt*30);if(hitFlash>0)hitFlash-=dt;msgT-=dt}
function guestOver(o){scene='over';score=o.s;caught=o.c;tTog=o.tt;kisses=o.k;t=o.t;$('pbtn').classList.add('hide');
 const nb=score>best;if(nb){best=score;try{localStorage.setItem('twohearts-best',best)}catch(e){}}buildLetter(nb);setTimeout(()=>$('over').classList.remove('hide'),500)}
function netSend(now){
 if(!NET||NET.me==null||now-NET.ls<40)return;NET.ls=now;const m=P[NET.me];
 const patch={role:NET.me,p:[m.x|0,m.y|0,m.vx|0,m.vy|0]};
 if(NET.host&&NET.started)patch.w={g:NET.g,s:score,l:lives,t:Math.round(t*10),h:hearts.map(h=>[h.x|0,h.y|0,Math.round(h.t*10),h.gold?1:0]),c:clouds.map(c=>[c.x|0,c.y|0,c.r|0,c.vx|0,c.vy|0]),st:star?[star.x|0,star.y|0,Math.round(star.prog*100)]:0,iv:P.map(p=>Math.round(p.inv*10)),e:NET.evs,o:NET.over||0};
 NET.room.presence(patch).catch(()=>{})}
function backToLobby(msg){NET.started=false;NET.g=null;NET.lost=0;NET.note=msg;scene='lobby';['over','pause'].forEach(i=>$(i).classList.add('hide'));$('pbtn').classList.add('hide');$('lobby').classList.remove('hide');NET.room.presence({w:null,rq:null}).catch(()=>{})}
function netTick(now){
 if(!NET)return;
 const ps=NET.room.peers(),mine=ps.find(p=>p.sameTab);if(!mine)return;
 const oth=ps.filter(p=>!p.isMe&&p.kind==='viewer'&&p.presence.role!=null);
 if(NET.me!=null&&oth.some(p=>p.presence.role===NET.me&&p.peer<mine.peer)){NET.me=null;NET.room.presence({role:null}).catch(()=>{});NET.note='That character was just taken.'}
 NET.peer=NET.me==null?null:(oth.find(p=>p.presence.role!==NET.me)||null);
 if(scene==='lobby'){
  $('r0').disabled=oth.some(p=>p.presence.role===0);$('r1').disabled=oth.some(p=>p.presence.role===1);
  const s=(NET.note?NET.note+' ':'')+(NET.me==null?'Pick your character.':(NET.me?'You’re Bhondu. ':'You’re Phoool. ')+(NET.peer?'Partner found!':'Waiting for your partner to open this page and pick the other one…'));
  if($('lstat').textContent!==s)$('lstat').textContent=s}
 if(!NET.peer){if(NET.started){NET.lost=NET.lost||now;if(now-NET.lost>3500)backToLobby('Your partner left.')}return}
 NET.lost=0;NET.host=mine.peer<NET.peer.peer;NET.hp=NET.host?mine:NET.peer;
 if(NET.host){if(scene==='lobby'||(scene==='over'&&(NET.peer.presence.rq||0)>NET.lrq))start()}
 else{const w=NET.hp.presence.w;if(w){if(w.g!==NET.g){NET.g=w.g;start()}else if(scene==='play'&&w.o)guestOver(w.o)}}}
function pick(r){if(!NET)return;unlock();NET.me=r;NET.note='';NET.room.presence({role:r}).catch(()=>{})}
let PEERO=null;
function makeRoom(myId){
 const r={local:{},remote:null,conn:null,myId,otherId:null,
  peers(){const a=[{sameTab:true,isMe:true,kind:'viewer',peer:myId,presence:r.local}];if(r.remote)a.push({sameTab:false,isMe:false,kind:'viewer',peer:r.otherId,presence:r.remote});return a},
  presence(patch){for(const k in patch){if(patch[k]===null)delete r.local[k];else r.local[k]=patch[k]}if(r.conn&&r.conn.open)r.conn.send(patch);return Promise.resolve()}};
 return r}
function startPeer(code,make){
 if(PEERO){try{PEERO.destroy()}catch(e){}}
 const id='twohearts-'+code;let done=false;const pr=new Peer(make?id:undefined);PEERO=pr;
 const bind=(conn,otherId,myId)=>{
  const room=makeRoom(myId);room.conn=conn;room.otherId=otherId;
  conn.on('open',()=>{if(done){conn.close();return}done=true;room.remote={};conn.send(room.local);mkNet(room)});
  conn.on('data',m=>{if(!room.remote)room.remote={};for(const k in m){if(m[k]===null)delete room.remote[k];else room.remote[k]=m[k]}});
  const gone=()=>{room.remote=null;done=false};conn.on('close',gone);conn.on('error',gone)};
 pr.on('open',myId=>{
  if(make){$('lstat').textContent='Room code: '+code+'. Send it to your partner and wait…';pr.on('connection',c=>bind(c,c.peer,myId))}
  else bind(pr.connect(id,{reliable:true}),id,myId)});
 pr.on('error',e=>{$('lstat').textContent=e.type==='unavailable-id'?'That code is taken. Try again.':e.type==='peer-unavailable'?'No room with that code. Check it and try again.':'Connection problem ('+e.type+'). Try again.'})}
$('mk').onclick=()=>{unlock();startPeer(Math.random().toString(36).replace(/[^a-z0-9]/g,'').slice(0,4).toUpperCase().padEnd(4,'X'),true)};
$('jn').onclick=()=>{const c=$('code').value.trim().toUpperCase();if(c.length<4){$('lstat').textContent='Type the 4-character code first.';return}unlock();$('lstat').textContent='Connecting to '+c+'…';startPeer(c,false)};
$('code').onkeydown=e=>{if(e.key==='Enter')$('jn').click()};
function mkNet(room){NET={room,me:null,host:false,peer:null,hp:null,g:null,evs:[],eid:0,le:0,lw:null,lrq:0,ls:0,lost:0,started:false,over:0,note:''};
 $('conn').classList.add('hide');$('roles').classList.remove('hide');$('r0').disabled=$('r1').disabled=false;$('lstat').textContent='Pick your character.'}
async function goOnline(){
 scene='lobby';['menu','over','pause'].forEach(i=>$(i).classList.add('hide'));$('lobby').classList.remove('hide');
 $('r0').disabled=$('r1').disabled=true;
 if(!window.claude){
  $('roles').classList.add('hide');
  if(!window.Peer){$('lstat').textContent='Could not load the online helper. Check your internet and reload the page.';return}
  $('conn').classList.remove('hide');$('lstat').textContent='Create a room and send the code to your partner, or join theirs.';return}
 $('lstat').textContent='Connecting…';
 const tm=setTimeout(()=>{if(!NET)$('lstat').textContent='Still connecting… open this page on claude.ai while signed in.'},8000);
 let room=null;try{room=await claude.use('room')}catch(e){}
 clearTimeout(tm);if(scene!=='lobby'||NET)return;
 if(!room){$('lstat').textContent='Online play needs the Claude app or claude.ai, with your partner invited to this page.';return}
 mkNet(room)}

function buildLetter(nb){
 const mins=Math.floor(t/60),secs=Math.round(t%60),pct=t>0?Math.round(tTog/t*100):0;
 const tier=score<250?"We didn’t get far this time, but every heart we caught, we caught side by side.":score<900?"You two make a pretty great team. The clouds never stood a chance against all that teamwork.":"Okay, this was unreal. You moved like one heart with four legs, and the whole sky noticed.";
 const L=['Dear Phoool &amp; Bhondu,',
  `You lasted ${mins?mins+'m ':''}${secs}s out there and stayed close for ${pct}% of it. Together you caught ${caught} heart${caught===1?'':'s'}${kisses?' and shared '+kisses+' golden kiss'+(kisses>1?'es':''):''}. Final score: <b>${score}</b>.${nb?' A new personal best!':''}`,
  tier,
  'The storm clouds were only grumpy because they had nobody to hold on to. Lucky for you, you’ve got each other.',
  'Always rooting for you two,<br><span class="sig">Two Hearts 💗</span>'];
 $('letter').innerHTML=L.map((x,i)=>`<p style="animation-delay:${.5+i*.9}s">${x}</p>`).join('')+`<p class="ps" contenteditable="true" spellcheck="false" data-ph="P.S. tap here to write your own note…" style="animation-delay:${.5+L.length*.9}s"></p>`;
}
function end(){
 scene='over';$('pbtn').classList.add('hide');if(NET)NET.over={s:score,c:caught,tt:Math.round(tTog),k:kisses,t:Math.round(t)};const nb=score>best;if(nb){best=score;try{localStorage.setItem('twohearts-best',best)}catch(e){}}
 buildLetter(nb);
 setTimeout(()=>$('over').classList.remove('hide'),500);
}

// drawing
function heart(x,y,s,fill){ctx.beginPath();ctx.moveTo(x,y+s*.9);ctx.bezierCurveTo(x-s*1.3,y,x-s*.9,y-s*.9,x,y-s*.35);ctx.bezierCurveTo(x+s*.9,y-s*.9,x+s*1.3,y,x,y+s*.9);ctx.fillStyle=fill;ctx.fill()}
function bg(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a0f3a');g.addColorStop(.55,'#6a2c70');g.addColorStop(1,'#ff8a6b');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const sg=ctx.createRadialGradient(W/2,H+40,10,W/2,H+40,520);sg.addColorStop(0,'rgba(255,214,140,.7)');sg.addColorStop(1,'rgba(255,214,140,0)');
 ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);
 bgStars.forEach(s=>{ctx.globalAlpha=.4+.6*Math.abs(Math.sin(s.p+performance.now()/900));ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,TAU);ctx.fill()});
 ctx.globalAlpha=.13;
 bgHearts.forEach(h=>{h.y-=h.v*(1/60);if(h.y<-30){h.y=H+30;h.x=R()*W}heart(h.x+Math.sin(performance.now()/1500+h.p)*14,h.y,h.s,'#fff')});
 ctx.globalAlpha=1;
 // hills
 ctx.fillStyle='rgba(40,12,60,.55)';ctx.beginPath();ctx.moveTo(0,H);
 for(let x=0;x<=W;x+=40)ctx.lineTo(x,H-40-Math.sin(x/130)*22-Math.sin(x/47)*6);ctx.lineTo(W,H);ctx.fill();
}
function drawCloud(c){
 ctx.save();ctx.translate(c.x,c.y);const r=c.r,w=Math.sin(c.age*5)*2;
 ctx.shadowColor='rgba(120,40,160,.7)';ctx.shadowBlur=22;
 ctx.fillStyle='#3c2459';
 [[-.7,.2,.65],[.7,.2,.65],[-.3,-.35,.75],[.35,-.3,.7],[0,.1,.95]].forEach(([x,y,s])=>{ctx.beginPath();ctx.arc(x*r,y*r+w,s*r*.75,0,TAU);ctx.fill()});
 ctx.shadowBlur=0;
 ctx.fillStyle='#fff';[-1,1].forEach(s=>{ctx.beginPath();ctx.arc(s*r*.3,-r*.05,r*.17,0,TAU);ctx.fill()});
 ctx.fillStyle='#1a0f2a';[-1,1].forEach(s=>{ctx.beginPath();ctx.arc(s*r*.3,-r*.02,r*.08,0,TAU);ctx.fill()});
 ctx.strokeStyle='#1a0f2a';ctx.lineWidth=3;ctx.lineCap='round';
 [-1,1].forEach(s=>{ctx.beginPath();ctx.moveTo(s*r*.5,-r*.38);ctx.lineTo(s*r*.12,-r*.22);ctx.stroke()});
 ctx.beginPath();ctx.arc(0,r*.5,r*.2,Math.PI*1.15,Math.PI*1.85);ctx.stroke();
 ctx.restore();
}
function drawStar(s){
 const k=1+Math.sin(performance.now()/200)*.08,r=32*k;
 ctx.save();ctx.translate(s.x,s.y);
 const g=ctx.createRadialGradient(0,0,10,0,0,110);g.addColorStop(0,'rgba(255,214,100,.55)');g.addColorStop(1,'rgba(255,214,100,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,110,0,TAU);ctx.fill();
 ctx.rotate(performance.now()/1500);ctx.fillStyle='#ffc94d';ctx.strokeStyle='#fff3b0';ctx.lineWidth=4;ctx.beginPath();
 for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.5:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}ctx.closePath();ctx.fill();ctx.stroke();
 ctx.rotate(-performance.now()/1500);
 ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.arc(0,0,60,-Math.PI/2,-Math.PI/2+TAU*s.prog);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,70,0,TAU);ctx.stroke();
 ctx.restore();
}
function drawPlayer(p,o,together){
 if(p.inv>0&&Math.floor(p.inv*14)%2)ctx.globalAlpha=.4;
 const sq=1+Math.min(.15,Math.hypot(p.vx,p.vy)/2200),bob=Math.sin(performance.now()/180+p.name)*2;
 ctx.save();ctx.translate(p.x,p.y+bob);
 ctx.fillStyle='rgba(20,5,40,.3)';ctx.beginPath();ctx.ellipse(0,26-bob,22,7,0,0,TAU);ctx.fill();
 ctx.scale(1/sq,sq);
 if(together){ctx.shadowColor=p.c2;ctx.shadowBlur=26}
 const g=ctx.createRadialGradient(-8,-10,4,0,0,28);g.addColorStop(0,p.c1);g.addColorStop(1,p.c2);
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,24,0,TAU);ctx.fill();ctx.shadowBlur=0;
 // ears/antenna heart
 heart(0,-32,7,p.c2);
 // cheeks
 ctx.fillStyle='rgba(255,255,255,.35)';[-1,1].forEach(s=>{ctx.beginPath();ctx.ellipse(s*14,6,5,3.2,0,0,TAU);ctx.fill()});
 // eyes look at partner
 const a=Math.atan2(o.y-p.y,o.x-p.x),ox=Math.cos(a)*2.6,oy=Math.sin(a)*2.6;
 if(p.blink<0){ctx.strokeStyle='#2a1238';ctx.lineWidth=2.5;ctx.lineCap='round';[-1,1].forEach(s=>{ctx.beginPath();ctx.moveTo(s*8-4,-4);ctx.lineTo(s*8+4,-4);ctx.stroke()})}
 else[-1,1].forEach(s=>{ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(s*8,-4,5.5,6.5,0,0,TAU);ctx.fill();
  ctx.fillStyle='#2a1238';ctx.beginPath();ctx.arc(s*8+ox,-4+oy,3.2,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s*8+ox+1,-5+oy,1,0,TAU);ctx.fill()});
 ctx.strokeStyle='#2a1238';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.beginPath();
 if(p.hurt>0)ctx.arc(0,12,4,0,TAU);else if(together)ctx.arc(0,5,7,.15,Math.PI-.15);else ctx.arc(0,8,4.5,.2,Math.PI-.2);
 ctx.stroke();ctx.restore();ctx.globalAlpha=1;
 ctx.fillStyle='#fff';ctx.font='600 13px Fredoka,system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(p.label+(NET&&P[NET.me]===p?' (you)':''),p.x,p.y+44);
}
function hud(together){
 ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='700 40px Fredoka,system-ui,sans-serif';ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=8;
 ctx.fillText(score,W/2,46);ctx.shadowBlur=0;
 ctx.font='500 13px Fredoka,system-ui,sans-serif';ctx.globalAlpha=.8;ctx.fillText('Best '+best,W/2,64);ctx.globalAlpha=1;
 for(let i=0;i<5;i++){heart(32+i*34,34,12,i<lives?'#ff5d8f':'rgba(255,255,255,.2)')}
 if(together){ctx.fillStyle='#ff5d8f';const w=120,x=W-w-24,y=20;ctx.beginPath();ctx.roundRect(x,y,w,30,15);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='700 15px Fredoka,system-ui,sans-serif';ctx.fillText('Together ×2',x+w/2,40)}
 if(msgT>0){ctx.globalAlpha=Math.min(1,msgT);ctx.fillStyle='#fff3b0';ctx.font='700 34px Fredoka,system-ui,sans-serif';ctx.fillText(msg,W/2,H/2-120);ctx.globalAlpha=1}
}
function draw(){
 ctx.setTransform(S*DPR,0,0,S*DPR,0,0);
 ctx.save();
 if(shake>0)ctx.translate((R()-.5)*shake,(R()-.5)*shake);
 bg();
 const [a,b]=P,together=dist(a,b)<150&&scene!=='menu'&&scene!=='lobby';
 if(scene!=='menu'&&scene!=='lobby'){
  // aura + ribbon
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,d=dist(a,b);
  if(together){const g=ctx.createRadialGradient(mx,my,10,mx,my,d/2+70);g.addColorStop(0,'rgba(255,140,180,.35)');g.addColorStop(1,'rgba(255,140,180,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(mx,my,d/2+70,0,TAU);ctx.fill()}
  const lg=ctx.createLinearGradient(a.x,a.y,b.x,b.y);lg.addColorStop(0,'#ff5d8f');lg.addColorStop(1,'#4cc3ff');
  ctx.strokeStyle=lg;ctx.globalAlpha=together?.95:Math.max(.12,1-(d-150)/260);ctx.lineWidth=together?5:2.5;ctx.setLineDash(together?[]:[8,10]);ctx.lineCap='round';
  ctx.beginPath();const n=20;for(let i=0;i<=n;i++){const u=i/n,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u+Math.sin(u*Math.PI)*Math.sin(performance.now()/250+u*6)*(together?7:3);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  if(star)drawStar(star);
  hearts.forEach(h=>{const k=h.t<.3?h.t/.3:1,fade=h.life-h.t<2?(Math.sin(h.t*14)>0?1:.35):1,bob=Math.sin(performance.now()/300+h.ph)*5;
   ctx.globalAlpha=fade;const s=(h.gold?17:13)*k*(1+Math.sin(performance.now()/160+h.ph)*.07);
   ctx.shadowColor=h.gold?'#ffc94d':'#ff5d8f';ctx.shadowBlur=18;
   heart(h.x,h.y+bob,s,h.gold?'#ffc94d':'#ff5d8f');ctx.shadowBlur=0;
   ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.ellipse(h.x-s*.45,h.y+bob-s*.35,s*.2,s*.12,-.6,0,TAU);ctx.fill();ctx.globalAlpha=1});
  clouds.forEach(drawCloud);
  drawPlayer(a,b,together);drawPlayer(b,a,together);
  parts.forEach(q=>{const k=1-q.life/q.max;ctx.globalAlpha=Math.max(0,k);if(q.kind==='heart')heart(q.x,q.y,q.s*k+2,q.c);else{ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,q.s*k,0,TAU);ctx.fill()}});ctx.globalAlpha=1;
  pops.forEach(o=>{ctx.globalAlpha=Math.max(0,1-o.t/1.1);ctx.fillStyle=o.col;ctx.font='700 22px Fredoka,system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(o.txt,o.x,o.y-o.t*45)});ctx.globalAlpha=1;
  for(const id in touch){const o=touch[id],c=P[NET?NET.me:o.i].c2,dx=o.x-o.ax,dy=o.y-o.ay,d=Math.hypot(dx,dy)||1,k=Math.min(d,55)/d;ctx.globalAlpha=.55;ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.arc(o.ax,o.ay,55,0,TAU);ctx.stroke();ctx.fillStyle=c;ctx.beginPath();ctx.arc(o.ax+dx*k,o.ay+dy*k,24,0,TAU);ctx.fill();ctx.globalAlpha=1}
  if(TOUCH&&t<7){ctx.globalAlpha=Math.min(1,7-t);ctx.fillStyle='#fff';ctx.font='600 16px Fredoka,system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(NET?'Drag anywhere to move':'Phoool drags on the left · Bhondu on the right',W/2,H-24);ctx.globalAlpha=1}
  hud(together);
 } else {
  // menu: gentle idle
  drawPlayer(a,b,true);drawPlayer(b,a,true);
 }
 ctx.restore();
 if(hitFlash>0){ctx.fillStyle='rgba(255,60,100,'+hitFlash*.5+')';ctx.fillRect(0,0,W,H)}
}
let last=performance.now();
function loop(now){
 const dt=Math.min(.033,(now-last)/1000);last=now;
 if(scene==='menu'||scene==='lobby'){const k=now/900;P[0].x=W/2-60+Math.sin(k)*40;P[0].y=H*.8+Math.cos(k)*10;P[1].x=W/2+60-Math.sin(k)*40;P[1].y=H*.8+Math.sin(k)*10}
 netTick(now);
 if(scene==='play')update(dt);
 netSend(now);
 if(scene==='play'||scene==='over'){
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.life+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=420*dt;q.vx*=.99;if(q.life>q.max)parts.splice(i,1)}
  for(let i=pops.length-1;i>=0;i--){pops[i].t+=dt;if(pops[i].t>1.1)pops.splice(i,1)}
 }
 if(scene==='over'){shake=Math.max(0,shake-dt*30)}
 draw();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();