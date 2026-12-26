import { grammarBox } from '../js/grammar-box.js';
import {mountVideo} from '../unit/video.js';
import {saveAttempt} from '../js/services/backend.js';
import {colors,games} from './config.js';
import {mountMole} from './mole.js';
import {enterLesson,formatStudentProfile} from '../js/services/student-profile.js';
import {stopSpeech,isSpeechSupported} from '../js/core/speech.js';
const app=document.querySelector('#color-app'), student=enterLesson();
const names=Object.keys(colors), objects=['balloon','kite','umbrella','ball','flower','car','apple','star'];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const key='colors:v1:'+ (student?.id||JSON.stringify([student?.display_name,student?.class_name]));
let state={best:{},session:null,sound:true,seen:[]};try{state={...state,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{}
let screen='home',s=state.session,selected=0,slow=false,run=0,playing=false,tutorial=null,help=false,audioReady=false,audioStatus='',storageError=false,stopVideo=null,stopMole=null;
function persist(){state.session=s;try{localStorage.setItem(key,JSON.stringify(state))}catch{storageError=true}}

let syncing = false;

state.queue = state.queue || {};

function queueResult() {
    if (!student?.id || !s?.done) return;

    s.id ||= crypto.randomUUID();
    s.completedAt ||= new Date().toISOString();

    const accuracy = s.score / s.questions.length;

    state.queue[s.id] = {
        id: s.id,
        game: {
            id: 'colors_' + s.kind
        },
        startedAt: s.startedAt || s.completedAt,
        completedAt: s.completedAt,
        score: s.score * 10,
        totalRounds: s.questions.length,
        results: s.results.map(result => {
            const q = s.questions[result.round - 1];

            return {
                ...result,
                question: s.kind === 'sentence'
                    ? 'What color is it?'
                    : 'Choose ' + q.c,
                expected: s.kind === 'sentence'
                    ? `It is ${q.c} .`
                    : q.c
            };
        }),
        stars: accuracy >= 0.9 ? 3
            : accuracy >= 0.7 ? 2 : 1
    };
}

async function syncResults() {
    if (!student?.id || syncing) return;

    syncing = true;

    try {
        for (const [id, attempt] of Object.entries(state.queue)) {
            await saveAttempt(attempt);

            delete state.queue[id];
            persist();
        }
    } catch (error) {
        console.warn('Lesson 3 sync failed:', error);
    } finally {
        syncing = false;

        if (screen === 'home' || screen === 'result') {
            render();
        }
    }
}

// Bài speaking: học sinh đọc theo mẫu rồi quay video nộp cho cô.
function openVideo() {
    stop();
    screen = 'video';
    stopVideo = mountVideo(app, {
        student,
        unitNumber: 3,
        sentences: ['What color is it?', ...names.map(c => `It's ${c}.`)],
        intro: 'Giới thiệu tên, cầm đồ vật có màu lên và nói (tối đa 60 giây):',
        onHome: () => navigate('home'),
        onDone: finishVideo
    });
}

function openMole() {
    stop();
    screen = 'mole';
    stopMole = mountMole(app, { colors, say, onHome: () => navigate('home') });
}

function finishVideo(results, startedAt) {
    stopVideo?.();
    state.best.video = { accuracy: 100 };

    if (student?.id) {
        const id = crypto.randomUUID();
        state.queue[id] = {
            id,
            game: { id: 'lesson3_video' },
            startedAt,
            completedAt: new Date().toISOString(),
            score: 10,
            totalRounds: 1,
            results,
            stars: 3
        };
    }

    persist();
    navigate('home');
    syncResults();
}

let pendingSpeech = null;

const stop=()=>{run++;playing=false;if(pendingSpeech)pendingSpeech(false);stopSpeech()};
function speak(text,{rate=.9}={}){return new Promise(resolve=>{if(!isSpeechSupported()||!state.sound){resolve(false);return}const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=rate;const voices=window.speechSynthesis.getVoices();const voice=voices.find(v=>/zira/i.test(v.name)&&/^en-US$/i.test(v.lang))||voices.find(v=>/^en-US$/i.test(v.lang));if(voice)u.voice=voice;let timer;const finish=ok=>{clearTimeout(timer);if(pendingSpeech===finish)pendingSpeech=null;resolve(ok)};pendingSpeech=finish;u.onend=()=>finish(true);u.onerror=()=>finish(false);timer=setTimeout(()=>{finish(false);stopSpeech()},15000);window.speechSynthesis.speak(u)})}
async function say(t){stop();if(!state.sound||!isSpeechSupported())return false;try{return await speak(t,slow?{rate:.65}: {rate:.9})}catch{return false}}
function art(kind,color){const f=colors[color]||'#fffdf8',st='#483b58';const shapes={balloon:`<ellipse cx="90" cy="70" rx="48" ry="59" fill="${f}"/><path d="M90 129l-8 12h16z" fill="${f}"/><path d="M90 141q25 20 0 36" fill="none"/>`,kite:`<path d="M90 12L151 70 90 147 29 70Z" fill="${f}"/><path d="M90 12v135M29 70h122M90 147q30 15 0 30" fill="none"/>`,umbrella:`<path d="M18 90Q20 20 90 17Q160 20 162 90Q138 70 114 90Q90 70 66 90Q42 70 18 90Z" fill="${f}"/><path d="M90 81v67q0 30 23 13" fill="none"/>`,ball:`<circle cx="90" cy="90" r="66" fill="${f}"/><path d="M35 55Q90 100 145 55" fill="none" opacity=".35"/>`,flower:`${[0,60,120,180,240,300].map(a=>`<ellipse cx="90" cy="43" rx="23" ry="36" transform="rotate(${a} 90 90)" fill="${f}"/>`).join('')}<circle cx="90" cy="90" r="25" fill="#fffdf8"/>`,car:`<path d="M20 83L43 40H118L145 83H159V137H20Z" fill="${f}"/><path d="M54 51H110L128 82H37Z" fill="#f5f5f5"/><circle cx="49" cy="138" r="17" fill="#483b58"/><circle cx="133" cy="138" r="17" fill="#483b58"/>`,apple:`<path d="M90 45C20 6 9 96 48 143Q70 169 90 151Q113 169 136 143C173 96 160 6 90 45Z" fill="${f}"/><path d="M90 45Q80 20 103 9" fill="none"/>`,star:`<path d="M90 13L112 63 166 68 125 105 138 160 90 131 42 160 55 105 14 68 68 63Z" fill="${f}"/>`};return `<svg viewBox="0 0 180 180" aria-hidden="true" stroke="${st}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${shapes[kind]||shapes.ball}</svg>`}
const btn=(text,a,v='',cl='',disabled=false)=>`<button type="button" data-a="${a}" data-v="${v}" class="${cl}" ${disabled?'disabled':''}>${text}</button>`;
const game=id=>games.find(g=>g.id===id&&g.enabled);
function pool(id){if(id==='pop')return names.flatMap(c=>names.filter(x=>x!==c).map(omit=>({c,opts:shuffle(names.filter(x=>x!==omit))})));return names.flatMap(c=>objects.map(o=>({c,o,opts:shuffle(names),scene:shuffle([c,...shuffle(names.filter(x=>x!==c)).slice(0,3)]).map((color,i)=>({color,o:objects[(objects.indexOf(o)+i)%objects.length]})),tokens:shuffle(['It','is',c,'.'])})));}
function questions(id,count){if(!Number.isInteger(count)||count<1)throw Error('Invalid question count');const p=pool(id), groups=Object.fromEntries(names.map(c=>[c,shuffle(p.filter(q=>q.c===c))]));if(count>p.length)throw Error('Not enough unique questions');const result=[];while(result.length<count){for(const c of shuffle(names)){if(groups[c].length&&result.length<count)result.push(groups[c].pop())}}return result}
function home(){return `<section class="cw-panel cw-hero"><div>LESSON 03 · COLORS</div><div class="cw-large">${art('kite','purple')}</div><h1>Color World</h1><p>Learn, paint and play!</p><b>${games.filter(g=>g.enabled&&state.best[g.id]).length+(state.best.video?1:0)}/${games.filter(g=>g.enabled).length+1} challenges completed</b></section><section class="cw-panel">${btn(`${art('flower','yellow')}<span><b>Explore</b></span>`,'explore','','cw-game')}${s&&!s.done?btn('Continue my game','resume','','cw-primary'):''}${games.filter(g=>g.enabled).map(g=>btn(`${art(g.icon,'purple')}<span><b>${g.title}</b><small>${g.count} questions ${state.best[g.id]?' · '+state.best[g.id].accuracy+'% best':''}</small></span>`,'tutorial',g.id,'cw-game')).join('')}${btn(`${art('balloon','green')}<span><b>Whack-a-Mole</b><small>🔨 Listen and hit the right color</small></span>`,'mole','','cw-game')}${btn(`${art('star','red')}<span><b>Speaking: Say the Colors</b><small>🎥 Listen, say and record${state.best.video?' · Done ✓':''}</small></span>`,'video','','cw-game')}<p>${Object.keys(state.queue).length     ? 'Results pending sync. Please check your connection.'     : 'Completed games are synced to your teacher.'}</p></section>`}
function explore(){let c=names[selected];return `<section class="cw-panel"><h2>Explore</h2><div class="cw-large">${art('balloon',c)}</div><h1>${c}</h1><p>What color is it?</p><h2>It's ${c}.</h2><div class="cw-row">${names.map((n,i)=>btn(`<span style="display:block;width:32px;height:32px;border-radius:50%;background:${colors[n]};margin:auto"></span>${n}`,'color',i)).join('')}</div><div class="cw-row">${btn('←','prev')}${btn('Listen','word','','cw-primary')}${btn('Listen to sentence','phrase')}${btn('→','nextcolor')}</div><div class="cw-row">${btn(playing?'Stop':'Play All','all')}${btn(slow?'Slow audio':'Normal audio','slow')}${btn('Back','home')}</div>${grammarBox('colors')}</section>`}
function tutorialView(){const g=game(tutorial);return `<section class="cw-panel"><h1>How to Play</h1><h2>${g.title}</h2><div class="cw-large">${art(g.icon,'red')}</div>${g.steps.map((t,i)=>`<p><b>${i+1}.</b> ${t}</p>`).join('')}<div class="cw-row">${btn('Listen to instructions','instructions')}${btn('Try a sample','sample')}</div><div class="cw-row">${btn(help?'Continue game':"Let's Play!",'launch','','cw-primary')}${btn(help?'Close':'Back','closehelp')}</div></section>`}
let sample=null;
function viewGame(d,practice=false){const q=d.questions[d.i],g=game(d.kind),locked=d.correct;let body='';if(d.kind==='pop')body=`<h2>Listen and pop!</h2>${btn('🔊 Listen','listen','','cw-primary')}<p role="status">${audioStatus}</p><div class="cw-grid">${q.opts.map(c=>btn(art('balloon',c),'answer',c,'cw-object'+(locked&&c===q.c?' cw-pop':''),locked||!audioReady).replace('type="button"',`type="button" aria-label="${c} balloon"`)).join('')}</div>`;
if(d.kind==='paint')body=`<h2>Color the ${q.o} ${q.c}.</h2>${btn('🔊 Listen','listen')}<div class="cw-large">${btn(art(q.o,d.fill),'apply','','cw-object',locked)}</div><div class="cw-row">${names.map(c=>btn('', 'paint',c,'cw-swatch'+(d.paint===c?' cw-selected':''),locked).replace('type="button"',`type="button" aria-label="${c}" style="background:${colors[c]}"`)).join('')}</div>${btn('Check my painting','check','','cw-primary',locked||!d.fill)}`;
if(d.kind==='detect')body=`<h2>Find something ${q.c}.</h2>${btn('🔊 Listen','listen')}<div class="cw-grid cw-scene">${q.scene.map((x,i)=>btn(art(x.o,x.color),'answer',x.color,'cw-object',locked).replace('type="button"',`type="button" aria-label="Object ${i+1}"`)).join('')}</div>`;
if(d.kind==='sentence')body=`<h2>What color is it?</h2><div class="cw-large">${art(q.o,q.c)}</div><div class="cw-slots">${d.tokens.map(i=>q.tokens[i]).join(' ')||'…'}</div><div class="cw-row">${q.tokens.map((t,i)=>btn(t,'token',i,'',locked||d.tokens.includes(i))).join('')}</div><div class="cw-row">${btn('Undo','undo','', '',locked||!d.tokens.length)}${btn('Check sentence','check','','cw-primary',locked||d.tokens.length!==4)}</div>`;
return `<section class="cw-panel"><p>${practice?'Try it! · Not scored':`${g.title} · ${d.i+1}/${d.questions.length}`}</p><div class="cw-progress"><i style="width:${(d.i+(locked?1:0))/d.questions.length*100}%"></i></div>${body}<p class="cw-feedback ${locked?'cw-ok':'cw-try'}" role="status">${d.feedback||''}</p>${locked?btn(practice?'Back to instructions':d.i===d.questions.length-1?'Finish!':'Next','advance','','cw-primary'):''}<div class="cw-row">${btn(practice?'Back to instructions':'How to Play',practice?'sampleback':'help')}${practice?'':btn('Pause & back','home')}</div></section>`}
function render(){document.querySelector('#sound').textContent=state.sound?'Sound on':'Sound off';if(screen==='video'||screen==='mole')return;app.innerHTML=screen==='home'?home():screen==='explore'?explore():screen==='tutorial'?tutorialView():screen==='sample'?viewGame(sample,true):screen==='game'?viewGame(s):`<section class="cw-panel"><h1>Wonderful work!</h1><h2>${Math.round(s.score/s.questions.length*100)}% correct on the first try</h2><p>${s.questions.length} questions completed. Keep learning!</p>${btn('Play again','tutorial',s.kind)} ${btn('Back to map','home','','cw-primary')}</section>`;if(storageError)app.insertAdjacentHTML('beforeend','<p role="alert">Progress could not be saved on this device.</p>')}
function newSession(id,qs){return {     id:crypto.randomUUID(),     startedAt:new Date().toISOString(),     kind:id,questions:qs,i:0,score:0,tries:0,correct:false,tokens:[],fill:null,paint:null,feedback:'',results:[],done:false}}
function prompt(d){const q=d.questions[d.i];return d.kind==='pop'?q.c:d.kind==='paint'?`Color the ${q.o} ${q.c}.`:d.kind==='detect'?`Find something ${q.c}.`:'What color is it?'}
function resetAudio(){audioReady=false;audioStatus=''}
function navigate(to){stop();resetAudio();screen=to;render()}
function answer(d,value,ok){if(d.correct)return;d.tries++;d.results.push({round:d.i+1,answer:value,correct:ok,try:d.tries});if(ok){d.correct=true;if(d.tries===1)d.score++;d.feedback='Great job!'}else d.feedback='Good try! Try again.';if(screen==='game')persist();render()}
async function playAll(){if(playing){stop();render();return}if(!state.sound||!isSpeechSupported())return;stop();const r=run;playing=true;for(let i=0;i<names.length;i++){if(r!==run)return;selected=i;render();await speak(names[i],{rate:slow?.65:.9});if(r!==run)return;await new Promise(resolve=>setTimeout(resolve,750))}playing=false;render()}
app.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v,d=screen==='sample'?sample:s;try{switch(a){case'mole':openMole();break;case'video':openVideo();break;case'home':persist();navigate('home');break;case'explore':navigate('explore');break;case'color':selected=Number(v);stop();render();say(names[selected]);break;case'prev':case'nextcolor':selected=(selected+(a==='prev'?4:1))%5;stop();render();say(names[selected]);break;case'word':say(names[selected]);break;case'phrase':say(`What color is it? It's ${names[selected]}.`);break;case'all':await playAll();break;case'slow':stop();slow=!slow;render();break;case'tutorial':if(s&&!s.done&&!confirm('Replace your paused game?'))return;tutorial=v;help=false;navigate('tutorial');break;case'help':tutorial=s.kind;help=true;navigate('tutorial');break;case'closehelp':case'launch':if(help){help=false;navigate('game');break}if(a==='closehelp'){navigate('home');break}s=newSession(tutorial,questions(tutorial,game(tutorial).count));persist();navigate('game');break;case'resume':navigate('game');break;case'instructions':say(game(tutorial).steps.join(' '));break;case'sample':sample=newSession(tutorial,[pool(tutorial)[0]]);navigate('sample');break;case'sampleback':navigate('tutorial');break;case'listen':{const current=d,which=screen,index=d.i;audioStatus='Playing…';audioReady=false;render();const speechRun=run+1;const ok=await say(prompt(d));if(run!==speechRun||screen!==which||current.i!==index||current!==(screen==='sample'?sample:s))return;audioReady=ok;audioStatus=ok?'Choose your answer.':'Audio unavailable. Turn on sound and try again.';render();break}case'paint':d.paint=v;if(screen==='game')persist();render();break;case'apply':if(d.paint)d.fill=d.paint;if(screen==='game')persist();render();break;case'token':d.tokens.push(Number(v));if(screen==='game')persist();render();break;case'undo':d.tokens.pop();if(screen==='game')persist();render();break;case'answer':if(d.kind==='pop'&&!audioReady)return;answer(d,v,v===d.questions[d.i].c);break;case'check':{const q=d.questions[d.i],value=d.kind==='paint'?d.fill:d.tokens.map(i=>q.tokens[i]).join(' ');answer(d,value,d.kind==='paint'?value===q.c:value===`It is ${q.c} .`);break}case'advance':if(screen==='sample'){navigate('tutorial');break}if(s.i+1===s.questions.length){s.done=true;const accuracy=Math.round(s.score/s.questions.length*100);state.best[s.kind]={accuracy:Math.max(accuracy,state.best[s.kind]?.accuracy||0)};queueResult(); persist(); navigate('result'); syncResults(); break}s.i++;Object.assign(s,{correct:false,tries:0,tokens:[],fill:null,paint:null,feedback:''});persist();navigate('game');break}}catch(err){app.insertAdjacentHTML('beforeend','<p role="alert">Unable to start or continue. Please check the lesson configuration.</p>');console.warn(err)}});
if(student){document.querySelector('#student').textContent=formatStudentProfile(student);document.querySelector('#sound').onclick=()=>{state.sound=!state.sound;stop();resetAudio();persist();render()};window.addEventListener('pagehide',()=>{stop();stopVideo?.();stopMole?.();persist()});render()}
if (student?.id) {
    window.addEventListener('online', syncResults);

    window.addEventListener('focus', syncResults);

    setInterval(syncResults, 15000);

    syncResults();
}
