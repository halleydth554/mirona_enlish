// Nội dung Lesson 10–21. Sửa từ, câu, game, màu tại đây.
const list = s => s.split(',').map(p => p.split(':'));
const art = w => /^(Maths|Science|Social Studies|Music|Art|English|Vietnamese|P\.E|IT|family|paper)$/.test(w) ? w : (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const colors = { 'pencil case': 'blue', board: 'green', computer: 'blue', bookcase: 'brown', notebook: 'green' };
const people = { old: 'grandmother', young: 'sister', fat: 'grandfather', thin: 'father', tall: 'uncle', short: 'brother' };
export const own = { 10: 'erase', 11: 'torch', 12: 'rain', 13: 'doors', 14: 'memory', 15: 'puzzle', 16: 'simon', 17: 'vanish', 18: 'whack', 19: 'flower', 20: 'spin', 21: 'zap' };
const L = (n, title, icon, words, qa, games, theme) => ({ n, title, icon, words: list(words), qa, games: [own[n], ...games.split(' ')].filter(Boolean), theme });
// theme: [nền, chữ, màu nhấn, nền thẻ, hoạ tiết, bo góc]
const dots = c => `radial-gradient(${c} 3px,transparent 4px) 0 0/28px 28px`;
const stripes = (a, c) => `repeating-linear-gradient(${a},${c} 0 12px,transparent 12px 36px)`;
const grid = c => `linear-gradient(${c} 1px,transparent 1px) 0 0/100% 26px,linear-gradient(90deg,${c} 1px,transparent 1px) 0 0/26px 100%`;

export const lessons = [
  L(10, 'Chalkboard Class', '🖍️', 'pencil case:hộp bút,board:cái bảng,computer:máy tính,bookcase:kệ sách,notebook:quyển vở',
    w => [`What color is the ${w}?`, `The ${w} is ${colors[w]}.`], 'listen pick missing hidden article type qa', ['#1f4d3a', '#173a2c', '#1f6b4c', '#fffdf2', dots('#ffffff22'), '8px']),
  L(11, 'My Classroom', '🏫', 'classroom:lớp học,desk:bàn học,table:cái bàn,cupboard:tủ,picture:bức tranh',
    w => ['What do you see?', `I see ${art(w)}.`], 'pick match type order dictation qa', ['#d9a566', '#4a2c12', '#8a4b16', '#fff6e9', stripes('90deg', '#8a4b1622'), '14px']),
  L(12, 'School Bus Trip', '🚌', 'school:trường học,poster:áp phích,paper:tờ giấy,school bus:xe buýt trường,playground:sân chơi',
    w => [`Is it ${art(w)}?`, 'Yes, it is.'], 'listen yesno article match type qa', ['#ffd23f', '#22223b', '#1d4e89', '#fffbe8', stripes('45deg', '#00000012'), '24px']),
  L(13, 'Open the Door', '🚪', 'door:cửa ra vào,window:cửa sổ,teacher:giáo viên,student:học sinh,pupil:học trò,letter:chữ cái',
    w => [`Is it ${art(w)}?`, 'Yes, it is.'], 'pick yesno odd hidden scramble type qa', ['#bfe6ff', '#123a5a', '#0b6fa4', '#ffffff', grid('#ffffffaa'), '4px']),
  L(14, 'Subject Lab', '🔬', 'Maths:Toán,Science:Khoa học,Social Studies:Xã hội,Music:Âm nhạc',
    w => ['What subject do you have today?', `I have ${w}.`], 'listen scramble pick type order qa', ['#f4fbf7', '#10312b', '#00756a', '#ffffff', grid('#00756a22'), '6px']),
  L(15, 'My Favourite Subject', '🎨', 'Art:Mỹ thuật,English:Tiếng Anh,Vietnamese:Tiếng Việt,P.E:Thể dục,IT:Tin học',
    w => ['What subject do you like?', `I like ${w}.`], 'match missing pick type dictation qa', ['#ffe3ef', '#3d1745', '#a4286a', '#ffffff', `radial-gradient(circle at 10% 20%,#ffd166 90px,transparent 92px),radial-gradient(circle at 90% 70%,#7bdff2 120px,transparent 122px)`, '40px 12px']),
  L(16, 'I Can Do It', '🦸', 'draw:vẽ,paint:tô màu,learn:học,listen:nghe,read:đọc,write:viết',
    w => ['What can you do?', `I can ${w}.`], 'listen match scramble type order qa', ['#ff6b35', '#1b1b3a', '#2b2d9e', '#fff8e7', dots('#ffffff55'), '2px']),
  L(17, 'Family Album', '🏡', 'family:gia đình,grandfather:ông,grandmother:bà,mother:mẹ,father:bố',
    w => ['Who is this?', `This is my ${w}.`], 'pick match missing type dictation qa', ['#f3e3d3', '#4b2e2a', '#9c3d2e', '#fffaf3', stripes('-45deg', '#9c3d2e14'), '3px']),
  L(18, 'Big Family', '👨‍👩‍👧‍👦', 'sister:chị/em gái,brother:anh/em trai,uncle:chú/bác,aunt:cô/dì,baby:em bé',
    w => ['Who is this?', `This is my ${w}.`], 'listen count match scramble type qa', ['#e8ddff', '#2d1e5f', '#6a3fc4', '#ffffff', dots('#ffffff'), '30px']),
  L(19, 'Tall and Short', '📏', 'old:già,young:trẻ,fat:mập,thin:gầy,tall:cao,short:thấp',
    w => [`What does your ${people[w]} look like?`, `My ${people[w]} is ${w}.`], 'pick match missing type order qa', ['#d7f2c2', '#1f3d12', '#3b6d1c', '#fdfff8', `repeating-linear-gradient(0deg,#3b6d1c55 0 2px,transparent 2px 20px) left/28px 100% no-repeat`, '10px']),
  L(20, 'My Feelings', '😊', 'happy:vui,sad:buồn,angry:giận,hungry:đói,thirsty:khát',
    w => ['How do you feel?', `I am ${w}.`], 'listen pick match type dictation qa', ['#fff1a8', '#4a2400', '#b83b00', '#ffffff', `repeating-conic-gradient(from 0deg at 50% 0,#ffd23f66 0 8deg,transparent 8deg 16deg)`, '50px 18px']),
  L(21, 'Feelings Night', '🌙', 'bad:tệ,good:tốt,wonderful:tuyệt vời,fine:ổn,scared:sợ,tired:mệt',
    w => ['How do you feel?', `I feel ${w}.`], 'pick scramble missing type order qa', ['#141a46', '#1c1f4a', '#4b3fbf', '#f4f2ff', `${dots('#ffffff66')},radial-gradient(circle at 85% 10%,#ffe9a3 45px,transparent 47px)`, '20px'])
];

export const titles = { rain: ['🎈', 'Game: Bắt bong bóng'], zap: ['☄️', 'Game gõ: Chặn sao băng'], erase: ['🧽', 'Game: Lau bảng đoán tranh'], torch: ['🔦', 'Game: Soi đèn pin'], doors: ['🚪', 'Game: Cánh cửa bí mật'], memory: ['🃏', 'Game: Lật thẻ trí nhớ'], puzzle: ['🧩', 'Game: Ghép tranh'], simon: ['🤸', 'Game: Simon says'], vanish: ['👻', 'Game: Ai biến mất?'], whack: ['🏠', 'Game: Ló ra là bắt'], flower: ['🌸', 'Game gõ: Cứu bông hoa'], spin: ['🎡', 'Game: Vòng quay cảm xúc'], listen: ['👂', 'Nghe và chọn tranh'], pick: ['⭕', 'Nhìn và khoanh từ'], match: ['🔗', 'Nối từ với tranh'], missing: ['🧩', 'Điền chữ còn thiếu'], scramble: ['🔀', 'Xếp chữ thành từ'], type: ['⌨️', 'Gõ máy: viết từ'], qa: ['💬', 'Gõ máy: trả lời câu hỏi'], dictation: ['🎧', 'Gõ máy: nghe và chép'], order: ['🚂', 'Xếp từ thành câu'], article: ['🅰️', 'Điền a / an'], hidden: ['🔍', 'Tìm từ bị giấu'], yesno: ['✅', 'Yes hay No?'], odd: ['🙅', 'Tìm từ khác loại'], count: ['🔢', 'Đếm và gõ câu'] };

const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(p => p[1]);
const some = (a, n) => mix(a).slice(0, n);
export const norm = s => s.toLowerCase().replace(/’/g, "'").replace(/i'm/g, 'i am').replace(/i've/g, 'i have').replace(/isn't/g, 'is not').replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();

// Mỗi câu: {prompt, answer, pic?, say?, options?, tiles?, join?, typing?, pics?}
export function build(lesson, id) {
  const words = lesson.words.map(w => w[0]);
  const choices = w => mix([w, ...some(words.filter(x => x !== w), 3)]);
  const each = fn => mix(words).map(fn);
  if (id === 'listen') return each(w => ({ prompt: 'Nghe rồi bấm vào tranh đúng', say: w, options: choices(w), picOptions: true, answer: w }));
  if (id === 'pick') return each(w => ({ prompt: 'Đây là từ nào?', pic: w, options: choices(w), answer: w }));
  if (id === 'match') return each(w => ({ prompt: `Nối: <b>${w}</b>`, say: w, options: mix(words), picOptions: true, shrink: true, answer: w }));
  if (id === 'missing') return each(w => ({ prompt: `Gõ cả từ: <b class="gap">${[...w].map((c, i) => i % 2 && /[a-z]/i.test(c) ? '_' : c).join('')}</b>`, pic: w, typing: true, answer: w }));
  if (id === 'type') return each(w => ({ prompt: 'Nhìn tranh và gõ từ tiếng Anh', pic: w, typing: true, answer: w }));
  if (id === 'scramble') return each(w => { const t = [...w.replace(/ /g, '')]; return { prompt: 'Bấm chữ cái theo đúng thứ tự', pic: w, tiles: mix(t), join: '', answer: t.join('') }; });
  if (id === 'order') return each(w => { const [q, a] = lesson.qa(w); return { prompt: q, pic: w, tiles: mix(a.split(' ')), join: ' ', answer: a }; });
  if (id === 'qa') return each(w => { const [q, a] = lesson.qa(w); return { prompt: q, say: q, pic: w, typing: true, answer: a, hint: a === 'Yes, it is.' ? 'Trả lời: Yes, it is.' : `Dùng từ: ${w}` }; });
  if (id === 'dictation') return each(w => { const a = lesson.qa(w)[1]; return { prompt: 'Nghe và gõ lại cả câu', say: a, typing: true, answer: a }; });
  if (id === 'article') return mix([...words.filter(w => art(w) !== w), 'apple', 'orange', 'egg']).map(w => ({ prompt: `It is ___ ${w}.`, pic: words.includes(w) ? w : null, options: ['a', 'an'], answer: art(w).split(' ')[0] }));
  if (id === 'hidden') return each(w => { const s = w.replace(/ /g, ''), junk = n => Array.from({ length: n }, () => 'xzqjkvf'[Math.random() * 7 | 0]).join(''); return { prompt: `Gõ từ bị giấu: <b class="gap">${junk(4)}${s}${junk(4)}</b>`, typing: true, answer: w }; });
  if (id === 'yesno') return mix(words).map((w, i) => { const shown = i % 2 ? w : some(words.filter(x => x !== w), 1)[0]; return { prompt: `Is it ${art(w)}?`, say: `Is it ${art(w)}?`, pic: shown, options: ['Yes, it is.', "No, it isn't."], answer: shown === w ? 'Yes, it is.' : "No, it isn't." }; });
  if (id === 'odd') return ['cat', 'apple', 'red', 'seven', 'dog'].map(x => ({ prompt: 'Từ nào khác loại với các từ còn lại?', options: mix([x, ...some(words, 3)]), answer: x }));
  // count
  return some(['sister', 'brother'].flatMap(w => ['one', 'two', 'three', 'four', 'five'].map((num, i) => ({ prompt: `How many ${w}s have you got?`, say: `How many ${w}s have you got?`, emoji: (w === 'sister' ? '👧' : '👦').repeat(i + 1), typing: true, hint: 'Viết số bằng chữ: I have got …', answer: `I've got ${num} ${w}${i ? 's' : ''}.` }))), 6);
}
