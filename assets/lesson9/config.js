export const words = ['book', 'bag', 'pen', 'pencil', 'ruler'];
export const vi = { book: 'quyển sách', bag: 'cái cặp', pen: 'bút mực', pencil: 'bút chì', ruler: 'thước kẻ' };
const numbered = ['pen', 'book', 'ruler', 'pencil', 'bag'];
const colors = { pen: 'green', book: 'purple', pencil: 'orange', ruler: 'blue', bag: 'yellow' };
export const plural = word => word + (/(s|sh|ch|x|z)$/.test(word) ? 'es' : 's');
export const code = word => [...word].map(letter => letter.charCodeAt(0) - 96).join('-');
const mix = list => [...list].sort(() => Math.random() - 0.5);
const q = (prompt, expected, extra = {}) => ({ prompt, expected, ...extra });

export const games = [
  { id: 'write', title: 'Look and write', make: () => mix(words).map(w => q('What is it?', w, { pics: [w] })) },
  { id: 'number', title: 'Write the number', make: () => mix(words).map(w => q(`a ${w} is number…`, String(numbered.indexOf(w) + 1), { pics: numbered, numbers: true, options: ['1', '2', '3', '4', '5'] })) },
  { id: 'color', title: 'Read and color', make: () => mix(words).map(w => q(`The ${w} is ${colors[w]}.`, colors[w], { pics: [w], gray: true, options: mix(Object.values(colors)) })) },
  { id: 'word', title: 'Read and write the word', make: () => [
    ['My ___ is green.', 'book'], ['This is my ___.', 'bag'], ['I have an orange ___.', 'pencil'],
    ['My ___ is brown.', 'ruler'], ['My ___ is nice.', 'pen']].map(([p, w]) => q(p, w, { pics: [w] })) },
  { id: 'code', title: 'Secret code (A=1, B=2…)', make: () => ['bag', 'book', 'pencil', 'bird', 'fish', 'apple', 'cat', 'ruler', 'dog', 'seal'].map(w => q(`${code(w)} = ?`, w, { key: true })) },
  { id: 'there', title: 'There is / There are', make: () => mix(words.slice(0, 4).concat('ruler')).flatMap((w, i) => {
    const one = q(`___ a ${w}.`, 'There is', { pics: [w], options: ['There is', 'There are'] });
    const many = q(`___ ${plural(w)}.`, 'There are', { pics: [w, w], options: ['There is', 'There are'] });
    return i % 2 ? [many, one] : [one, many];
  }) },
  { id: 'circle', title: 'Read and circle', make: () => [['bag', 1], ['pen', 2], ['ruler', 1], ['pencil', 1], ['book', 2]].map(([w, n]) =>
    q(n === 1 ? `There is a ${w}.` : `There are two ${plural(w)}.`, String(n), { item: w, options: mix(['1', '2']) })) },
  { id: 'plural', title: 'One → Many (thêm -s / -es)', make: () => mix([...words, 'box']).map(w => q(`one ${w} → two …`, plural(w), { pics: w === 'box' ? [] : [w, w] })) }
];
export const videoSentences = ['There is a book.', 'There is a pen.', 'There are two pencils.', 'There are three books.'];
