import { lessons, titles, build, norm, own } from './data.js';
import { enterLesson, formatStudentProfile } from '../js/services/student-profile.js';
import { saveAttempt } from '../js/services/backend.js';
import '../css/big-vocab.css';
import { grammar } from './grammar.js';
import { minigame } from './minigames.js';
import { mountVideo } from '../unit/video.js';

const lesson = lessons.find(l => l.n === Number(document.body.dataset.lesson));
const id = `lesson${lesson.n}`, app = document.querySelector('#app'), student = enterLesson();
const [bg, ink, accent, card, pattern, radius] = lesson.theme;
for (const [k, v] of Object.entries({ bg, ink, accent, card, radius })) document.documentElement.style.setProperty(`--${k}`, v);
document.body.style.background = `${pattern},${bg}`;
const key = `${id}:${student?.id || formatStudentProfile(student)}`;
let saved = { best: {}, queue: {} }, session, stopVideo, stopGame, syncing = false;
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(key)) }; } catch { /* lần đầu */ }
const persist = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* bộ nhớ bị chặn */ } };

const images = import.meta.glob('./img/*.jpg', { eager: true, query: '?url', import: 'default' });
const picture = w => {
  const src = images[`./img/${w.toLowerCase().replace(/ /g, '-').replace(/\./g, '')}.jpg`];
  return src ? `<img src="${src}" alt="">` : '<span class="emoji" aria-hidden="true">✏️</span>';
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const btn = (label, a, v = '', cls = '') => `<button type="button" data-a="${a}" data-v="${esc(v)}" class="${cls}">${label}</button>`;
const say = (text, rate = 0.8) => {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; u.rate = rate; speechSynthesis.speak(u);
};
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

function home() {
  stopVideo?.(); stopVideo = null; stopGame?.(); stopGame = null; session = null;
  const tile = (g, icon, name) => btn(`<span class="emoji">${icon}</span><b>${name}</b><span class="stars">${starText(saved.best[g] || 0)}</span>`, g === 'video' ? 'video' : 'play', g);
  app.innerHTML = `<section class="panel"><div class="emoji">${lesson.icon}</div><h1>${lesson.title}</h1>
    ${btn('📖 Explore', 'explore', '', 'primary')}</section>
    <p class="note">⌨️ Bài có chữ “Gõ máy”: con tự gõ bằng bàn phím cho quen nhé!</p>
    <div class="menu">${lesson.games.map(g => tile(g, ...titles[g])).join('')}${tile('video', '🎥', 'Speaking: quay video')}</div>`;
}

function explore() {
  const [patterns, tips] = grammar[lesson.n];
  app.innerHTML = `<section class="panel">${btn('← Back', 'home')}<h2>📖 Từ mới (bấm để nghe)</h2>
    <div class="grid vocab">${lesson.words.map(([w, vi]) => btn(`${picture(w)}<b>${w}</b><small>${vi}</small>`, 'say', w)).join('')}</div></section>
    <section class="panel"><h2>💡 Ngữ pháp</h2>${patterns.map(p => `<p class="big-text">${p}</p>${btn('🔊 Nghe', 'say', p.replace(' — ', ' '))}`).join('')}
    <ul class="tips">${tips.map(t => `<li>${t}</li>`).join('')}</ul></section>
    <section class="panel"><h2>✏️ Câu ví dụ</h2>${lesson.words.map(([w]) => { const [q, a] = lesson.qa(w); return `<p>${btn(`🔊 ${q}<br>${a}`, 'say', `${q} ${a}`)}</p>`; }).join('')}
    ${btn('Vào chơi', 'home', '', 'primary')}</section>`;
  window.scrollTo(0, 0);
}

function action(game) {
  app.innerHTML = `<section class="panel">${btn('← Back', 'home')} <b>${titles[game][1]}</b><div id="stage"></div></section>`;
  stopGame = minigame(app.querySelector('#stage'), { game, title: titles[game][1], sentence: w => lesson.qa(w)[1], words: lesson.words.map(w => w[0]), picture, say, norm, onDone: (r, t) => finish(game, r, t) });
}

function question() {
  const q = session.list[session.i];
  session.built = []; session.locked = false;
  app.innerHTML = `<section class="panel">${btn('← Back', 'home')} <span>${titles[session.game][1]}: ${session.i + 1}/${session.list.length}</span>
    <div class="bar"><i style="width:${100 * session.i / session.list.length}%"></i></div>
    <h2>${q.prompt}</h2>
    ${q.pic ? `<div class="pics">${picture(q.pic).repeat(q.pics || 1)}</div>` : ''}
    ${q.emoji ? `<div class="emoji">${q.emoji}</div>` : ''}
    ${q.say ? `${btn('🔊 Nghe', 'say', q.say)} ${btn('🐢 Chậm', 'slow', q.say)}` : ''}
    ${q.options ? `<div class="grid ${q.shrink ? 'small' : ''}">${q.options.map(o => btn(q.picOptions ? picture(o) : o, 'answer', o)).join('')}</div>` : ''}
    ${q.tiles ? `<p class="slot" id="slot">…</p><div>${q.tiles.map((t, i) => btn(t, 'tile', i)).join(' ')}</div><p>${btn('Xoá làm lại', 'clear')} ${btn('Kiểm tra', 'check', '', 'primary')}</p>` : ''}
    ${q.typing ? `<p class="note">⌨️ Con tự gõ cho quen nhé!${q.hint ? ` (${q.hint})` : ''}</p><input id="answer" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Câu trả lời"><p>${btn('Kiểm tra', 'check', '', 'primary')}</p>` : ''}
    <p id="feedback" role="status"></p></section>`;
  app.querySelector('#answer')?.focus();
  if (q.say) say(q.say);
}

function answer(value) {
  const q = session.list[session.i];
  if (session.locked || !value.trim()) return;
  session.locked = true;
  const correct = norm(value) === norm(q.answer);
  session.results.push({ round: session.i + 1, try: 1, question: titles[session.game][1], display: (q.say || q.pic || q.prompt).replace(/<[^>]+>/g, ''), answer: value, expected: q.answer, correct });
  const f = app.querySelector('#feedback');
  f.className = correct ? 'good' : 'bad';
  f.innerHTML = `${correct ? 'Great! 🎉' : `Đáp án đúng: <b>${esc(q.answer)}</b>`}<br>${btn('Tiếp →', 'next', '', 'primary')}`;
  f.querySelector('button').focus();
}

async function sync() {
  if (!student?.id || syncing) return;
  syncing = true;
  try {
    for (const [k, attempt] of Object.entries(saved.queue)) { await saveAttempt(attempt); delete saved.queue[k]; persist(); }
  } catch (error) { console.warn(`${id} sync pending`, error); } finally { syncing = false; }
}

function finish(game, results, startedAt) {
  const score = results.filter(r => r.correct).length, ratio = score / results.length;
  const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : 1;
  stopVideo?.(); stopVideo = null;
  saved.best[game] = Math.max(stars, saved.best[game] || 0);
  if (student?.id) {
    const uid = crypto.randomUUID();
    saved.queue[uid] = { id: uid, game: { id: `${id}_${game}` }, startedAt, completedAt: new Date().toISOString(), score: score * 10, totalRounds: results.length, results, stars };
  }
  persist(); sync();
  app.innerHTML = `<section class="panel"><div class="emoji">${lesson.icon}</div><h1>Well done!</h1><p class="stars">${starText(stars)}</p><p>${score}/${results.length}</p>${btn('Về danh sách bài', 'home', '', 'primary')}</section>`;
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const { a, v } = b.dataset, q = session?.list?.[session.i];
  if (a === 'home') home();
  if (a === 'explore') explore();
  if (a === 'say') say(v);
  if (a === 'slow') say(v, 0.5);
  if (a === 'play' && v === own[lesson.n]) action(v);
  else if (a === 'play') { session = { game: v, list: build(lesson, v), i: 0, results: [], startedAt: new Date().toISOString() }; question(); }
  if (a === 'answer') answer(v);
  if (a === 'tile' && !session.locked) { session.built.push(q.tiles[v]); b.disabled = true; app.querySelector('#slot').textContent = session.built.join(q.join); }
  if (a === 'clear' && !session.locked) question();
  if (a === 'check') answer(q.tiles ? session.built.join(q.join) : app.querySelector('#answer').value);
  if (a === 'next') { if (++session.i < session.list.length) question(); else finish(session.game, session.results, session.startedAt); }
  if (a === 'video') stopVideo = mountVideo(app, { student, unitNumber: lesson.n, sentences: [...new Set(lesson.words.flatMap(([w]) => lesson.qa(w)))], intro: 'Giới thiệu tên, rồi hỏi và trả lời từng câu (tối đa 60 giây):', onHome: home, onDone: (r, t) => finish('video', r, t) });
});
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'answer') { e.preventDefault(); answer(e.target.value); } });
app.addEventListener('paste', e => e.preventDefault()); // học viên tự gõ
window.addEventListener('pagehide', () => { stopVideo?.(); stopGame?.(); });
window.addEventListener('online', sync);
if (student) { document.querySelector('#student').textContent = formatStudentProfile(student); home(); sync(); }
