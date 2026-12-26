// Mỗi lesson một game riêng. Mỗi hàm dựng một lượt chơi, gọi done(đúng, câu trả lời) khi xong.
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(p => p[1]);
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; if (tag === 'button') e.type = 'button'; return e; };
const add = (parent, cls, items, html, click) => { const row = el('div', cls); items.forEach((v, i) => { const b = el('button', 'tile', html(v, i)); b.onclick = () => click(v, b, i); row.append(b); }); parent.append(row); return row; };
const three = (w, words) => mix([w, ...mix(words.filter(x => x !== w)).slice(0, 2)]);
const field = (box, label) => { const i = el('input', ''); i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('autocapitalize', 'off'); i.setAttribute('aria-label', label); box.append(el('p', 'note', `⌨️ ${label}. Con tự gõ cho quen nhé!`), i); return i; };

// Bầu trời cho tranh bay. Quả đúng bay hết màn hình thì tính là hết giờ.
const sky = (box, c, w, shown, move, seconds, click) => {
  const area = el('div', 'sky'); box.append(area);
  shown.forEach((v, i) => {
    const b = el('button', 'fly', c.picture(v));
    b.style.left = shown.length > 1 ? `${1 + i * 33.5}%` : '34.5%';
    b.style.animation = `${move} ${seconds}s linear forwards`;
    b.onclick = () => click(v, b);
    if (v === w) b.onanimationend = () => c.done(false, '(hết giờ)');
    area.append(b);
  });
  return area;
};

const games = {
  rain(box, w, c) { // bắt bong bóng
    box.append(el('h3', '', `🎈 Bắt bong bóng: ${w}`)); c.say(w);
    const again = el('button', '', '🔊 Nghe lại'); again.onclick = () => c.say(w); box.append(again);
    sky(box, c, w, three(w, c.words), 'rise', 9, (v, b) => { b.classList.add(v === w ? 'boom' : 'show'); c.done(v === w, v); });
  },
  zap(box, w, c) { // gõ tên để chặn sao băng
    box.append(el('h3', '', '☄️ Gõ tên tranh trước khi sao băng rơi xuống'));
    const area = sky(box, c, w, [w], 'fall', 12, () => c.say(w));
    const input = field(box, 'Gõ từ tiếng Anh rồi bấm Enter');
    input.onkeydown = e => {
      if (e.key !== 'Enter' || !input.value.trim()) return;
      const hit = c.norm(input.value) === c.norm(w);
      area.firstChild.classList.add(hit ? 'boom' : 'show');
      c.done(hit, input.value);
    };
    input.focus();
  },
  erase(box, w, c) { // lau bảng đoán tranh
    const wrap = el('div', 'cover', c.picture(w)); box.append(wrap);
    add(wrap, 'mask', Array(9).fill('🧽'), v => v, (v, b) => { b.style.visibility = 'hidden'; });
    add(box, 'row', three(w, c.words), v => v, v => c.done(v === w, v));
  },
  torch(box, w, c) { // soi đèn pin
    box.append(el('h3', '', `🔦 Soi và tìm: ${w} (chạm 2 lần để chọn)`)); c.say(w);
    let lit;
    const room = add(box, 'row two dark', mix([w, ...mix(c.words.filter(x => x !== w)).slice(0, 3)]), c.picture, (v, b) => {
      const r = room.getBoundingClientRect(), t = b.getBoundingClientRect();
      room.style.setProperty('--x', `${t.x - r.x + t.width / 2}px`); room.style.setProperty('--y', `${t.y - r.y + t.height / 2}px`);
      if (lit === v) c.done(v === w, v); lit = v;
    });
  },
  doors(box, w, c) { // nhớ cửa nào
    const shown = three(w, c.words), title = el('h3', '', '👀 Nhớ xem sau mỗi cửa có gì…'); box.append(title);
    let open = false;
    const row = add(box, 'row', shown, c.picture, v => { if (open) c.done(v === w, v); });
    c.later(() => { [...row.children].forEach(b => { b.innerHTML = '<span class="emoji">🚪</span>'; }); title.textContent = `Mở cửa có: ${w}`; c.say(w); open = true; }, 3000);
  },
  memory(box, w, c) { // lật thẻ tranh và chữ
    const cards = mix(three(w, c.words).flatMap(x => [[x, c.picture(x)], [x, `<b>${x}</b>`]])), title = el('h3', '', '👀 Ghi nhớ vị trí các thẻ…'); box.append(title);
    let picked = [], ready = false;
    const row = add(box, 'row', cards, v => v[1], (v, b) => {
      if (!ready || picked.some(p => p[1] === b)) return;
      b.innerHTML = v[1]; picked.push([v, b]);
      if (picked.length === 2) c.done(picked.every(p => p[0][0] === w), picked.map(p => p[0][0]).join(' + '));
    });
    c.later(() => { [...row.children].forEach(b => { b.innerHTML = '❓'; }); title.textContent = `Lật tranh và chữ: ${w}`; ready = true; }, 4000);
  },
  puzzle(box, w, c) { // ghép tranh rồi gõ tên
    const src = c.picture(w).match(/src="([^"]+)"/)?.[1];
    box.append(el('h3', '', 'Bấm 2 mảnh để đổi chỗ, ghép xong thì gõ tên'));
    let order = mix([0, 1, 2, 3]), first = null;
    if (order.every((v, i) => v === i)) order.reverse();
    const board = add(box, 'jigsaw', [0, 1, 2, 3], () => '', (v, b, i) => {
      if (first === null) { first = i; b.classList.add('on'); return; }
      [order[first], order[i]] = [order[i], order[first]]; first = null; paint();
    });
    const paint = () => [...board.children].forEach((b, i) => { b.classList.remove('on'); b.style.backgroundImage = `url("${src}")`; b.style.backgroundPosition = `${order[i] % 2 * 100}% ${order[i] > 1 ? 100 : 0}%`; });
    paint();
    const input = field(box, 'Gõ tên tranh rồi bấm Enter');
    input.onkeydown = e => { if (e.key === 'Enter' && input.value.trim()) c.done(c.norm(input.value) === c.norm(w), input.value); };
  },
  simon(box, w, c) { // Simon says
    const real = Math.random() < 0.7, line = real ? `Simon says: ${w}!` : `${w}!`;
    box.append(el('h3', '', `🎧 ${line}`), el('p', '', 'Chỉ làm khi có “Simon says”, không có thì Đứng yên.')); c.say(line);
    const answer = real ? w : 'stay';
    add(box, 'row two', [...three(w, c.words), 'stay'], v => v === 'stay' ? '🧍<b>Đứng yên</b>' : c.picture(v), v => c.done(v === answer, v));
  },
  vanish(box, w, c) { // ai biến mất
    const title = el('h3', '', '👀 Nhìn kỹ album…'); box.append(title);
    const album = el('div', 'row', mix(c.words).map(x => `<span class="tile" data-w="${x}">${c.picture(x)}</span>`).join('')); box.append(album);
    c.later(() => { const gone = album.querySelector(`[data-w="${w}"]`); gone.innerHTML = '❓'; title.textContent = 'Ai vừa biến mất?'; add(box, 'row', mix(c.words), v => v, v => c.done(v === w, v)); }, 3500);
  },
  whack(box, w, c) { // bắt người đang ló ra
    box.append(el('h3', '', `🏠 Bắt: ${w}`)); c.say(w);
    const holes = add(box, 'row', Array(6).fill(''), () => '🪟', (v, b) => { if (b.dataset.w) c.done(b.dataset.w === w, b.dataset.w); });
    const pop = () => {
      const picks = mix([...holes.children]), who = three(w, c.words);
      picks.forEach((b, i) => { b.dataset.w = who[i] || ''; b.innerHTML = who[i] ? c.picture(who[i]) : '🪟'; });
      c.later(pop, 1500);
    };
    pop();
  },
  flower(box, w, c) { // đoán chữ, cứu bông hoa
    const word = w.toLowerCase(), found = new Set(), missed = new Set();
    box.append(el('div', 'cover', c.picture(w)));
    const show = el('h3', 'gap'); box.append(show);
    const input = field(box, 'Gõ từng chữ cái');
    const paint = () => { show.textContent = `${[...word].map(x => found.has(x) ? x : '_').join(' ')}   ${'🌸'.repeat(Math.max(0, 5 - missed.size))}`; };
    input.oninput = () => {
      const x = input.value.slice(-1).toLowerCase(); input.value = '';
      if (!/[a-z]/.test(x)) return;
      (word.includes(x) ? found : missed).add(x); paint();
      if ([...word].every(y => found.has(y))) c.done(true, w); else if (missed.size >= 5) c.done(false, [...missed].join(''));
    };
    paint();
  },
  spin(box, w, c) { // vòng quay cảm xúc
    const face = el('div', 'cover'), stop = el('button', 'primary', '✋ STOP'); box.append(face, stop);
    let n = 0, spinning = true;
    const tick = () => { if (!spinning) return; face.innerHTML = c.picture(c.words[n++ % c.words.length]); c.later(tick, 130); };
    tick();
    stop.onclick = () => {
      spinning = false; stop.remove(); face.innerHTML = c.picture(w);
      const answer = c.sentence(w), input = field(box, 'How do you feel? Gõ cả câu rồi bấm Enter');
      input.onkeydown = e => { if (e.key === 'Enter' && input.value.trim()) c.done(c.norm(input.value) === c.norm(answer), input.value, answer); };
      input.focus();
    };
  }
};

export function minigame(stage, { game, title, words, onDone, ...tools }) {
  const rounds = [...mix(words), ...mix(words)].slice(0, 8), results = [], startedAt = new Date().toISOString();
  let timers = [], i = 0;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  function round() {
    clear();
    const word = rounds[i], hud = el('p', 'hud'), box = el('div', 'play');
    let over = false;
    hud.setAttribute('role', 'status');
    hud.textContent = `Câu ${i + 1}/${rounds.length} · ⭐ ${results.filter(r => r.correct).length}`;
    stage.replaceChildren(hud, box);
    games[game](box, word, { ...tools, words, later: (fn, ms) => timers.push(setTimeout(fn, ms)), done(correct, answer, expected = word) {
      if (over) return;
      over = true; clear();
      results.push({ round: i + 1, try: 1, question: title, display: word, answer, expected, correct });
      hud.textContent = correct ? '🎉 Great!' : `Đáp án: ${expected}`;
      box.style.pointerEvents = 'none'; box.querySelector('.mask')?.remove();
      timers.push(setTimeout(() => { if (++i < rounds.length) round(); else onDone(results, startedAt); }, correct ? 1100 : 2200));
    } });
  }
  round();
  return clear;
}
