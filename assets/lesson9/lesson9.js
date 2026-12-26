// Nội dung riêng của Unit 9. Phần chạy chung nằm ở ../unit/engine.js
import { games, words, vi, videoSentences } from './config.js';
import '../css/big-vocab.css';
import { startUnit } from '../unit/engine.js';

const found = import.meta.glob('./img/*.jpg', { eager: true, query: '?url', import: 'default' });
const images = Object.fromEntries(words.map(w => [w, found[`./img/${w}.jpg`]]));

export const paths = {
  book: '<path d="M20 15h55l8 8v62H28l-8-8z"/><path d="M28 23h55M28 23v62" fill="none"/>',
  bag: '<path d="M35 32V18h30v14" fill="none"/><rect x="15" y="30" width="70" height="55" rx="12"/><path d="M28 58h44" fill="none"/>',
  pen: '<path d="M18 72 68 22l12 12-50 50-18 6z"/><path d="m60 30 12 12" fill="none"/>',
  pencil: '<path d="M15 85l6-22 48-48 16 16-48 48z"/><path d="m21 63 16 16" fill="none"/>',
  ruler: '<path d="M10 70 70 10l20 20-60 60z"/><path d="m24 58 8 8m4-20 8 8m4-20 8 8" fill="none"/>'
};
export const fills = { book: '#7fce8a', bag: '#ffc766', pen: '#6fb7f0', pencil: '#ff9b6b', ruler: '#d9a066' };

startUnit({
  id: 'lesson9', number: 9, title: 'New for School', games, words, videoSentences, paths, fills, images,
  icons: ['✏️', '🔢', '🎨', '📝', '🔐', '👆', '⭕', '➕'],
  learn: ({ art, btn, back }) => `<section class="panel">${back}<h2>Từ mới (bấm để nghe)</h2>
    <div class="grid vocab">${words.map(w => btn(`${art(w)}<br><b>${w}</b><br>${vi[w]}`, 'say', `a ${w}`)).join('')}</div></section>
    <section class="panel"><h2>1️⃣ Số ít = chỉ có MỘT</h2>${art('book')}
    <p class="big-text"><mark>a</mark> book: một quyển sách</p><p>There <mark>is</mark> a book.</p>${btn('🔊 Nghe', 'say', 'There is a book.')}</section>
    <section class="panel"><h2>🔢 Số nhiều = từ HAI trở lên</h2><div class="items">${art('book')}${art('book')}${art('book')}</div>
    <p class="big-text">three book<mark>s</mark>: ba quyển sách</p><p>There <mark>are</mark> three books.</p>${btn('🔊 Nghe', 'say', 'There are three books.')}</section>
    <section class="panel"><h2>💡 Mẹo nhớ</h2><p class="big-text">MỘT: a + is<br>NHIỀU: thêm s + are</p>
    <table><tr><th>Một</th><th>Nhiều</th></tr><tr><td>a pen</td><td>pen<mark>s</mark></td></tr><tr><td>a ruler</td><td>ruler<mark>s</mark></td></tr><tr><td>a box</td><td>box<mark>es</mark></td></tr></table>
    <p>Từ tận cùng bằng s, ss, sh, ch, x, z thường thêm <b>es</b>.</p><p>❌ a books &nbsp; ✅ a book, two books</p></section>`
});
