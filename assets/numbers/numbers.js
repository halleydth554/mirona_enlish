import { grammarBox } from '../js/grammar-box.js';
import { isSpeechSupported, speak, stopSpeech } from '../js/core/speech.js';
import { enterLesson } from '../js/services/student-profile.js';
import { getProgress, saveAttempt } from '../js/services/backend.js';

const words='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const games=[['balloon','🎈','Balloon Pop','Listen and pop!',8],['memory','🧩','Number Memory','Find matching pairs!',10],['collector','🍎','Fruit Collector','Collect the right number!',5],['dice','🎲','Magic Dice','Count and add!',5],['spelling','🔐','Treasure Code','Spell the number!',5]];
const app=document.querySelector('#app'), $=id=>document.getElementById(id), w=n=>words[n-1], range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i), shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}, pick=a=>a[Math.floor(Math.random()*a.length)], esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const student = enterLesson();
const key = 'numbers:v1:' + (student?.id || 'local');
let screen='home', selected=1, mode='board', group='all', hidden=false, slow=false, playing=false, playbackRun=0, s=null;
const fresh=()=>({best:{},seen:[],mistakes:{},queue:{},session:null,sound:true});
function read(){try{return {...fresh(),...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return fresh()}}let state=read();
function persist(){state.session=s;try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function stop() {
  playbackRun++;
  playing = false;
  stopSpeech();
}

function readAloud(text) {
  return speak(text, slow ? { rate: 0.45 } : undefined);
}

function say(text) {
  const wasPlaying = playing;
  stop();
  if (wasPlaying) render();
  if (state.sound) readAloud(text);
}

async function playAll() {
  if (playing) {
    stop();
    render();
    return;
  }
  if (!state.sound || !isSpeechSupported()) return;

  const run = ++playbackRun;
  playing = true;
  for (const number of pool()) {
    selected = number;
    if (!state.seen.includes(number)) state.seen.push(number);
    persist();
    render();
    await readAloud(w(number));
    if (run !== playbackRun) return;
  }
  playing = false;
  render();
}
const btn=(label,action,val='',cls='',disabled=false)=>`<button class="${cls}" data-a="${action}" data-v="${esc(val)}" ${disabled?'disabled':''}>${label}</button>`;
const stars=()=>Object.values(state.best).reduce((a,b)=>a+b.stars,0), done=()=>Object.keys(state.best).length;
function nav(to){stop();screen=to;render()}
function syncHeader(){ $('sound').textContent=state.sound?'🔊 Sound on':'🔇 Sound off';}
function home(){return `<section class="hero"><div class="eyebrow">LESSON 02 · NUMBERS</div><div class="big train">🚂</div><h1>My Number World</h1><p>Explore numbers 1–20, collect stars and unlock the treasure!</p><b>⭐ ${stars()}/15 · ${done()}/5 games</b><div class="bar"><i style="width:${done()*20}%"></i></div>${s&&!s.completedAt?btn('▶ Continue my game','resume','','primary'):''} ${done()===5?btn('🏆 My treasure','summary','','primary'):''}</section><section class="track"><button class="station" data-a="explore"><span class="emoji">🔢</span><span><strong>Explore</strong></span><span class="right">▶</span></button>${games.map(g=>`<button class="station" data-a="start" data-v="${g[0]}"><span class="emoji">${g[1]}</span><span><strong>${g[2]}</strong><small>${g[3]}</small></span><span class="right">${state.best[g[0]]?'⭐'.repeat(state.best[g[0]].stars):'▶'}</span></button>`).join('')}</section><div class="row">${btn('Practice my mistakes','mistakes','', '',!Object.values(state.mistakes).some(Boolean))}${Object.keys(state.queue).length?btn('Retry sync','sync'):''}</div><p class="status">${student.id?'Results sync to your teacher.':'Local practice — results stay on this device.'}</p>`}
function pool(){return group==='old'?range(1,10):group==='new'?range(11,20):range(1,20)}
function explore(){return `<section class="panel"><div class="eyebrow">EXPLORE · 1–20</div><h2>Meet the numbers!</h2><div class="row">${btn('Number Board','mode','board',mode==='board'?'primary':'')}${btn('Flashcards','mode','card',mode==='card'?'primary':'')}<select id="group"><option value="all" ${group==='all'?'selected':''}>1–20</option><option value="old" ${group==='old'?'selected':''}>1–10</option><option value="new" ${group==='new'?'selected':''}>11–20</option></select></div>${mode==='board'?`<div class="grid numbers">${pool().map(n=>btn(`<b>${n}</b><small>${w(n)}</small>`,'number',n,'tile')).join('')}</div>`:''}<div class="big">${selected}</div><div class="word">${hidden?'?':w(selected)}</div><div class="objects">${range(1,selected).map(()=>'<span>⭐</span>').join('')}</div><div class="row">${btn('◀','prev')}${btn('🔊 Listen','listen',selected,'primary')}${btn('▶','nextnum')}</div><div class="row">${btn(playing?'Stop':'Play all','all')}${btn('Shuffle','shuffle')}${btn(hidden?'Show word':'Hide word','hide')}${btn(slow?'Normal audio':'Slow audio','slow')}</div><p>What number is it? ${btn('🔊 Hear answer','sentence')}</p><p>How old are you? ${btn('🔊 Hear example','age')}</p>${grammarBox('numbers')}${btn('Back to map','home')}</section>`}
function makeQuestion(id,n){let opts=shuffle([n,...shuffle(range(11,20).filter(x=>x!==n)).slice(0,3)]);if(id==='balloon'&&n<11)opts=shuffle([n,...shuffle(range(1,10).filter(x=>x!==n)).slice(0,3)]);let a=Math.max(1,n-10)+Math.floor(Math.random()*(Math.min(10,n-1)-Math.max(1,n-10)+1));return {n,opts,a,b:n-a,letters:shuffle(w(n).split('')),object:pick(['🍎','🌟','🍓','🧁','🎈'])}}
function start(id,custom){stop();const g=games.find(x=>x[0]===id);let ns=custom||shuffle(id==='balloon'?[...shuffle(range(1,10)).slice(0,2),...shuffle(range(11,20)).slice(0,6)]:range(11,20)).slice(0,g[4]);s={id:globalThis.crypto?.randomUUID?.()||'local-'+Date.now(),game:{id:'numbers_'+id},kind:id,startedAt:new Date().toISOString(),totalRounds:ns.length,round:0,questions:ns.map(n=>makeQuestion(id,n)),results:[],score:0,attempts:0,answered:false,selected:[],used:[],feedback:'',practice:!!custom,questionStarted:Date.now(),board:null,open:[],matched:[]};if(id==='memory')board();persist();nav('game')}
function board(){let ns=s.questions.slice(s.round,s.round+5).map(q=>q.n);s.board=shuffle(ns.flatMap(n=>[{n,type:'number'},{n,type:'word'}]));s.open=[];s.matched=[];s.memoryTries=0}
function record(n,answer,correct,tries){s.results.push({round:s.kind==='memory'?s.questions.findIndex(q=>q.n===n)+1:s.round+1,question:`${s.kind}: ${n}`,expected:w(n),answer:String(answer),correct,try:tries,elapsed_ms:Date.now()-s.questionStarted,number:n});if(!correct)state.mistakes[n]=(state.mistakes[n]||0)+1;else if(tries===1&&state.mistakes[n])state.mistakes[n]--;}
function answer(value,correct){if(s.answered)return;const n=s.questions[s.round].n;s.attempts++;record(n,value,correct,s.attempts);s.feedback=correct?'Great job! '+w(n)+'!':'Good try! Try again.';if(correct){s.answered=true;if(s.attempts===1)s.score+=10;say(w(n))}persist();render()}
function game(){const q=s.questions[s.round], g=games.find(x=>x[0]===s.kind);let body='';if(s.kind==='balloon')body=`<h2>Listen and pop!</h2>${btn('🔊 Listen','question','','primary')}<div class="row">${q.opts.map(n=>btn(n,'answer',n,'balloon',s.answered)).join('')}</div>`;
if(s.kind==='memory')body=`<h2>Find matching pairs!</h2><p>Match a number with its word.</p><div class="memory">${s.board.map((c,i)=>btn(s.open.includes(i)||s.matched.includes(i)?(c.type==='word'?w(c.n):c.n):'?', 'flip',i,s.matched.includes(i)?'matched':'',s.matched.includes(i)||s.open.includes(i)||s.answered)).join('')}</div><p>${s.matched.length/2}/${s.board.length/2} pairs</p>`;
if(s.kind==='collector')body=`<h2>Collect ${w(q.n)} objects!</h2>${btn('🔊 Listen','question','','primary')}<div class="objects">${range(0,19).map(i=>btn(q.object,'collect',i,s.selected.includes(i)?'picked':'',s.answered)).join('')}</div><h2>🧺 ${s.selected.length}</h2>${btn('Check basket','checkcollect','','primary',s.answered)}`;
if(s.kind==='dice')body=`<h2>Count and add!</h2><div class="row">${[q.a,q.b].map(n=>`<div><div class="dice">${range(1,n).map(()=>'<i class="dot"></i>').join('')}</div><b>${n}</b></div>`).join('<b>＋</b>')}<b>= ?</b></div><div class="row">${q.opts.map(n=>btn(w(n),'answer',n,'choice',s.answered)).join('')}</div>`;
if(s.kind==='spelling')body=`<h2>Unlock the treasure!</h2><div class="big">${q.n}</div><div class="slots">${s.used.map(i=>q.letters[i]).join('')}${'_'.repeat(q.letters.length-s.used.length)}</div><div class="row">${q.letters.map((l,i)=>btn(l,'letter',i,'letter',s.used.includes(i)||s.answered)).join('')}</div><div class="row">${btn('Undo','undo','', '',s.answered)}${btn('Clear','clear','', '',s.answered)}${btn('Check code','checkspell','','primary',s.answered||s.used.length!==q.letters.length)}</div>`;
return `<section class="panel"><div class="eyebrow">${g[2]} · ${Math.min(s.round+1,s.totalRounds)}/${s.totalRounds}</div><div class="bar"><i style="width:${(s.round+(s.answered?1:0))/s.totalRounds*100}%"></i></div>${body}${s.feedback?`<p class="${s.answered?'good':'try'}">${esc(s.feedback)}</p>`:''}${s.answered?btn(s.round===s.totalRounds-1?'Finish!':'Next challenge','next','','primary'):''}<div class="row">${btn('Pause & back to map','home')}</div></section>`}
function finish(){s.completedAt=new Date().toISOString();let accuracy=s.score/(s.totalRounds*10);s.stars=accuracy>=.9?3:accuracy>=.7?2:1;let id=s.kind;if(!s.practice){let old=state.best[id];if(!old||s.stars>old.stars||s.score>old.score)state.best[id]={stars:s.stars,score:s.score};if(student.id)state.queue[s.id]=structuredClone(s)}persist();screen='result';render();sync()}
function result(){return `<section class="hero"><div class="big">${'⭐'.repeat(s.stars)}</div><h1>Wonderful work!</h1><p>${Math.round(s.score/s.totalRounds*10)}% correct on the first try</p><div class="row">${btn('Play again','start',s.kind)}${btn('Back to map','finishhome','','primary')}${done()===5?btn('Open treasure','summary'):''}</div></section>`}
function summary(){return `<section class="hero"><div class="big">🏆</div><h1>Number Champion!</h1><p>${done()}/5 games · ⭐ ${stars()}/15</p><div class="grid">${games.map(g=>`<div class="panel"><div class="badge">${g[1]}</div><b>${g[2]}</b><p>${'⭐'.repeat(state.best[g[0]]?.stars||0)}</p></div>`).join('')}</div>${btn('Practice my mistakes','mistakes','', '',!Object.values(state.mistakes).some(Boolean))} ${btn('Back to map','finishhome')}</section>`}
function render() {
  syncHeader();
  const views = { home, explore, game, result, summary };
  app.innerHTML = views[screen]();
  const groupPicker = $('group');
  if (groupPicker) {
    groupPicker.onchange = (event) => {
      stop();
      group = event.target.value;
      selected = pool()[0];
      render();
    };
  }
}
async function connectState() {
  try {
    for (const row of await getProgress()) {
      if (!row.challenge.startsWith('numbers_')) continue;
      const id = row.challenge.slice(8);
      const previous = state.best[id];
      if (games.some(([gameId]) => gameId === id) &&
          (!previous || row.stars > previous.stars || row.score > previous.score)) {
        state.best[id] = { stars: row.stars, score: row.score };
      }
    }
  } catch (error) {
    console.warn(error);
  }
  persist();
  sync();
}
let syncing = false;
async function sync() {
  if (syncing || !student.id) return;
  syncing = true;
  try {
    for (const [id, attempt] of Object.entries(state.queue)) {
      await saveAttempt(attempt);
      delete state.queue[id];
      persist();
    }
  } catch (error) {
    console.warn('Sync pending', error);
  } finally {
    syncing = false;
    if (screen === 'home') render();
  }
}
function selectNumber(n){stop();selected=n;if(!state.seen.includes(n))state.seen.push(n);persist();render();if(state.sound)readAloud(w(n))}
$('sound').onclick=()=>{state.sound=!state.sound;if(!state.sound)stop();persist();render()};
app.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v,n=Number(v);switch(a){case'home':nav('home');break;case'finishhome':s=null;persist();nav('home');break;case'explore':nav('explore');break;case'sync':sync();break;case'mode':mode=v;render();break;case'number':case'listen':selectNumber(n);break;case'prev':case'nextnum':{let p=pool();selectNumber(p[(p.indexOf(selected)+(a==='prev'?p.length-1:1))%p.length]);break}case'shuffle':selectNumber(pick(pool().filter(x=>x!==selected)));break;case'hide':hidden=!hidden;render();break;case'slow':slow=!slow;render();break;case'sentence':say(`What number is it? It is number ${w(selected)}.`);break;case'age':say("How old are you? I'm "+w(selected)+' years old.');break;case'all':playAll();break;case'start':if(s&&!s.completedAt&&!confirm('Start a new game? Your paused game will be replaced.'))break;start(v);break;case'resume':nav('game');break;case'summary':nav('summary');break;case'mistakes':{if(s&&!s.completedAt&&!confirm('Replace your paused game?'))break;let ns=Object.keys(state.mistakes).map(Number).filter(n=>state.mistakes[n]>0).sort((a,b)=>state.mistakes[b]-state.mistakes[a]).slice(0,8);if(ns.length)start('balloon',ns);break}case'question':{if(!state.sound){state.sound=true;persist();syncHeader()}let q=s.questions[s.round];say(w(q.n));break}case'answer':answer(s.kind==='balloon'?n:w(n),n===s.questions[s.round].n);break;case'collect':if(s.selected.includes(n))s.selected=s.selected.filter(x=>x!==n);else s.selected.push(n);persist();render();break;case'checkcollect':answer(s.selected.length,s.selected.length===s.questions[s.round].n);break;case'letter':s.used.push(n);persist();render();break;case'undo':s.used.pop();persist();render();break;case'clear':s.used=[];persist();render();break;case'checkspell':{let q=s.questions[s.round],text=s.used.map(i=>q.letters[i]).join('');answer(text,text===w(q.n));break}case'flip':{if(s.open.length===2)s.open=[];s.open.push(n);if(s.open.length===2){let [i,j]=s.open,[x,y]=[s.board[i],s.board[j]];if(x.n===y.n&&x.type!==y.type){s.matched.push(i,j);s.open=[];let tries=(s.pairTries?.[x.n]||0)+1;record(x.n,w(x.n),true,tries);if(tries===1)s.score+=10;s.round++;say(w(x.n));if(s.matched.length===s.board.length){if(s.round>=s.totalRounds){s.round--;s.answered=true;s.feedback='All pairs found!'}else{board();s.feedback='Next set!'}}}else{s.pairTries??={};for(const c of [x,y]){s.pairTries[c.n]=(s.pairTries[c.n]||0)+1;record(c.n,w(c===x?y.n:x.n),false,s.pairTries[c.n])}s.feedback='Try another pair.'}}persist();render();break}case'next':if(s.round+1>=s.totalRounds){finish();break}s.round++;s.answered=false;s.attempts=0;s.selected=[];s.used=[];s.feedback='';s.questionStarted=Date.now();persist();render();break;}};
if (student) {
  $('student').textContent = student.display_name;
  s = state.session;
  if (s?.completedAt) s = null;
  render();
  if (student.id) connectState();
  window.addEventListener('pagehide', () => {
    stop();
    persist();
  });
}
