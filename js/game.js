'use strict';
const VERSION='0.1';
const $=s=>document.querySelector(s);
const cv=$('#game'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){const r=cv.parentElement.getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
addEventListener('resize',resize);
new ResizeObserver(()=>resize()).observe(cv.parentElement);

const RES={scrap:['🔩','Scrap'],ice:['🧊','Ice'],polymer:['🧪','Polymer'],circuit:['💾','Electronics'],food:['🍱','Food pack'],o2tank:['🫧','O₂ canister'],water:['💧','Water'],meal:['🍲','Meal']};
const DEBRIS=[['scrap',.30],['ice',.20],['polymer',.17],['circuit',.10],['food',.12],['o2tank',.11]];
const RECIPES=[
 {id:'tile',ic:'🟦',name:'Hull tile',desc:'Expand platform (then tap a glowing edge)',cost:{scrap:2,polymer:1}},
 {id:'solar',ic:'☀️',name:'Solar panel',desc:'+power regen. Needs a free tile',cost:{scrap:3,circuit:1},device:1},
 {id:'o2rec',ic:'🌿',name:'O₂ recycler',desc:'Slow O₂ regen, uses power',cost:{scrap:2,polymer:2,circuit:1},device:1},
 {id:'purifier',ic:'🚰',name:'Water purifier',desc:'Turns ice → water over time',cost:{scrap:2,polymer:1},device:1},
 {id:'storage',ic:'📦',name:'Storage crate',desc:'+score, keeps loot tidy',cost:{scrap:2},device:1},
 {id:'thruster',ic:'🔥',name:'Thruster',desc:'Drift faster: more debris, reach derelicts',cost:{scrap:4,circuit:2},device:1},
 {id:'spear',ic:'🔱',name:'Harpoon',desc:'Fight the void shark',cost:{scrap:2,polymer:1}},
 {id:'meal',ic:'🍲',name:'Cook meal',desc:'Food pack + water → meal',cost:{food:1,water:1}},
];
let S;
function fresh(){return{v:VERSION,sol:1,t:0.35,playing:false,paused:false,dead:false,
 stats:{hp:100,food:82,water:78,o2:90,power:70},
 inv:{scrap:3,ice:1,polymer:1,circuit:0,food:1,o2tank:1,water:1,meal:0},
 tiles:{'0,0':1,'1,0':1,'-1,0':1,'0,1':1,'0,-1':1},devices:{},hasSpear:false,
 score:0,hooked:0,built:0,sharkKills:0,derelicts:0,best:+(localStorage.getItem('survival-best')||0),
 px:0,py:0,log:[]};}
function save(){try{localStorage.setItem('survival-save',JSON.stringify({...S,playing:false}));}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem('survival-save'));if(s&&s.tiles&&!s.dead)return Object.assign(fresh(),s);}catch(e){}return null;}
S=load()||fresh();

let debris=[],stars=[],hook=null,shark=null,derelict=null,flare=0,meteorT=18,spawnT=1,derelictT=55,tab='hook',buildMode=false,last=performance.now(),toastT=0;
for(let i=0;i<140;i++)stars.push({x:Math.random(),y:Math.random(),r:Math.random()*1.6+.4,tw:Math.random()*6});
const TILE=54;
const cx=()=>W/2, cy=()=>H/2;
const tileXY=(gx,gy)=>[cx()+gx*TILE,cy()+gy*TILE];
function log(m){S.log.unshift(m);S.log=S.log.slice(0,4);$('#log').innerHTML=S.log.join('<br>');}
function toast(m){const t=$('#toast');t.textContent=m;t.style.opacity=1;toastT=2.2;}
function canPay(c){return Object.entries(c).every(([k,n])=>S.inv[k]>=n);}
function pay(c){for(const[k,n]of Object.entries(c))S.inv[k]-=n;}
function costStr(c){return Object.entries(c).map(([k,n])=>`${RES[k][0]}×${n}`).join(' ');}
function deviceCount(id){return Object.values(S.devices).filter(d=>d===id).length;}
function freeTiles(){return Object.keys(S.tiles).filter(k=>!S.devices[k]);}

function spawnDebris(){
 let r=Math.random(),type='scrap';for(const[t,p]of DEBRIS){if(r<p){type=t;break;}r-=p;}
 const speed=22+Math.random()*26+deviceCount('thruster')*7;
 debris.push({type,x:-40,y:30+Math.random()*(H-60),vx:speed,vy:(Math.random()-.5)*10,rot:Math.random()*6,vr:(Math.random()-.5)*1.4,id:Math.random()});
}
function edges(){const out=[],seen=new Set();
 for(const k of Object.keys(S.tiles)){const[x,y]=k.split(',').map(Number);
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nk=`${x+dx},${y+dy}`;
   if(!S.tiles[nk]&&!seen.has(nk)){seen.add(nk);out.push([x+dx,y+dy]);}}}return out;}

function throwHook(x,y){
 if(hook||!S.playing||S.paused)return;
 hook={x:cx()+S.px*TILE,y:cy()+S.py*TILE,tx:x,ty:y,state:'out',caught:null};
}
function collect(d){
 const n=d.type==='scrap'?2:1;S.inv[d.type]+=n;S.hooked++;S.score+=10;
 toast(`${RES[d.type][0]} +${n} ${RES[d.type][1]}`);log(`Hooked ${RES[d.type][1]} ×${n}.`);
}
function useItem(id){
 if(id==='food'&&S.inv.food>0){S.inv.food--;S.stats.food=Math.min(100,S.stats.food+26);toast('🍱 +26 food');}
 else if(id==='meal'&&S.inv.meal>0){S.inv.meal--;S.stats.food=Math.min(100,S.stats.food+48);S.stats.hp=Math.min(100,S.stats.hp+8);toast('🍲 +48 food, +8 HP');}
 else if(id==='water'&&S.inv.water>0){S.inv.water--;S.stats.water=Math.min(100,S.stats.water+34);toast('💧 +34 water');}
 else if(id==='ice'&&S.inv.ice>0){S.inv.ice--;S.stats.water=Math.min(100,S.stats.water+10);toast('🧊 Melted: +10 water');}
 else if(id==='o2tank'&&S.inv.o2tank>0){S.inv.o2tank--;S.stats.o2=Math.min(100,S.stats.o2+42);toast('🫧 +42 O₂');}
 else return;renderPanel();save();
}
function craft(r){
 if(!canPay(r.cost))return;
 if(r.id==='tile'){pay(r.cost);buildMode=true;toast('Tap a glowing edge to place hull');log('Hull tile ready — tap a glowing platform edge.');renderPanel();return;}
 if(r.device&&!freeTiles().length){toast('No free tile — expand first!');return;}
 pay(r.cost);S.built++;S.score+=25;
 if(r.device){const k=freeTiles()[Math.floor(Math.random()*freeTiles().length)];S.devices[k]=r.id;log(`${r.ic} ${r.name} installed.`);}
 else if(r.id==='spear'){S.hasSpear=true;log('🔱 Harpoon ready. Tap the void shark to fight it!');}
 else if(r.id==='meal'){S.inv.meal++;log('🍲 Meal cooked.');}
 toast(`${r.ic} ${r.name}`);renderPanel();save();
}
function placeTile(gx,gy){
 S.tiles[`${gx},${gy}`]=1;buildMode=false;S.built++;S.score+=20;
 toast('🟦 Platform expanded');log('New hull tile locked in.');renderPanel();save();
}
function lootDerelict(){
 if(!derelict)return;
 const loot={scrap:3,circuit:2,food:2,o2tank:1,polymer:2};
 for(const[k,n]of Object.entries(loot))S.inv[k]+=n;
 S.derelicts++;S.score+=120;derelict=null;derelictT=70+Math.random()*50;
 toast('🛰️ Derelict looted!');log('Looted derelict: 🔩×3 💾×2 🍱×2 🫧×1 🧪×2');renderPanel();save();
}
function hitShark(){
 if(!shark)return;
 if(S.hasSpear){shark.hp-=34;toast(`🔱 Shark HP ${Math.max(0,shark.hp)}`);
  if(shark.hp<=0){shark=null;S.sharkKills++;S.score+=150;S.inv.food+=2;toast('🦈 Void shark driven off! +🍱×2');log('Void shark defeated. It dropped food packs.');}}
 else toast('You need a harpoon! (Craft tab)');
 renderPanel();save();
}
function die(cause){
 S.dead=true;S.playing=false;
 const days=S.sol;S.best=Math.max(S.best,S.score);localStorage.setItem('survival-best',S.best);
 localStorage.removeItem('survival-save');
 showOverlay(`<h1>💀 Lost to the void</h1><p>${cause}</p>
 <p>Survived <b>${days} sol${days>1?'s':''}</b> · Score <b>${S.score}</b> · Best <b>${S.best}</b><br>
 Debris hooked ${S.hooked} · Built ${S.built} · Sharks beaten ${S.sharkKills} · Derelicts looted ${S.derelicts}</p>
 <button class="big" id="ovBtn">▶ New run</button>`);
 $('#ovBtn').onclick=()=>{S=fresh();debris=[];shark=null;derelict=null;start();};
}
function showOverlay(html){const o=$('#overlay');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='flex';}
function hideOverlay(){$('#overlay').style.display='none';}
function start(){S.playing=true;S.paused=false;hideOverlay();log('Drifting. Hook debris to survive.');renderPanel();save();}

function update(dt){
 if(!S.playing||S.paused)return;
 S.t+=dt/150; if(S.t>=1){S.t-=1;S.sol++;S.score+=50;toast(`🌅 Sol ${S.sol}`);log(`Sol ${S.sol}. The drift continues.`);save();}
 const st=S.stats, solar=deviceCount('solar'), rec=deviceCount('o2rec'), pur=deviceCount('purifier');
 st.food-=dt*0.55; st.water-=dt*0.7; st.o2-=dt*0.62;
 st.power+=dt*(solar*1.5-0.35-rec*0.5-pur*0.35);
 if(rec&&st.power>0)st.o2+=dt*rec*0.85;
 if(pur&&st.power>0&&S.inv.ice>0){S._pur=(S._pur||0)+dt;if(S._pur>9){S._pur=0;S.inv.ice--;S.inv.water++;log('🚰 Purifier: ice → water.');renderPanel();}}
 if(flare>0){flare-=dt;st.power-=dt*2.2;}
 for(const k in st)st[k]=Math.max(0,Math.min(100,st[k]));
 if(st.food<=0||st.water<=0||st.o2<=0)st.hp-=dt*2.4; else if(st.food>40&&st.water>40)st.hp=Math.min(100,st.hp+dt*0.5);
 if(st.hp<=0){die(st.o2<=0?'Your oxygen ran out among the stars.':st.water<=0?'Thirst claimed you on the drift.':'Starvation on a platform of scrap.');return;}

 spawnT-=dt; if(spawnT<=0){spawnDebris();spawnT=Math.max(1.1,2.6-deviceCount('thruster')*.35)+Math.random()*1.6;}
 for(const d of debris){d.x+=d.vx*dt;d.y+=d.vy*dt;d.rot+=d.vr*dt;
  if(d.y<24||d.y>H-24)d.vy*=-1;}
 debris=debris.filter(d=>d.x<W+50);

 if(hook){
  const hx=cx()+S.px*TILE,hy=cy()+S.py*TILE;
  const tgt=hook.state==='out'?[hook.tx,hook.ty]:[hx,hy];
  const dx=tgt[0]-hook.x,dy=tgt[1]-hook.y,dist=Math.hypot(dx,dy),sp=520*dt;
  if(dist<sp+4){hook.x=tgt[0];hook.y=tgt[1];
   if(hook.state==='out'){
    const d=debris.find(d=>Math.hypot(d.x-hook.x,d.y-hook.y)<46);
    if(d){hook.caught=d;debris=debris.filter(x=>x!==d);}
    hook.state='back';
   }else{if(hook.caught)collect(hook.caught);hook=null;renderPanel();save();}
  }else{hook.x+=dx/dist*sp;hook.y+=dy/dist*sp;
   if(hook.state==='out'){const d=debris.find(d=>Math.hypot(d.x-hook.x,d.y-hook.y)<34);
    if(d){hook.caught=d;debris=debris.filter(x=>x!==d);hook.state='back';}}}
  if(hook&&hook.caught){hook.caught.x=hook.x;hook.caught.y=hook.y;}
 }
 // hazards
 meteorT-=dt;
 if(meteorT<=0){meteorT=16+Math.random()*22;
  if(Math.random()<.45){const ks=Object.keys(S.tiles);
   if(ks.length>3){const k=ks[Math.floor(Math.random()*ks.length)];
    if(k!=='0,0'){delete S.tiles[k];delete S.devices[k];toast('☄️ Micrometeorite smashed a tile!');log('☄️ Micrometeorite destroyed a hull tile.');}}
   else{st.hp-=8;toast('☄️ Micrometeorite hit! -8 HP');}}
  else{flare=8;toast('🌞 Solar flare! Power draining');log('🌞 Solar flare — power draining fast.');}
  renderPanel();save();}
 if(!shark&&Math.random()<dt*0.008&&S.sol>=1&&S.t>0.25){
  shark={ang:Math.random()*6.28,hp:100,biteT:6};toast('🦈 Void shark circling!');log('🦈 A void shark is circling the platform!');}
 if(shark){shark.ang+=dt*.55;shark.biteT-=dt;
  if(shark.biteT<=0){shark.biteT=7;const ks=Object.keys(S.tiles).filter(k=>k!=='0,0');
   if(ks.length>2){const k=ks[Math.floor(Math.random()*ks.length)];delete S.tiles[k];delete S.devices[k];
    toast('🦈 Shark bit off a tile!');log('🦈 The void shark tore off a hull tile!');renderPanel();save();}
   else{st.hp-=10;toast('🦈 Shark bite! -10 HP');}}}
 derelictT-=dt;
 if(!derelict&&derelictT<=0){derelict={x:W+90,y:H*(0.25+Math.random()*.5)};toast('🛰️ Derelict station drifting by — tap it!');log('🛰️ Derelict in range. Tap it to dock and loot.');}
 if(derelict){derelict.x-=dt*(14+deviceCount('thruster')*6);if(derelict.x<-100){derelict=null;derelictT=60;log('The derelict drifted away…');}}
 if(toastT>0){toastT-=dt;if(toastT<=0)$('#toast').style.opacity=0;}
}
function draw(){
 const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,'#0a1030');g.addColorStop(.55,'#1a1450');g.addColorStop(1,'#3a1454');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // nebula + planet
 const rg=ctx.createRadialGradient(W*.82,H*.18,10,W*.82,H*.18,W*.55);
 rg.addColorStop(0,'rgba(255,140,90,.5)');rg.addColorStop(1,'rgba(255,140,90,0)');
 ctx.fillStyle=rg;ctx.fillRect(0,0,W,H);
 ctx.beginPath();ctx.arc(W*.86,H*.16,34,0,7);ctx.fillStyle='#ff9e64';ctx.fill();
 ctx.beginPath();ctx.arc(W*.86,H*.16,34,0,7);ctx.strokeStyle='rgba(255,220,180,.8)';ctx.lineWidth=3;ctx.stroke();
 ctx.beginPath();ctx.ellipse(W*.86,H*.16,52,13,-.35,0,7);ctx.strokeStyle='rgba(255,209,102,.75)';ctx.lineWidth=4;ctx.stroke();
 const now=performance.now()/700;
 for(const s of stars){ctx.globalAlpha=.45+.55*Math.abs(Math.sin(now+s.tw));ctx.fillStyle='#fff';
  ctx.beginPath();ctx.arc(s.x*W,s.y*H,s.r,0,7);ctx.fill();}
 ctx.globalAlpha=1;
 if(flare>0){ctx.fillStyle=`rgba(255,190,60,${.10+.06*Math.sin(now*4)})`;ctx.fillRect(0,0,W,H);}
 // derelict
 if(derelict){ctx.font='52px serif';ctx.textAlign='center';ctx.fillText('🛰️',derelict.x,derelict.y);
  ctx.font='bold 12px system-ui';ctx.fillStyle='#ffd166';ctx.fillText('TAP TO LOOT',derelict.x,derelict.y+34);}
 // build edges
 if(buildMode)for(const[gx,gy]of edges()){const[x,y]=tileXY(gx,gy);
  ctx.fillStyle=`rgba(80,255,170,${.25+.2*Math.sin(now*3)})`;
  ctx.strokeStyle='#50ffaa';ctx.lineWidth=2;
  roundRect(x-TILE/2+3,y-TILE/2+3,TILE-6,TILE-6,9);ctx.fill();ctx.stroke();}
 // tiles
 for(const k of Object.keys(S.tiles)){const[gx,gy]=k.split(',').map(Number);const[x,y]=tileXY(gx,gy);
  const tg=ctx.createLinearGradient(x,y-TILE/2,x,y+TILE/2);
  tg.addColorStop(0,'#8fa8d8');tg.addColorStop(.5,'#5b74b8');tg.addColorStop(1,'#3c4f8a');
  ctx.fillStyle=tg;roundRect(x-TILE/2+2,y-TILE/2+2,TILE-4,TILE-4,9);ctx.fill();
  ctx.strokeStyle='#cfe0ff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#ffd166';for(const[ox,oy]of[[-1,-1],[1,-1],[-1,1],[1,1]]){
   ctx.beginPath();ctx.arc(x+ox*(TILE/2-8),y+oy*(TILE/2-8),2.6,0,7);ctx.fill();}
  const dev=S.devices[k];
  if(dev){ctx.font='27px serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(RECIPES.find(r=>r.id===dev).ic,x,y+1);}}
 // debris
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(const d of debris){ctx.save();ctx.translate(d.x,d.y);ctx.rotate(Math.sin(d.rot)*.35);
  ctx.beginPath();ctx.arc(0,0,21,0,7);ctx.fillStyle='rgba(255,209,102,.16)';ctx.fill();
  ctx.strokeStyle='rgba(255,209,102,.65)';ctx.lineWidth=1.6;ctx.stroke();
  ctx.font='26px serif';ctx.fillText(RES[d.type][0],0,1);ctx.restore();}
 // shark
 if(shark){const R=Math.max(W,H)*.34,sx=cx()+Math.cos(shark.ang)*R,sy=cy()+Math.sin(shark.ang)*R*.72;
  shark.x=sx;shark.y=sy;ctx.save();ctx.translate(sx,sy);
  ctx.scale(Math.cos(shark.ang+1.57)<0?-1:1,1);ctx.font='46px serif';ctx.fillText('🦈',0,0);ctx.restore();
  ctx.fillStyle='#3a0d1c';roundRect(sx-26,sy-38,52,8,4);ctx.fill();
  ctx.fillStyle='#ff5470';roundRect(sx-26,sy-38,52*Math.max(0,shark.hp)/100,8,4);ctx.fill();}
 // hook
 if(hook){const hx=cx()+S.px*TILE,hy=cy()+S.py*TILE;
  ctx.strokeStyle='#ffe9ad';ctx.lineWidth=2.4;ctx.setLineDash([6,4]);
  ctx.beginPath();ctx.moveTo(hx,hy-14);ctx.lineTo(hook.x,hook.y);ctx.stroke();ctx.setLineDash([]);
  ctx.font='24px serif';ctx.fillText('🪝',hook.x,hook.y);
  if(hook.caught)ctx.fillText(RES[hook.caught.type][0],hook.x,hook.y+24);}
 // player
 const px=cx()+S.px*TILE,py=cy()+S.py*TILE+Math.sin(now*1.6)*3;
 ctx.beginPath();ctx.arc(px,py,25,0,7);ctx.fillStyle='rgba(120,220,255,.22)';ctx.fill();
 ctx.font='38px serif';ctx.fillText('🧑‍🚀',px,py);
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}

const STATMETA=[['hp','❤️ HP','#ff5470'],['food','🍱 Food','#ffb84d'],['water','💧 Water','#4dc3ff'],['o2','🫧 O₂','#7dffcb'],['power','⚡ Power','#ffd166']];
function renderStats(){
 $('#stats').innerHTML=STATMETA.map(([k,label,c])=>
  `<div class="stat"><b>${label} ${Math.round(S.stats[k])}</b><div class="bar"><i style="width:${S.stats[k]}%;background:${S.stats[k]<25?'#ff3355':c}"></i></div></div>`).join('');
 const hh=Math.floor(S.t*24),mm=Math.floor((S.t*24-hh)*60);
 $('#clock').textContent=`Sol ${S.sol} · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} · ⭐${S.score}`;
 $('#inv').innerHTML=Object.entries(S.inv).filter(([,n])=>n>0)
  .map(([k,n])=>`<span class="chip">${RES[k][0]} ${RES[k][1]} ×${n}</span>`).join('')||'<span class="chip">Empty — hook debris!</span>';
}
function renderPanel(){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 const p=$('#panel');
 if(tab==='hook'){p.innerHTML=`<div class="hint">🪝 <b>Tap debris</b> drifting past to grapple it in. Tap your platform to walk there. ${S.hasSpear?'Tap the 🦈 shark to harpoon it.':''} ${derelict?'Tap the 🛰️ derelict to loot it!':''}<br>Keep O₂, food and water up. Expand, craft life support, survive the drift.</div>`;}
 else if(tab==='build'||tab==='craft'){
  const list=RECIPES.filter(r=>tab==='build'?(r.id==='tile'||r.device):(r.id!=='tile'&&!r.device));
  p.innerHTML='<div class="grid">'+list.map(r=>
   `<button class="item" data-craft="${r.id}" ${canPay(r.cost)?'':'disabled'}><span class="ic">${r.ic}</span><span><b>${r.name}</b>${r.device&&deviceCount(r.id)?` ×${deviceCount(r.id)}`:''}<small>${r.desc}<br>${costStr(r.cost)}</small></span></button>`).join('')+'</div>';
  p.querySelectorAll('[data-craft]').forEach(b=>b.onclick=()=>craft(RECIPES.find(r=>r.id===b.dataset.craft)));
 }else{
  const usable=['food','meal','water','ice','o2tank'];
  p.innerHTML='<div class="grid">'+usable.map(id=>
   `<button class="item" data-use="${id}" ${S.inv[id]>0?'':'disabled'}><span class="ic">${RES[id][0]}</span><span><b>${RES[id][1]} ×${S.inv[id]}</b><small>${{food:'+26 food',meal:'+48 food, +8 HP',water:'+34 water',ice:'Melt: +10 water',o2tank:'+42 O₂'}[id]}</small></span></button>`).join('')+'</div>';
  p.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>useItem(b.dataset.use));
 }
 renderStats();
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderPanel();});
$('#btnPause').onclick=()=>{if(!S.playing)return;S.paused=!S.paused;$('#btnPause').textContent=S.paused?'▶':'⏸';toast(S.paused?'Paused':'Resumed');save();};
$('#btnHelp').onclick=()=>{const was=S.paused;S.paused=true;
 showOverlay(`<h1>🚀 Survival v${VERSION}</h1>
 <p><b>Raft, but in space.</b> You drift on a scrap platform. Debris floats past — tap it to grapple it in.</p>
 <p>🪝 Hook scrap, ice, polymer, electronics, food and O₂.<br>
 🔨 Expand hull tiles; install solar, O₂ recycler, purifier, thruster.<br>
 🍽 Eat, drink, breathe — stats drain constantly.<br>
 ☄️ Micrometeorites and solar flares hit without warning.<br>
 🦈 The void shark bites tiles off. Craft a harpoon, tap it to fight.<br>
 🛰️ Derelict stations drift by — tap to dock and loot.</p>
 <p>Permadeath. Score = survival. Run autosaves on this device.</p>
 <button class="big" id="ovBtn">${S.playing?'▶ Back to the drift':'▶ Start surviving'}</button>`);
 $('#ovBtn').onclick=()=>{S.paused=was;hideOverlay();if(!S.playing)start();};};

cv.addEventListener('pointerdown',e=>{
 if(!S.playing||S.paused)return;
 const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(derelict&&Math.hypot(x-derelict.x,y-derelict.y)<56){lootDerelict();return;}
 if(shark&&shark.x!==undefined&&Math.hypot(x-shark.x,y-shark.y)<52){hitShark();return;}
 if(buildMode){for(const[gx,gy]of edges()){const[tx,ty]=tileXY(gx,gy);
   if(Math.abs(x-tx)<TILE/2&&Math.abs(y-ty)<TILE/2){placeTile(gx,gy);return;}}
  toast('Tap a glowing green edge');return;}
 const gx=Math.round((x-cx())/TILE),gy=Math.round((y-cy())/TILE);
 if(S.tiles[`${gx},${gy}`]){S.px=gx;S.py=gy;return;}
 throwHook(x,y);
});
let saveT=0;
function loop(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 update(dt);draw();renderStats();
 saveT+=dt;if(saveT>5&&S.playing){saveT=0;save();}
 requestAnimationFrame(loop);
}
resize();renderPanel();log('Welcome to the drift.');
if(S.sol>1||S.score>0)log(`Run restored — Sol ${S.sol}, score ${S.score}.`);
$('#btnHelp').click();
requestAnimationFrame(loop);
// test hook (harmless, used by local verification)
window.__survival={get S(){return S},get debris(){return debris},get buildMode(){return buildMode},edges,spawnDebris,throwHook,craft,RECIPES,start,collect};
