import { enterLesson, formatStudentProfile } from '../js/services/student-profile.js';
import { saveAttempt } from '../js/services/backend.js';
import { DRIVE_UPLOAD_URL } from './drive.config.js';

export function startUnit(unit) {
const { games, words, videoSentences, paths, fills, icons } = unit;
const app = document.querySelector('#app');
const student = enterLesson();
const key = `${unit.id}:${student?.id || formatStudentProfile(student)}`;
let saved = { best: {}, queue: {} };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem(key)) }; } catch { /* first visit */ }
const persist = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* storage full or blocked */ } };
let session, stream, recorder, timer, videoUrl;

const art = (w, fill = fills[w]) => `<svg class="item" viewBox="0 0 100 100" role="img" aria-label="picture" fill="${fill}" stroke="#453764" stroke-width="4" stroke-linejoin="round">${paths[w]}</svg>`;
const say = text => {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace('___', ''));
  u.lang = 'en-US'; u.rate = 0.8; speechSynthesis.speak(u);
};
const btn = (label, action, value = '', cls = '') => `<button type="button" data-a="${action}" data-v="${value}" class="${cls}">${label}</button>`;
const back = () => btn('← Back', 'home');
const show = html => { app.innerHTML = html; };

function stopCamera() {
  clearTimeout(timer);
  if (recorder?.state === 'recording') { recorder.onstop = null; recorder.stop(); }
  stream?.getTracks().forEach(t => t.stop());
  stream = recorder = null;
}

function home() {
  stopCamera();
  const star = id => '★'.repeat(saved.best[id] || 0) + '☆'.repeat(3 - (saved.best[id] || 0));
  const card = (title, id, i) => btn(`<span class="icon" aria-hidden="true">${icons[i] || '🎥'}</span><b>${title}</b><span class="stars">${star(id)}</span>`, id === 'video' ? 'video' : 'play', id);
  show(`<section class="panel hero"><h1>${unit.title}</h1>
    <div class="shelf">${words.map(w => art(w)).join('')}</div>
    ${btn('📖 Học bài: số ít và số nhiều', 'learn', '', 'primary')}</section>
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

const sampleLines = () => ['Hello! My name is ' + (student?.display_name || '…').replace(/[<>]/g, '') + '.', ...videoSentences];
function playSample(lines, rate, first = 0) {
  if (!window.speechSynthesis) { message('Máy này chưa hỗ trợ đọc mẫu.'); return; }
  speechSynthesis.cancel();
  const buttons = app.querySelectorAll('[data-a="line"]');
  const mark = index => buttons.forEach((b, i) => { b.style.background = i === index ? '#ffe082' : ''; });
  lines.forEach((text, i) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = rate;
    u.onstart = () => mark(first + i);
    u.onend = () => mark(-1);
    speechSynthesis.speak(u);
  });
}

function video() {
  stopCamera();
  session = { startedAt: new Date().toISOString() };
  show(`<section class="panel">${back()}<h2>🎥 Con hãy quay video nhé!</h2>
    <p>Giới thiệu tên, cầm đồ vật lên và nói (tối đa 60 giây):</p><p>${btn('🔊 Nghe cả đoạn mẫu', 'sample', '0.85', 'primary')} ${btn('🐢 Nghe chậm', 'sample', '0.6')}</p>
    <p>Bấm vào từng câu để nghe và đọc theo:</p>
    <div>${sampleLines().map((line, i) => `<p>${btn('🔈 ' + line, 'line', i, 'big-text')}</p>`).join('')}</div>
    <video id="cam" playsinline muted></video><div id="controls">${btn('Mở camera', 'camera', '', 'primary')}</div>
    <p id="feedback" class="status" role="status">Ba mẹ xem lại video trước khi nộp. Video được lưu vào Google Drive của cô giáo.</p></section>`);
}

const controls = html => { document.querySelector('#controls').innerHTML = html; };
const message = text => { document.querySelector('#feedback').textContent = text; };

async function camera() {
  const view = document.querySelector('#cam');
  try {
    const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true });
    if (!view.isConnected) { media.getTracks().forEach(t => t.stop()); return; }
    stream = media;
    view.srcObject = media; view.muted = true; view.controls = false; await view.play();
    controls(btn('⏺ Bắt đầu quay', 'record', '', 'primary'));
  } catch {
    message('Không mở được camera. Hãy cho phép camera và micro, và mở bằng Chrome hoặc Safari (không mở trong Zalo).');
  }
}

function record() {
  if (!window.MediaRecorder) { message('Trình duyệt này chưa hỗ trợ quay. Ba mẹ quay bằng ứng dụng Camera nhé.'); return; }
  window.speechSynthesis?.cancel();
  const chunks = [];
  recorder = new MediaRecorder(stream, { videoBitsPerSecond: 1000000, audioBitsPerSecond: 96000 });
  recorder.ondataavailable = e => chunks.push(e.data);
  recorder.onstop = () => {
    const type = recorder.mimeType || 'video/webm';
    const file = new File(chunks, `video.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type });
    stopCamera();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoUrl = URL.createObjectURL(file);
    session.file = file;
    const view = document.querySelector('#cam');
    view.srcObject = null; view.src = videoUrl; view.muted = false; view.controls = true;
    controls(`<a class="save" data-a="saved" href="${videoUrl}" download="${file.name}">⬇ Lưu video</a>
      ${navigator.canShare?.({ files: [file] }) ? btn('📤 Gửi cho cô', 'share') : ''} ${btn('Quay lại', 'video')}
      <p>${canUpload() ? btn('☁️ Nộp video cho cô', 'upload', '', 'primary') : btn('Con đã gửi video ✓', 'done', '', 'primary')}</p>`);
    const done = document.querySelector('[data-a="done"]');
    if (done) done.disabled = true;
  };
  recorder.start();
  timer = setTimeout(() => recorder?.stop(), 60000);
  controls(btn('⏹ Dừng', 'stop', '', 'primary'));
}

const canUpload = () => Boolean(DRIVE_UPLOAD_URL && student?.id);
const toBase64 = file => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).slice(String(reader.result).indexOf(';base64,') + 8));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

async function upload() {
  const current = session;
  const buttons = [...app.querySelectorAll('button')];
  buttons.forEach(b => { b.disabled = true; });
  message('Đang nộp video… Con đừng tắt trang nhé.');
  try {
    current.uploadId ||= crypto.randomUUID();
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    const response = await fetch(DRIVE_UPLOAD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ unit: unit.number, studentId: student.id, uploadId: current.uploadId, type: current.file.type, data: await toBase64(current.file) })
    });
    const result = await response.json().catch(() => { throw new Error('link Drive trả về trang web thay vì dữ liệu (kiểm tra quyền Anyone)'); });
    if (!result.ok) throw new Error(result.error);
    if (session !== current) return;
    finish('video', [{ round: 1, try: 1, question: 'Quay video', answer: 'Đã nộp video', expected: 'Nộp video', correct: true, link: result.url }], current.startedAt);
  } catch (error) {
    console.warn('Video upload failed', error);
    buttons.forEach(b => { b.disabled = false; });
    const uploadReason = error.message === 'Failed to fetch' ? 'không gọi được link Drive (mất mạng, sai link hoặc chưa đặt quyền Anyone)' : error.message;
    message(`Chưa nộp được video: ${uploadReason}. Con có thể bấm Lưu video để gửi cho cô.`);
  }
}

const allowDone = () => { const b = document.querySelector('[data-a="done"]'); if (b) b.disabled = false; };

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
  if (a === 'sample') { if (recorder?.state !== 'recording') playSample(sampleLines(), Number(v)); }
  if (a === 'line') { if (recorder?.state !== 'recording') playSample([sampleLines()[v]], 0.75, Number(v)); }
  if (a === 'camera') camera();
  if (a === 'record') record();
  if (a === 'stop') recorder?.stop();
  if (a === 'saved') allowDone();
  if (a === 'share') { try { await navigator.share({ files: [session.file] }); allowDone(); } catch { /* cancelled */ } }
  if (a === 'upload') upload();
  if (a === 'done') finish('video', [{ round: 1, try: 1, question: 'Quay video', answer: 'Học sinh báo đã gửi', expected: 'Gửi video cho giáo viên', correct: true }], session.startedAt);
});
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'answer') answer(e.target.value); });
window.addEventListener('pagehide', stopCamera);
window.addEventListener('online', sync);
if (student) { document.querySelector('#student').textContent = formatStudentProfile(student); home(); sync(); }
}
