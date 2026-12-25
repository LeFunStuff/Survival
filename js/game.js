'use strict';
const $=s=>document.querySelector(s);
const SAVE='whereAshesBloom_v1';
let S=null, tab='action', running=null, queue=[], cutQueue=[], typing=null;
function def(){return{name:'Ren',age:7,day:1,hp:20,maxhp:20,mp:10,maxmp:10,atk:2,def:1,int:2,spd:2,cha:2,gold:0,ash:0,herbs:0,wood:0,mem:0,destiny:0,chapter:0,flags:{},counts:{},loop:{},friend:{Wren:0,Sera:0,Bram:0},lore:[],questsDone:{},companion:null,started:false,lastSeen:Date.now(),music:false,dungeonClears:0}}
function save(){S.lastSeen=Date.now();localStorage.setItem(SAVE,JSON.stringify(S))}
function load(){try{const r=localStorage.getItem(SAVE);if(r){S=Object.assign(def(),JSON.parse(r));return true}}catch(e){} S=def();return false}
function log(t,c=''){const d=document.createElement('div');if(c)d.className=c;d.innerHTML=t;const L=$('#log');L.appendChild(d);while(L.children.length>120)L.firstChild.remove();L.scrollTop=L.scrollHeight}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2600)}
/* music */
let AC=null,musicTimer=null;
function tone(f,d=.35,type='sine',g=.05,when=0){if(!AC)return;const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;gn.gain.setValueAtTime(g,AC.currentTime+when);gn.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+when+d);o.connect(gn).connect(AC.destination);o.start(AC.currentTime+when);o.stop(AC.currentTime+when+d+.05)}
function blip(k){if(!S.music||!AC)return;if(k==='up')[523,659,784].forEach((f,i)=>tone(f,.3,'triangle',.06,i*.09));else if(k==='bad')tone(160,.3,'sawtooth',.04);else tone(660,.12,'triangle',.035)}
function startMusic(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();AC.resume();const scale=[220,261.6,293.7,329.6,392,440,523.3];let i=0;clearInterval(musicTimer);const step=()=>{if(!S.music)return;tone(scale[i%scale.length],1.6,'sine',.045);tone(scale[(i+2)%scale.length]/2,2.2,'triangle',.03);if(i%4===0)tone(110,3,'sine',.035);i+= [1,2,1,3][i%4]};step();musicTimer=setInterval(step,1400)}
/* actions */
const ACTIONS=[
{id:'wake',icon:'🌅',name:'Wake — the bell is ringing backwards',desc:'It burned before you were born. It should not ring at all.',time:4.4,once:true,show:()=>!S.flags.woke,run:()=>{S.flags.woke=1;S.destiny+=8;log('🔔 The bell tolls <b>backwards</b> — each note arriving before it is struck. Ash falls <b>upward</b> past your window.','story');beat('bell')}},
{id:'look',icon:'👀',name:'Look out the window',desc:'Only you seem to see the ash rising.',time:4.4,show:()=>S.flags.woke&&!S.flags.looked,run:()=>{S.flags.looked=1;S.int++;log('Ashbell below: cold forge breathing smoke, lanterns lighting themselves. Nobody looks up. <b>INT +1</b>','story');unlock('Gather Ash, talk to your family — something is wrong with today.')}},
{id:'ash',icon:'🔥',name:'Gather ash — it is still warm',desc:'Warm ash from a fire that burned years ago.',time:5.5,show:()=>S.flags.looked,run:()=>{const n=1+Math.floor(Math.random()*2);S.ash+=n;log(`You gather <b>${n} warm ash</b>. It pulses, faintly, like a coal remembering.`);if(S.counts.ash===6)beat('ash3')}},
{id:'kindling',icon:'🪵',name:'Gather kindling for Bram',desc:'Father counts the uncut trees. Every morning. Twice.',time:6.6,show:()=>S.flags.looked,run:()=>{S.wood+=2;S.atk+=.2;log('Bram nods at the woodpile. “That tree stays,” he says, of no tree in particular. <b>Wood +2</b>')}},
{id:'soup',icon:'🍲',name:'Stir Sera’s soup',desc:'Mother mends things that are not broken. She hums, missing one note.',time:6.6,show:()=>S.flags.looked,run:()=>{S.hp=Math.min(S.maxhp,S.hp+3);S.friend.Sera++;log('Sera hums a tune with a hole in it. The soup tastes like a birthday you haven’t had. <b>HP +3</b>');if(S.counts.soup===4)beat('note')}},
{id:'cloak',icon:'🧥',name:'Mend your cloak',desc:'Sera insists. It was never torn.',time:6.6,show:()=>S.flags.looked,run:()=>{S.def+=.3;log('You stitch a seam that was already perfect. It feels stronger anyway. <b>DEF up</b>')}},
{id:'wren',icon:'🪶',name:'Talk to Wren',desc:'Your friend collects lost teeth. Yours, specifically, are safe. Probably.',time:6.6,show:()=>S.flags.looked,run:()=>{S.friend.Wren++;S.cha+=.2;const lines=['Wren shows you a tooth. “Found it under the tower. It’s an adult tooth. Nobody’s missing one.”','Wren: “If the bell rings again, I dare you to touch the foundation.”','Wren has set an extra place at her table. “For whoever,” she says. She won’t say more.','Wren: “Your name sounds different today. Like someone else said it first.”'];log('🪶 '+lines[Math.min(S.counts.wren-1,lines.length-1)]);if(S.counts.wren===4)beat('dare')}},
{id:'herbs',icon:'🌿',name:'Gather herbs by Tallowfen',desc:'Bitter leaves, sweet roots. The fen reflects a sky with two moons.',time:7.7,show:()=>S.counts.ash>=4,run:()=>{S.herbs+=2;log('<b>Herbs +2.</b> The second moon in the water does not move when clouds pass.')}},
{id:'sell',icon:'🪙',name:'Sell ash to Old Tam',desc:'The ferryman buys memories. Ash, he says, is just memory that burned.',time:6.6,show:()=>S.ash>=8,run:()=>{const n=Math.min(S.ash,5);S.ash-=n;S.gold+=n*2;S.mem++;log(`Old Tam weighs your ash on a scale with no numbers. <b>Gold +${n*2}, Memory +1.</b> “Spend it before it spends you.”`,'good');if(!S.flags.tam){S.flags.tam=1;beat('tam')}}},
{id:'carve',icon:'🔪',name:'Whittle with Bram’s knife',desc:'A small knife. A tool, he says. Not a weapon. Yet.',time:7.7,show:()=>S.flags.knife,run:()=>{S.atk+=.4;S.spd+=.2;log('You carve a tiny bell. It has no clapper. It rings anyway, very quietly, once. <b>ATK up</b>');if(S.counts.carve===3)unlock('Your hands know the knife now. The Sunken Bellworks may open soon.')}},
{id:'study',icon:'📖',name:'Study the bell-keeper’s ledger',desc:'Sera’s mother kept records. Some pages are dated tomorrow.',time:8.8,show:()=>S.flags.note,run:()=>{S.int+=.5;S.mp=Math.min(S.maxmp,S.mp+2);log('Ledger entry, tomorrow’s date: “<i>'+S.name+' asked about the Missing Note today.</i>” You hadn’t. Yet. <b>INT up</b>')}},
{id:'meditate',icon:'🕯️',name:'Listen for the Missing Note',desc:'Sit still. Hear the hole in the song.',time:8.8,show:()=>S.flags.note,run:()=>{S.maxmp+=1;S.mp=S.maxmp;S.mem++;log('In the silence between notes: a voice. “<i>You were not supposed to remember this.</i>” <b>Max MP +1, Memory +1</b>','story')}},
{id:'train',icon:'⚔️',name:'Train against the fence post',desc:'The post has survived three generations. It is winning.',time:7.7,show:()=>S.flags.knife,run:()=>{S.atk+=.5;S.maxhp+=1;S.hp+=1;log('Thwack. Thwack. The post respects you slightly more. <b>ATK up, Max HP +1</b>')}},
{id:'guestroom',icon:'🛏️',name:'Prepare the guest room',desc:'For the guest. For you, older. The bed is already made. You remake it.',time:8.8,show:()=>S.chapter>=1,run:()=>{S.cha+=.4;S.mem++;log('Under the pillow: a note in your handwriting. “<i>Thank you for the room. Sorry about the bell.</i>” <b>Memory +1</b>','story')}},
{id:'road',icon:'🛤️',name:'Walk the Bellmere road',desc:'The road to the next village. It gets longer when watched.',time:9.9,show:()=>S.chapter>=1,run:()=>{S.spd+=.4;S.gold+=3;log('You walk an hour and arrive at a sign: ASHBELL, 1 MILE. Behind you. <b>Gold +3</b> (someone pays tolls to nobody)')}},
{id:'vale',icon:'🕯️',name:'Visit Sister Vale',desc:'She keeps the chapel candles. She knows your name. Both of them.',time:8.8,show:()=>S.chapter>=1,run:()=>{S.int+=.5;S.mp=S.maxmp;log('Sister Vale: “The guest arrives when the village stops preparing. That is the cruelty of it.” <b>MP restored</b>','story')}},
{id:'bloom',icon:'🌸',name:'Tend the ash blooms',desc:'Flowers that grow from ash, bloom at noon, close at the bell.',time:7.7,show:()=>S.chapter>=1,run:()=>{S.herbs+=3;S.hp=Math.min(S.maxhp,S.hp+4);log('<b>Herbs +3, HP +4.</b> The blooms lean toward you like you are weather.')}},
{id:'market',icon:'🧺',name:'Help at market',desc:'Villagers prepare for a guest who has not arrived. For years.',time:8.8,show:()=>S.flags.tam,run:()=>{S.gold+=4;S.cha+=.3;log('You set out bread, salt, and a chair facing the road. Everyone does. Nobody explains. <b>Gold +4</b>')}},
];
function unlock(t){toast('✨ '+t);log('✨ '+t,'sys');blip('up')}
/* story beats */
const BEATS={
bell:()=>cutscene('🔔',`Noon. The village bell rings.\n\nThe bell tower burned down <b>before you were born</b>.\n\nAsh falls upward past your window, and down in Ashbell, your parents are pretending — very carefully — not to notice.`,[
 {t:'🏃 Run downstairs and tell them',f:()=>{S.cha++;log('Sera’s smile doesn’t reach her eyes. “Bells ring, love.” Bram counts trees through the wall.','story')}},
 {t:'🤫 Pretend you heard nothing',f:()=>{S.int++;log('You pretend. So do they. The pretending fits together like a lock. <b>INT +1</b>','story')}},
 {t:'🪟 Watch where the ash goes',f:()=>{S.spd++;S.mem++;log('The ash rises toward where the tower was — and stops, outlining something invisible. <b>Memory +1</b>','story')}}]),
ash3:()=>cutscene('🔥',`The warm ash in your hands arranges itself.\n\nFor one second it spells a word in a language you almost know — then collapses, embarrassed.\n\nSomewhere, a lantern lights itself.`,[{t:'Keep gathering',f:()=>{S.destiny+=6;unlock('Old Tam the ferryman will buy warm ash.')}}]),
note:()=>{S.flags.note=1;cutscene('🎵',`Sera hums while she mends your unbroken cloak.\n\nThe tune has a hole in it — one note, missing, where the melody steps over something.\n\n“Mother,” you say. “What’s that song?”\n\nHer needle stops. “<span class="who">Sera:</span> The one we sing so the village remembers to forget.”`,[
 {t:'“Forget what?”',f:()=>{S.mem++;log('“Exactly,” she says, relieved, and hums on. <b>Memory +1</b>','story')}},
 {t:'Hum the missing note yourself',f:()=>{S.maxmp+=2;S.mp+=2;log('The note comes out of you like it was stored there. Every lantern in the house flares. <b>Max MP +2</b>','story')}}]);unlock('Study the ledger / Listen for the Missing Note unlocked.')},
dare:()=>cutscene('🪨',`Wren dares you to touch the tower foundation.\n\nThe stone is <b>warm</b>. Carved into it, fresh as yesterday:\n\n<i>${S.name}</i> — and a date.\n\n<b>Tomorrow’s date.</b>`,[
 {t:'Trace the letters',f:()=>{S.mem+=2;S.destiny+=8;log('The stone hums under your fingers, in the key of the Missing Note. <b>Memory +2</b>','story')}},
 {t:'Run. Run now.',f:()=>{S.spd+=2;log('You run. Wren runs too, laughing, then not laughing. <b>SPD +2</b>','story')}}]),
tam:()=>{S.flags.knife=1;cutscene('⛵',`Old Tam ferries people across Tallowfen. Today he ferries a warning.\n\n“<span class="who">Old Tam:</span> Ashbell remembers a person who hasn’t arrived yet. Sets a place nightly. Has done since the fire.”\n\nHe presses a small knife into your hand. “Bram said give it when you started asking. You haven’t asked. That’s how I know.”`,[
 {t:'Take the knife',f:()=>{S.atk+=2;log('🔪 <b>Bram’s knife obtained. ATK +2.</b> Whittle / Train unlocked.','good');unlock('Knife actions unlocked — train before the Bellworks.')}}])},
moth:()=>{S.companion='Cinder Moth';cutscene('🦋',`A moth made of embers lands on your wrist.\n\nIt eats lies — small ones, the kind people tell at breakfast — and glows brighter near secrets.\n\nIt has decided you are interesting. This is either an honour or a diagnosis.`,[
 {t:'Name it Ember',f:()=>{S.cha+=2;log('🦋 <b>Companion: Ember the Cinder Moth.</b> It glows toward the Sunken Bellworks.','good')}},
 {t:'Name it Saint Nobody',f:()=>{S.int+=2;log('🦋 <b>Companion: Saint Nobody the Cinder Moth.</b> It approves, probably.','good')}}]);unlock('Companion tab / Dungeon: Sunken Bellworks unlocked!')},
night:()=>cutscene('🌙',`Night. The bell rings once, backwards, and in the morning a villager is missing.\n\nNobody says their name. But at every table in Ashbell, a place is set for them anyway.\n\nSera looks at you. “<span class="who">Sera:</span> You can remember them, love. Or you can let the village carry it. Both cost.”`,[
 {t:'🧠 Remember them (cost: HP)',f:()=>{S.hp=Math.max(1,S.hp-5);S.mem+=3;S.destiny+=10;log('You say their name aloud. The lanterns bow. It hurts like a tooth. <b>Memory +3</b>','story')}},
 {t:'🌫️ Let it go (cost: Memory)',f:()=>{S.mem=Math.max(0,S.mem-2);S.maxhp+=3;S.hp+=3;log('You let the name dissolve. Breakfast is peaceful. That is worse. <b>Max HP +3</b>','story')}}]),
remember:()=>{S.chapter=1;cutscene('🌸',`You stand in the Sunken Bellworks, hand on a bell that should not ring, underwater, in a flooded chapel beneath a village that burned.\n\nAnd you <b>remember</b>:\n\nThe guest Ashbell prepares for every night — the person who has not arrived yet —\n\n<b>is you. Older. Coming back.</b>\n\nAsh blooms on the water like flowers. Chapter One ends. The chronicle continues…`,[
 {t:'🌸 Begin Chapter Two (v1 ends here — keep playing!)',f:()=>{S.destiny=100;log('🌸 <b>Chapter One complete.</b> Free play continues: dungeon, actions, loops. Reincarnation 🔒 locked in v1.','good');blip('up')}}])}
};
function beat(id){if(S.flags['beat_'+id])return;S.flags['beat_'+id]=1;setTimeout(()=>BEATS[id]&&BEATS[id](),350)}
/* cutscene art: OneShot-style simple SVG scenes, original */
function sceneArt(e){const scenes={'🔔':['#1b1035','#ffb03a','M60 90 L100 30 L140 90 Z M92 90 v-25 h16 v25'], '🌸':['#2b1535','#ff9ecb','M40 110 Q100 40 160 110 M100 110 V60'], '🔥':['#331108','#ff7a2a','M100 20 Q130 70 100 115 Q70 70 100 20'], '🎵':['#10233b','#8ecbff','M70 110 V40 M70 40 Q110 25 130 45 M130 45 V105'], '🪨':['#222','#ffd98a','M35 115 L70 55 L130 55 L165 115 Z'], '⛵':['#0e2a33','#a8e6a1','M100 25 V95 M100 30 L145 85 H100 M30 105 Q65 90 100 105 T170 105'], '🦋':['#241033','#ffb03a','M100 60 Q55 15 45 60 Q55 95 100 75 Q145 95 155 60 Q145 15 100 60'], '🌙':['#0b1026','#f5e6c8','M125 25 A55 55 0 1 0 125 115 A42 42 0 1 1 125 25'], '🌿':['#102b16','#a8e6a1','M100 115 V45 M100 70 Q65 65 55 35 Q90 40 100 70 M100 60 Q135 55 145 25 Q110 30 100 60']};const sc=scenes[e]||scenes['🌸'];return `<svg viewBox="0 0 200 130" style="width:100%;max-height:170px;border-radius:12px;background:radial-gradient(circle at 50% 35%,${sc[1]}55,${sc[0]} 75%)"><circle cx="100" cy="52" r="26" fill="${sc[1]}" opacity=".85"/><path d="${sc[2]}" stroke="${sc[1]}" stroke-width="4" fill="none" stroke-linecap="round"/><text x="100" y="122" font-size="22" text-anchor="middle">${e}</text>${Array.from({length:14},(_,i)=>`<circle cx="${(i*47)%195+3}" cy="${(i*31)%95+8}" r="1.8" fill="#fff" opacity=".7"/>`).join('')}</svg>`}
/* cutscene */
function cutscene(art,text,choices){cutQueue.push({art,text,choices});if(cutQueue.length===1)showCut()}
function showCut(){const c=cutQueue[0];if(!c){$('#cutscene').classList.add('hidden');return}$('#cutscene').classList.remove('hidden');$('#cutArt').innerHTML=sceneArt(c.art);const el=$('#cutText');el.innerHTML='';$('#cutChoices').innerHTML='';let i=0;const plain=c.text;clearInterval(typing);typing=setInterval(()=>{i+=3;el.innerHTML=plain.slice(0,i).replace(/\n/g,'<br>');if(i>=plain.length){clearInterval(typing);el.innerHTML=plain.replace(/\n/g,'<br>');showChoices(c)}},12);el.onclick=()=>{clearInterval(typing);el.innerHTML=plain.replace(/\n/g,'<br>');showChoices(c)}}
function showChoices(c){const w=$('#cutChoices');if(w.children.length)return;c.choices.forEach(ch=>{const b=document.createElement('button');b.innerHTML=ch.t;b.onclick=()=>{blip();ch.f&&ch.f();checkUnlocks();cutQueue.shift();save();render();showCut()};w.appendChild(b)})}
/* render */
const TABS=[['action','⚡ Action'],['dungeon','🏰 Dungeon'],['quest','📜 Quest'],['lore','🌸 Chronicle']];
function render(){
 $('#status').innerHTML=`<h1><span>🌸 ${S.name} of Ashbell</span><small>Age ${S.age} · Day ${S.day} · Ch.${S.chapter+1}</small></h1>
 <div class="statgrid"><div>❤️ ${Math.floor(S.hp)}/${S.maxhp}</div><div>🔮 ${Math.floor(S.mp)}/${S.maxmp}</div><div>⚔️ ATK ${S.atk.toFixed(1)}</div><div>🛡️ DEF ${S.def.toFixed(1)}</div><div>🧠 INT ${S.int.toFixed(1)}</div><div>👟 SPD ${S.spd.toFixed(1)}</div><div>💬 CHA ${S.cha.toFixed(1)}</div><div>🪙 ${S.gold}g</div><div>🔥 Ash ${S.ash}</div><div>🌿 ${S.herbs}</div><div>🪵 ${S.wood}</div><div>🧠 Mem ${S.mem}</div></div>
 <div class="bar hpbar" style="margin-top:5px"><div style="width:${S.hp/S.maxhp*100}%"></div></div>`;
 $('#destinyLabel').textContent=`✦ Destiny — ${S.chapter?'Chapter Two: The Guest Arrives':'Chapter One: The Bell That Burned'} (${Math.floor(S.destiny)}%)`;
 $('#destinyFill').style.width=Math.min(100,S.destiny)+'%';
 $('#tabs').innerHTML=TABS.map(([id,n])=>{const dis=id==='dungeon'&&!S.companion;return`<button data-tab="${id}" class="${tab===id?'on':''}" ${dis?'disabled':''}>${n}${dis?' 🔒':''}</button>`}).join('');
 document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
 $('#musicBtn').textContent=S.music?'🎵 Music: On':'🎵 Music: Off';
 const M=$('#main');
 if(tab==='action'){M.innerHTML=ACTIONS.filter(a=>a.show()).map(a=>`<button class="action" data-id="${a.id}"><span class="fill" id="fill-${a.id}"></span><span class="loop ${S.loop[a.id]?'on':''}" data-loop="${a.id}">🔁 Loop</span><b>${a.icon} ${a.name}</b><span class="desc">${a.desc}</span><span class="meta">⏱ ${a.time}s · done ${S.counts[a.id]||0}×${queue.filter(q=>q===a.id).length?' · queued '+queue.filter(q=>q===a.id).length:''}</span></button>`).join('')||'<div class="card">Nothing… yet.</div>';
  M.querySelectorAll('.action').forEach(b=>b.onclick=e=>{const lp=e.target.closest('[data-loop]');if(lp){e.stopPropagation();S.loop[lp.dataset.loop]=!S.loop[lp.dataset.loop];save();render();return}startAction(b.dataset.id)});}
 else if(tab==='dungeon'){M.innerHTML=`<div class="card"><h3>🏰 Sunken Bellworks</h3>A flooded chapel beneath Ashbell. Bells underwater, still tolling. ${S.companion?`🦋 ${S.companion==='Cinder Moth'?'Ember':S.companion} glows near secrets.`:'🔒 Find a companion first.'}<br>Clears: ${S.dungeonClears} · Recommended ATK 6+</div><button class="bigbtn" id="dunBtn" ${running?'disabled':''}>⚔️ Enter the Bellworks (auto-battle)</button><div class="card">🔒 <b>Reincarnation</b> — locked. Finish your chronicle first. (v2)</div>`;
  const d=$('#dunBtn');if(d)d.onclick=dungeon;}
 else if(tab==='quest'){const qs=[['Hear the bell',S.flags.woke],['Gather warm ash ×6',(S.counts.ash||0)>=6],['Sell ash to Old Tam',S.flags.tam],['Learn the Missing Note',S.flags.note],['Befriend Wren (talk ×3)',S.friend.Wren>=3],['Gain a companion',!!S.companion],['Clear the Sunken Bellworks',S.dungeonClears>0],['Remember who the guest is',S.chapter>0]];
  M.innerHTML='<div class="card"><h3>📜 Quests</h3>'+qs.map(q=>`${q[1]?'✅':'⬜'} ${q[0]}<br>`).join('')+`</div><div class="card"><h3>💛 Friendships</h3>Wren ${'♥'.repeat(Math.min(5,S.friend.Wren))}${'♡'.repeat(Math.max(0,5-S.friend.Wren))}<br>Sera ${'♥'.repeat(Math.min(5,S.friend.Sera))}${'♡'.repeat(Math.max(0,5-S.friend.Sera))}<br>Bram ${'♥'.repeat(Math.min(5,S.friend.Bram))}${'♡'.repeat(Math.max(0,5-S.friend.Bram))}</div>`;}
 else{M.innerHTML=`<div class="card"><h3>🌸 Chronicle of Ashbell</h3>
 <p><b>Ashbell</b> — a village that burned before you were born, and kept living anyway. Every night it sets a place for a guest who has not arrived.</p>
 <p><b>Sera</b>, your mother, bell-keeper’s daughter. Mends unbroken things. Hums a song with a missing note.</p>
 <p><b>Bram</b>, your father, woodcutter. Counts the uncut trees, every morning, twice.</p>
 <p><b>Wren</b>, your friend. Collects lost teeth. Dares first, thinks later.</p>
 <p><b>Old Tam</b>, ferryman of Tallowfen. Buys memories. Sells warnings.</p>
 <p><b>The Tomorrow Stone</b> — your name, carved, dated tomorrow.</p>
 <p><i>Story by Crimson, Violet &amp; Jade. Inspired by Your Chronicle.</i></p></div>
 <button class="bigbtn ghost" id="healBtn">🍲 Eat &amp; rest (3 herbs → full HP)</button><button class="bigbtn ghost" id="tonicBtn">🧪 Buy tonic from Old Tam (15g → +10 Max HP)</button><button class="bigbtn ghost" id="charmBtn">🔔 Buy bell charm (20g → +2 DEF)</button>`;
  $('#tonicBtn').onclick=()=>{if(S.gold>=15){S.gold-=15;S.maxhp+=10;S.hp+=10;log('🧪 Tonic tastes like remembering a summer. <b>Max HP +10</b>','good')}else toast('Need 15g');save();render()};
  $('#charmBtn').onclick=()=>{if(S.gold>=20&&!S.flags.charm){S.gold-=20;S.flags.charm=1;S.def+=2;log('🔔 Bell charm obtained. It rings when lies are near. <b>DEF +2</b>','good')}else toast(S.flags.charm?'Already owned':'Need 20g');save();render()};
  $('#healBtn').onclick=()=>{if(S.herbs>=3){S.herbs-=3;S.hp=S.maxhp;log('You eat, rest, dream of bells. <b>HP full.</b>','good')}else toast('Need 3 herbs');save();render()};}
}
function startAction(id){if(running){queue.push(id);toast('Queued: '+ACTIONS.find(a=>a.id===id).name);render();return}runAction(id)}
function runAction(id){const a=ACTIONS.find(x=>x.id===id);if(!a)return;running=id;const t0=performance.now(),dur=a.time*1000;
 const tick=()=>{const p=Math.min(1,(performance.now()-t0)/dur);const f=document.getElementById('fill-'+id);if(f)f.style.width=(p*100)+'%';if(p<1&&running===id)requestAnimationFrame(tick);else if(running===id){running=null;S.counts[id]=(S.counts[id]||0)+1;S.day+=0.12;if(S.day>=14&&!S.flags.nightDone){S.flags.nightDone=1;beat('night')}a.run();S.destiny=Math.min(99,S.destiny+0.35);checkUnlocks();save();render();blip();
   if(S.loop[id]&&a.show())runAction(id);else if(queue.length)runAction(queue.shift());}};
 requestAnimationFrame(tick)}
function checkUnlocks(){if(S.mem>=9&&!S.companion&&!S.flags.beat_moth)beat('moth');if(S.friend.Wren>=3&&!S.flags.wrenGift){S.flags.wrenGift=1;S.gold+=10;unlock('Wren gives you 10g she found “in a tooth”. Friendship matters.');log('🪶 Wren: “For the guest fund. Don’t tell the guest.” <b>Gold +10</b>','good')}}
/* dungeon */
function dungeon(){if(running)return;running='dungeon';render();const tier=S.dungeonClears;const foes=[['🫧 Ash Slime',12+tier*8,2+tier],['👺 Bell Imp',18+tier*10,3+tier],['🔔 The Bell Thing',30+tier*14,4+tier]];if(tier>=1)foes.push(['🌸 Bloom Wraith',45+tier*12,5+tier]);let fi=0;
 log('🏰 You descend into the Sunken Bellworks. Water to your ankles. Bells below the surface, tolling up through your bones.','story');
 const fight=()=>{if(fi>=foes.length){running=null;S.dungeonClears++;S.gold+=25;S.mem+=2;S.destiny=Math.min(99,S.destiny+15);log('🏆 <b>Bellworks cleared!</b> Gold +25, Memory +2. The deepest bell is silent. Waiting.','good');blip('up');save();render();if(S.dungeonClears===1)beat('remember');return}
  let [name,ehp,eatk]=foes[fi];log(`⚔️ <b>${name}</b> appears! (HP ${ehp})`);
  const round=()=>{const dmg=Math.max(1,Math.round(S.atk+Math.random()*3));ehp-=dmg;log(`You strike ${name} for <b>${dmg}</b>. ${ehp>0?`Enemy HP ${ehp}`:''}`);
   if(ehp<=0){log(`💀 ${name} dissolves into warm ash. <b>Ash +3</b>`,'good');S.ash+=3;fi++;save();render();setTimeout(fight,700);return}
   const ed=Math.max(0,eatk-Math.floor(S.def/2)+Math.floor(Math.random()*2));S.hp-=ed;log(`${name} hits you for <b>${ed}</b>. Your HP ${Math.max(0,Math.floor(S.hp))}`,'bad');render();
   if(S.hp<=0){S.hp=1;running=null;log('🌫️ You wake at home. Sera is mending your cloak. It was never torn. <b>Train more, then return.</b>','bad');blip('bad');save();render();return}
   setTimeout(round,650)};setTimeout(round,650)};setTimeout(fight,600)}
/* boot */
const had=load();render();
if(had&&S.started){const mins=(Date.now()-S.lastSeen)/60000;if(mins>2){const g=Math.floor(Math.min(mins,480)/2);S.ash+=g;S.gold+=g;log(`🌙 <b>While you were away</b> (${Math.floor(mins)} min): the village kept your place set. Ash +${g}, Gold +${g}.`,'sys')}log(`🌸 Welcome back, ${S.name}. The bell missed you. Probably.`,'story')}
else{cutscene('🌸',`Ashbell burned before you were born.\n\nThe village rebuilt around the ashes, set an extra place at every table, and agreed — without ever discussing it — to forget why.\n\nYou are seven years old. Today, at noon, the bell that no longer exists is going to ring.\n\nWhat is your name?`,[
 {t:'✏️ Begin as Ren',f:()=>intro()},
 {t:'✏️ Begin as Ash',f:()=>{S.name='Ash';intro()}},
 {t:'✏️ Begin as Wren’s favourite person (name: Sol)',f:()=>{S.name='Sol';intro()}}])}
function intro(){S.started=true;log(`🌸 <b>${S.name} of Ashbell, age 7.</b> A chronicle begins.`,'story');unlock('Tap ⚡ Wake when you’re ready. Loop 🔁 repeats actions.');save();render()}
$('#musicBtn').onclick=()=>{S.music=!S.music;if(S.music)startMusic();else clearInterval(musicTimer);save();render();toast(S.music?'🎵 Music on':'🔇 Music off')};
$('#saveBtn').onclick=()=>{save();toast('💾 Saved.')};
$('#resetBtn').onclick=()=>{if(confirm('Start a new chronicle? This erases your save.')){localStorage.removeItem(SAVE);location.reload()}};
document.addEventListener('pointerdown',()=>{if(S.music&&!AC)startMusic()},{once:true});
setInterval(()=>{if(S.started)save()},15000);
window.__game={get S(){return S},ACTIONS,beat,dungeon,render};
