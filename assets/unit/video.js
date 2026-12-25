// Bài quay video dùng chung cho các lesson.
import { DRIVE_UPLOAD_URL } from './drive.config.js';

const btn = (label, action, value = '', cls = '') => `<button type="button" data-a="${action}" data-v="${value}" class="${cls}">${label}</button>`;

export function mountVideo(parent, { student, unitNumber, sentences, intro, onHome, onDone }) {
const box = document.createElement('div');
let session, stream, recorder, timer, videoUrl;

function stopCamera() {
  clearTimeout(timer);
  window.speechSynthesis?.cancel();
  if (recorder?.state === 'recording') { recorder.onstop = null; recorder.stop(); }
  stream?.getTracks().forEach(t => t.stop());
  stream = recorder = null;
}

const sampleLines = () => ['Hello! My name is ' + (student?.display_name || '…').replace(/[<>]/g, '') + '.', ...sentences];
function playSample(lines, rate, first = 0) {
  if (!window.speechSynthesis) { message('Máy này chưa hỗ trợ đọc mẫu.'); return; }
  speechSynthesis.cancel();
  const buttons = box.querySelectorAll('[data-a="line"]');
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
  box.innerHTML = `<section class="panel">${btn('← Back', 'home')}<h2>🎥 Con hãy quay video nhé!</h2>
    <p>${intro}</p><p>${btn('🔊 Nghe cả đoạn mẫu', 'sample', '0.85', 'primary')} ${btn('🐢 Nghe chậm', 'sample', '0.6')}</p>
    <p>Bấm vào từng câu để nghe và đọc theo:</p>
    <div>${sampleLines().map((line, i) => `<p>${btn('🔈 ' + line, 'line', i, 'big-text')}</p>`).join('')}</div>
    <video id="cam" playsinline muted></video><div id="controls">${btn('Mở camera', 'camera', '', 'primary')}</div>
    <p id="feedback" class="status" role="status">Ba mẹ xem lại video trước khi nộp. Video được lưu vào Google Drive của cô giáo.</p></section>`;
}

const controls = html => { box.querySelector('#controls').innerHTML = html; };
const message = text => { box.querySelector('#feedback').textContent = text; };

async function camera() {
  const view = box.querySelector('#cam');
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
    const view = box.querySelector('#cam');
    view.srcObject = null; view.src = videoUrl; view.muted = false; view.controls = true;
    controls(`<a class="save" data-a="saved" href="${videoUrl}" download="${file.name}">⬇ Lưu video</a>
      ${navigator.canShare?.({ files: [file] }) ? btn('📤 Gửi cho cô', 'share') : ''} ${btn('Quay lại', 'video')}
      <p>${canUpload() ? btn('☁️ Nộp video cho cô', 'upload', '', 'primary') : btn('Con đã gửi video ✓', 'done', '', 'primary')}</p>`);
    const done = box.querySelector('[data-a="done"]');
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
  const buttons = [...box.querySelectorAll('button')];
  buttons.forEach(b => { b.disabled = true; });
  message('Đang nộp video… Con đừng tắt trang nhé.');
  try {
    current.uploadId ||= crypto.randomUUID();
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    const response = await fetch(DRIVE_UPLOAD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ unit: unitNumber, studentId: student.id, uploadId: current.uploadId, type: current.file.type, data: await toBase64(current.file) })
    });
    const result = await response.json().catch(() => { throw new Error('link Drive trả về trang web thay vì dữ liệu (kiểm tra quyền Anyone)'); });
    if (!result.ok) throw new Error(result.error);
    if (session !== current) return;
    onDone([{ round: 1, try: 1, question: 'Quay video', answer: 'Đã nộp video', expected: 'Nộp video', correct: true, link: result.url }], current.startedAt);
  } catch (error) {
    console.warn('Video upload failed', error);
    buttons.forEach(b => { b.disabled = false; });
    const uploadReason = error.message === 'Failed to fetch' ? 'không gọi được link Drive (mất mạng, sai link hoặc chưa đặt quyền Anyone)' : error.message;
    message(`Chưa nộp được video: ${uploadReason}. Con có thể bấm Lưu video để gửi cho cô.`);
  }
}

const allowDone = () => { const b = box.querySelector('[data-a="done"]'); if (b) b.disabled = false; };

box.addEventListener('click', async event => {
  const target = event.target.closest('[data-a]');
  if (!target || target.disabled) return;
  event.stopPropagation(); // lesson bên ngoài không xử lý các nút của màn video
  const { a, v } = target.dataset;
  if (a === 'home') { stopCamera(); onHome(); }
  if (a === 'video') video();
  if (a === 'sample') { if (recorder?.state !== 'recording') playSample(sampleLines(), Number(v)); }
  if (a === 'line') { if (recorder?.state !== 'recording') playSample([sampleLines()[v]], 0.75, Number(v)); }
  if (a === 'camera') camera();
  if (a === 'record') record();
  if (a === 'stop') recorder?.stop();
  if (a === 'saved') allowDone();
  if (a === 'share') { try { await navigator.share({ files: [session.file] }); allowDone(); } catch { /* cancelled */ } }
  if (a === 'upload') upload();
  if (a === 'done') onDone([{ round: 1, try: 1, question: 'Quay video', answer: 'Học sinh báo đã gửi', expected: 'Gửi video cho giáo viên', correct: true }], session.startedAt);
});
parent.replaceChildren(box);
video();
return stopCamera;
}
