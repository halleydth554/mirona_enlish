import { colors } from '../shapes/config.js';

export { colors };

export const shapeNames = [
  'rectangle', 'triangle', 'circle', 'square',
  'diamond', 'star', 'heart', 'oval'
];

export const shapeInfo = {
  rectangle: { vi: 'Hình chữ nhật', ipa: '/ˈrek.tæŋ.ɡəl/', article: 'a' },
  triangle:  { vi: 'Hình tam giác', ipa: '/ˈtraɪ.æŋ.ɡəl/', article: 'a' },
  circle:    { vi: 'Hình tròn', ipa: '/ˈsɜːr.kəl/', article: 'a' },
  square:    { vi: 'Hình vuông', ipa: '/skwer/', article: 'a' },
  diamond:   { vi: 'Hình thoi', ipa: '/ˈdaɪ.mənd/', article: 'a' },
  star:      { vi: 'Hình ngôi sao', ipa: '/stɑːr/', article: 'a' },
  heart:     { vi: 'Hình trái tim', ipa: '/hɑːrt/', article: 'a' },
  oval:      { vi: 'Hình bầu dục', ipa: '/ˈoʊ.vəl/', article: 'an' }
};

export const games = [
  { id: 'circle', title: 'Circle the Correct Word', skill: 'Vocabulary', count: 10, icon: '1', steps: 'Look at each shape and choose its name.' },
  { id: 'match', title: 'Match the Shapes', skill: 'Recognition', count: 10, icon: '2', steps: 'Look at the shape and choose the matching word.' },
  { id: 'write', title: 'Look and Write', skill: 'Sentence building', count: 8, icon: '3', steps: 'Look at the shape and complete the sentence.' },
  { id: 'article', title: 'Fill in A or AN', skill: 'Grammar', count: 10, icon: '4', steps: 'Choose a or an to complete each sentence.' },
  { id: 'read', title: 'Read and Circle', skill: 'Reading', count: 10, icon: '5', steps: 'Read the sentence and choose the shape it describes.' },
  { id: 'numbers', title: 'Look and Write the Number', skill: 'Numbers', count: 4, icon: '6', steps: 'Count the shapes and write the number in words.' }
];

const shuffle = values => [...values].sort(() => Math.random() - 0.5);
const pick = values => values[Math.floor(Math.random() * values.length)];

export function makeQuestions(id, count) {
  const names = shapeNames;
  if (id === 'circle' || id === 'match') {
    return shuffle([...names, ...names]).slice(0, count).map(shape => ({ shape, expected: shape }));
  }
  if (id === 'write') {
    return shuffle(names).slice(0, count)
      .map(shape => ({ shape, expected: shape }));
  }
  if (id === 'article') {
    const others = names.filter(name => name !== 'oval');
    return shuffle(['oval', 'oval', ...shuffle([...others, ...others]).slice(0, count - 2)]).slice(0, count).map(shape => ({ shape, expected: shapeInfo[shape].article }));
  }
  if (id === 'read') {
    return shuffle([...names, ...names]).slice(0, count).map(shape => {
      const distractors = shuffle(names.filter(name => name !== shape)).slice(0, 3);
      return { shape, sentence: `I see ${shapeInfo[shape].article} ${shape}.`, options: shuffle([shape, ...distractors]), expected: shape };
    });
  }
  if (id === 'numbers') {
    return [
      { shape: 'star', count: 8, expected: 'eight' },
      { shape: 'triangle', count: 3, expected: 'three' },
      { shape: 'circle', count: 5, expected: 'five' },
      { shape: 'square', count: 4, expected: 'four' }
    ].slice(0, count);
  }
  throw new Error(`Unknown Lesson 8 game: ${id}`);
}
