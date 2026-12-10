// Lesson 5 - Review Colors (11 colors)
// Games: Look & Circle, True or False?, Look & Write, Sentence Builder, Answer Me!, Story Time.
// Same structure as Lessons 3-4: profile from enterLesson(), results synced with saveAttempt().
import {saveAttempt} from '../js/services/backend.js';
import {colors,games,CHAIN,PASSAGES,ZOO} from './config.js';
import {enterLesson,formatStudentProfile} from '../js/services/student-profile.js';
import {stopSpeech,isSpeechSupported} from '../js/core/speech.js';

const app=document.querySelector('#color-app'),student=enterLesson();
const names=Object.keys(colors);
const ANIMALS=['bear','bird','duck','horse','frog','cat','dog','fish','sheep'];
const OBJECTS=['apple','ball','balloon','car','kite','flower','umbrella','star','cup'];
const NOUNS=[...ANIMALS,...OBJECTS];
const DARK=new Set(['black','brown']);
const CHEERS=['Great job!','Awesome!','Super!','Fantastic!','You did it!','Well done!'];

/* ---------- small helpers ---------- */
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n);
const one=a=>a[Math.floor(Math.random()*a.length)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const art_=w=>/^[aeiou]/i.test(w)?'an':'a';
const aphrase=(c,n)=>`${art_(c)} ${c} ${n}`;
// compare typed text without caring about capitals, punctuation or "It is" / "It's"
const norm=t=>String(t).toLowerCase().replace(/[’‘`]/g,"'").replace(/\bit is\b/g,"it's").replace(/\bi am\b/g,"i'm").replace(/[^a-z' ]/g,' ').replace(/'/g,'').replace(/\s+/g,' ').trim();
const lev=(a,b)=>{const m=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]};
const chainName=e=>e.label||`${e.c} ${e.n}`;
const chainLine=e=>`${cap(chainName(e))}, ${chainName(e)}. What do you see?`;
const chainReply=e=>`I see ${art_(chainName(e))} ${chainName(e)} looking at me.`;

const key='colors5:v1:'+(student?.id||JSON.stringify([student?.display_name,student?.class_name]));
let state={best:{},session:null,sound:true,seen:[],queue:{}};
try{state={...state,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
state.queue=state.queue||{};
let screen='home',s=state.session,selected=0,slow=false,run=0,playing=false,tutorial=null,help=false,audioStatus='',storageError=false,sample=null,chantIdx=-1,lastSeed=0;
function persist(){state.session=s;try{localStorage.setItem(key,JSON.stringify(state))}catch{storageError=true}}

/* ---------- sync results to the teacher dashboard ---------- */
let syncing=false;
function queueResult(){
  if(!student?.id||!s?.done)return;
  s.id||=crypto.randomUUID();
  s.completedAt||=new Date().toISOString();
  const accuracy=s.score/s.questions.length;
  state.queue[s.id]={id:s.id,game:{id:'colors5_'+s.kind},startedAt:s.startedAt||s.completedAt,completedAt:s.completedAt,score:s.score*10,totalRounds:s.questions.length,results:s.results,stars:starsFor(accuracy)};
}
async function syncResults(){
  if(!student?.id||syncing)return;
  syncing=true;
  try{for(const [id,attempt] of Object.entries(state.queue)){await saveAttempt(attempt);delete state.queue[id];persist()}}
  catch(error){console.warn('Lesson 5 sync failed:',error)}
  finally{syncing=false;if(screen==='home'||screen==='result')render()}
}
const starsFor=acc=>acc>=0.9?3:acc>=0.7?2:1;

/* ---------- speech + small sound effects ---------- */
let pendingSpeech=null;
const stop=()=>{run++;playing=false;chantIdx=-1;if(pendingSpeech)pendingSpeech(false);stopSpeech()};
function speak(text,{rate=.9}={}){return new Promise(resolve=>{if(!isSpeechSupported()||!state.sound){resolve(false);return}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;const voices=window.speechSynthesis.getVoices();const voice=voices.find(v=>/zira/i.test(v.name)&&/^en-US$/i.test(v.lang))||voices.find(v=>/^en-US$/i.test(v.lang));if(voice)u.voice=voice;let timer;const finish=ok=>{clearTimeout(timer);if(pendingSpeech===finish)pendingSpeech=null;resolve(ok)};pendingSpeech=finish;u.onend=()=>finish(true);u.onerror=()=>finish(false);timer=setTimeout(()=>{finish(false);stopSpeech()},20000);window.speechSynthesis.speak(u)})}
async function say(t){stop();if(!state.sound||!isSpeechSupported())return false;try{return await speak(t,{rate:slow?.65:.9})}catch{return false}}
let audioCtx;
function sfx(kind){
  if(!state.sound)return;
  try{
    audioCtx||=new (window.AudioContext||window.webkitAudioContext)();
    const notes={ok:[660,880],bad:[260],win:[523,659,784,1047]}[kind]||[];
    notes.forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+i*.11;o.type=kind==='bad'?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.25)});
  }catch{}
}

/* ---------- artwork (inline SVG, original drawings) ---------- */
let gid=0;
const eye=(x,y,r=7)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r/2}" fill="#26222d" stroke="none"/>`;
// color can be one color name or [left,right] for a two-color picture ("It's red and green.")
function art(kind,color){
  const two=Array.isArray(color)&&color.length>1,main=Array.isArray(color)?color[0]:color;
  let defs='',f=colors[main]||'#fffdf8';
  if(two){const id='g5'+(++gid);defs=`<defs><linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset=".5" stop-color="${colors[color[0]]}"/><stop offset=".5" stop-color="${colors[color[1]]}"/></linearGradient></defs>`;f=`url(#${id})`}
  const st='#483b58',dk=DARK.has(main)&&!two,ln=dk?'#fffdf8':st,lo=dk?' opacity=".7"':'';
  const shapes={
    balloon:`<ellipse cx="90" cy="70" rx="48" ry="59" fill="${f}"/><path d="M90 129l-8 12h16z" fill="${f}"/><path d="M90 141q25 20 0 36" fill="none"/><path d="M62 42q8-14 24-17" fill="none" stroke="${ln}"${lo} stroke-width="5"/>`,
    kite:`<path d="M90 12L151 70 90 147 29 70Z" fill="${f}"/><path d="M90 12v135M29 70h122" fill="none" stroke="${ln}"${lo}/><path d="M90 147q30 15 0 30" fill="none"/>`,
    umbrella:`<path d="M18 90Q20 20 90 17Q160 20 162 90Q138 70 114 90Q90 70 66 90Q42 70 18 90Z" fill="${f}"/><path d="M90 81v67q0 30 23 13" fill="none"/>`,
    ball:`<circle cx="90" cy="90" r="66" fill="${f}"/><path d="M35 55Q90 100 145 55M90 24V156" fill="none" stroke="${ln}"${lo?' opacity=".6"':' opacity=".4"'}/>`,
    flower:`${[0,60,120,180,240,300].map(a=>`<ellipse cx="90" cy="43" rx="23" ry="36" transform="rotate(${a} 90 90)" fill="${f}"/>`).join('')}<circle cx="90" cy="90" r="25" fill="#ffd95e"/>`,
    car:`<path d="M20 83L43 40H118L145 83H159V137H20Z" fill="${f}"/><path d="M54 51H110L128 82H37Z" fill="#e6f4ff"/><circle cx="49" cy="138" r="17" fill="#483b58"/><circle cx="133" cy="138" r="17" fill="#483b58"/><circle cx="49" cy="138" r="6" fill="#ddd" stroke="none"/><circle cx="133" cy="138" r="6" fill="#ddd" stroke="none"/>`,
    apple:`<path d="M90 45C20 6 9 96 48 143Q70 169 90 151Q113 169 136 143C173 96 160 6 90 45Z" fill="${f}"/><path d="M90 45Q80 20 103 9" fill="none"/><path d="M96 30q22-14 38-4q-14 18-38 4z" fill="#58b368"/>`,
    star:`<path d="M90 13L112 63 166 68 125 105 138 160 90 131 42 160 55 105 14 68 68 63Z" fill="${f}"/>`,
    cup:`<path d="M30 52H132V92Q132 144 81 144Q30 144 30 92Z" fill="${f}"/><path d="M132 66H150Q168 66 168 88Q168 110 144 112" fill="none"/><path d="M22 52H140" fill="none"/><path d="M50 160H112" fill="none"/>`,
    cat:`<path d="M36 82L40 24 82 56Z M144 82L140 24 98 56Z" fill="${f}"/><ellipse cx="90" cy="104" rx="64" ry="54" fill="${f}"/>${eye(66,94,8)}${eye(114,94,8)}<path d="M84 114h12l-6 8z" fill="#ff8fb0"/><path d="M90 122v6M90 128q-8 8-16 2M90 128q8 8 16 2M30 112l24 4M30 130l24-6M150 112l-24 4M150 130l-24-6" fill="none" stroke="${ln}"${lo} stroke-width="3"/>`,
    sheep:`${[[48,70],[90,50],[132,70],[40,112],[140,112],[64,142],[116,142]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="30" fill="${f}"/>`).join('')}<circle cx="90" cy="100" r="48" fill="${f}"/><ellipse cx="90" cy="112" rx="29" ry="36" fill="#f4dfc6"/>${eye(78,104,6)}${eye(102,104,6)}<ellipse cx="90" cy="124" rx="8" ry="5" fill="#483b58" stroke="none"/>`,
    duck:`<ellipse cx="86" cy="118" rx="62" ry="46" fill="${f}"/><circle cx="108" cy="58" r="36" fill="${f}"/><path d="M138 60Q172 56 168 74Q160 84 136 78Z" fill="#ffb347"/>${eye(112,50,8)}<path d="M54 116Q76 90 104 120Q80 150 54 116Z" fill="${f}" opacity=".6"/>`,
    bear:`<circle cx="46" cy="42" r="21" fill="${f}"/><circle cx="134" cy="42" r="21" fill="${f}"/><circle cx="46" cy="42" r="9" fill="#e8b98e" stroke="none"/><circle cx="134" cy="42" r="9" fill="#e8b98e" stroke="none"/><ellipse cx="90" cy="98" rx="62" ry="58" fill="${f}"/><ellipse cx="90" cy="120" rx="28" ry="21" fill="#f3d9b8"/><ellipse cx="90" cy="110" rx="10" ry="7" fill="#26222d" stroke="none"/>${eye(64,84)}${eye(116,84)}<path d="M90 117v8M80 130q10 7 20 0" fill="none" stroke="#483b58" stroke-width="3"/>`,
    bird:`<path d="M44 96L8 74 14 112Z" fill="${f}"/><ellipse cx="82" cy="102" rx="58" ry="44" fill="${f}"/><circle cx="130" cy="62" r="30" fill="${f}"/><path d="M154 56L178 66 154 76Z" fill="#ffb347"/>${eye(134,56,8)}<path d="M52 98Q82 70 108 108Q80 130 52 98Z" fill="${f}" opacity=".65"/><path d="M78 146v22M98 146v22M70 168h16M90 168h16" fill="none"/>`,
    horse:`<path d="M26 100Q2 112 12 156Q30 140 36 118Z" fill="${f}"/><rect x="44" y="128" width="15" height="42" rx="6" fill="${f}"/><rect x="72" y="134" width="15" height="36" rx="6" fill="${f}"/><rect x="108" y="134" width="15" height="36" rx="6" fill="${f}"/><rect x="132" y="128" width="15" height="42" rx="6" fill="${f}"/><ellipse cx="88" cy="112" rx="60" ry="34" fill="${f}"/><path d="M104 106L116 56Q122 30 146 26Q170 24 176 46Q178 62 162 64Q150 62 146 70L138 108Z" fill="${f}"/><path d="M130 30L134 8 148 26Z" fill="${f}"/><path d="M124 40Q104 48 108 66Q100 78 108 92" fill="none" stroke="${ln}"${lo} stroke-width="7"/>${eye(158,42,6)}<circle cx="171" cy="52" r="2.6" fill="#483b58" stroke="none"/>`,
    frog:`<ellipse cx="44" cy="150" rx="22" ry="11" fill="${f}"/><ellipse cx="136" cy="150" rx="22" ry="11" fill="${f}"/><ellipse cx="90" cy="108" rx="68" ry="48" fill="${f}"/><circle cx="54" cy="58" r="23" fill="${f}"/><circle cx="126" cy="58" r="23" fill="${f}"/>${eye(54,56,11)}${eye(126,56,11)}<path d="M48 112Q90 146 132 112" fill="none" stroke="${ln}"${lo} stroke-width="4"/><circle cx="82" cy="92" r="3" fill="#483b58" stroke="none"/><circle cx="98" cy="92" r="3" fill="#483b58" stroke="none"/>`,
    dog:`<ellipse cx="30" cy="84" rx="20" ry="38" fill="${f}" transform="rotate(12 30 84)"/><ellipse cx="150" cy="84" rx="20" ry="38" fill="${f}" transform="rotate(-12 150 84)"/><ellipse cx="90" cy="98" rx="55" ry="54" fill="${f}"/><ellipse cx="90" cy="120" rx="29" ry="22" fill="#fff3e0"/><ellipse cx="90" cy="108" rx="11" ry="8" fill="#26222d" stroke="none"/>${eye(68,86)}${eye(112,86)}<path d="M90 116v8M78 128q12 8 24 0" fill="none" stroke="#483b58" stroke-width="3"/><path d="M86 130q4 16 8 0Z" fill="#ff8fb0" stroke-width="2"/>`,
    fish:`<path d="M138 92L174 56V128Z" fill="${f}"/><ellipse cx="84" cy="92" rx="62" ry="42" fill="${f}"/><path d="M70 52Q92 22 112 54Z" fill="${f}"/>${eye(52,82,9)}<path d="M36 100q8 6 16 0" fill="none" stroke="${ln}"${lo} stroke-width="3"/><path d="M92 70q10 22 0 44M112 72q10 20 0 40" fill="none" stroke="${ln}"${lo?' opacity=".5"':' opacity=".35"'} stroke-width="3"/>`,
    blob:`<path d="M90 14Q112 6 124 28Q156 22 154 52Q178 66 160 92Q176 118 148 130Q146 160 116 154Q96 176 78 154Q46 166 38 136Q8 122 26 94Q6 66 36 54Q30 22 62 26Q72 8 90 14Z" fill="${f}"/><circle cx="160" cy="26" r="8" fill="${f}"/><circle cx="20" cy="150" r="6" fill="${f}"/><circle cx="166" cy="150" r="5" fill="${f}"/>`
  };
  return `<svg viewBox="0 0 180 180" aria-hidden="true" stroke="${st}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${defs}${shapes[kind]||shapes.ball}</svg>`;
}
const btn=(text,a,v='',cl='',disabled=false,attrs='')=>`<button type="button" data-a="${a}" data-v="${esc(v)}" class="${cl}" ${attrs} ${disabled?'disabled':''}>${text}</button>`;
const dot=n=>`<span class="c5-dot" style="background:${colors[n]}"></span>`;
const game=id=>games.find(g=>g.id===id&&g.enabled);

/* ---------- question generators (plain data, safe to store in localStorage) ---------- */
const randItem=()=>({n:one(NOUNS),c:one(names)});
function wrongVariants(c,n,count){
  const other=()=>one(names.filter(x=>x!==c)),otherN=()=>one(NOUNS.filter(x=>x!==n));
  return [{c:other(),n},{c,n:otherN()},{c:other(),n:otherN()}].slice(0,count);
}
const nounIsAnimal=n=>ANIMALS.includes(n);

function makeCircle(k){
  const mode=k%2===0?'see':'hear',t=randItem();
  const options=shuffle([t,...wrongVariants(t.c,t.n,k<4?1:2)]);
  return {mode,t,options,a:options.findIndex(o=>o===t)};
}
function makeYesNo(k,yes,pattern){
  const ns=pick(ANIMALS,3),cs=pick(names,3),j=Math.floor(Math.random()*3);
  const n=ns[j],real=cs[j],wrong=Math.random()<.6?cs[(j+1)%3]:one(names.filter(x=>x!==real));
  let text,truth;
  if(pattern===3){const c=yes?wrong:real;text=`The ${n} is not ${c}.`;truth=c!==real}
  else{const c=yes?real:wrong;truth=c===real;text=pattern===0?`The ${n} is ${c}.`:pattern===1?`There is ${aphrase(c,n)} in the picture.`:`I see ${aphrase(c,n)}.`}
  return {scene:ns.map((x,i)=>({n:x,c:cs[i]})),text,yes:truth};
}
function makeWrite(){const t=randItem();return {t,expected:`${t.c} ${t.n}`}}
function makeBuild(type){
  if(type==='pic'){
    const t=randItem(),words=['The',t.n,'is',`${t.c}.`];
    return {type,art:{n:t.n,c:t.c},prompt:'Look at the picture. Build a sentence.',target:`The ${t.n} is ${t.c}.`,tiles:shuffle([...words,...pick(['a','are','it'],2)]),say:`The ${t.n} is ${t.c}.`};
  }
  if(type==='qa'){
    const o=one(NOUNS),two=Math.random()<.4,cs=two?pick(names,2):[one(names)];
    const words=two?["It's",cs[0],'and',`${cs[1]}.`]:["It's",`${cs[0]}.`];
    const extra=pick(['is','the',one(names.filter(x=>!cs.includes(x)))],2);
    return {type,art:{n:o,c:cs.length>1?cs:cs[0]},prompt:`What color is the ${o}?`,target:words.join(' '),accept:two?[`its ${cs[1]} and ${cs[0]}`]:[],tiles:shuffle([...words,...extra]),say:`What color is the ${o}?`};
  }
  if(type==='ask'){
    const o=one(NOUNS),words=['What','color','is','the',`${o}?`];
    return {type,art:{n:o,c:one(names)},prompt:'Ask the question about the picture.',target:`What color is the ${o}?`,tiles:shuffle([...words,...pick(['are','a','it'],2)]),say:`What color is the ${o}?`};
  }
  const i=Math.floor(Math.random()*9),cur=CHAIN[i],next=CHAIN[i+1],reply=chainReply(next);
  const words=reply.split(' ');
  return {type:'chant',art:{n:cur.n,c:cur.c},prompt:chainLine(cur),target:reply,tiles:shuffle([...words,...pick(['you','is','am'],2)]),say:chainLine(cur)};
}
function makeAnswer(type){
  if(type==='qa'){const o=one(NOUNS),c=one(names);return {type,art:{n:o,c},prompt:`What color is the ${o}?`,expected:`It's ${c}.`,accept:[`its ${c}`],frame:"It's ____.",say:`What color is the ${o}?`}}
  if(type==='qa2'){const o=one(NOUNS),[c1,c2]=pick(names,2);return {type,art:{n:o,c:[c1,c2]},prompt:`What color is the ${o}?`,expected:`It's ${c1} and ${c2}.`,accept:[`its ${c1} and ${c2}`,`its ${c2} and ${c1}`],frame:"It's ____ and ____.",say:`What color is the ${o}?`}}
  if(type==='chant'){const i=Math.floor(Math.random()*9),cur=CHAIN[i],next=CHAIN[i+1],r=chainReply(next);return {type,art:{n:cur.n,c:cur.c},prompt:chainLine(cur),expected:r,accept:[norm(r)],frame:'I see a/an ____ looking at me.',say:chainLine(cur)}}
  const t=randItem();
  return {type:'free',art:{n:t.n,c:t.c},t,prompt:'Look at the picture. Write one sentence about it.',expected:`The ${t.n} is ${t.c}.`,
    accept:[`the ${t.n} is ${t.c}`,`it's ${aphrase(t.c,t.n)}`,`its ${aphrase(t.c,t.n)}`,`i see ${aphrase(t.c,t.n)}`,`this is ${aphrase(t.c,t.n)}`,`that is ${aphrase(t.c,t.n)}`,`there is ${aphrase(t.c,t.n)}`],
    frame:'The ____ is ____.  or  I see a ____ ____.',say:''};
}
function makeStory(){
  const picks=pick(PASSAGES.map((_,i)=>i),2),out=[];
  for(const p of picks)PASSAGES[p].qs.forEach((q,qi)=>{
    const opts=PASSAGES[p].qs[qi].o.length===2?[...q.o]:shuffle(q.o);
    out.push({p,qi,opts,a:opts.indexOf(q.o[q.a]),first:qi===0});
  });
  return out;
}
const an=w=>`It is ${art_(w)} ${w}.`;
function makeAnimals(count){
  const types=shuffle(['see','see','hear','hear','clue','clue','clue','write','write','write']);
  return pick(ZOO.map((_,i)=>i),count).map((t,k)=>{
    const type=types[k%types.length],o=shuffle([t,...pick(ZOO.map((_,i)=>i).filter(i=>i!==t),3)]);
    const w=ZOO[t][0];
    return {type,t,o,a:o.indexOf(t),expected:an(w),word:w,before:`It is ${art_(w)}`,bank:shuffle([w,...o.filter(i=>i!==t).slice(0,2).map(i=>ZOO[i][0])])};
  });
}
function animalBody(d,q,locked){
  const [,e,,clue]=ZOO[q.t],big=`<div class="c5-bigemoji">${e}</div>`;
  if(q.type==='write')return `<h2>What is it? Write one word.</h2>${big}${blankLine(q)}${inputBox(d,'one word')}<div class="c5-row">${btn('Check','check','','c5-primary',locked)}</div>${hintBox(d,q)}`;
  const head=q.type==='see'?`<h2>What animal is it?</h2>${big}`:q.type==='hear'?`<h2>Listen and tap the animal.</h2>${btn('🔊 Listen','listen','','c5-primary')}`:`<h2>Who am I?</h2><p class="c5-sent">${clue}</p>${btn('🔊 Listen','listen')}`;
  return `${head}<div class="c5-options${q.type==='see'?'':' c5-pics'}">${q.o.map((x,i)=>btn(q.type==='see'?ZOO[x][0]:`<span class="c5-emoji">${ZOO[x][1]}</span>`,'pick',i,'c5-opt'+(d.wrongs?.includes(i)?' c5-bad':'')+(locked&&i===q.a?' c5-good':''),locked)).join('')}</div>`;
}
function zooScreen(){
  return `<section class="c5-panel"><div class="c5-eyebrow">ANIMAL FRIENDS</div><h1>Meet the animals</h1><p>Tap a card to listen. Then say the sentence!</p><div class="c5-zoo">${ZOO.map(([w,e,vi,clue],i)=>btn(`<span class="c5-emoji">${e}</span><b>${w}</b><small>${vi}</small><em>${an(w)}</em>`,'zoosay',i,'c5-animal')).join('')}</div><div class="c5-row">${btn('Back','home')}${btn('Play the quiz →','tutorial','animal','c5-primary')}</div></section>`;
}
function makeBlank(k){
  const c=one(names),n=one(ANIMALS),isColor=k%2===0,word=isColor?c:n;
  const before=isColor?`The ${n} is`:`It is ${art_(c)} ${c}`;
  return {type:'blank',art:{n,c},word,before,expected:`${before} ${word}.`,say:`${before} ${word}.`,
    bank:shuffle([word,...pick((isColor?names:ANIMALS).filter(x=>x!==word),2)])};
}
const blankLine=q=>`<p class="c5-sent">${q.before} ______.</p><p class="c5-bank">${q.bank.map(w=>`<span>${w}</span>`).join('')}</p>`;
function makeShortWrite(_,k){
  const isColor=k%2===0,c=one(names),n=one(isColor?NOUNS:ANIMALS),word=isColor?c:n;
  return {t:{c,n},word,expected:`${c} ${n}`,before:isColor?'':c,line:isColor?`______ ${n}`:`${c} ______`,
    bank:shuffle([word,...pick((isColor?names:ANIMALS).filter(x=>x!==word),2)])};
}
function questions(kind,count){
  if(!Number.isInteger(count)||count<1)throw Error('Invalid question count');
  let list;
  if(kind==='circle')list=Array.from({length:count},(_,k)=>makeCircle(k));
  else if(kind==='yesno'){const yes=shuffle(Array.from({length:count},(_,i)=>i%2===0)),pat=shuffle(Array.from({length:count},(_,i)=>i%4));list=yes.map((y,k)=>makeYesNo(k,y,pat[k]))}
  else if(kind==='write')list=Array.from({length:count},makeShortWrite);
  else if(kind==='build'){const types=shuffle(['pic','qa','ask','chant','qa','pic']);list=Array.from({length:count},(_,k)=>makeBuild(types[k%types.length]))}
  else if(kind==='answer'){const types=shuffle(['qa','qa2','chant','free','free','qa']);list=Array.from({length:count},(_,k)=>makeBlank(k))}
  else if(kind==='animal')list=makeAnimals(count);
  else list=makeStory();
  return list.slice(0,count);
}

/* ---------- screens ---------- */
const mascot=()=>`<div class="c5-mascot" aria-hidden="true">${art('bear','brown')}</div>`;
const totalStars=()=>Object.values(state.best).reduce((a,b)=>a+(b.stars||0),0);
function home(){
  const enabled=games.filter(g=>g.enabled),done=enabled.filter(g=>state.best[g.id]).length,max=enabled.length*3,all=done===enabled.length;
  const next=enabled.find(g=>!state.best[g.id]);
  return `<section class="c5-panel c5-hero">
    <div class="c5-eyebrow">LESSON 05 · REVIEW COLORS</div>
    ${mascot()}
    <h1>Color Party!</h1>
    <p>Review all 11 colors, then read, write and build sentences.</p>
    <div class="c5-palette" aria-hidden="true">${names.map(dot).join('')}</div>
    <div class="c5-scorebar"><b class="c5-badge">⭐ ${totalStars()} / ${max}</b><b class="c5-badge">${done} / ${enabled.length} games</b></div>
    <div class="c5-progress" aria-hidden="true"><i style="width:${done/enabled.length*100}%"></i></div>
    ${all?'<p class="c5-trophy">🏆 You finished every game! Try to win more stars.</p>':''}
  </section>
  <section class="c5-panel c5-menu">
    <div class="c5-row c5-top">${btn(`<span class="c5-ico">🎨</span><span><b>Explore Colors</b><small>${state.seen.length}/${names.length} colors</small></span>`,'explore','','c5-game')}${btn(`<span class="c5-ico">🐻</span><span><b>Brown Bear Chant</b><small>Listen and sing along</small></span>`,'chant','','c5-game')}${btn(`<span class="c5-ico">🦁</span><span><b>Animal Friends</b><small>${ZOO.length} animals</small></span>`,'zoo','','c5-game')}</div>
    ${s&&!s.done?btn('▶ Continue my game','resume','','c5-primary c5-wide'):''}
    ${enabled.map(g=>{const b=state.best[g.id];return btn(`<span class="c5-ico c5-ico-art">${art(g.icon,'orange')}</span><span><b>${g.title}</b><small>${g.skill} · ${g.count} questions</small></span><span class="c5-stars" aria-label="${b?b.stars:0} stars">${[1,2,3].map(i=>`<i class="${b&&i<=b.stars?'on':''}">★</i>`).join('')}</span>`,'tutorial',g.id,'c5-game c5-card'+(next&&next.id===g.id?' c5-next':''),false,`style="--accent:${g.accent}"`)}).join('')}
    <p class="c5-sync">${Object.keys(state.queue).length?'Results pending sync. Please check your connection.':student?.id?'Completed games are synced to your teacher.':'Local practice — results stay on this device.'}</p>
  </section>`;
}
function explore(){
  const c=names[selected];
  return `<section class="c5-panel"><div class="c5-eyebrow">EXPLORE · 11 COLORS</div><div class="c5-stage c5-splash" style="--tint:${colors[c]}">${art('blob',c)}</div><h1 class="c5-name">${c}</h1><p class="c5-big">What color is it? <b>It's ${c}.</b></p><div class="c5-row c5-chips">${names.map((n,i)=>btn(`${dot(n)}${n}`,'color',i,i===selected?'c5-selected':'')).join('')}</div><div class="c5-row">${btn('←','prev')}${btn('🔊 Listen','word','','c5-primary')}${btn('🔊 Sentence','phrase')}${btn('→','nextcolor')}</div><div class="c5-row">${btn(playing?'⏹ Stop':'▶ Play all','all')}${btn(slow?'🐢 Slow audio':'🐇 Normal audio','slow')}${btn('Back','home')}</div></section>`;
}
function chantScreen(){
  const rows=CHAIN.slice(0,9).map((e,i)=>`<div class="c5-chant${chantIdx===i?' on':''}">${btn(`<span class="c5-ico c5-ico-art">${art(e.n,e.c)}</span><span class="c5-lines"><b>${esc(chainLine(e))}</b><em>${esc(chainReply(CHAIN[i+1]))}</em></span><span>🔊</span>`,'line',i,'c5-game')}</div>`).join('');
  return `<section class="c5-panel"><div class="c5-eyebrow">CHANT</div><h1>Brown Bear, Brown Bear</h1><p>Tap a line to listen, or play the whole chant.</p><div class="c5-row">${btn(playing?'⏹ Stop':'▶ Play chant','playchant','','c5-primary')}${btn(slow?'🐢 Slow audio':'🐇 Normal audio','slow')}${btn('Back','home')}</div>${rows}</section>`;
}
function tutorialView(){
  const g=game(tutorial);
  return `<section class="c5-panel" style="--accent:${g.accent}"><div class="c5-eyebrow">HOW TO PLAY</div><h1>${g.title}</h1><div class="c5-stage c5-small">${art(g.icon,'orange')}</div><div class="c5-steps">${g.steps.map((t,i)=>`<p><b>${i+1}</b><span>${esc(t)}</span></p>`).join('')}</div><div class="c5-row">${btn('🔊 Listen to instructions','instructions')}${btn('✏️ Try a sample','sample')}</div><div class="c5-row">${btn(help?'Continue game':"Let's Play!",'launch','','c5-primary')}${btn(help?'Close':'Back','closehelp')}</div></section>`;
}
const passage=p=>PASSAGES[p];
const stage=(a,cl='')=>`<div class="c5-stage ${cl}">${art(a.n,a.c)}</div>`;
function inputBox(d,ph){return `<input class="c5-input" data-input autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your answer" placeholder="${ph}" value="${esc(d.text)}" ${d.correct?'disabled':''}>`}
function hintBox(d,q){
  if(d.correct)return '';
  return `${d.hint?`<p class="c5-hint">💡 ${esc(hintText(d,q))}</p>`:''}${d.hint?'':btn('💡 Hint','hint','','c5-soft')}`;
}
function hintText(d,q){
  if(q.word)return 'Letters: '+q.word[0]+' _'.repeat(q.word.length-1);
  if(d.kind==='write')return 'Letters: '+q.expected.split(' ').map(w=>w[0]+'_'.repeat(w.length-1)).join('  ');
  return 'Try: '+q.frame;
}
function viewGame(d,practice=false){
  const q=d.questions[d.i],g=game(d.kind),locked=d.correct;let body='';
  if(d.kind==='circle'){
    if(q.mode==='see')body=`<h2>Look and circle.</h2>${stage({n:q.t.n,c:q.t.c})}<div class="c5-options">${q.options.map((o,i)=>btn(`${o.c} ${o.n}`,'pick',i,'c5-opt'+(d.wrongs?.includes(i)?' c5-bad':'')+(locked&&i===q.a?' c5-good':''),locked)).join('')}</div>`;
    else body=`<h2>Listen and tap the picture.</h2>${btn('🔊 Listen','listen','','c5-primary')}<div class="c5-options c5-pics">${q.options.map((o,i)=>btn(art(o.n,o.c),'pick',i,'c5-opt c5-object'+(d.wrongs?.includes(i)?' c5-bad':'')+(locked&&i===q.a?' c5-good':''),locked,'aria-label="Picture '+(i+1)+'"')).join('')}</div>`;
  }
  if(d.kind==='yesno')body=`<h2>Look and read.</h2><div class="c5-scene">${q.scene.map(x=>`<div>${art(x.n,x.c)}</div>`).join('')}</div><p class="c5-sent">${esc(q.text)}</p>${btn('🔊 Listen','listen')}<div class="c5-row c5-yn">${btn('✔ Yes','yn','yes','c5-yes',locked)}${btn('✘ No','yn','no','c5-no',locked)}</div>`;
  if(d.kind==='write')body=`<h2>Look and write.</h2>${stage({n:q.t.n,c:q.t.c})}${btn('🔊 Listen','listen')}${inputBox(d,'color + word')}<div class="c5-row">${btn('Check','check','','c5-primary',locked)}</div>${hintBox(d,q)}`;
  if(d.kind==='build'){
    const sel=d.tokens.map(i=>q.tiles[i]);
    body=`<h2>${esc(q.prompt)}</h2>${stage(q.art,'c5-small')}${btn('🔊 Listen','listen')}<div class="c5-slots" aria-live="polite">${sel.length?sel.map(w=>`<span class="c5-chip">${esc(w)}</span>`).join(' '):'<span class="c5-ph">Tap the words…</span>'}</div><div class="c5-row c5-tiles">${q.tiles.map((t,i)=>btn(esc(t),'token',i,'c5-tile'+(d.tokens.includes(i)?' c5-used':''),locked||d.tokens.includes(i))).join('')}</div><div class="c5-row">${btn('↶ Undo','undo','','',locked||!d.tokens.length)}${btn('Clear','clear','','',locked||!d.tokens.length)}${btn('Check','check','','c5-primary',locked||!d.tokens.length)}</div>`;
  }
  if(d.kind==='answer')body=`<h2>${q.type==='free'?esc(q.prompt):'Read and write your answer.'}</h2>${stage(q.art,'c5-small')}${q.type==='free'?'':`<p class="c5-sent">${esc(q.prompt)}</p>`}${q.say?btn('🔊 Listen','listen'):''}${inputBox(d,'Write a sentence…')}<div class="c5-row">${btn('Check','check','','c5-primary',locked)}</div>${hintBox(d,q)}`;
  if(d.kind==='animal')body=animalBody(d,q,locked);
  if(d.kind==='answer'&&q.word)body=`<h2>Look and write one word.</h2>${stage(q.art,'c5-small')}${blankLine(q)}${btn('🔊 Listen','listen')}${inputBox(d,'one word')}<div class="c5-row">${btn('Check','check','','c5-primary',locked)}</div>${hintBox(d,q)}`;
  if(d.kind==='write'&&q.word)body=`<h2>Look and write one word.</h2>${stage({n:q.t.n,c:q.t.c})}<p class="c5-sent">${q.line}</p><p class="c5-bank">${q.bank.map(w=>`<span>${w}</span>`).join('')}</p>${btn('🔊 Listen','listen')}${inputBox(d,'one word')}<div class="c5-row">${btn('Check','check','','c5-primary',locked)}</div>${hintBox(d,q)}`;
  if(d.kind==='story'){
    const P=passage(q.p),Q=P.qs[q.qi];
    body=`<div class="c5-passage"><div class="c5-pstage">${art(P.art[0],P.art[1].length>1?P.art[1]:P.art[1][0])}</div><div><h3>${esc(P.title)}</h3>${P.text.map(t=>`<p>${esc(t)}</p>`).join('')}${btn('🔊 Read to me','listen','','c5-soft')}</div></div><h2>${esc(Q.q)}</h2><div class="c5-options c5-col">${q.opts.map((o,i)=>btn(esc(o),'pick',i,'c5-opt'+(d.wrongs?.includes(i)?' c5-bad':'')+(locked&&i===q.a?' c5-good':''),locked)).join('')}</div>`;
  }
  const label=practice?'Try it! · Not scored':`${g.title} · ${d.i+1}/${d.questions.length}`;
  const streak=!practice&&d.streak>=2?`<span class="c5-streak">🔥 ${d.streak} in a row</span>`:'';
  const last=d.i===d.questions.length-1;
  return `<section class="c5-panel c5-play" style="--accent:${g.accent}"><div class="c5-topline"><p class="c5-count">${label}</p>${streak}</div><div class="c5-progress"><i style="width:${(d.i+(locked?1:0))/d.questions.length*100}%"></i></div>${body}<p class="c5-feedback ${locked?'c5-ok':'c5-try'}" role="status">${esc(d.feedback||audioStatus||'')}</p>${locked?btn(practice?'Back to instructions':last?'Finish! 🎉':'Next →','advance','','c5-primary c5-pulse'):''}<div class="c5-row c5-foot">${btn(practice?'Back to instructions':'How to Play',practice?'sampleback':'help')}${practice?'':btn('Pause & back','home')}</div></section>`;
}
function resultView(){
  const acc=s.score/s.questions.length,stars=starsFor(acc),pct=Math.round(acc*100);
  const miss=[...new Set(s.results.filter(r=>!r.correct).map(r=>String(r.expected)))].slice(0,5);
  const nextGame=games.find(g=>g.enabled&&g.id!==s.kind&&!state.best[g.id]);
  const conf=Array.from({length:36},(_,i)=>`<i style="left:${(i*97)%100}%;background:${colors[names[i%names.length]]};animation-delay:${(i%12)*.12}s"></i>`).join('');
  const msg=stars===3?'Perfect! You are a color star!':stars===2?'Very good! Keep practicing!':'Nice try! Play again to win more stars.';
  return `<section class="c5-panel c5-hero c5-result"><div class="c5-confetti" aria-hidden="true">${conf}</div><h1>${stars===3?'Wonderful!':'Good work!'}</h1><div class="c5-bigstars" aria-label="${stars} stars">${[1,2,3].map(i=>`<i class="${i<=stars?'on':''}">★</i>`).join('')}</div><h2>${pct}% correct on the first try</h2><p>${msg}</p>${miss.length?`<div class="c5-review"><b>Practice these:</b>${miss.map(m=>`<button type="button" data-a="say" data-v="${esc(m)}" class="c5-chip">🔊 ${esc(m)}</button>`).join('')}</div>`:''}<div class="c5-row">${btn('Play again','tutorial',s.kind)}${nextGame?btn('Next game →','tutorial',nextGame.id,'c5-primary'):''}${btn('Back to map','home','',nextGame?'':'c5-primary')}</div></section>`;
}
function render(){
  document.querySelector('#sound').textContent=state.sound?'🔊 Sound on':'🔇 Sound off';
  app.innerHTML=screen==='home'?home():screen==='explore'?explore():screen==='chant'?chantScreen():screen==='zoo'?zooScreen():screen==='tutorial'?tutorialView():screen==='sample'?viewGame(sample,true):screen==='game'?viewGame(s):resultView();
  if(storageError)app.insertAdjacentHTML('beforeend','<p role="alert">Progress could not be saved on this device.</p>');
  const d=screen==='sample'?sample:screen==='game'?s:null,inp=d&&app.querySelector('[data-input]');
  if(inp&&!inp.disabled){inp.focus({preventScroll:true});inp.setSelectionRange(inp.value.length,inp.value.length)}
}

/* ---------- game logic ---------- */
const blank=()=>({correct:false,tries:0,tokens:[],text:'',hint:false,feedback:'',wrongs:[]});
function newSession(id,qs){return {id:crypto.randomUUID(),startedAt:new Date().toISOString(),kind:id,questions:qs,i:0,score:0,streak:0,results:[],done:false,...blank()}}
function prompt(d){
  const q=d.questions[d.i];
  if(d.kind==='circle')return q.mode==='hear'?`${q.t.c} ${q.t.n}`:'';
  if(d.kind==='yesno')return q.text;
  if(d.kind==='write')return q.expected;
  if(d.kind==='build'||d.kind==='answer')return q.say;
  if(d.kind==='animal')return q.type==='clue'?ZOO[q.t][3]:ZOO[q.t][0];
  return passage(q.p).text.join(' ');
}
function navigate(to){stop();audioStatus='';screen=to;render()}
function record(d,answer,ok,question,expected){d.tries++;d.results.push({round:d.i+1,answer,correct:ok,try:d.tries,question,expected})}
function answer(d,value,ok,question,expected,hint=''){
  if(d.correct)return;
  record(d,value,ok,question,expected);
  if(ok){
    d.correct=true;
    if(d.tries===1){d.score++;d.streak=(d.streak||0)+1}else d.streak=0;
    d.feedback=one(CHEERS);sfx('ok');
  }else{
    d.streak=0;d.feedback=hint||'Good try! Try again.';sfx('bad');
    if(d.tries>=3&&(d.kind==='write'||d.kind==='answer'||d.kind==='animal'))d.hint=true;
  }
  if(screen==='game')persist();render();
}
function writeHint(val,q){
  const w=norm(val).split(' ').filter(x=>x&&x!=='a'&&x!=='an'),[c,n]=[q.t.c,q.t.n];
  if(!w.length)return 'Type the words first.';
  const okC=w.includes(c),okN=w.includes(n);
  if(okC&&okN)return 'Right words! Check the order.';
  if(okC)return 'The color is right! Check the other word.';
  if(okN)return 'The word is right! Check the color.';
  if(w.some(x=>lev(x,c)<=2||lev(x,n)<=2))return 'Almost! Check your spelling.';
  return 'Good try! Look at the picture again.';
}
function sentenceHint(val,q){
  const v=norm(val);
  if(!v)return 'Type your sentence first.';
  if(q.type==='free'){
    const c=q.t.c,n=q.t.n;
    if(!v.includes(c))return 'Look at the color in the picture.';
    if(!v.includes(n))return 'What is it? Use the picture word.';
    return 'Great words! Check your sentence pattern.';
  }
  if(q.type==='chant'){return v.startsWith('i see')?'Almost! Check the animal and its color.':'Start with "I see…".'}
  if(!/^its\b/.test(v))return 'Start with "It\'s…". Write a full sentence!';
  return 'Check the color word.';
}
function typedOk(d,q){
  const v=norm(d.text);
  if(d.kind==='write')return v===norm(q.expected)||v===norm(`${art_(q.t.c)} ${q.expected}`);
  return q.accept.map(norm).includes(v);
}
async function playAll(){if(playing){stop();render();return}if(!state.sound||!isSpeechSupported())return;stop();const r=run;playing=true;for(let i=0;i<names.length;i++){if(r!==run)return;selected=i;markSeen(names[i]);render();await speak(names[i],{rate:slow?.65:.9});if(r!==run)return;await new Promise(resolve=>setTimeout(resolve,700))}playing=false;render()}
async function playChant(){
  if(playing){stop();render();return}
  if(!state.sound||!isSpeechSupported())return;
  stop();const r=run;playing=true;
  for(let i=0;i<9;i++){
    if(r!==run)return;chantIdx=i;render();
    await speak(chainLine(CHAIN[i]),{rate:slow?.6:.8});if(r!==run)return;
    await speak(chainReply(CHAIN[i+1]),{rate:slow?.6:.8});if(r!==run)return;
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  playing=false;chantIdx=-1;render();
}
function markSeen(c){if(!state.seen.includes(c)){state.seen.push(c);persist()}}

app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,v=b.dataset.v,d=screen==='sample'?sample:s,save=()=>{if(screen==='game')persist()};
  try{switch(a){
    case'home':persist();navigate('home');break;
    case'explore':markSeen(names[selected]);navigate('explore');break;
    case'chant':navigate('chant');break;
    case'zoo':navigate('zoo');break;
    case'zoosay':say(`${ZOO[v][0]}. ${an(ZOO[v][0])} ${ZOO[v][3]}`);break;
    case'line':{const i=Number(v);stop();chantIdx=i;render();if(state.sound&&isSpeechSupported()){const r=run;await speak(chainLine(CHAIN[i]),{rate:slow?.6:.8});if(r===run)await speak(chainReply(CHAIN[i+1]),{rate:slow?.6:.8});if(r===run){chantIdx=-1;render()}}break}
    case'playchant':await playChant();break;
    case'color':selected=Number(v);markSeen(names[selected]);stop();render();say(names[selected]);break;
    case'prev':case'nextcolor':selected=(selected+(a==='prev'?names.length-1:1))%names.length;markSeen(names[selected]);stop();render();say(names[selected]);break;
    case'word':say(names[selected]);break;
    case'phrase':say(`What color is it? It's ${names[selected]}.`);break;
    case'all':await playAll();break;
    case'slow':stop();slow=!slow;render();break;
    case'say':say(v);break;
    case'tutorial':if(s&&!s.done&&!confirm('Replace your paused game?'))return;tutorial=v;help=false;navigate('tutorial');break;
    case'help':tutorial=s.kind;help=true;navigate('tutorial');break;
    case'closehelp':case'launch':if(help){help=false;navigate('game');break}if(a==='closehelp'){navigate('home');break}s=newSession(tutorial,questions(tutorial,game(tutorial).count));persist();navigate('game');break;
    case'resume':navigate('game');break;
    case'instructions':say(game(tutorial).steps.join(' '));break;
    case'sample':sample=newSession(tutorial,questions(tutorial,1));navigate('sample');break;
    case'sampleback':navigate('tutorial');break;
    case'listen':{const current=d,which=screen,index=d.i;audioStatus='Playing…';render();const speechRun=run+1;const ok=await say(prompt(d));if(run!==speechRun||screen!==which||current.i!==index||current!==(screen==='sample'?sample:s))return;audioStatus=ok?'':'Audio unavailable. Turn on sound and try again.';render();break}
    case'hint':d.hint=true;save();render();break;
    case'pick':{
      const q=d.questions[d.i],i=Number(v);if(d.wrongs.includes(i))break;
      let text,expected,question;
      if(d.kind==='circle'){const o=q.options[i],t=q.t;text=`${o.c} ${o.n}`;expected=`${t.c} ${t.n}`;question=q.mode==='hear'?'Listen and tap the picture':'Look and circle'}
      else if(d.kind==='animal'){text=ZOO[q.o[i]][0];expected=ZOO[q.t][0];question=q.type==='clue'?ZOO[q.t][3]:'Find the animal'}
      else{const P=passage(q.p).qs[q.qi];text=q.opts[i];expected=`${P.q.replace(/ …$/,'')} ${q.opts[q.a]}`;question=P.q}
      const ok=i===q.a;if(!ok)d.wrongs.push(i);
      answer(d,text,ok,question,expected);break}
    case'yn':{const q=d.questions[d.i];answer(d,v,(v==='yes')===q.yes,q.text,q.text);break}
    case'token':d.tokens.push(Number(v));save();render();break;
    case'undo':d.tokens.pop();save();render();break;
    case'clear':d.tokens=[];save();render();break;
    case'check':checkTyped(d);break;
    case'advance':
      if(screen==='sample'){navigate('tutorial');break}
      if(s.i+1===s.questions.length){s.done=true;const accuracy=Math.round(s.score/s.questions.length*100),stars=starsFor(s.score/s.questions.length),prev=state.best[s.kind];state.best[s.kind]={accuracy:Math.max(accuracy,prev?.accuracy||0),stars:Math.max(stars,prev?.stars||0)};queueResult();persist();navigate('result');sfx('win');syncResults();break}
      s.i++;Object.assign(s,blank());persist();navigate('game');break;
  }}catch(err){app.insertAdjacentHTML('beforeend','<p role="alert">Unable to start or continue. Please check the lesson configuration.</p>');console.warn(err)}
});
function checkTyped(d){
  const q=d.questions[d.i];
  if(d.kind==='build'){
    const words=d.tokens.map(i=>q.tiles[i]),value=words.join(' '),ok=norm(value)===norm(q.target)||(q.accept||[]).includes(norm(value));
    let hint='';
    if(!ok){const t=norm(q.target).split(' '),w=norm(value).split(' ');const bad=w.findIndex((x,i)=>x!==t[i]);hint=w.length<t.length&&bad===-1?'Keep going — your sentence is not finished.':`Look at word number ${bad+1}.`}
    answer(d,value,ok,q.prompt,q.target,hint);return;
  }
  const value=d.text.trim();
  if(!value){d.feedback='Type your answer first.';render();return}
  if(q.word){const v=norm(value),ok=v===q.word||v===norm(q.expected);answer(d,value,ok,q.line||`${q.before} ____.`,q.expected,lev(v,q.word)<=2?'Almost! Check your spelling.':'Look at the picture again.');return}
  if(d.kind==='animal'){const w=ZOO[q.t][0],ok=[norm(q.expected),norm(`it's ${art_(w)} ${w}`)].includes(norm(value));answer(d,value,ok,'What is it?',q.expected,norm(value).includes(w)?'Good word! Now write a full sentence: It is a/an …':'Check the animal word.');return}
  const ok=typedOk(d,q);
  const expected=q.expected;
  const hint=ok?'':d.kind==='write'?writeHint(value,q):sentenceHint(value,q);
  if(ok&&d.kind==='answer'&&(!/^[A-Z]/.test(value)||!/[.!?]$/.test(value))){
    answer(d,value,true,d.kind==='write'?'Look and write':q.prompt,expected);
    d.feedback='Correct! Tip: start with a capital letter and end with a period.';render();return;
  }
  answer(d,value,ok,d.kind==='write'?'Look and write':q.prompt,expected,hint);
}
app.addEventListener('input',e=>{
  if(!e.target.matches('[data-input]'))return;
  const d=screen==='sample'?sample:s;if(d)d.text=e.target.value;
});
app.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches('[data-input]')){e.preventDefault();const d=screen==='sample'?sample:s;if(d&&!d.correct)checkTyped(d)}
});
if(student){
  document.querySelector('#student').textContent=formatStudentProfile(student);
  document.querySelector('#sound').onclick=()=>{state.sound=!state.sound;stop();audioStatus='';persist();render()};
  window.addEventListener('pagehide',()=>{stop();persist()});
  render();
}
if(student?.id){
  window.addEventListener('online',syncResults);
  window.addEventListener('focus',syncResults);
  setInterval(syncResults,15000);
  syncResults();
}
