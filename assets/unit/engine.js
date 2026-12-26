import { enterLesson, formatStudentProfile } from '../js/services/student-profile.js';
import { saveAttempt } from '../js/services/backend.js';
import { mountVideo } from './video.js';

export function startUnit(unit) {
const { games, words, videoSentences, paths, fills, icons } = unit;
const app = document.querySelector('#app');
const student = enterLesson();
const key = `${unit.id}:${student?.id || formatStudentProfile(student)}`;
let saved = { best: {}, queue: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(key)) }; } catch { /* first visit */ }
const persist = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* storage full or blocked */ } };
let session, stopVideo;

const art = (w, fill = fills[w]) => unit.images?.[w]
  ? `<img class="item" src="${unit.images[w]}" alt="picture" style="object-fit:contain${fill === '#fff' ? ';filter:grayscale(1)' : ''}">`
  : `<svg class="item" viewBox="0 0 100 100" role="img" aria-label="picture" fill="${fill}" stroke="#453764" stroke-width="4" stroke-linejoin="round">${paths[w]}</svg>`;
const say = text => {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace('___', ''));
  u.lang = 'en-US'; u.rate = 0.8; speechSynthesis.speak(u);
};
const btn = (label, action, value = '', cls = '') => `<button type="button" data-a="${action}" data-v="${value}" class="${cls}">${label}</button>`;
const back = () => btn('← Back', 'home');
const show = html => { app.innerHTML = html; };

function video() {
  stopVideo = mountVideo(app, { student, unitNumber: unit.number, sentences: videoSentences,
    intro: 'Giới thiệu tên, cầm đồ vật lên và nói (tối đa 60 giây):',
    onHome: home, onDone: (results, startedAt) => finish('video', results, startedAt) });
}

function home() {
  stopVideo?.();
  const star = id => '★'.repeat(saved.best[id] || 0) + '☆'.repeat(3 - (saved.best[id] || 0));
  const card = (title, id, i) => btn(`<span class="icon" aria-hidden="true">${icons[i] || '🎥'}</span><b>${title}</b><span class="stars">${star(id)}</span>`, id === 'video' ? 'video' : 'play', id);
  show(`<section class="panel hero"><h1>${unit.title}</h1>
    <div class="shelf">${words.map(w => art(w)).join('')}</div>
    ${btn('📖 Explore', 'learn', '', 'primary')}</section>
    <div class="menu">${games.map((g, i) => card(g.title, g.id, i)).join('')}${card('Quay video', 'video', games.length)}</div>`);
}

function learn() { show(unit.learn({ art, btn, back: back() })); }

function question() {
  const { game, list, i } = session;
  const item = list[i];
  const pics = (item.pics || []).map((w, n) => `<span>${art(w, item.gray ? '#fff' : undefined)}${item.numbers ? `<br><b>${n + 1}</b>` : ''}</span>`).join('');
  const label = o => item.item ? art(item.item).repeat(Number(o)) : o;
  show(`<section class="panel">${back()} <span class="tag">${game.title}: câu ${i + 1}/${list.length}</span>
    <div class="progress"><div style="width:${100 * i / list.length}%"></div></div>
    <div class="items">${pics}</div><h2>${item.prompt}</h2>
    ${/___|=|→|\?/.test(item.prompt) && !item.item ? '' : btn('🔊 Nghe', 'say', item.prompt)}
    ${item.key ? '<p>a1 b2 c3 d4 e5 f6 g7 h8 i9 j10 k11 l12 m13 n14 o15 p16 q17 r18 s19 t20 u21 v22 w23 x24 y25 z26</p>' : ''}
    ${item.options ? `<div class="options">${item.options.map(o => btn(label(o), 'answer', o)).join('')}</div>`
      : `<input id="answer" autocomplete="off" autocapitalize="off" aria-label="Your answer"><p>${btn('Check', 'check', '', 'primary')}</p>`}
    <p id="feedback" class="status" role="status"></p></section>`);
}

function answer(value) {
  if (session.locked) return;
  const item = session.list[session.i];
  const correct = value.trim().toLowerCase().replace(/[.!?]/g, '') === item.expected.toLowerCase();
  if (!value.trim()) return;
  session.locked = true;
  session.results.push({ round: session.i + 1, try: 1, question: session.game.title, display: item.prompt, answer: value, expected: item.expected, correct });
  const f = document.querySelector('#feedback');
  f.className = `status ${correct ? 'good' : 'bad'}`;
  f.innerHTML = `${correct ? 'Correct! 🎉' : `Đáp án: ${item.item ? art(item.item).repeat(Number(item.expected)) : item.expected}`} ${btn('Next →', 'next', '', 'primary')}`;
}

async function sync() {
  if (!student?.id) return;
  for (const [id, attempt] of Object.entries(saved.queue)) {
    try { await saveAttempt(attempt); delete saved.queue[id]; persist(); }
    catch (error) { console.warn('Lesson 9 sync pending', error); return; }
  }
}

function finish(id, results, startedAt) {
  const score = results.filter(r => r.correct).length;
  const stars = score / results.length >= 0.9 ? 3 : score / results.length >= 0.7 ? 2 : 1;
  saved.best[id] = Math.max(stars, saved.best[id] || 0);
  if (student?.id) {
    const attempt = { id: crypto.randomUUID(), game: { id: `${unit.id}_${id}` }, startedAt, completedAt: new Date().toISOString(), score: score * 10, totalRounds: results.length, results, stars };
    saved.queue[attempt.id] = attempt;
  }
  persist(); sync();
  show(`<section class="panel hero"><h1>Well done!</h1><h2 class="stars">${'★'.repeat(stars)}</h2><p>${score}/${results.length}</p>${btn('Back to activities', 'home', '', 'primary')}</section>`);
}

app.addEventListener('click', async event => {
  const target = event.target.closest('[data-a]');
  if (!target || target.disabled) return;
  const { a, v } = target.dataset;
  if (a === 'home') home();
  if (a === 'learn') learn();
  if (a === 'say') say(v);
  if (a === 'play') { const game = games.find(g => g.id === v); session = { game, list: game.make(), i: 0, results: [], startedAt: new Date().toISOString() }; question(); }
  if (a === 'answer') answer(v);
  if (a === 'check') answer(document.querySelector('#answer').value);
  if (a === 'next') {
    session.locked = false;
    if (++session.i < session.list.length) question(); else finish(session.game.id, session.results, session.startedAt);
  }
  if (a === 'video') video();
});
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'answer') answer(e.target.value); });
window.addEventListener('pagehide', () => stopVideo?.());
window.addEventListener('online', sync);
if (student) { document.querySelector('#student').textContent = formatStudentProfile(student); home(); sync(); }
}
