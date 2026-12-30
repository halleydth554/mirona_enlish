import { db, check } from './services/backend.js';
import { studentClassName } from './services/student-profile.js';
import { GAME_CATALOG } from './data/lesson.js';
import { games as shapes7Games } from '../shapes7/config.js';
import { games as shapes8Games } from '../shapes8/config.js';

import { units } from '../units.js';
import { DRIVE_UPLOAD_URL } from '../unit/drive.config.js';
import { listClasses, saveClass, removeClass } from './services/classes.js';

const $ = id => document.getElementById(id);
const lessons = {
  alphabet: { title: 'Alphabet', games: GAME_CATALOG.map(({ id, title }) => [id, title]) },
  numbers: {
    title: 'Numbers',
    games: [
      ['numbers_balloon', 'Balloon Pop'],
      ['numbers_memory', 'Number Memory'],
      ['numbers_collector', 'Fruit Collector'],
      ['numbers_dice', 'Magic Dice'],
      ['numbers_spelling', 'Treasure Code']
    ]
  }
};
lessons.colors = {
    title: 'Colors',
    games: [
        ['colors_pop', 'Listen & Pop'],
        ['colors_paint', 'Magic Paintbrush'],
        ['colors_detect', 'Color Detective'],
        ['colors_sentence', 'Build a Sentence'],
        ['lesson3_video', 'Quay video']
    ]
};

lessons.colors2 = {
    title: 'Colors 2',
    games: [
        ['colors2_read', 'Read & Color'],
        ['colors2_match', 'Match It!'],
        ['colors2_yesno', 'Yes or No'],
        ['colors2_spell', 'Spell the Color'],
        ['lesson4_video', 'Quay video']
    ]
};

lessons.colors5 = {
    title: 'Colors 5',
    games: [
        ['colors5_circle', 'Look & Circle'],
        ['colors5_yesno', 'True or False?'],
        ['colors5_write', 'Look & Write'],
        ['colors5_build', 'Sentence Builder'],
        ['colors5_answer', 'Answer Me!'],
        ['colors5_story', 'Story Time'],
        ['colors5_animal', 'Animal Friends']
    ]
};

lessons.shapes = { title: 'Shapes 1', games: [
  ['shapes_rescue', 'Shape Rescue'],
  ['shapes_spell', 'Shape Spelling Lab'],
  ['shapes_count', 'Shape Collector'],
  ['shapes_paint', 'Magic Shape Painter'],
  ['shapes_detect', 'Shape Detective'],
  ['shapes_train', 'Sentence Train'],
  ['shapes_yesno', 'Yes or No?'],
  ['shapes_robot', 'Build Your Shape Robot']
] };

lessons.shapes7 = { title: 'Shapes 2', games: [...shapes7Games.map(g => ['shapes7_' + g.id, g.title]), ['lesson7_video', 'Quay video']] };
lessons.shapes8 = { title: 'Shapes Review', games: [...shapes8Games.map(g => ['shapes8_' + g.id, g.title]), ['lesson8_video', 'Quay video']] };
for (const u of units) lessons[u.id] = { title: u.title, games: u.games };
const lessonIds = Object.keys(lessons);
const games = new Map(lessonIds.flatMap(lesson => lessons[lesson].games.map(
  ([id, title]) => [id, { title, lesson }]
)));
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
const nameOrder = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });
const unassigned = 'Chưa có lớp';
let students = [];
let attemptsByStudent = new Map();
let teacherSession = false;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

// Generate summary, filter options and table headers from the same catalog.
function initLessonLayout() {
  const icons = ['Aa','123','🎨','🖍️','🌈','🔷','⭐','🔶','🎒','🖍️','🏫','🚌','🚪','🔬','🎨','🦸','🏡','👪','📏','😊','🌙'];
  const stats = $('lesson-stats');
  const addStat = (id, title, icon, color, subtitle) => {
    const card = node('article', null, 'stat-card');
    const mark = node('div', icon, 'stat-icon ' + color);
    mark.setAttribute('aria-hidden','true');
    const content = node('div', null, 'stat-content');
    const count = node('strong', '0'); count.id = id + '-count';
    content.append(node('span', title, 'stat-title'), count, node('span', subtitle, 'stat-subtitle'));
    card.append(mark, content); stats.append(card);
  };
  addStat('student','Học sinh','👥','purple','Tổng số trong lớp');
  const headers = $('lesson-columns');
  const studentHeader = node('th','Học sinh','name-column'); studentHeader.scope='col'; headers.append(studentHeader);
  lessonIds.forEach((id,i) => {
    const title = lessons[id].title;
    addStat(id,`L${i+1} · ${title}`,icons[i] || '✦',i%2?'mint':'lilac','Đã hoàn thành');
    $('lesson-filter').append(new Option(`L${i+1} · ${title}`,id));
    const th = node('th',`L${i+1} · ${title}`,'lesson-column'); th.id=id+'-column'; th.scope='col'; headers.append(th);
  });
  const recent = node('th','Kết quả gần nhất','recent-column'); recent.scope='col'; headers.append(recent);
}
initLessonLayout();

async function allRows(query) {
  const size = 500;
  const rows = [];
  for (let offset = 0; ; offset += size) {
    const page = check(await query().range(offset, offset + size - 1));
    rows.push(...page);
    if (page.length < size) return rows;
  }
}

async function load() {
  const client = await db();
  const { session } = check(await client.auth.getSession());
  if (!session) {
    clearDashboard();
    return;
  }

  const teacher = check(await client.from('teachers').select('id').eq('id', session.user.id).maybeSingle());
  if (!teacher) {
    clearDashboard();
    throw new Error('Tài khoản này chưa có quyền giáo viên.');
  }

  const [studentRows, attemptRows] = await Promise.all([
    allRows(() => client.from('students').select('id, display_name, class_name').order('id')),
    allRows(() => client.from('game_attempts')
      .select('id, student_id, challenge, started_at, completed_at, score, results, stars')
      .order('started_at', { ascending: false }).order('id'))
  ]);
  students = studentRows.map(student => ({ ...student, className: studentClassName(student) }))
    .sort((a, b) => {
      if (Boolean(a.className) !== Boolean(b.className)) return a.className ? -1 : 1;
      return nameOrder.compare(a.className, b.className) || nameOrder.compare(a.display_name, b.display_name);
    });
  attemptsByStudent = new Map(students.map(student => [student.id, []]));
  for (const attempt of attemptRows) {
    if (games.has(attempt.challenge)) attemptsByStudent.get(attempt.student_id)?.push(attempt);
  }
  teacherSession = true;
  await renderClasses();
  renderClassFilter();
  render();
}

async function renderClasses() {
  try {
    $('class-list').replaceChildren(...(await listClasses()).map(row => {
      const item = node('li');
      const edit = node('button', `${row.class_name} · Lesson ${row.max_lesson}`);
      edit.type = 'button'; edit.title = 'Sửa lớp này';
      edit.onclick = () => { $('class-name').value = row.class_name; $('class-max').value = row.max_lesson; };
      const remove = node('button', '×');
      remove.type = 'button'; remove.setAttribute('aria-label', 'Xóa lớp ' + row.class_name);
      remove.onclick = () => {
        if (confirm(`Xóa lớp ${row.class_name}? Học sinh lớp này sẽ không vào được bài.`)) changeClass(() => removeClass(row.class_name), 'Đã xóa lớp.');
      };
      item.append(edit, remove);
      return item;
    }));
  } catch (error) {
    console.warn(error);
    $('class-status').textContent = 'Chưa tải được danh sách lớp. Hãy chạy supabase/class_access_migration.sql rồi bấm Làm mới.';
  }
}

async function changeClass(action, done) {
  try { await action(); $('class-status').textContent = done; await renderClasses(); }
  catch (error) { $('class-status').textContent = 'Chưa lưu được: ' + friendlyError(error); }
}

$('class-form').onsubmit = event => {
  event.preventDefault();
  if (!$('class-name').value.trim()) return;
  changeClass(() => saveClass($('class-name').value, Number($('class-max').value)), 'Đã lưu lớp.');
};

function clearDashboard() {
  teacherSession = false;
  students = [];
  renderClassFilter();
  attemptsByStudent = new Map();
  if ($('student-detail').open) $('student-detail').close();
  $('students').replaceChildren();
  $('detail-content').replaceChildren();
  $('detail-title').textContent = '';
  $('detail-context').textContent = '';
}

const lessonAttempts = (attempts, lesson) => attempts.filter(attempt => games.get(attempt.challenge).lesson === lesson);
const activeLessons = () => {
  const value = $('lesson-filter')?.value;
  return lessonIds.includes(value) ? [value] : lessonIds;
};
const answers = attempt => Array.isArray(attempt.results) ? attempt.results : [];
const completedCount = attempts => new Set(attempts.filter(attempt => attempt.completed_at).map(attempt => attempt.challenge)).size;

function accuracy(attempt) {
  const firstByRound = new Map();
  for (const answer of answers(attempt)) {
    if (answer.round != null && !firstByRound.has(answer.round)) firstByRound.set(answer.round, answer);
  }
  const first = [...firstByRound.values()];
  return first.length ? `${Math.round(100 * first.filter(answer => answer.correct === true).length / first.length)}%` : '—';
}

function normalizeName(name) {
  return name.trim().toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
}

function renderClassFilter() {
  const filter = $('class-filter');
  const previous = filter.value;
  const classes = new Set(students.map(student => student.className));
  filter.replaceChildren(new Option('Tất cả lớp', ''),
    ...[...classes].map(name => new Option(name || unassigned, `class:${name}`)));
  if ([...filter.options].some(option => option.value === previous)) filter.value = previous;
}

function studentsInSelectedClass() {
  const selected = $('class-filter').value;
  return selected ? students.filter(student => `class:${student.className}` === selected) : students;
}

function matchingStudents(classStudents) {
  const search = normalizeName($('student-search').value);
  return search ? classStudents.filter(student => normalizeName(student.display_name).includes(search)) : classStudents;
}

function progressCell(lesson, attempts) {
  const { title, games: lessonGames } = lessons[lesson];
  const count = completedCount(attempts);
  const complete = count === lessonGames.length;
  const state = complete ? 'Hoàn thành' : attempts.length ? 'Chưa hoàn thành' : 'Chưa có kết quả';
  const cell = node('td', null, 'progress-cell');
  cell.dataset.label = title;

  const label = node('div', null, 'progress-label');
  label.append(node('strong', `${count}/${lessonGames.length} trò`), node('small', state, complete ? 'complete' : ''));
  const bar = node('progress', null, `progress-track ${lesson}`);
  bar.max = lessonGames.length;
  bar.value = count;
  bar.setAttribute('aria-label', `Tiến độ ${title}`);
  cell.append(label, bar);
  return cell;
}

const PAGE = 12;
let videoLimit = PAGE;
let videoFilter = '';
let tab = 'students';

function setTab(name) {
  tab = name;
  const roster = $('student-table').closest('.roster');
  roster.hidden = tab !== 'students';
  $('videos').hidden = tab !== 'videos';
  for (const button of document.querySelectorAll('.tabs button')) button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
}

// Tạo thanh tab một lần; bộ lọc dùng chung cho cả hai tab.
function videoBox() {
  if ($('videos')) return $('videos');
  const roster = $('student-table').closest('.roster');
  const bar = node('div', null, 'tabbar');
  const tabs = node('div', null, 'tabs');
  for (const [name, label] of [['students', 'Học sinh'], ['videos', 'Video']]) {
    const button = node('button', label);
    button.type = 'button'; button.dataset.tab = name; button.onclick = () => setTab(name);
    tabs.append(button);
  }
  bar.append(tabs, document.querySelector('.filters'));
  const box = node('section', null, 'roster video-panel'); box.id = 'videos';
  $('dashboard').insertBefore(bar, roster);
  $('dashboard').insertBefore(box, roster);
  return box;
}

// Xóa file trên Drive trước, thành công mới xóa bản ghi để còn bấm lại được.
async function deleteVideo(student, attempt, url, button) {
  if (!confirm(`Xóa video của ${student.display_name}? File trên Drive và kết quả bài quay sẽ bị xóa.`)) return;
  button.disabled = true;
  button.textContent = 'Đang xóa…';
  try {
    const client = await db();
    const { session } = check(await client.auth.getSession());
    if (!session) throw new Error('Phiên đăng nhập đã hết, hãy đăng nhập lại.');
    // text/plain để tránh CORS preflight mà Apps Script không trả lời được.
    const response = await fetch(DRIVE_UPLOAD_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete', url, token: session.access_token })
    });
    const result = await response.json().catch(() => ({ ok: false, error: 'Apps Script không trả về dữ liệu' }));
    if (!result.ok) {
      if (result.error !== 'file not found') throw new Error(result.error);
      if (!confirm('Không tìm thấy file trên Drive. Vẫn xóa video này khỏi trang giáo viên?')) return renderVideos();
    }
    const deleted = check(await client.from('game_attempts').delete().eq('id', attempt.id).select('id'));
    if (!deleted.length) throw new Error('Chưa có quyền xóa. Hãy chạy supabase/video_delete_migration.sql.');
    attemptsByStudent.set(student.id, attemptsByStudent.get(student.id).filter(item => item.id !== attempt.id));
    render();
  } catch (error) {
    alert('Chưa xóa được video: ' + friendlyError(error));
    renderVideos();
  }
}

function renderVideos() {
  const box = videoBox();
  const selected = activeLessons();
  const signature = [$('student-search').value, $('class-filter').value, $('lesson-filter').value].join('|');
  if (signature !== videoFilter) { videoFilter = signature; videoLimit = PAGE; }
  const rows = matchingStudents(studentsInSelectedClass()).flatMap(student => (attemptsByStudent.get(student.id) ?? [])
    .filter(attempt => selected.includes(games.get(attempt.challenge).lesson))
    .map(attempt => ({ student, attempt, url: String(answers(attempt)[0]?.link ?? '') }))
    .filter(row => row.url.startsWith('https://drive.google.com/')))
    .sort((a, b) => String(b.attempt.completed_at).localeCompare(String(a.attempt.completed_at)));

  const grid = node('div', null, 'video-grid');
  for (const { student, attempt, url } of rows.slice(0, videoLimit)) {
    const card = node('article', null, 'video-card');
    const link = node('a', '▶ Xem video');
    link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', 'Xem video của ' + student.display_name);
    card.append(node('strong', student.display_name),
      node('span', student.className || unassigned, 'muted'),
      node('span', lessons[games.get(attempt.challenge).lesson].title, 'video-lesson'),
      node('span', dateFormat.format(new Date(attempt.completed_at)), 'muted'), link);
    const remove = node('button', '🗑 Xóa video', 'video-delete');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Xóa video của ' + student.display_name);
    remove.onclick = () => deleteVideo(student, attempt, url, remove);
    card.append(remove);
    grid.append(card);
  }
  box.replaceChildren(grid);
  if (!rows.length) box.replaceChildren(node('p', 'Chưa có video nào phù hợp với bộ lọc.', 'video-empty'));
  if (rows.length > videoLimit) {
    const more = node('button', 'Xem thêm (' + (rows.length - videoLimit) + ')', 'button button-secondary video-more');
    more.type = 'button';
    more.onclick = () => { videoLimit += PAGE; renderVideos(); };
    box.append(more);
  }
  document.querySelector('.tabs [data-tab="videos"]').textContent = 'Video (' + rows.length + ')';
  setTab(tab);
}

function render() {
  renderVideos();
  const selected = activeLessons();
  const classStudents = studentsInSelectedClass();
  const visible = matchingStudents(classStudents);
  const complete = Object.fromEntries(
    lessonIds.map(id => [id, 0])
);
  const list = document.createDocumentFragment();
  const visibleIds = new Set(visible.map(student => student.id));
  let hasResults = false;

  classStudents.forEach((student, index) => {
    const attempts = attemptsByStudent.get(student.id) ?? [];
    const byLesson = Object.fromEntries(lessonIds.map(lesson => [lesson, lessonAttempts(attempts, lesson)]));
    for (const lesson of lessonIds) {
      if (completedCount(byLesson[lesson]) === lessons[lesson].games.length) complete[lesson]++;
    }
    if (!visibleIds.has(student.id)) return;

    const initials = student.display_name.trim().split(/\s+/u).slice(-2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase('vi');
    const button = node('button', null, 'student-button');
    button.type = 'button';
    button.dataset.student = student.id;
    button.setAttribute('aria-haspopup', 'dialog');
    const avatar = node('span', initials, `avatar ${['lilac', 'mint', 'purple'][index % 3]}`);
    avatar.setAttribute('aria-hidden', 'true');
    const arrow = node('span', '›', 'student-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    const identity = node('span', null, 'student-identity');
    identity.append(node('span', student.display_name, 'student-name'), node('span', student.className || unassigned, 'student-class'));
    button.append(avatar, identity, arrow);
    const name = node('td', null, 'student-cell');
    name.append(button);

    let last = '';
    for (const lesson of selected) {
      for (const attempt of byLesson[lesson]) {
        const recorded = attempt.completed_at || attempt.started_at;
        if (recorded > last) last = recorded;
      }
    }
    const recent = node('td', last ? dateFormat.format(new Date(last)) : '—', 'last-result');
    recent.dataset.label = 'Kết quả gần nhất';
    if (last) hasResults = true;
    const row = node('tr');
    row.append(name, ...selected.map(lesson => progressCell(lesson, byLesson[lesson])), recent);
    list.append(row);
  });

  $('student-count').textContent = classStudents.length;
  for (const lesson of lessonIds) {
    const countElement = $(`${lesson}-count`);
    const columnElement = $(`${lesson}-column`);
    if (countElement) {
      countElement.textContent = complete[lesson] ?? 0;
    } else {
      console.warn(`Teacher Dashboard: missing #${lesson}-count`);
    }
    if (columnElement) {
      columnElement.hidden = !selected.includes(lesson);
    } else {
      console.warn(`Teacher Dashboard: missing #${lesson}-column`);
    }
  }
  $('students').replaceChildren(list);
  if (selected.length === 1) $('table-scroll').scrollLeft = 0;
  $('roster-count').textContent = `${visible.length} / ${classStudents.length} học sinh`;
  $('student-table').hidden = !visible.length;
  $('table-scroll').hidden = !visible.length;
  $('table-hint').hidden = !visible.length || selected.length < 2;
  $('student-table').style.setProperty('--table-min', `${260 + selected.length * 150 + 155}px`);
  $('empty').hidden = Boolean(visible.length);
  $('empty').textContent = classStudents.length ? 'Không tìm thấy học sinh theo tên đã nhập.' : 'Chưa có học sinh trong danh sách.';
  $('export').disabled = !hasResults;
}

function detailSection(title) {
  const section = node('section', null, 'detail-section');
  section.append(node('h3', title));
  return section;
}

function practiceSection(attempts) {
  const mistakes = new Map();
  for (const attempt of attempts) {
    for (const answer of answers(attempt)) {
      if (answer.correct !== false) continue;
      const topic = answer.number != null ? `Số ${answer.number}` : String(answer.expected ?? '').trim();
      if (topic) mistakes.set(topic, (mistakes.get(topic) || 0) + 1);
    }
  }
  const section = detailSection('Cần luyện thêm');
  if (!mistakes.size) {
    section.append(node('p', 'Chưa ghi nhận câu trả lời sai.', 'muted'));
    return section;
  }
  const list = node('ul', null, 'practice-list');
  for (const [topic, count] of [...mistakes].sort((a, b) => b[1] - a[1]).slice(0, 5)) {
    list.append(node('li', `${topic} · ${count} lần sai`));
  }
  section.append(list);
  return section;
}

function gameSection(lesson, attempts) {
  const section = detailSection(lessons[lesson].title);
  for (const [id, title] of lessons[lesson].games) {
    const gameAttempts = attempts.filter(attempt => attempt.challenge === id);
    const finished = gameAttempts.filter(attempt => attempt.completed_at);
    const stars = finished.reduce((best, attempt) => Math.max(best, attempt.stars || 0), 0);
    const status = finished.length ? `Sao cao nhất ${stars}/3` : 'Chưa hoàn thành';
    const summary = gameAttempts.length
      ? `${status} · Đúng lần đầu ở lượt gần nhất ${accuracy(gameAttempts[0])}`
      : 'Chưa có kết quả';
    const row = node('div', null, 'game-row');
    row.append(node('strong', title), node('span', summary, 'muted'));
    section.append(row);
  }
  return section;
}

function historySection(attempts) {
  const section = detailSection('Lịch sử chơi');
  if (!attempts.length) section.append(node('p', 'Chưa có lượt chơi được ghi nhận.', 'muted'));
  for (const attempt of attempts) {
    const item = node('details', null, 'history-item');
    const summary = node('summary');
    const date = dateFormat.format(new Date(attempt.completed_at || attempt.started_at));
    const state = attempt.completed_at ? 'Hoàn thành' : 'Chưa hoàn thành';
    summary.append(node('strong', games.get(attempt.challenge).title),
      node('span', `${date} · ${state} · Đúng lần đầu ${accuracy(attempt)}`, 'muted'));
    item.append(summary);
    item.addEventListener('toggle', () => {
      if (!item.open || item.childElementCount > 1) return;
      const list = node('ul');
      for (const result of answers(attempt)) {
        const visual = Array.isArray(result.display) ? result.display.join(' ') : result.display;
        const prompt = [result.question, visual].filter(Boolean).join(' ');
        list.append(node('li', `Câu ${result.round}. ${prompt} — Trả lời: ${result.answer ?? '—'} · Đáp án: ${result.expected ?? '—'} · ${result.correct ? 'Đúng' : 'Sai'} (lần ${result.try})`));
      }
      item.append(list.childElementCount ? list : node('p', 'Chưa có chi tiết câu trả lời.', 'muted'));
    });
    section.append(item);
  }
  return section;
}

function showDetail(id) {
  const student = students.find(item => item.id === id);
  if (!student) return;
  const selected = activeLessons();
  const attempts = (attemptsByStudent.get(id) ?? []).filter(attempt => selected.includes(games.get(attempt.challenge).lesson));
  $('detail-title').textContent = student.display_name;
  $('detail-context').textContent = `${student.className || unassigned} · ${selected.map(lesson => lessons[lesson].title).join(' và ')} · ${attempts.length} lượt chơi`;
  $('detail-content').replaceChildren(practiceSection(attempts),
    ...selected.map(lesson => gameSection(lesson, lessonAttempts(attempts, lesson))), historySection(attempts));
  const detail = $('student-detail');
  detail.scrollTop = 0;
  detail.showModal();
}

function friendlyError(error) {
  const message = error?.message || String(error);
  if (/invalid login credentials/i.test(message)) return 'Email hoặc mật khẩu chưa đúng.';
  if (/email not confirmed/i.test(message)) return 'Email giáo viên chưa được xác nhận.';
  if (/supabase chưa được cấu hình/i.test(message)) return 'Thiếu cấu hình Supabase. Nếu chạy trên máy, hãy mở trang qua npm run dev và kiểm tra các biến Supabase trong .env.';
  if (/failed to fetch|network/i.test(message)) return 'Không kết nối được dịch vụ đăng nhập hoặc tải kết quả. Hãy kiểm tra mạng rồi thử lại.';
  return message;
}

async function runAction(message, action) {
  const status = $('status');
  const controls = ['sign-in', 'refresh', 'logout'].map($);
  controls.forEach(button => { button.disabled = true; });
  status.classList.remove('error');
  status.textContent = message;
  const dashboard = $('dashboard');
  dashboard.setAttribute('aria-busy', 'true');
  try {
    await action();
    status.textContent = '';
  } catch (error) {
    status.textContent = friendlyError(error);
    status.classList.add('error');
  } finally {
    dashboard.removeAttribute('aria-busy');
    dashboard.hidden = !teacherSession;
    $('login-panel').hidden = teacherSession;
    $('logout').hidden = !teacherSession;
    controls.forEach(button => { button.disabled = false; });
  }
}

$('login').onsubmit = event => {
  event.preventDefault();
  const form = new FormData(event.target);
  runAction('Đang đăng nhập…', async () => {
    check(await (await db()).auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password'))
    }));
    await load();
    if (teacherSession) event.target.reset();
  });
};
$('student-search').oninput = render;
$('class-filter').onchange = render;
$('lesson-filter').onchange = render;
$('students').onclick = event => {
  const button = event.target.closest('button[data-student]');
  if (button) showDetail(button.dataset.student);
};
$('refresh').onclick = () => runAction('Đang làm mới kết quả…', load);
$('logout').onclick = () => runAction('Đang đăng xuất…', async () => {
  check(await (await db()).auth.signOut());
  clearDashboard();
  $('student-search').value = '';
  $('lesson-filter').value = 'all';
});

$('export').onclick = () => {
  const selected = activeLessons();
  const cell = value => `"${String(value ?? '').replace(/^[\s\uFEFF]*[=+\-@\t\r\n]/u, "'$&").replaceAll('"', '""')}"`;
  const rows = [['student', 'class', 'lesson', 'challenge', 'started', 'completed', 'accuracy', 'score']];
  for (const student of matchingStudents(studentsInSelectedClass())) {
    for (const attempt of (attemptsByStudent.get(student.id) ?? [])) {
      const game = games.get(attempt.challenge);
      if (!selected.includes(game.lesson)) continue;
      rows.push([student.display_name, student.className, lessons[game.lesson].title, game.title,
        attempt.started_at, attempt.completed_at, accuracy(attempt), attempt.score]);
    }
  }
  const csv = rows.map(row => row.map(cell).join(',')).join('\r\n');
  const link = node('a');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  link.href = url;
  link.download = 'mirona-results.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

runAction('Đang kiểm tra phiên đăng nhập…', load);
