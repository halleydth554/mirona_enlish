import { grammarBox } from '../js/grammar-box.js';
// Lesson 4 - Color World 2 (pink, black, white, brown, gray, orange)
// Games: Read & Color, Match It!, Yes or No, Spell the Color (based on the Lesson 4 slides).
import {saveAttempt} from '../js/services/backend.js';
import {colors,games} from './config.js';
import {enterLesson,formatStudentProfile} from '../js/services/student-profile.js';
import {stopSpeech,isSpeechSupported} from '../js/core/speech.js';
import {mountVideo} from '../unit/video.js';
import {mountMole} from '../colors/mole.js';

const app=document.querySelector('#color-app'), student=enterLesson();
const names=Object.keys(colors);
const animals=['pig','cat','sheep','elephant','rabbit','duck'];
const things=['ball','apple','cup','car','flower','star','kite','umbrella','balloon','pencil'];
const allObjects=[...animals,...things];
const DARK=new Set(['black','brown']);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuffle(a).slice(0,n);
const sentence=(o,c)=>`The ${o} is ${c}.`;
const key='colors2:v2:'+(student?.id||JSON.stringify([student?.display_name,student?.class_name]));
let state={best:{},session:null,sound:true};try{state={...state,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
let screen='home',s=state.session,selected=0,slow=false,run=0,playing=false,tutorial=null,help=false,audioStatus='',storageError=false;
function persist(){state.session=s;try{localStorage.setItem(key,JSON.stringify(state))}catch{storageError=true}}

/* ---------- sync results to the teacher dashboard ---------- */
let syncing=false;
state.queue=state.queue||{};
function queueResult(){
  if(!student?.id||!s?.done)return;
  s.id||=crypto.randomUUID();
  s.completedAt||=new Date().toISOString();
  const accuracy=s.score/s.questions.length;
  state.queue[s.id]={id:s.id,game:{id:'colors2_'+s.kind},startedAt:s.startedAt||s.completedAt,completedAt:s.completedAt,score:s.score*10,totalRounds:s.questions.length,results:s.results,stars:accuracy>=0.9?3:accuracy>=0.7?2:1};
}
async function syncResults(){
  if(!student?.id||syncing)return;
  syncing=true;
  try{for(const [id,attempt] of Object.entries(state.queue)){
    try{await saveAttempt(attempt);delete state.queue[id];persist()}
    catch(error){console.warn('Lesson 4 sync failed:',error)}
  }}
  finally{syncing=false;if(screen==='home'||screen==='result')render()}
}

/* ---------- game vui + bài speaking ---------- */
let stopVideo=null,stopMole=null;
function openMole(){stop();screen='mole';stopMole=mountMole(app,{colors,say,onHome:()=>navigate('home')})}
function openVideo(){
  stop();screen='video';
  stopVideo=mountVideo(app,{student,unitNumber:4,
    sentences:['What color do you like?',...names.map(c=>`I like ${c}.`),"I don't like black."],
    intro:'Giới thiệu tên, cầm đồ vật có màu lên, hỏi và trả lời. Cuối cùng nói màu con thích và không thích (tối đa 60 giây):',
    onHome:()=>navigate('home'),onDone:finishVideo});
}
function finishVideo(results,startedAt){
  state.best.video={accuracy:100};
  if(student?.id){const id=crypto.randomUUID();state.queue[id]={id,game:{id:'lesson4_video'},startedAt,completedAt:new Date().toISOString(),score:10,totalRounds:1,results,stars:3}}
  persist();navigate('home');syncResults();
}

/* ---------- speech ---------- */
let pendingSpeech=null;
const stop=()=>{run++;playing=false;if(pendingSpeech)pendingSpeech(false);stopSpeech()};
function speak(text,{rate=.9}={}){return new Promise(resolve=>{if(!isSpeechSupported()||!state.sound){resolve(false);return}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;const voices=window.speechSynthesis.getVoices();const voice=voices.find(v=>/zira/i.test(v.name)&&/^en-US$/i.test(v.lang))||voices.find(v=>/^en-US$/i.test(v.lang));if(voice)u.voice=voice;let timer;const finish=ok=>{clearTimeout(timer);if(pendingSpeech===finish)pendingSpeech=null;resolve(ok)};pendingSpeech=finish;u.onend=()=>finish(true);u.onerror=()=>finish(false);timer=setTimeout(()=>{finish(false);stopSpeech()},15000);window.speechSynthesis.speak(u)})}
async function say(t){stop();if(!state.sound||!isSpeechSupported())return false;try{return await speak(t,{rate:slow?.65:.9})}catch{return false}}

/* ---------- artwork ---------- */
const eye=(x,y,r=7)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r/2}" fill="#26222d" stroke="none"/>`;
function art(kind,color){
  const f=colors[color]||'#fffdf8',st='#483b58',ln=DARK.has(color)?'#fffdf8':st,lo=DARK.has(color)?' opacity=".7"':'';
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
    pencil:`<path d="M32 138L24 164 50 156 154 52 136 34Z" fill="${f}"/><path d="M32 138L24 164 50 156Z" fill="#f3d4a8"/><path d="M136 34L148 22Q158 16 164 26L168 30Q172 40 164 46L154 52Z" fill="#ff9db8"/><path d="M50 156L32 138" fill="none"/>`,
    pig:`<path d="M44 66L36 28 74 48Z M136 66L144 28 106 48Z" fill="${f}"/><ellipse cx="90" cy="96" rx="64" ry="56" fill="${f}"/><ellipse cx="90" cy="112" rx="27" ry="19" fill="#ffc2d6"/><circle cx="80" cy="112" r="4" fill="#483b58" stroke="none"/><circle cx="100" cy="112" r="4" fill="#483b58" stroke="none"/>${eye(62,84)}${eye(118,84)}`,
    cat:`<path d="M36 82L40 24 82 56Z M144 82L140 24 98 56Z" fill="${f}"/><ellipse cx="90" cy="104" rx="64" ry="54" fill="${f}"/>${eye(66,94,8)}${eye(114,94,8)}<path d="M84 114h12l-6 8z" fill="#ff8fb0"/><path d="M90 122v6M90 128q-8 8-16 2M90 128q8 8 16 2M30 112l24 4M30 130l24-6M150 112l-24 4M150 130l-24-6" fill="none" stroke="${ln}"${lo} stroke-width="3"/>`,
    rabbit:`<ellipse cx="62" cy="46" rx="17" ry="42" fill="${f}"/><ellipse cx="118" cy="46" rx="17" ry="42" fill="${f}"/><ellipse cx="62" cy="50" rx="7" ry="28" fill="#ffc2d6" stroke="none"/><ellipse cx="118" cy="50" rx="7" ry="28" fill="#ffc2d6" stroke="none"/><ellipse cx="90" cy="112" rx="54" ry="50" fill="${f}"/>${eye(68,104)}${eye(112,104)}<path d="M84 120h12l-6 7z" fill="#ff8fb0"/><path d="M90 127q-7 9-15 4M90 127q7 9 15 4" fill="none" stroke="${ln}"${lo} stroke-width="3"/>`,
    sheep:`${[[48,70],[90,50],[132,70],[40,112],[140,112],[64,142],[116,142]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="30" fill="${f}"/>`).join('')}<circle cx="90" cy="100" r="48" fill="${f}"/><ellipse cx="50" cy="104" rx="22" ry="10" transform="rotate(-20 50 104)" fill="#f4dfc6"/><ellipse cx="130" cy="104" rx="22" ry="10" transform="rotate(20 130 104)" fill="#f4dfc6"/><ellipse cx="90" cy="112" rx="29" ry="36" fill="#f4dfc6"/>${eye(78,104,6)}${eye(102,104,6)}<ellipse cx="90" cy="124" rx="8" ry="5" fill="#483b58" stroke="none"/>`,
    elephant:`<ellipse cx="32" cy="90" rx="26" ry="38" fill="${f}"/><ellipse cx="148" cy="90" rx="26" ry="38" fill="${f}"/><ellipse cx="90" cy="84" rx="52" ry="50" fill="${f}"/><path d="M72 106Q64 150 82 164Q94 170 100 156Q92 144 98 106Z" fill="${f}"/>${eye(68,76)}${eye(112,76)}<path d="M78 128q10 5 18 0" fill="none" stroke="${ln}"${lo} stroke-width="3"/>`,
    duck:`<ellipse cx="86" cy="118" rx="62" ry="46" fill="${f}"/><circle cx="108" cy="58" r="36" fill="${f}"/><path d="M138 60Q172 56 168 74Q160 84 136 78Z" fill="#ffb347"/>${eye(112,50,8)}<path d="M54 116Q76 90 104 120Q80 150 54 116Z" fill="${f}" opacity=".6"/>`,
    blob:`<path d="M90 14Q112 6 124 28Q156 22 154 52Q178 66 160 92Q176 118 148 130Q146 160 116 154Q96 176 78 154Q46 166 38 136Q8 122 26 94Q6 66 36 54Q30 22 62 26Q72 8 90 14Z" fill="${f}"/>`
  };
  return `<svg viewBox="0 0 180 180" aria-hidden="true" stroke="${st}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${shapes[kind]||shapes.ball}</svg>`;
}
const btn=(text,a,v='',cl='',disabled=false,attrs='')=>`<button type="button" data-a="${a}" data-v="${v}" class="${cl}" ${attrs} ${disabled?'disabled':''}>${text}</button>`;
const dot=n=>`<span class="cw-dot" style="background:${colors[n]}"></span>`;
const game=id=>games.find(g=>g.id===id&&g.enabled);

/* ---------- question generators ---------- */
function threeItems(){const os=pick(allObjects,3),cs=pick(names,3);return os.map((o,i)=>({o,c:cs[i]}))}
function makeQuestion(kind,k,ci){
  if(kind==='read')return {items:threeItems()};
  if(kind==='match')return {items:threeItems(),order:shuffle([0,1,2])};
  const c=names[ci%names.length];
  if(kind==='yesno'){const yes=k%2===0;return {o:pick(allObjects,1)[0],c,claim:yes?c:pick(names.filter(x=>x!==c),1)[0],yes}}
  return {c,letters:shuffle([...c.split(''),...pick('abcdefghijklmnopqrstuvwxyz'.split('').filter(l=>!c.includes(l)),3)])};
}
function questions(kind,count){
  if(!Number.isInteger(count)||count<1)throw Error('Invalid question count');
  const base=shuffle(names.map((_,i)=>i));
  return Array.from({length:count},(_,k)=>makeQuestion(kind,k,base[k%base.length]));
}

/* ---------- screens ---------- */
function home(){
  const enabled=games.filter(g=>g.enabled),done=enabled.filter(g=>state.best[g.id]).length+(state.best.video?1:0);
  return `<section class="cw-panel cw-hero"><div class="cw-eyebrow">LESSON 04 · COLORS</div><div class="cw-palette" aria-hidden="true">${names.map(dot).join('')}</div><div class="cw-large">${art('pig','pink')}</div><h1>Color World 2</h1><p>Pink, black, white, brown, gray and orange!</p><b class="cw-badge">${done}/${enabled.length+1} challenges completed</b></section><section class="cw-panel cw-menu">${btn(`${art('flower','orange')}<span><b>Explore</b></span>`,'explore','','cw-game')}${s&&!s.done?btn('Continue my game','resume','','cw-primary'):''}${enabled.map(g=>btn(`${art(g.icon,'pink')}<span><b>${g.title}</b><small>${g.count} questions ${state.best[g.id]?' · '+state.best[g.id].accuracy+'% best':''}</small></span>`,'tutorial',g.id,'cw-game')).join('')}${btn(`${art('rabbit','orange')}<span><b>Whack-a-Mole</b><small>🔨 Listen and hit the right color</small></span>`,'mole','','cw-game')}${btn(`${art('balloon','pink')}<span><b>Speaking</b><small>🎥 Say it and record a video${state.best.video?' · ✓ done':''}</small></span>`,'video','','cw-game')}<p class="cw-sync">${Object.keys(state.queue).length?'Results pending sync. Please check your connection.':'Completed games are synced to your teacher.'}</p></section>`;
}
function explore(){
  const c=names[selected];
  return `<section class="cw-panel"><h2>Explore</h2><div class="cw-stage"><div class="cw-large">${art('blob',c)}</div></div><h1 class="cw-name">${c}</h1><p>What color do you like?</p><h2>I like ${c}.</h2><div class="cw-row cw-chips">${names.map((n,i)=>btn(`${dot(n)}${n}`,'color',i,i===selected?'cw-selected':'')).join('')}</div><div class="cw-row">${btn('←','prev')}${btn('Listen','word','','cw-primary')}${btn('Listen to sentence','phrase')}${btn('→','nextcolor')}</div><div class="cw-row">${btn(playing?'Stop':'Play All','all')}${btn(slow?'Slow audio':'Normal audio','slow')}${btn('Back','home')}</div>${grammarBox('colors2')}</section>`;
}
function tutorialView(){
  const g=game(tutorial);
  return `<section class="cw-panel"><h1>How to Play</h1><h2>${g.title}</h2><div class="cw-large">${art(g.icon,'orange')}</div><div class="cw-steps">${g.steps.map((t,i)=>`<p><b>${i+1}</b> ${t}</p>`).join('')}</div><div class="cw-row">${btn('Listen to instructions','instructions')}${btn('Try a sample','sample')}</div><div class="cw-row">${btn(help?'Continue game':"Let's Play!",'launch','','cw-primary')}${btn(help?'Close':'Back','closehelp')}</div></section>`;
}
let sample=null;
const swatches=d=>`<div class="cw-row">${names.map(c=>btn('','paint',c,'cw-swatch'+(d.paint===c?' cw-selected':''),d.correct,`aria-label="${c}" style="background:${colors[c]}"`)).join('')}</div>`;
function viewGame(d,practice=false){
  const q=d.questions[d.i],g=game(d.kind),locked=d.correct;let body='';
  if(d.kind==='read')body=`<h2>Read and color.</h2>${btn('🔊 Listen','listen')}${swatches(d)}<div class="cw-cards">${q.items.map((it,i)=>`<div class="cw-card"><p class="cw-sent">${sentence(it.o,it.c)}</p>${btn(art(it.o,d.fills[i]),'apply',i,'cw-object',locked,`aria-label="${it.o}"`)}</div>`).join('')}</div>${btn('Check my pictures','check','','cw-primary',locked||d.fills.some(f=>!f))}`;
  if(d.kind==='match')body=`<h2>Read and match.</h2>${btn('🔊 Listen','listen')}<p class="cw-hint">Tap a sentence, then tap its picture.</p><div class="cw-match"><div class="cw-col">${q.items.map((it,i)=>btn(sentence(it.o,it.c),'msent',i,'cw-sentbtn'+(d.sel===i?' cw-selected':'')+(d.matched.includes(i)?' cw-matched':''),d.matched.includes(i)||locked)).join('')}</div><div class="cw-col">${q.order.map(i=>btn(art(q.items[i].o,q.items[i].c),'mpic',i,'cw-object'+(d.matched.includes(i)?' cw-matched':''),d.matched.includes(i)||locked,`aria-label="Picture"`)).join('')}</div></div>`;
  if(d.kind==='yesno')body=`<h2>Look and read.</h2><div class="cw-large">${art(q.o,q.c)}</div><p class="cw-sent cw-bigsent">${sentence(q.o,q.claim)}</p>${btn('🔊 Listen','listen')}<div class="cw-row cw-yn">${btn('✔ Yes','yn','yes','cw-yes',locked)}${btn('✘ No','yn','no','cw-no',locked)}</div>`;
  if(d.kind==='spell')body=`<h2>Write the word.</h2><div class="cw-large">${art('blob',q.c)}</div>${btn('🔊 Listen','listen')}<div class="cw-slots">${d.tokens.map(i=>q.letters[i]).join(' ')||'…'}</div><div class="cw-row cw-letters">${q.letters.map((t,i)=>btn(t,'token',i,'',locked||d.tokens.includes(i))).join('')}</div><div class="cw-row">${btn('Undo','undo','','',locked||!d.tokens.length)}${btn('Check word','check','','cw-primary',locked||d.tokens.length!==q.c.length)}</div>`;
  return `<section class="cw-panel"><p class="cw-count">${practice?'Try it! · Not scored':`${g.title} · ${d.i+1}/${d.questions.length}`}</p><div class="cw-progress"><i style="width:${(d.i+(locked?1:0))/d.questions.length*100}%"></i></div>${body}<p class="cw-feedback ${locked?'cw-ok':'cw-try'}" role="status">${d.feedback||audioStatus||''}</p>${locked?btn(practice?'Back to instructions':d.i===d.questions.length-1?'Finish!':'Next','advance','','cw-primary'):''}<div class="cw-row">${btn(practice?'Back to instructions':'How to Play',practice?'sampleback':'help')}${practice?'':btn('Pause & back','home')}</div></section>`;
}
function render(){
  document.querySelector('#sound').textContent=state.sound?'Sound on':'Sound off';
  if(screen==='mole'||screen==='video')return;
  app.innerHTML=screen==='home'?home():screen==='explore'?explore():screen==='tutorial'?tutorialView():screen==='sample'?viewGame(sample,true):screen==='game'?viewGame(s):`<section class="cw-panel cw-hero"><h1>Wonderful work!</h1><h2>${Math.round(s.score/s.questions.length*100)}% correct on the first try</h2><p>${s.questions.length} questions completed. Keep learning!</p>${btn('Play again','tutorial',s.kind)} ${btn('Back to map','home','','cw-primary')}</section>`;
  if(storageError)app.insertAdjacentHTML('beforeend','<p role="alert">Progress could not be saved on this device.</p>');
}

/* ---------- game logic ---------- */
const blank=()=>({correct:false,tries:0,tokens:[],paint:null,feedback:'',fills:[null,null,null],matched:[],sel:null,wrong:0});
function newSession(id,qs){return {id:crypto.randomUUID(),startedAt:new Date().toISOString(),kind:id,questions:qs,i:0,score:0,results:[],done:false,...blank()}}
function prompt(d){const q=d.questions[d.i];return d.kind==='read'||d.kind==='match'?q.items.map(it=>sentence(it.o,it.c)).join(' '):d.kind==='yesno'?sentence(q.o,q.claim):q.c}
function navigate(to){stop();stopMole?.();stopVideo?.();stopMole=stopVideo=null;audioStatus='';screen=to;render()}
function record(d,answer,ok,question,expected){d.tries++;d.results.push({round:d.i+1,answer,correct:ok,try:d.tries,question,expected})}
function answer(d,value,ok,question,expected){
  if(d.correct)return;
  record(d,value,ok,question,expected);
  if(ok){d.correct=true;if(d.tries===1)d.score++;d.feedback='Great job!'}else d.feedback='Good try! Try again.';
  if(screen==='game')persist();render();
}
async function playAll(){if(playing){stop();render();return}if(!state.sound||!isSpeechSupported())return;stop();const r=run;playing=true;for(let i=0;i<names.length;i++){if(r!==run)return;selected=i;render();await speak(names[i],{rate:slow?.65:.9});if(r!==run)return;await new Promise(resolve=>setTimeout(resolve,750))}playing=false;render()}

app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const a=b.dataset.a,v=b.dataset.v,d=screen==='sample'?sample:s,save=()=>{if(screen==='game')persist()};
  try{switch(a){
    case'mole':openMole();break;
    case'video':openVideo();break;
    case'home':persist();navigate('home');break;
    case'explore':navigate('explore');break;
    case'color':selected=Number(v);stop();render();say(names[selected]);break;
    case'prev':case'nextcolor':selected=(selected+(a==='prev'?names.length-1:1))%names.length;stop();render();say(names[selected]);break;
    case'word':say(names[selected]);break;
    case'phrase':say(`What color do you like? I like ${names[selected]}.`);break;
    case'all':await playAll();break;
    case'slow':stop();slow=!slow;render();break;
    case'tutorial':if(s&&!s.done&&!confirm('Replace your paused game?'))return;tutorial=v;help=false;navigate('tutorial');break;
    case'help':tutorial=s.kind;help=true;navigate('tutorial');break;
    case'closehelp':case'launch':if(help){help=false;navigate('game');break}if(a==='closehelp'){navigate('home');break}s=newSession(tutorial,questions(tutorial,game(tutorial).count));persist();navigate('game');break;
    case'resume':navigate('game');break;
    case'instructions':say(game(tutorial).steps.join(' '));break;
    case'sample':sample=newSession(tutorial,questions(tutorial,1));navigate('sample');break;
    case'sampleback':navigate('tutorial');break;
    case'listen':{const current=d,which=screen,index=d.i;audioStatus='Playing…';render();const speechRun=run+1;const ok=await say(prompt(d));if(run!==speechRun||screen!==which||current.i!==index||current!==(screen==='sample'?sample:s))return;audioStatus=ok?'':'Audio unavailable. Turn on sound and try again.';render();break}
    case'paint':d.paint=v;save();render();break;
    case'apply':if(d.paint){d.fills[Number(v)]=d.paint;save();render()}break;
    case'msent':d.sel=Number(v);save();render();break;
    case'mpic':{if(d.sel===null){d.feedback='First tap a sentence.';render();break}const q=d.questions[d.i],it=q.items[d.sel],pic=q.items[Number(v)],ok=d.sel===Number(v);
      record(d,`${sentence(it.o,it.c)} -> ${pic.o} ${pic.c}`,ok,sentence(it.o,it.c),`${it.o} ${it.c}`);
      if(ok){d.matched.push(d.sel);d.sel=null;if(d.matched.length===q.items.length){d.correct=true;if(d.wrong===0)d.score++;d.feedback='Great job!'}else d.feedback='Match! Keep going.'}
      else{d.wrong++;d.sel=null;d.feedback='Good try! Try again.'}
      save();render();break}
    case'yn':{const q=d.questions[d.i];answer(d,v,(v==='yes')===q.yes,sentence(q.o,q.claim),q.yes?'yes':'no');break}
    case'token':d.tokens.push(Number(v));save();render();break;
    case'undo':d.tokens.pop();save();render();break;
    case'check':{const q=d.questions[d.i];
      if(d.kind==='read'){const wrong=q.items.map((it,i)=>d.fills[i]!==it.c),value=d.fills.join(','),expected=q.items.map(it=>it.c).join(',');if(wrong.some(Boolean))d.fills=d.fills.map((f,i)=>wrong[i]?null:f);answer(d,value,!wrong.some(Boolean),'Read and color',expected)}
      else{const value=d.tokens.map(i=>q.letters[i]).join('');if(value!==q.c)d.tokens=[];answer(d,value,value===q.c,'Write the word',q.c)}
      break}
    case'advance':if(screen==='sample'){navigate('tutorial');break}if(s.i+1===s.questions.length){s.done=true;const accuracy=Math.round(s.score/s.questions.length*100);state.best[s.kind]={accuracy:Math.max(accuracy,state.best[s.kind]?.accuracy||0)};queueResult();persist();navigate('result');syncResults();break}s.i++;Object.assign(s,blank());persist();navigate('game');break;
  }}catch(err){app.insertAdjacentHTML('beforeend','<p role="alert">Unable to start or continue. Please check the lesson configuration.</p>');console.warn(err)}
});
if(student){
  document.querySelector('#student').textContent=formatStudentProfile(student);
  document.querySelector('#sound').onclick=()=>{state.sound=!state.sound;stop();audioStatus='';persist();render()};
  window.addEventListener('pagehide',()=>{stop();stopMole?.();stopVideo?.();persist()});
  render();
}
if(student?.id){
  window.addEventListener('online',syncResults);
  window.addEventListener('focus',syncResults);
  setInterval(syncResults,15000);
  syncResults();
}
