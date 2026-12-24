// Làm gọn trang giáo viên, đưa video sang tab riêng. Chạy: node fix-teacher.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const jsPath = 'assets/js/teacher.js', cssPath = 'assets/css/teacher.css', MARK = '/* teacher-tabs-v1 */';
if (!existsSync(jsPath) || !existsSync(cssPath)) { console.error('❌ Hãy chạy ở thư mục gốc dự án.'); process.exit(1); }
let js = readFileSync(jsPath, 'utf8').replace(/\r\n/g, '\n');
let css = readFileSync(cssPath, 'utf8');
if (css.includes(MARK)) { console.log('✅ Đã sửa từ trước.'); process.exit(0); }
const start = js.indexOf('function renderVideos() {'), end = js.indexOf('function render() {');
if (start < 0 || end < start) { console.error('❌ teacher.js khác bản mình biết, chưa sửa gì.'); process.exit(1); }

const code = `const PAGE = 12;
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

`;
js = js.slice(0, start) + code + js.slice(end);

css += `
${MARK}
.stats{grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:20px}
.stat-card{min-height:0;padding:10px 12px;gap:10px;border-radius:14px}
.stats .stat-icon{width:36px;height:36px;font-size:.9rem;flex:none}
.stat-card strong{font-size:1.35rem}
.stat-card .stat-title{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stat-card .stat-subtitle{display:none}
.tabbar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px}
.tabbar .filters{display:flex;flex-wrap:wrap;gap:8px}
.tabs{display:flex;gap:4px;padding:4px;background:#ebe7f6;border-radius:12px}
.tabs button{border:0;background:transparent;padding:8px 18px;border-radius:9px;font-weight:700;cursor:pointer;color:inherit}
.tabs button[aria-pressed="true"]{background:#fff;color:var(--purple);box-shadow:0 2px 6px #43356e1f}
.video-panel{padding:16px}
.video-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:12px}
.video-card{display:flex;flex-direction:column;gap:2px;padding:14px;border:1px solid #e4dfee;border-radius:14px;min-width:0}
.video-card strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.video-lesson{font-weight:700;color:var(--purple);font-size:.85rem;margin-top:6px}
.video-card a{margin-top:10px;text-align:center;padding:9px;border-radius:10px;background:#efeaff;color:var(--purple);font-weight:750;text-decoration:none}
.video-card a:hover{background:#e2d9ff}
.video-more{display:block;margin:16px auto 0}
.video-empty{text-align:center;color:var(--muted);padding:24px}
@media(max-width:1000px){.stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:640px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.tabbar .filters,.tabs{width:100%}.tabs button{flex:1}}
`;
writeFileSync(jsPath, js);
writeFileSync(cssPath, css);
console.log('✅ Đã sửa. Tiếp theo: git add assets && git commit -m "teacher page tabs" && git push');
