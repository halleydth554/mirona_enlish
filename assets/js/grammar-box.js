// Khung giải thích ngữ pháp trong màn Explore của lesson 1–8. Sửa câu chữ tại đây.
import '../css/big-vocab.css';

const data = {
  alphabet: [['What letter is it? — It’s letter A.'], ['<b>letter</b> nghĩa là “chữ cái”.', 'Hỏi “Đây là chữ gì?”. Trả lời: <b>It’s letter + chữ cái.</b>', '<b>It’s</b> là viết tắt của It is.']],
  numbers: [['What number is it? — It is number five.', 'How old are you? — I am six.'], ['<b>number</b> nghĩa là “số”. Trả lời: <b>It is number + số.</b>', '<b>How old are you?</b> nghĩa là “Con mấy tuổi?”.', 'Trả lời tuổi: <b>I am + số.</b> Viết tắt: I’m six.']],
  colors: [['What color is it? — It’s red.'], ['<b>What color</b> nghĩa là “màu gì”.', 'Trả lời: <b>It’s + màu.</b>', '<b>It’s</b> là viết tắt của It is.']],
  colors2: [['What color do you like? — I like pink.'], ['Hỏi “Con thích màu gì?”.', 'Trả lời: <b>I like + màu.</b>', 'Không thích thì nói: <b>I don’t like</b> + màu.']],
  colors5: [['What color is it? — It’s blue.', 'The car is red.'], ['Hỏi màu: <b>What color is it?</b> Trả lời: <b>It’s + màu.</b>', 'Nói đồ vật có màu gì: <b>The + đồ vật + is + màu.</b>']],
  shapes: [['What shape is it? — It is a circle.'], ['<b>shape</b> nghĩa là “hình”.', 'Trả lời: <b>It is a + tên hình.</b>']],
  shapes7: [['What shape is it? — It is a star.', 'What shape is it? — It is an oval.'], ['<b>a</b> đứng trước âm phụ âm: a star, a heart, a diamond.', '<b>an</b> đứng trước âm nguyên âm: an oval.']],
  shapes8: [['What do you see? — I see a star.', 'What shape is it? — It is an oval.', 'How many stars? — There are two stars.'], ['Bạn nhìn thấy gì: <b>I see a/an + tên hình.</b>', 'Đây là hình gì: <b>It is a/an + tên hình.</b>', '<b>How many</b> nghĩa là “có bao nhiêu”.', 'Một: <b>There is a star.</b> Từ hai trở lên: <b>There are two stars</b> (thêm s).']]
};

export function grammarBox(id) {
  const [patterns, tips] = data[id];
  return `<div class="grammar-box"><h2>💡 Ngữ pháp</h2>${patterns.map(p => `<p><b>${p}</b> <button type="button" data-gsay="${p.replace(' — ', ' ')}" aria-label="Nghe câu mẫu">🔊</button></p>`).join('')}<ul>${tips.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
}

document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-gsay]');
  if (!b || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(b.dataset.gsay);
  u.lang = 'en-US'; u.rate = 0.75; speechSynthesis.speak(u);
});
