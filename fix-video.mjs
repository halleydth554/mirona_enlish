// Sửa lỗi nộp video và thêm phần nghe mẫu. Chạy: node fix-video.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const path = 'assets/unit/engine.js';
if (!existsSync(path)) { console.error('❌ Hãy chạy ở thư mục gốc dự án.'); process.exit(1); }
let js = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
if (js.includes('playSample')) { console.log('✅ Đã sửa từ trước.'); process.exit(0); }

const sub = (before, after) => {
  if (!js.includes(before)) { console.error('❌ engine.js khác bản mình biết, chưa sửa gì. Thiếu: ' + before); process.exit(1); }
  js = js.replace(before, () => after);
};

// 1) Lỗi giải mã: cắt sau "base64," thay vì sau dấu phẩy đầu tiên.
sub("String(reader.result).split(',')[1]", "String(reader.result).slice(String(reader.result).indexOf(';base64,') + 8)");

// 2) Phần nghe mẫu.
sub('<p class="big-text">Hello! My name is …<br>${videoSentences.join(\'<br>\')}</p>',
  `<p>\${btn('🔊 Nghe cả đoạn mẫu', 'sample', '0.85', 'primary')} \${btn('🐢 Nghe chậm', 'sample', '0.6')}</p>
    <p>Bấm vào từng câu để nghe và đọc theo:</p>
    <div>\${sampleLines().map((line, i) => \`<p>\${btn('🔈 ' + line, 'line', i, 'big-text')}</p>\`).join('')}</div>`);

sub('function video() {', `const sampleLines = () => ['Hello! My name is ' + (student?.display_name || '…').replace(/[<>]/g, '') + '.', ...videoSentences];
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

function video() {`);

sub("if (a === 'video') video();", `if (a === 'video') video();
  if (a === 'sample') { if (recorder?.state !== 'recording') playSample(sampleLines(), Number(v)); }
  if (a === 'line') { if (recorder?.state !== 'recording') playSample([sampleLines()[v]], 0.75, Number(v)); }`);

// Tắt giọng mẫu khi bắt đầu quay để không lọt vào video.
sub('const chunks = [];', 'window.speechSynthesis?.cancel();\n  const chunks = [];');

writeFileSync(path, js);
console.log('✅ Đã sửa. Tiếp theo: git add assets && git commit -m "fix video upload, add sample audio" && git push');
