// Danh sách unit dùng cho trang chủ, trang giáo viên và build. Thêm unit mới ở đây.
import { games as lesson9 } from './lesson9/config.js';

import { lessons as topics, titles } from './topic/data.js';

const unit = (number, title, icon, blurb, games) => ({
  id: `lesson${number}`, number, title, icon, blurb, page: `lesson${number}.html`,
  games: [...games.map(g => [`lesson${number}_${g.id}`, g.title]), [`lesson${number}_video`, 'Quay video']]
});

export const units = [
  unit(9, 'New for School', '🎒', 'Book, bag, pen · There is / There are', lesson9),
  ...topics.map(l => unit(l.n, l.title, l.icon, l.words.map(w => w[0]).join(', '), l.games.map(id => ({ id, title: titles[id][1] }))))
];
