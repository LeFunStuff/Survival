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
{id:'wake',name:'Wake — the bell is ringing backwards',desc:'It burned before you were born. It should not ring at all.',time:4.4,once:true,show:()=>!S.flags.woke,run:()=>{S.flags.woke=1;S.destiny+=8;log(' The bell tolls <b>backwards</b> — each note arriving before it is struck. Ash falls <b>upward</b> past your window.','story');beat('bell')}},
{id:'look',name:'Look out the window',desc:'Only you seem to see the ash rising.',time:4.4,show:()=>S.flags.woke&&!S.flags.looked,run:()=>{S.flags.looked=1;S.int++;log('Ashbell below: cold forge breathing smoke, lanterns lighting themselves. Nobody looks up. <b>INT +1</b>','story');unlock('Gather Ash, talk to your family — something is wrong with today.')}},
{id:'ash',name:'Gather ash — it is still warm',desc:'Warm ash from a fire that burned years ago.',time:5.5,show:()=>S.flags.looked,run:()=>{const n=1+Math.floor(Math.random()*2);S.ash+=n;log(`You gather <b>${n} warm ash</b>. It pulses, faintly, like a coal remembering.`);if(S.counts.ash===6)beat('ash3')}},
{id:'kindling',name:'Gather kindling for Bram',desc:'Father counts the uncut trees. Every morning. Twice.',time:6.6,show:()=>S.flags.looked,run:()=>{S.wood+=2;S.atk+=.2;log('Bram nods at the woodpile. “That tree stays,” he says, of no tree in particular. <b>Wood +2</b>')}},
{id:'soup',name:'Stir Sera’s soup',desc:'Mother mends things that are not broken. She hums, missing one note.',time:6.6,show:()=>S.flags.looked,run:()=>{S.hp=Math.min(S.maxhp,S.hp+3);S.friend.Sera++;log('Sera hums a tune with a hole in it. The soup tastes like a birthday you haven’t had. <b>HP +3</b>');if(S.counts.soup===4)beat('note')}},
{id:'cloak',name:'Mend your cloak',desc:'Sera insists. It was never torn.',time:6.6,show:()=>S.flags.looked,run:()=>{S.def+=.3;log('You stitch a seam that was already perfect. It feels stronger anyway. <b>DEF up</b>')}},
{id:'wren',name:'Talk to Wren',desc:'Your friend collects lost teeth. Yours, specifically, are safe. Probably.',time:6.6,show:()=>S.flags.looked,run:()=>{S.friend.Wren++;S.cha+=.2;const lines=['Wren shows you a tooth. “Found it under the tower. It’s an adult tooth. Nobody’s missing one.”','Wren: “If the bell rings again, I dare you to touch the foundation.”','Wren has set an extra place at her table. “For whoever,” she says. She won’t say more.','Wren: “Your name sounds different today. Like someone else said it first.”'];log(' '+lines[Math.min(S.counts.wren-1,lines.length-1)]);if(S.counts.wren===4)beat('dare')}},
{id:'herbs',name:'Gather herbs by Tallowfen',desc:'Bitter leaves, sweet roots. The fen reflects a sky with two moons.',time:7.7,show:()=>S.counts.ash>=4,run:()=>{S.herbs+=2;log('<b>Herbs +2.</b> The second moon in the water does not move when clouds pass.')}},
{id:'sell',name:'Sell ash to Old Tam',desc:'The ferryman buys memories. Ash, he says, is just memory that burned.',time:6.6,show:()=>S.ash>=8,run:()=>{const n=Math.min(S.ash,5);S.ash-=n;S.gold+=n*2;S.mem++;log(`Old Tam weighs your ash on a scale with no numbers. <b>Gold +${n*2}, Memory +1.</b> “Spend it before it spends you.”`,'good');if(!S.flags.tam){S.flags.tam=1;beat('tam')}}},
{id:'carve',name:'Whittle with Bram’s knife',desc:'A small knife. A tool, he says. Not a weapon. Yet.',time:7.7,show:()=>S.flags.knife,run:()=>{S.atk+=.4;S.spd+=.2;log('You carve a tiny bell. It has no clapper. It rings anyway, very quietly, once. <b>ATK up</b>');if(S.counts.carve===3)unlock('Your hands know the knife now. The Sunken Bellworks may open soon.')}},
{id:'study',name:'Study the bell-keeper’s ledger',desc:'Sera’s mother kept records. Some pages are dated tomorrow.',time:8.8,show:()=>S.flags.note,run:()=>{S.int+=.5;S.mp=Math.min(S.maxmp,S.mp+2);log('Ledger entry, tomorrow’s date: “<i>'+S.name+' asked about the Missing Note today.</i>” You hadn’t. Yet. <b>INT up</b>')}},
{id:'meditate',name:'Listen for the Missing Note',desc:'Sit still. Hear the hole in the song.',time:8.8,show:()=>S.flags.note,run:()=>{S.maxmp+=1;S.mp=S.maxmp;S.mem++;log('In the silence between notes: a voice. “<i>You were not supposed to remember this.</i>” <b>Max MP +1, Memory +1</b>','story')}},
{id:'train',name:'Train against the fence post',desc:'The post has survived three generations. It is winning.',time:7.7,show:()=>S.flags.knife,run:()=>{S.atk+=.5;S.maxhp+=1;S.hp+=1;log('Thwack. Thwack. The post respects you slightly more. <b>ATK up, Max HP +1</b>')}},
{id:'guestroom',name:'Prepare the guest room',desc:'For the guest. For you, older. The bed is already made. You remake it.',time:4,show:()=>S.chapter>=1,run:()=>{S.cha+=.4;S.mem++;if(S.counts.guestroom===2)beat('guestroom');log('Sheets warm, unwrinkled, hospital corners. Under the pillow: a note in your handwriting. “<i>Thank you for the room. Sorry about the bell.</i>” <b>Memory +1</b>','story')}},
{id:'road',name:'Walk the Bellmere road',desc:'The road to the next village. It gets longer when watched.',time:12,show:()=>S.chapter>=1,run:()=>{S.spd+=.4;S.gold+=3;log(['The road remembers feet that never walked it. Milestones count down to somewhere that is not Bellmere. <b>Gold +3</b>','Halfway, a milestone reads: ASHBELL, 1 MILE. Behind you. It was not there on the way out. <b>Gold +3</b>'][S.counts.road%2])}},
{id:'vale',name:'Visit Sister Vale',desc:'She keeps the chapel candles. She knows your name. Both of them.',time:8.8,show:()=>S.chapter>=1,run:()=>{S.int+=.5;S.mp=S.maxmp;log(['Sister Vale counts your heartbeats, and frowns at the extra one. <b>MP restored</b>','You ask Sister Vale a question. She answers a different one, correctly. <b>MP restored</b>','Sister Vale: “The guest arrives when the village stops preparing. That is the cruelty of it.” <b>MP restored</b>'][S.counts.vale%3],'story')}},
{id:'bloom',name:'Tend the ash blooms',desc:'Flowers that grow from ash, bloom at noon, close at the bell.',time:7.7,show:()=>S.chapter>=1,run:()=>{S.herbs+=3;S.hp=Math.min(S.maxhp,S.hp+4);log('<b>Herbs +3, HP +4.</b> Unobserved, the blooms opened anyway. They exhale pollen that is almost a name. Your lantern dims; Sister Vale can restore it.')}},
{id:'sweep',name:'Sweep the guest-room threshold',desc:'Ash gathers inside the door, as if swept in.',time:5,show:()=>S.chapter>=1,run:()=>{S.ash+=2;log('You sweep the ash out. By evening it is inside again, in a neat line. <b>Ash +2</b>')}},
{id:'tithe',name:'Memory Tithe — sell Old Tam a remembered name',desc:'He buys names. The log will forget you said it. Once, for now.',time:6,show:()=>S.chapter>=1&&!S.flags.tithe,run:()=>{S.flags.tithe=1;S.gold+=40;S.mem=Math.max(0,S.mem-3);log('Old Tam repeats the name once, perfectly, and puts it in a jar. You cannot recall saying it. <b>Gold +40, Memory -3.</b> A shortcut, permanently.','story');unlock('Memory Tithe used. Old Tam will want more names, later.')}},
{id:'market',name:'Help at market',desc:'Villagers prepare for a guest who has not arrived. For years.',time:8.8,show:()=>S.flags.tam,run:()=>{S.gold+=4;S.cha+=.3;log('You set out bread, salt, and a chair facing the road. Everyone does. Nobody explains. <b>Gold +4</b>')}},
];
function unlock(t){toast(' '+t);log(' '+t,'sys');blip('up')}
/* story beats */
const BEATS={
bell:()=>cutscene('',`Noon. The village bell rings.\n\nThe bell tower burned down <b>before you were born</b>.\n\nAsh falls upward past your window, and down in Ashbell, your parents are pretending — very carefully — not to notice.`,[
 {t:' Run downstairs and tell them',f:()=>{S.cha++;log('Sera’s smile doesn’t reach her eyes. “Bells ring, love.” Bram counts trees through the wall.','story')}},
 {t:' Pretend you heard nothing',f:()=>{S.int++;log('You pretend. So do they. The pretending fits together like a lock. <b>INT +1</b>','story')}},
 {t:' Watch where the ash goes',f:()=>{S.spd++;S.mem++;log('The ash rises toward where the tower was — and stops, outlining something invisible. <b>Memory +1</b>','story')}}]),
ash3:()=>cutscene('',`The warm ash in your hands arranges itself.\n\nFor one second it spells a word in a language you almost know — then collapses, embarrassed.\n\nSomewhere, a lantern lights itself.`,[{t:'Keep gathering',f:()=>{S.destiny+=6;unlock('Old Tam the ferryman will buy warm ash.')}}]),
note:()=>{S.flags.note=1;cutscene('',`Sera hums while she mends your unbroken cloak.\n\nThe tune has a hole in it — one note, missing, where the melody steps over something.\n\n“Mother,” you say. “What’s that song?”\n\nHer needle stops. “<span class="who">Sera:</span> The one we sing so the village remembers to forget.”`,[
 {t:'“Forget what?”',f:()=>{S.mem++;log('“Exactly,” she says, relieved, and hums on. <b>Memory +1</b>','story')}},
 {t:'Hum the missing note yourself',f:()=>{S.maxmp+=2;S.mp+=2;log('The note comes out of you like it was stored there. Every lantern in the house flares. <b>Max MP +2</b>','story')}}]);unlock('Study the ledger / Listen for the Missing Note unlocked.')},
dare:()=>cutscene('',`Wren dares you to touch the tower foundation.\n\nThe stone is <b>warm</b>. Carved into it, fresh as yesterday:\n\n<i>${S.name}</i> — and a date.\n\n<b>Tomorrow’s date.</b>`,[
 {t:'Trace the letters',f:()=>{S.mem+=2;S.destiny+=8;log('The stone hums under your fingers, in the key of the Missing Note. <b>Memory +2</b>','story')}},
 {t:'Run. Run now.',f:()=>{S.spd+=2;log('You run. Wren runs too, laughing, then not laughing. <b>SPD +2</b>','story')}}]),
tam:()=>{S.flags.knife=1;cutscene('',`Old Tam ferries people across Tallowfen. Today he ferries a warning.\n\n“<span class="who">Old Tam:</span> Ashbell remembers a person who hasn’t arrived yet. Sets a place nightly. Has done since the fire.”\n\nHe presses a small knife into your hand. “Bram said give it when you started asking. You haven’t asked. That’s how I know.”`,[
 {t:'Take the knife',f:()=>{S.atk+=2;log(' <b>Bram’s knife obtained. ATK +2.</b> Whittle / Train unlocked.','good');unlock('Knife actions unlocked — train before the Bellworks.')}}])},
moth:()=>{S.companion='Cinder Moth';cutscene('',`A moth made of embers lands on your wrist.\n\nIt eats lies — small ones, the kind people tell at breakfast — and glows brighter near secrets.\n\nIt has decided you are interesting. This is either an honour or a diagnosis.`,[
 {t:'Name it Ember',f:()=>{S.cha+=2;log(' <b>Companion: Ember the Cinder Moth.</b> It glows toward the Sunken Bellworks.','good')}},
 {t:'Name it Saint Nobody',f:()=>{S.int+=2;log(' <b>Companion: Saint Nobody the Cinder Moth.</b> It approves, probably.','good')}}]);unlock('Companion tab / Dungeon: Sunken Bellworks unlocked!')},
night:()=>cutscene('',`Night. The bell rings once, backwards, and in the morning a villager is missing.\n\nNobody says their name. But at every table in Ashbell, a place is set for them anyway.\n\nSera looks at you. “<span class="who">Sera:</span> You can remember them, love. Or you can let the village carry it. Both cost.”`,[
 {t:' Remember them (cost: HP)',f:()=>{S.hp=Math.max(1,S.hp-5);S.mem+=3;S.destiny+=10;log('You say their name aloud. The lanterns bow. It hurts like a tooth. <b>Memory +3</b>','story')}},
 {t:' Let it go (cost: Memory)',f:()=>{S.mem=Math.max(0,S.mem-2);S.maxhp+=3;S.hp+=3;log('You let the name dissolve. Breakfast is peaceful. That is worse. <b>Max HP +3</b>','story')}}]),
guestroom:()=>cutscene('guest',`The guest room: bed made with hospital corners, ash blooms in a jam jar opening toward the door, not the light.\n\nSister Vale will not cross the threshold.\n\n“We keep it ready,” she says.\n“Ready for who?”\n“That is the unkind question, child.”\n\nUnder the rug, something knocks. Twice. From below. Wren, in the doorway: “We do not rent that room.”`,[
 {t:'Sleep in the guest bed',f:()=>{S.mem=Math.max(0,S.mem-1);S.maxmp+=2;log('Dream of Arrival: a woman with your face, older, setting your place. You wake unable to picture your mother’s face. It returns by lunch. <b>Max MP +2, Memory -1</b>','story')}},
 {t:'Leave your knife under the pillow',f:()=>{S.def+=2;S.friend.Wren=Math.max(0,S.friend.Wren-1);log('A ward, of sorts. Wren sees, and trusts your dares less. <b>DEF +2</b>','story')}},
 {t:'Leave the door open',f:()=>{S.herbs+=6;log('Blooms spread down the hallway by morning. At breakfast a place is set for you, though you are already seated. <b>Herbs +6</b>','story')}}]),
remember:()=>{S.chapter=1;cutscene('',`You stand in the Sunken Bellworks, hand on a bell that should not ring, underwater, in a flooded chapel beneath a village that burned.\n\nAnd you <b>remember</b>:\n\nThe guest Ashbell prepares for every night — the person who has not arrived yet —\n\n<b>is you. Older. Coming back.</b>\n\nAsh blooms on the water like flowers. Chapter One ends. The chronicle continues…`,[
 {t:' Begin Chapter Two (v1 ends here — keep playing!)',f:()=>{S.destiny=100;log(' <b>Chapter One complete.</b> Free play continues: dungeon, actions, loops. Reincarnation  locked in v1.','good');blip('up')}}])}
};
function beat(id){if(S.flags['beat_'+id])return;S.flags['beat_'+id]=1;setTimeout(()=>BEATS[id]&&BEATS[id](),350)}
/* cutscene art: OneShot-style simple SVG scenes, original */
function sceneArt(e){const night=e==='night'||e==='bell';const sky=night?'#141a33':'#2b1d3a',hill=night?'#1e2a3a':'#3a2a44';
 const stars=Array.from({length:26},(_,i)=>`<circle cx="${(i*53)%290+5}" cy="${(i*29)%70+6}" r="${i%3?1:1.7}" fill="#fff" opacity=".8"/>`).join('');
 const ash=Array.from({length:18},(_,i)=>`<circle cx="${20+(i*37)%260}" cy="${150-(i*23)%120}" r="1.6" fill="#ffb03a" opacity=".9"/>`).join('');
 const houses=[30,95,205].map((x,i)=>`<g><rect x="${x}" y="${118-i*4}" width="44" height="34" fill="#0f0c18"/><path d="M${x-4} ${118-i*4} L${x+22} ${96-i*4} L${x+48} ${118-i*4} Z" fill="#241430"/><rect x="${x+8}" y="${128-i*4}" width="9" height="11" fill="#ffcf7a"/><rect x="${x+27}" y="${128-i*4}" width="9" height="11" fill="${i===1?'#3a3550':'#ffcf7a'}"/></g>`).join('');
 const tower=`<g><rect x="140" y="52" width="22" height="100" fill="#171126"/><path d="M136 52 L151 30 L166 52 Z" fill="#241430"/><path d="M144 78 q7 -10 14 0 l-2 8 h-10 Z" fill="#e8b34b"/><rect x="147" y="96" width="8" height="14" fill="#ffcf7a"/></g>`;
 const girl=`<g><circle cx="151" cy="138" r="5" fill="#f2d5b8"/><path d="M146 143 h10 l3 14 h-16 Z" fill="#7a2e4a"/><path d="M146 138 q5 -7 10 0 l1 8 h-12 Z" fill="#2a1a12"/></g>`;
 const blooms=[60,110,190,240].map(x=>`<g stroke="#c98aa8" fill="#ff9ecb"><path d="M${x} 162 v-12" stroke-width="2"/><circle cx="${x}" cy="146" r="4"/><circle cx="${x-5}" cy="150" r="3"/><circle cx="${x+5}" cy="150" r="3"/></g>`).join('');
 const guest=e==='guest'?`<rect x="55" y="105" width="110" height="16" fill="#e8e2d4"/><rect x="55" y="92" width="26" height="14" rx="3" fill="#fff"/><rect x="50" y="120" width="120" height="6" fill="#4a3428"/><rect x="215" y="55" width="34" height="100" fill="#241a30"/><rect x="222" y="70" width="20" height="30" fill="#ffcf7a" opacity=".85"/>`:'';
 return `<svg viewBox="0 0 300 170" style="width:100%;display:block;border:1px solid #999;background:linear-gradient(${sky},${hill})">${stars}<circle cx="258" cy="34" r="15" fill="#f5e6c8"/><circle cx="250" cy="30" r="13" fill="${sky}"/>${tower}${houses}${guest}${blooms}${girl}${ash}<rect y="152" width="300" height="18" fill="#120d1c"/></svg>`}
/* cutscene */
function cutscene(art,text,choices){cutQueue.push({art,text,choices});if(cutQueue.length===1)showCut()}
function showCut(){const c=cutQueue[0];if(!c){$('#cutscene').classList.add('hidden');return}$('#cutscene').classList.remove('hidden');$('#cutArt').innerHTML=sceneArt(c.art);const el=$('#cutText');el.innerHTML='';$('#cutChoices').innerHTML='';let i=0;const plain=c.text;clearInterval(typing);typing=setInterval(()=>{i+=3;el.innerHTML=plain.slice(0,i).replace(/\n/g,'<br>');if(i>=plain.length){clearInterval(typing);el.innerHTML=plain.replace(/\n/g,'<br>');showChoices(c)}},12);el.onclick=()=>{clearInterval(typing);el.innerHTML=plain.replace(/\n/g,'<br>');showChoices(c)}}
function showChoices(c){const w=$('#cutChoices');if(w.children.length)return;c.choices.forEach(ch=>{const b=document.createElement('button');b.innerHTML=ch.t;b.onclick=()=>{blip();ch.f&&ch.f();checkUnlocks();cutQueue.shift();save();render();showCut()};w.appendChild(b)})}
/* render */
const TABS=[['action','Main'],['dungeon','Dungeon'],['quest','Story'],['routine','Routine'],['lore','Chronicle']];
function resources(){const r=(n,v,cls='')=>`<div class="rrow ${cls}"><span>${n}</span><b>${v}</b></div>`;
 return `<aside id="resources"><div class="rhead">Energy</div>${r('HP',Math.floor(S.hp)+'/'+S.maxhp,'pink')}${r('MP',Math.floor(S.mp)+'/'+S.maxmp)}
 <div class="rhead">Ability</div>${r('ATK',S.atk.toFixed(1))}${r('DEF',S.def.toFixed(1))}${r('INT',S.int.toFixed(1))}${r('SPD',S.spd.toFixed(1))}${r('CHA',S.cha.toFixed(1))}
 <div class="rhead">Etc.</div>${r('Gold',S.gold)}${r('Memory',S.mem,'pink')}
 <div class="rhead">Destiny</div>${r('Destiny',Math.floor(S.destiny)+'%')}
 <div class="rhead">Materials</div>${r('Warm Ash',S.ash)}${r('Herbs',S.herbs)}${r('Wood',S.wood)}
 <div class="rhead">People</div>${r('Wren','♥'.repeat(Math.min(5,S.friend.Wren))+'♡'.repeat(Math.max(0,5-S.friend.Wren)))}${r('Sera','♥'.repeat(Math.min(5,S.friend.Sera))+'♡'.repeat(Math.max(0,5-S.friend.Sera)))}${r('Bram','♥'.repeat(Math.min(5,S.friend.Bram))+'♡'.repeat(Math.max(0,5-S.friend.Bram)))}
 ${S.companion?`<div class="rhead">Party</div>${r(S.companion==='Cinder Moth'?'Ember':S.companion,'moth')}`:''}</aside>`}
function render(){
 $('#status').innerHTML=`<div id="titleRow"><b>Where the Ashes Bloom</b><span class="dim">${S.name}, daughter of Ashbell · Age ${S.age} · Day ${Math.floor(S.day)}</span></div>
 <div class="dim" id="flavour">${S.chapter?'Chapter Two: The Guest Arrives':'Chapter One: The Bell That Burned'} — a place is set for you, though you are already seated.</div>`;
 $('#destinyLabel').textContent=`Destiny ${Math.floor(S.destiny)}%`;
 $('#destinyFill').style.width=Math.min(100,S.destiny)+'%';
 $('#tabs').innerHTML=TABS.map(([id,n])=>{const dis=id==='dungeon'&&!S.companion;return`<button data-tab="${id}" class="${tab===id?'on':''}" ${dis?'disabled':''}>${n}${dis?' (locked)':''}</button>`}).join('');
 document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});
 $('#musicBtn').textContent=S.music?'Music: On':'Music: Off';
 const M=$('#main');let body='';
 if(tab==='action'){body=ACTIONS.filter(a=>a.show()).map(a=>`<button class="action" data-id="${a.id}"><span class="fill" id="fill-${a.id}"></span><span class="aname">${a.name}</span><span class="ameta">(${S.counts[a.id]||0}) ${a.time}s${queue.filter(q=>q===a.id).length?' queued '+queue.filter(q=>q===a.id).length:''}</span><span class="loop ${S.loop[a.id]?'on':''}" data-loop="${a.id}" title="Loop">Loop</span><span class="desc">${a.desc}</span></button>`).join('')||'<div class="card">Nothing… yet.</div>';}
 else if(tab==='dungeon'){body=`<div class="card"><h3>Sunken Bellworks</h3>A flooded chapel beneath Ashbell. Bells underwater, still tolling. ${S.companion?'Your cinder moth glows near secrets.':'Find a companion first.'}<br>Clears: ${S.dungeonClears} · Recommended ATK 6+</div><button class="bigbtn" id="dunBtn" ${running?'disabled':''}>Enter the Bellworks (auto-battle)</button><div class="card">Reincarnation — locked. Finish your chronicle first.</div>`;}
 else if(tab==='quest'){const qs=[['Hear the bell',S.flags.woke],['Gather warm ash x6',(S.counts.ash||0)>=6],['Sell ash to Old Tam',S.flags.tam],['Learn the Missing Note',S.flags.note],['Befriend Wren (talk x3)',S.friend.Wren>=3],['Gain a companion',!!S.companion],['Clear the Sunken Bellworks',S.dungeonClears>0],['Remember who the guest is',S.chapter>0],['Prepare the guest room x2',(S.counts.guestroom||0)>=2],['Memory Tithe',S.flags.tithe]];
  body='<div class="card"><h3>Story</h3>'+qs.map(q=>`${q[1]?'[x]':'[ ]'} ${q[0]}<br>`).join('')+`</div><div class="card"><h3>Achievements</h3>${[['First Bell',S.flags.woke],['Warm Hands',(S.counts.ash||0)>=10],['Tooth Friend',S.friend.Wren>=5],['Bell Diver',S.dungeonClears>=1],['Guest',S.chapter>=1],['Eight Winters',S.age>=8]].map(a=>(a[1]?'[x] ':'[ ] ')+a[0]).join('<br>')}</div>`;}
 else if(tab==='routine'){body=`<div class="card"><h3>Routine</h3>Loop slots repeat actions. Offline bonus applies while away.<br><br>
 <div class="rrow"><span>Slot 1</span><b>${(ACTIONS.find(a=>S.loop[a.id])||{}).name||'— empty —'}</b></div>
 <div class="rrow"><span>Slot 2</span><b>— empty —</b></div>
 <div class="rrow pink"><span>Guest</span><b>unassignable</b></div>
 <p class="dim">The Guest slot cannot be assigned. Some mornings a chore is already done before you wake — badly, or lovingly. Nobody admits to it.</p></div>`;}
 else{body=`<div class="card"><h3>Chronicle of Ashbell</h3>
 <p><b>${S.name}</b> — a girl of seven, daughter of Sera and Bram. The guest the village prepares for is her, older, coming back.</p>
 <p><b>Ashbell</b> — a village that burned before she was born, and kept living anyway.</p>
 <p><b>Sera</b>, her mother, bell-keeper's daughter. Mends unbroken things. Hums a song with a missing note.</p>
 <p><b>Bram</b>, her father, woodcutter. Counts the uncut trees, every morning, twice.</p>
 <p><b>Wren</b>, her friend. Collects lost teeth. Dares first, thinks later.</p>
 <p><b>Old Tam</b>, ferryman of Tallowfen. Buys memories and names.</p>
 <p><b>Sister Vale</b> keeps the chapel candles. She will not cross the guest-room threshold.</p>
 <p><i>Story by Crimson, Violet &amp; Jade. Inspired by Your Chronicle.</i></p></div>
 <button class="bigbtn ghost" id="healBtn">Eat &amp; rest (3 herbs, full HP)</button><button class="bigbtn ghost" id="tonicBtn">Buy tonic from Old Tam (15g, +10 Max HP)</button><button class="bigbtn ghost" id="charmBtn">Buy bell charm (20g, +2 DEF)</button>`;}
 M.innerHTML=`<div id="cols"><div id="colMain">${body}</div>${resources()}</div>`;
 M.querySelectorAll('.action').forEach(b=>b.onclick=e=>{const lp=e.target.closest('[data-loop]');if(lp){e.stopPropagation();S.loop[lp.dataset.loop]=!S.loop[lp.dataset.loop];save();render();return}startAction(b.dataset.id)});
 const d=$('#dunBtn');if(d)d.onclick=dungeon;
 const hb=$('#healBtn');if(hb)hb.onclick=()=>{if(S.herbs>=3){S.herbs-=3;S.hp=S.maxhp;log('You eat, rest, dream of bells. <b>HP full.</b>','good')}else toast('Need 3 herbs');save();render()};
 const tb=$('#tonicBtn');if(tb)tb.onclick=()=>{if(S.gold>=15){S.gold-=15;S.maxhp+=10;S.hp+=10;log('Tonic tastes like remembering a summer. <b>Max HP +10</b>','good')}else toast('Need 15g');save();render()};
 const cb=$('#charmBtn');if(cb)cb.onclick=()=>{if(S.gold>=20&&!S.flags.charm){S.gold-=20;S.flags.charm=1;S.def+=2;log('Bell charm obtained. It rings when lies are near. <b>DEF +2</b>','good')}else toast(S.flags.charm?'Already owned':'Need 20g');save();render()};
}
function startAction(id){if(running){queue.push(id);toast('Queued: '+ACTIONS.find(a=>a.id===id).name);render();return}runAction(id)}
function runAction(id){const a=ACTIONS.find(x=>x.id===id);if(!a)return;running=id;const t0=performance.now(),dur=a.time*1000;
 const tick=()=>{const p=Math.min(1,(performance.now()-t0)/dur);const f=document.getElementById('fill-'+id);if(f)f.style.width=(p*100)+'%';if(p<1&&running===id)requestAnimationFrame(tick);else if(running===id){running=null;S.counts[id]=(S.counts[id]||0)+1;S.day+=0.12;if(S.day>=14&&!S.flags.nightDone){S.flags.nightDone=1;beat('night')}a.run();S.destiny=Math.min(99,S.destiny+0.35);checkUnlocks();save();render();blip();
   if(S.loop[id]&&a.show())runAction(id);else if(queue.length)runAction(queue.shift());}};
 requestAnimationFrame(tick)}
const EVENTS=[' Ash-rain. The village puts out bowls, upside down.',' Wren found a tooth under your pillow. It is not yours. It fits you.',' A single backwards note at noon. Everyone pauses, then pretends.',' An ash bloom opens out of season, facing your house.',' Old Tam ferries an empty boat across Tallowfen. It sits low, as if loaded.',' Sera mends a coat nobody owns. It is your size, older.'];
function checkUnlocks(){const total=Object.values(S.counts).reduce((a,b)=>a+b,0);if(total>0&&total%12===0&&S.flags['ev'+total]!==1){S.flags['ev'+total]=1;log(EVENTS[(total/12-1)%EVENTS.length],'story')}if(S.day>=30&&S.age===7){S.age=8;cutscene('',`You turn eight.\n\nThe village sets your place — and the guest's place — and for one moment the two chairs look identical.\n\nBram gives you a longer knife. Sera hums, and the missing note is smaller than last year.`,[{t:'Grow up a little',f:()=>{S.maxhp+=5;S.hp+=5;S.atk+=1;log(' <b>Age 8. Max HP +5, ATK +1.</b>','good')}}])}if(S.mem>=9&&!S.companion&&!S.flags.beat_moth)beat('moth');if(S.friend.Wren>=3&&!S.flags.wrenGift){S.flags.wrenGift=1;S.gold+=10;unlock('Wren gives you 10g she found “in a tooth”. Friendship matters.');log(' Wren: “For the guest fund. Don’t tell the guest.” <b>Gold +10</b>','good')}}
/* dungeon */
function dungeon(){if(running)return;running='dungeon';render();const tier=S.dungeonClears;const foes=[[' Ash Slime',12+tier*8,2+tier],[' Bell Imp',18+tier*10,3+tier],[' The Bell Thing',30+tier*14,4+tier]];if(tier>=1)foes.push([' Bloom Wraith',45+tier*12,5+tier]);let fi=0;
 log(' You descend into the Sunken Bellworks. Water to your ankles. Bells below the surface, tolling up through your bones.','story');
 const fight=()=>{if(fi>=foes.length){running=null;S.dungeonClears++;S.gold+=25;S.mem+=2;S.destiny=Math.min(99,S.destiny+15);log(' <b>Bellworks cleared!</b> Gold +25, Memory +2. The deepest bell is silent. Waiting.','good');blip('up');save();render();if(S.dungeonClears===1)beat('remember');return}
  let [name,ehp,eatk]=foes[fi];log(` <b>${name}</b> appears! (HP ${ehp})`);
  const round=()=>{const dmg=Math.max(1,Math.round(S.atk+Math.random()*3));ehp-=dmg;log(`You strike ${name} for <b>${dmg}</b>. ${ehp>0?`Enemy HP ${ehp}`:''}`);
   if(ehp<=0){log(` ${name} dissolves into warm ash. <b>Ash +3</b>`,'good');S.ash+=3;fi++;save();render();setTimeout(fight,700);return}
   const ed=Math.max(0,eatk-Math.floor(S.def/2)+Math.floor(Math.random()*2));S.hp-=ed;log(`${name} hits you for <b>${ed}</b>. Your HP ${Math.max(0,Math.floor(S.hp))}`,'bad');render();
   if(S.hp<=0){S.hp=1;running=null;log(' You wake at home. Sera is mending your cloak. It was never torn. <b>Train more, then return.</b>','bad');blip('bad');save();render();return}
   setTimeout(round,650)};setTimeout(round,650)};setTimeout(fight,600)}
/* boot */
const had=load();render();
if(had&&S.started){const mins=(Date.now()-S.lastSeen)/60000;if(mins>2){const g=Math.floor(Math.min(mins,480)/2);S.ash+=g;S.gold+=g;log(` <b>While you were away</b> (${Math.floor(mins)} min): the village kept your place set. Ash +${g}, Gold +${g}.`,'sys')}log(` Welcome back, ${S.name}. The bell missed you. Probably.`,'story')}
else{cutscene('bloom',`Ashbell burned before you were born.\n\nThe village rebuilt around the ashes, set an extra place at every table, and agreed — without ever discussing it — to forget why.\n\nYou are seven years old, the daughter of Sera and Bram. Today, at noon, the bell that no longer exists is going to ring.\n\nWhat is your name, girl?`,[
 {t:'Ren',f:()=>intro()},
 {t:'Ash',f:()=>{S.name='Ash';intro()}},
 {t:'Sol',f:()=>{S.name='Sol';intro()}}])}
function intro(){S.started=true;log(`<b>${S.name}, daughter of Sera and Bram, age 7.</b> A chronicle begins.`,'story');unlock('Tap  Wake when you’re ready. Loop  repeats actions.');save();render()}
$('#musicBtn').onclick=()=>{S.music=!S.music;if(S.music)startMusic();else clearInterval(musicTimer);save();render();toast(S.music?' Music on':' Music off')};
$('#saveBtn').onclick=()=>{save();toast(' Saved.')};
$('#resetBtn').onclick=()=>{if(confirm('Start a new chronicle? This erases your save.')){localStorage.removeItem(SAVE);location.reload()}};
document.addEventListener('pointerdown',()=>{if(S.music&&!AC)startMusic()},{once:true});
setInterval(()=>{if(S.started)save()},15000);
window.__game={get S(){return S},ACTIONS,beat,dungeon,render};
