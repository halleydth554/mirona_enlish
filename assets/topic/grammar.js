// Phần giải thích ngữ pháp trong mục Explore. Sửa câu chữ tại đây.
// [câu mẫu, các ý giải thích]
const who = [['Who is this? — This is my mother.', 'Who is that? — That is my grandfather.'], [
  '<b>Who</b> nghĩa là “ai”. Dùng để hỏi về một người.',
  '<b>This</b>: người ở gần mình. <b>That</b>: người ở xa mình.',
  '<b>my</b> nghĩa là “của con”: my mother = mẹ của con.']];
const isIt = (a, b) => [[`Is it ${a}? — Yes, it is.`, `Is it ${b}? — No, it isn’t.`], [
  '<b>Is it…?</b> nghĩa là “Đó có phải là… không?”.',
  'Đúng thì trả lời <b>Yes, it is.</b> Sai thì trả lời <b>No, it isn’t.</b> (isn’t = is not).',
  '<b>a</b> đứng trước một đồ vật hoặc một người: a door, a teacher.']];

export const grammar = {
  10: [['What color is the board? — The board is green.'], [
    '<b>What color</b> nghĩa là “màu gì”.',
    'Trả lời: <b>The + đồ vật + is + màu.</b>',
    '<b>the</b> dùng khi nói về đúng đồ vật mà cả hai đang nhìn.']],
  11: [['What do you see? — I see a desk.'], [
    'Hỏi “Bạn nhìn thấy gì?”. Trả lời: <b>I see + a/an + đồ vật.</b>',
    '<b>a</b> đứng trước từ bắt đầu bằng âm phụ âm: a table.',
    '<b>an</b> đứng trước từ bắt đầu bằng âm nguyên âm (a, e, i, o, u): an apple.']],
  12: [isIt('a school', 'a poster')[0], [...isIt()[1], 'Riêng <b>paper</b> (giấy) không đếm từng cái nên không thêm a: Is it paper?']],
  13: isIt('a door', 'a window'),
  14: [['What subject do you have today? — I have Maths.'], [
    '<b>subject</b> là môn học, <b>today</b> là hôm nay.',
    'Trả lời: <b>I have + tên môn.</b>',
    'Tên môn học ở đây không thêm a/an. Trong bài này các môn được viết hoa chữ cái đầu.']],
  15: [['What subject do you like? — I like Art.'], [
    'Hỏi “Bạn thích môn gì?”. Trả lời: <b>I like + tên môn.</b>',
    'Không thích thì nói: <b>I don’t like</b> + tên môn.',
    '<b>English</b> và <b>Vietnamese</b> luôn viết hoa.']],
  16: [['What can you do? — I can draw.'], [
    '<b>can</b> nghĩa là “có thể, biết làm”.',
    'Trả lời: <b>I can + hành động.</b>',
    'Sau can, động từ giữ nguyên: I can read (không nói I can reads).']],
  17: who,
  18: who,
  19: [['What does your grandmother look like? — My grandmother is old.', 'What does your brother look like? — My brother is short.'], [
    '<b>What does … look like?</b> nghĩa là “… trông như thế nào?”.',
    'Trả lời: <b>My + người + is + từ miêu tả.</b>',
    'Các cặp trái nghĩa: old – young, tall – short, fat – thin.']],
  20: [['How do you feel? — I am happy.'], [
    'Hỏi “Bạn cảm thấy thế nào?”.',
    'Trả lời: <b>I am + cảm xúc.</b> Viết tắt: <b>I’m happy.</b>',
    'Khi nói cũng có thể dùng <b>I feel happy.</b> Bài gõ của lesson này chấm theo “I am” hoặc “I’m”.']],
  21: [['How do you feel? — I feel good.'], [
    'Hỏi “Bạn cảm thấy thế nào?”.',
    'Trả lời: <b>I feel + cảm xúc.</b>',
    '<b>feel</b> nghĩa là “cảm thấy”.']]
};
