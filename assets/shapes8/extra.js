// Lesson 8 practice: Shape Detective (word search) and Speaking. Progress stays on this page only.
import { mountVideo } from '../unit/video.js';

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const btn = (text, fn, cls = '') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
const mix = a => [...a].sort(() => Math.random() - .5);
const article = w => w === 'oval' ? 'an' : 'a';
let cleanup = () => {};
export const closeExtra = () => { cleanup(); cleanup = () => {}; };

function panel(app, title) {
  const p = el('section', 'panel x-panel');
  const home = btn('Back to activities', null); home.dataset.action = 'home';
  const body = el('div');
  p.append(el('h1', '', title), body, home);
  app.replaceChildren(p);
  return body;
}

function build(words, size) {
  for (let tries = 0; tries < 200; tries++) {
    const g = Array(size * size).fill('');
    const ok = [...words].sort((a, b) => b.length - a.length).every(word => {
      const spots = [];
      for (const [dr, dc] of [[0, 1], [1, 0]])
        for (let r = 0; r + dr * (word.length - 1) < size; r++)
          for (let c = 0; c + dc * (word.length - 1) < size; c++) {
            const cells = [...word].map((_, i) => (r + dr * i) * size + c + dc * i);
            if (cells.every((x, i) => !g[x] || g[x] === word[i].toUpperCase())) spots.push(cells);
          }
      if (!spots.length) return false;
      const cells = mix(spots)[0];
      cells.forEach((x, i) => g[x] = word[i].toUpperCase());
      return cells;
    });
    if (ok) return g.map(x => x || 'BFGJKMPWXYZ'[Math.floor(Math.random() * 11)]);
  }
}

// Finds a word's cells in the finished grid.
function locate(g, size, word) {
  const W = word.toUpperCase();
  for (const step of [1, size])
    for (let s = 0; s < g.length; s++) {
      const cells = [...W].map((_, i) => s + i * step);
      if (step === 1 && (s % size) + W.length > size) continue;
      if (cells.every((x, i) => g[x] === W[i])) return cells;
    }
}

export function openSearch(app, { speak, shapeSvg }, level = 0) {
  closeExtra();
  const words = level ? ['square', 'diamond', 'triangle', 'rectangle'] : ['star', 'oval', 'heart', 'circle'];
  const size = level ? 10 : 7;
  const grid = build(words, size);
  const body = panel(app, 'Shape Detective');
  const found = new Set();
  let anchor = null, down = null, end = null, busy = false;
  const msg = el('p', 'feedback', 'Tìm tên hình: kéo từ chữ đầu đến chữ cuối.');
  msg.setAttribute('role', 'status');
  const clues = el('div', 'x-clues');
  const clueFor = {};
  words.forEach(w => { const d = el('div'); d.innerHTML = shapeSvg(w, '#ffd56a'); clueFor[w] = d; clues.append(d); });
  const board = el('div', 'x-grid');
  board.style.gridTemplateColumns = `repeat(${size},1fr)`;
  const extra = el('div', 'row');
  const cells = grid.map((ch, i) => { const b = btn(ch, null); b.onclick = e => { if (!e.detail && !busy) tap(i); }; return b; });
  board.append(...cells);

  const paint = list => cells.forEach((c, i) => c.classList.toggle('sel', list.includes(i)));
  const line = (a, b) => {
    const step = Math.floor(a / size) === Math.floor(b / size) ? 1 : a % size === b % size ? size : 0;
    if (!step) return [a];
    return Array.from({ length: Math.abs(b - a) / step + 1 }, (_, k) => Math.min(a, b) + k * step);
  };
  const at = e => { const i = cells.indexOf(document.elementFromPoint(e.clientX, e.clientY)); return i < 0 ? null : i; };
  board.onpointerdown = e => {
    const i = at(e);
    if (busy || i === null) return;
    down = end = i; board.setPointerCapture(e.pointerId); paint([i]);
  };
  board.onpointermove = e => {
    const i = at(e);
    if (down !== null && i !== null) { end = i; paint(line(down, i)); }
  };
  board.onpointerup = e => {
    if (down === null) return;
    const a = down, b = at(e) ?? end; down = null;
    if (a === b) tap(a); else { anchor = null; select(a, b); }
  };
  board.onpointercancel = () => { down = null; paint([]); };

  function tap(i) {
    if (anchor === null) { anchor = i; paint([i]); return; }
    const a = anchor; anchor = null; select(a, i);
  }

  function select(a, i) {
    paint([]);
    const word = words.find(w => {
      if (found.has(w)) return false;
      const c = locate(grid, size, w);
      return (c[0] === a && c.at(-1) === i) || (c[0] === i && c.at(-1) === a);
    });
    if (!word) { msg.textContent = 'Try again!'; return; }
    busy = true;
    locate(grid, size, word).forEach(x => cells[x].classList.add('found'));
    msg.textContent = `You found ${word.toUpperCase()}! It is ___ ${word}.`;
    speak(word);
    ['a', 'an'].forEach(a => extra.append(btn(a, () => {
      if (a !== article(word)) { msg.textContent = `Try again: ___ ${word}`; return; }
      busy = false; found.add(word); extra.replaceChildren();
      clueFor[word].append(el('b', '', word));
      const sentence = `It is ${a} ${word}.`;
      msg.textContent = sentence; speak(sentence);
      if (found.size === words.length) {
        msg.textContent = `${sentence} Great detective!`;
        extra.append(btn(level ? 'Play again' : 'Next level', () => openSearch(app, { speak, shapeSvg }, level ? 0 : 1), 'primary'));
      }
    }, 'primary')));
  }

  const hint = btn('Hint', () => {
    const w = words.find(x => !found.has(x));
    if (!w) return;
    const c = cells[locate(grid, size, w)[0]];
    c.classList.add('hint'); setTimeout(() => c.classList.remove('hint'), 1500);
  });
  body.append(clues, board, msg, extra, hint);
}

const art = body => `<svg viewBox="0 0 100 100" width="96" height="96" stroke="#302659" stroke-width="3" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const pictures = {
  book: art('<rect x="14" y="22" width="72" height="56" rx="4" fill="#6fa8f0"/><path d="M26 22v56" fill="none"/><rect x="40" y="36" width="32" height="14" rx="2" fill="#fff"/>'),
  ball: art('<circle cx="50" cy="50" r="38" fill="#f26b6b"/><path d="M15 36Q50 58 85 36M20 74Q50 52 80 74" fill="none" stroke="#fff" stroke-width="6"/>'),
  cake: art('<circle cx="50" cy="50" r="40" fill="#f69eb5"/><circle cx="50" cy="50" r="28" fill="#ffd3df"/><g fill="#e8455f"><circle cx="50" cy="32" r="7"/><circle cx="34" cy="60" r="7"/><circle cx="66" cy="60" r="7"/></g>')
};

// Show and Tell uses the site's shared video screen, which uploads to the teacher's Google Drive.
export function openSpeaking(app, { student, name, done, home }) {
  closeExtra();
  const things = [['book', 'a rectangle', 'blue'], ['ball', 'a circle', 'red'], ['cake', 'a circle', 'pink']];
  const letters = (name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/[^a-z]/gi, '').toUpperCase().split('').join('-');
  const intro = things.map(([thing]) => `<span style="display:inline-block;margin:6px">${pictures[thing]}<br><b>${thing}</b></span>`).join('');
  cleanup = mountVideo(app, {
    student, unitNumber: 8, intro,
    sentences: [
      ...(letters ? [`${letters}, ${name}.`] : []),
      ...things.map(([thing, shape, color]) => `This is my ${thing}. It is ${shape}. It is ${color}.`),
      'Thank you. Goodbye!'
    ],
    onHome: home, onDone: done
  });
}

export function openMissing(app, tools) {
  closeExtra();
  const { speak, shapeSvg } = tools;
  const all = ['circle', 'square', 'triangle', 'rectangle', 'star', 'heart', 'diamond', 'oval'];
  const total = 10;
  let round = 0, score = 0, timers = [];
  cleanup = () => { timers.forEach(clearTimeout); timers = []; };

  const cards = (list, host) => host.replaceChildren(...list.map(w => {
    const d = el('div', 'x-card');
    if (w) d.innerHTML = shapeSvg(w, '#9bbcf3') + `<b>${w}</b>`; else d.textContent = '?';
    return d;
  }));

  function play() {
    cleanup();
    const body = panel(app, 'What is missing?');
    if (round === total) {
      const stars = score >= 9 ? 3 : score >= 7 ? 2 : 1;
      body.append(el('p', 'x-stars', '★'.repeat(stars)), el('h2', '', `${score}/${total}`),
        btn('Play again', () => openMissing(app, tools), 'primary'));
      return;
    }
    const items = mix(all).slice(0, round < 3 ? 3 : round < 7 ? 4 : 5);
    const missing = items[Math.floor(Math.random() * items.length)];
    const board = el('div', 'x-board'), msg = el('p', 'feedback'), choices = el('div', 'row');
    msg.setAttribute('role', 'status');
    body.append(el('p', '', `${round + 1}/${total} · Score: ${score}`), board, msg, choices);
    cards(items, board);
    speak('Look and remember!');
    for (let i = 0; i < 5; i++) timers.push(setTimeout(() => { msg.textContent = `Look and remember! ${5 - i}`; }, i * 1000));
    timers.push(setTimeout(() => { board.style.visibility = 'hidden'; msg.textContent = 'Close your eyes!'; speak('Close your eyes!'); }, 5000));
    timers.push(setTimeout(() => {
      board.style.visibility = '';
      cards(items.map(w => w === missing ? null : w), board);
      msg.textContent = 'What is missing?'; speak('What is missing?');
      const options = mix([missing, ...mix(all.filter(w => !items.includes(w))).slice(0, 3)]);
      choices.append(...options.map(w => btn(w, () => {
        const ok = w === missing;
        if (ok) score++;
        cards(items, board);
        const sentence = `It is ${article(missing)} ${missing}.`;
        msg.textContent = `${ok ? 'Correct!' : 'Good try!'} ${sentence}`; speak(sentence);
        choices.replaceChildren(btn(round === total - 1 ? 'Finish' : 'Next', () => { round++; play(); }, 'primary'));
      })));
    }, 7500));
  }
  play();
}
