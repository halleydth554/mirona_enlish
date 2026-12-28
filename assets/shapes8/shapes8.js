import { grammarBox } from '../js/grammar-box.js';
import { colors, shapeNames, shapeInfo, games, makeQuestions } from './config.js';
import { enterLesson, formatStudentProfile, getStudentProfile } from '../js/services/student-profile.js';
import { saveAttempt } from '../js/services/backend.js';

import { openSearch, openSpeaking, openMissing, closeExtra } from './extra.js';

const app = document.querySelector('#shape-app');
const student = enterLesson();
const $ = id => document.getElementById(id);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const storageKey = `shapes8:v1:${student?.id || JSON.stringify([student?.display_name, student?.class_name])}`;
const state = { best: {}, session: null, queue: {}, sound: true, slow: false };
try { Object.assign(state, JSON.parse(localStorage.getItem(storageKey) || '{}')); } catch { /* Start with clean local state. */ }
state.best ||= {};
state.queue ||= {};

let session = state.session;
let activeGame = null;
let screen = 'home';
let feedback = '';
let syncing = false;
let syncMessage = '';

const gameById = id => games.find(game => game.id === id);
const starsFor = accuracy => accuracy >= .9 ? 3 : accuracy >= .7 ? 2 : 1;
const shuffle = values => [...values].sort(() => Math.random() - .5);

function persist() {
  state.session = session;
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (error) {
    console.warn('Lesson 8 local progress could not be saved.', error);
  }
}

function shapeSvg(name, fill = '#8abaff') {
  const paths = {
    rectangle: `<rect x="12" y="31" width="96" height="58" rx="3"/>`,
    triangle: `<path d="M60 9 111 103H9Z"/>`,
    circle: `<circle cx="60" cy="60" r="43"/>`,
    square: `<rect x="18" y="18" width="84" height="84" rx="3"/>`,
    diamond: `<path d="M60 8 108 60 60 112 12 60Z"/>`,
    star: `<path d="M60 7L73 43 111 44 82 67 92 104 60 82 28 104 38 67 9 44 47 43Z"/>`,
    heart: `<path d="M60 108C45 89 9 62 9 33 9 9 42 4 60 30 78 4 111 9 111 33 111 62 75 89 60 108Z"/>`,
    oval: `<ellipse cx="60" cy="60" rx="51" ry="33"/>`
  };
  return `<svg class="shape-art" viewBox="0 0 120 120" role="img" aria-label="${escapeHtml(name)}">
    <g fill="${fill}" stroke="#463950" stroke-width="3" stroke-linejoin="round">${paths[name] || ''}</g>
  </svg>`;
}

function speak(value) {
  if (!state.sound || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = 'en-US';
  utterance.rate = state.slow ? .75 : .9;
  utterance.volume = 1;
  utterance.pitch = 1;
  const voices = speechSynthesis.getVoices();
  utterance.voice = voices.find(voice => /zira/i.test(voice.name) && voice.lang === 'en-US')
    || voices.find(voice => /zira/i.test(voice.name))
    || voices.find(voice => /^en-US/i.test(voice.lang));
  window.speechSynthesis.speak(utterance);
}

function button(label, action, value = '', className = '') {
  return `<button type="button" data-action="${action}" data-value="${escapeHtml(value)}" class="${className}">${label}</button>`;
}

const ovalRule = '<p class="oval-rule"><b>AN OVAL</b><br>Các hình còn lại dùng <b>A</b>: a circle, a square, a star…</p>';
const sentenceFor = q => q.count ? `There are ${q.expected} ${q.shape}s.` : `It is ${shapeInfo[q.shape].article} ${q.shape}.`;

function renderHome() {
  const completed = games.filter(game => state.best[game.id]).length;
  const banner = `<div class="shape-banner" aria-label="Review of eight shapes">
    ${shapeSvg('circle', '#69d4c8')}
    ${shapeSvg('triangle', '#ffd56a')}
    ${shapeSvg('square', '#9bbcf3')}
    ${shapeSvg('heart', '#f69eb5')}
  </div>`;
  return `<section class="hero">
    <span class="tag">LESSON 08 · REVIEW SHAPES</span>
    <h1>Welcome to Shape World!</h1>
    ${banner}
    <p>Review eight shapes and practise reading, writing and grammar.</p>
    ${ovalRule}
    <div class="stars">${'★'.repeat(Object.values(state.best).reduce((sum, item) => sum + item.stars, 0))}</div>
    <p><strong>${completed}/${games.length} activities completed</strong></p>
    ${button('Explore', 'explore', '', 'primary')}
    ${session && !session.done ? button('Continue activity', 'resume', '', 'primary') : ''}
  </section>
  <section class="game-grid">
    ${games.map(game => `<button type="button" class="game-card" data-action="open-game" data-value="${game.id}">
      <span class="tag">EXERCISE ${game.icon}</span>
      <strong>${game.title}</strong><small>${game.skill} · ${game.count} questions</small>
      <span class="stars">${'★'.repeat(state.best[game.id]?.stars || 0)}${'☆'.repeat(3 - (state.best[game.id]?.stars || 0))}</span>
    </button>`).join('')}
    <button type="button" class="game-card" data-action="search"><strong>Shape Detective</strong><small>Word search</small></button>
    <button type="button" class="game-card" data-action="speaking"><strong>Show and Tell</strong><small>Speaking</small></button>
    <button type="button" class="game-card" data-action="missing"><strong>What is missing?</strong><small>Memory game</small></button>
  </section>
  ${Object.keys(state.queue).length ? `<p class="notice">${Object.keys(state.queue).length} result(s) waiting to sync. ${button('Retry sync', 'sync')}</p>` : ''}
  ${syncMessage ? `<p class="notice" role="status">${escapeHtml(syncMessage)}</p>` : ''}`;
}

function renderTutorial() {
  const game = gameById(activeGame);
  return `<section class="panel">
    <span class="tag">HOW TO PLAY</span><h1>${game.title}</h1>
    <p>${game.steps}</p>${game.id === 'article' ? ovalRule : ''}<p>${game.count} questions · Up to 3 stars</p>
    ${bannerForGame(game.id)}
    <div class="row">${button('Try 1 question', 'sample', '', '')} ${button('Start exercise', 'start', '', 'primary')} ${button('Back', 'home')}</div>
  </section>`;
}

function bannerForGame(id) {
  const gameShape = id === 'numbers' ? 'star' : id === 'article' ? 'oval' : 'triangle';
  return `<div class="shape-banner" style="min-height:150px">${shapeSvg(gameShape, '#ffd56a')}${shapeSvg(id === 'numbers' ? 'circle' : 'square', '#69d4c8')}</div>`;
}

function renderExplore() {
  const colorsByShape = ['#9bbcf3', '#ffd56a', '#69d4c8', '#f69eb5'];
  const card = (name, index) => `<div class="panel explore-card">
    ${shapeSvg(name, colorsByShape[index % colorsByShape.length])}
    <h2 class="${name === 'oval' ? 'is-oval' : ''}">${shapeInfo[name].article} ${name}</h2>
    <p>${shapeInfo[name].ipa}<br>${shapeInfo[name].vi}</p>
    <div class="explore-actions">
      ${button('🔊 Word', 'say', name)}
      ${button('🔊 Sentence', 'say', `It is ${shapeInfo[name].article} ${name}.`)}
    </div>
  </div>`;
  return `<section class="panel">
    <span class="tag">EXPLORE</span>
    <h1>Meet the shapes!</h1>
    ${ovalRule}
    ${button('🔊 An oval', 'say', 'An oval. It is an oval.', 'primary')}
    <div class="explore-question">
      <p>What shape is it? → It is a/an ...</p>
      ${button('🔊 Listen', 'say', 'What shape is it?')}
    </div>
    <div class="explore-grid">${shapeNames.map(card).join('')}</div>
    ${grammarBox('shapes8')}<div class="explore-back">${button('Back to Shape World', 'home', '', 'primary')}</div>
  </section>`;
}

function makeSession(id, count = gameById(id).count) {
  return {
    id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    kind: id, questions: makeQuestions(id, count), index: 0, score: 0,
    results: [], startedAt: new Date().toISOString(), answer: '', locked: false, done: false,
    sample: count === 1
  };
}

function renderQuestion() {
  const question = session.questions[session.index];
  const game = gameById(session.kind);
  const locked = session.locked;
  const choice = (label, value, className = '') => button(label, 'answer', value, className);
  let content = '';

  if (session.kind === 'circle' || session.kind === 'match') {
    content = `${shapeSvg(question.shape, '#f5b5ce')}
      <h2>${session.kind === 'circle' ? 'Circle the correct word.' : 'Which word matches the picture?'}</h2>
      <div class="options">${shuffle(shapeNames.filter(name => name !== question.shape).slice(0, 3).concat(question.shape)).map(name => choice(name, name)).join('')}</div>`;
  } else if (session.kind === 'write') {
    content = `${shapeSvg(question.shape, '#8abaff')}<h2>Complete the sentence.</h2>
      <p>I see ${shapeInfo[question.shape].article} ...</p>
      <input class="answer-input" id="answer-input" autocomplete="off" placeholder="Write the shape name" value="${escapeHtml(session.answer)}" ${locked ? 'disabled' : ''}>
      ${button('Check answer', 'check', '', 'primary')}`;
  } else if (session.kind === 'article') {
    content = `${shapeSvg(question.shape, '#f5b5ce')}${ovalRule}<h2>It is ___ ${question.shape}.</h2>
      <div class="options">${choice('a', 'a')}${choice('an', 'an')}</div>`;
  } else if (session.kind === 'read') {
    content = `<h2>${question.sentence}</h2>${button('🔊 Listen', 'say', question.sentence)}<p>Choose the matching shape.</p>
      <div class="options">${question.options.map(name => `<button type="button" class="shape-option" data-action="answer" data-value="${name}">${shapeSvg(name, '#9edfc9')}<strong>${name}</strong></button>`).join('')}</div>`;
  } else if (session.kind === 'numbers') {
    content = `<h2>How many ${question.shape}s do you see?</h2>
      <div class="count-row">${Array.from({ length: question.count }, () => shapeSvg(question.shape, '#f5c75e')).join('')}</div>
      <p>Write the number in English.</p>
      <input class="answer-input" id="answer-input" autocomplete="off" placeholder="Write the number" value="${escapeHtml(session.answer)}" ${locked ? 'disabled' : ''}>
      ${button('Check answer', 'check', '', 'primary')}`;
  }

  return `<section class="panel">
    <div class="toolbar"><span class="tag">${game.title} · ${session.index + 1}/${session.questions.length}</span>
      <strong>Score: ${session.score}</strong>${button('Exit', 'home')}</div>
    <div class="progress"><span style="width:${100 * (session.index + (locked ? 1 : 0)) / session.questions.length}%"></span></div>
    ${content}
    <p class="feedback ${locked ? (session.results.at(-1)?.correct ? 'good' : 'try') : ''}" role="status">${escapeHtml(feedback)}</p>
    ${locked ? button('🔊 Nghe câu đúng', 'say', sentenceFor(question)) : ''}
    ${locked ? button(session.index === session.questions.length - 1 ? (session.sample ? 'Back to How to Play' : 'Finish') : 'Next', 'next', '', 'primary') : ''}
  </section>`;
}

function renderResult() {
  const accuracy = session.score / session.questions.length;
  const stars = starsFor(accuracy);
  return `<section class="hero">
    <span class="tag">EXERCISE COMPLETE</span><h1>${accuracy >= .9 ? 'Excellent work!' : 'Good effort!'}</h1>
    <div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <h2>${session.score}/${session.questions.length}</h2>
    <p>${Math.round(accuracy * 100)}% correct</p>
    <p class="notice">${escapeHtml(syncMessage || 'Your result is saved on this device.')}</p>
    ${button('Play again', 'again', session.kind, 'primary')} ${button('Back to activities', 'home')}
  </section>`;
}

function render() {
  $('student').textContent = formatStudentProfile(student);
  $('sound').textContent = state.sound ? 'Sound on' : 'Sound off';
  $('speed').textContent = state.slow ? 'Slow' : 'Normal';
  if (screen === 'extra') return;
  app.innerHTML = screen === 'home' ? renderHome()
    : screen === 'explore' ? renderExplore()
    : screen === 'tutorial' ? renderTutorial()
    : screen === 'question' ? renderQuestion()
    : renderResult();
}

function normalize(value) {
  return String(value ?? '').trim().toLowerCase().replace(/[.!?]/g, '').replace(/\s+/g, ' ');
}

function submit(value) {
  if (!session || session.locked) return;
  const question = session.questions[session.index];
  const correct = normalize(value) === normalize(question.expected);
  session.results.push({
    round: session.index + 1, try: 1, question: gameById(session.kind).title,
    display: question.shape || question.prompt || '', correct,
    answer: String(value), expected: question.expected
  });
  if (correct) session.score += 1;
  session.locked = true;
  feedback = correct ? 'Correct! Well done.' : `Good try. Correct answer: ${question.expected}`;
  if (question.shape === 'oval' && session.kind === 'article') feedback += ' — Nhớ nhé: AN OVAL!';
  speak(sentenceFor(question));
  persist();
  render();
}

function goHome() {
  closeExtra(); screen = 'home'; feedback = ''; render();
}

function finishVideo(results, startedAt) {
  if (student?.id) {
    const id = crypto.randomUUID();
    state.queue[id] = { id, game: { id: 'lesson8_video' }, startedAt, completedAt: new Date().toISOString(),
      score: 10, totalRounds: 1, results, stars: 3 };
  }
  persist();
  goHome();
  sync();
}

function finish() {
  session.done = true;
  session.completedAt = new Date().toISOString();
  const accuracy = session.score / session.questions.length;
  const stars = starsFor(accuracy);
  const previous = state.best[session.kind];
  if (!previous || session.score >= previous.score) {
    state.best[session.kind] = { score: session.score, stars };
  }
  if (student?.id) {
    state.queue[session.id] = {
      id: session.id, game: { id: `shapes8_${session.kind}` },
      startedAt: session.startedAt, completedAt: session.completedAt,
      score: session.score * 10, totalRounds: session.questions.length,
      results: session.results, stars
    };
  }
  persist();
  screen = 'result';
  sync();
  render();
}

async function sync() {
  if (syncing || !student?.id) return;
  syncing = true;
  try {
    for (const [id, attempt] of Object.entries(state.queue)) {
      if (getStudentProfile()?.id !== student.id) throw new Error('Student profile changed. Please sign in again.');
      await saveAttempt(attempt);
      delete state.queue[id];
      persist();
    }
    syncMessage = 'Result synced to the teacher dashboard.';
  } catch (error) {
    console.warn('Lesson 8 sync failed:', error);
    syncMessage = 'Sync is pending. Use Retry sync when the connection is available.';
  } finally {
    syncing = false;
    if (screen === 'home' || screen === 'result') render();
  }
}

app.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (!target || target.disabled) return;
  const { action, value } = target.dataset;
  if (action === 'say') {
    if (!('speechSynthesis' in window)) { alert('Trình duyệt này không đọc được. Con hãy mở bằng Chrome hoặc Safari.'); return; }
    state.sound = true; persist(); $('sound').textContent = 'Sound on';
    speak(value); return;
  }
  if (action === 'missing') { screen = 'extra'; openMissing(app, { speak, shapeSvg }); return; }
  if (action === 'search' || action === 'speaking') { screen = 'extra'; (action === 'search' ? openSearch : openSpeaking)(app, { speak, shapeSvg, student, name: student?.display_name, done: finishVideo, home: goHome }); return; }
  if (action === 'home') { closeExtra(); screen = 'home'; feedback = ''; render(); return; }
  if (action === 'explore') { screen = 'explore'; render(); return; }
  if (action === 'open-game') { activeGame = value; screen = 'tutorial'; render(); return; }
  if (action === 'sample') { session = makeSession(activeGame, 1); screen = 'question'; feedback = ''; persist(); render(); return; }
  if (action === 'start') { session = makeSession(activeGame); screen = 'question'; feedback = ''; persist(); render(); return; }
  if (action === 'resume') { screen = session?.done ? 'result' : 'question'; render(); return; }
  if (action === 'answer') { submit(value); return; }
  if (action === 'check') { submit($('answer-input')?.value || ''); return; }
  if (action === 'next') {
    if (!session?.locked) return;
    if (session.sample) { screen = 'tutorial'; feedback = ''; persist(); render(); return; }
    if (session.index === session.questions.length - 1) { finish(); return; }
    session.index += 1; session.locked = false; session.answer = ''; feedback = ''; persist(); render(); return;
  }
  if (action === 'again') { activeGame = value; session = makeSession(value); screen = 'question'; feedback = ''; persist(); render(); return; }
  if (action === 'sync') { sync(); return; }
});

app.addEventListener('input', event => {
  if (event.target.id === 'answer-input' && session && !session.locked) {
    session.answer = event.target.value;
    persist();
  }
});
app.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.id === 'answer-input') {
    event.preventDefault();
    submit(event.target.value);
  }
});
$('sound').addEventListener('click', () => {
  state.sound = !state.sound;
  if (!state.sound && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  persist(); render();
});
$('speed').addEventListener('click', () => { state.slow = !state.slow; persist(); render(); });
window.addEventListener('online', sync);
window.addEventListener('pagehide', () => {
  closeExtra();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
});

if (student) { render(); sync(); }
