import { db, check, online } from './backend.js';

export const LAST_LESSON = 21;
const KEY = 'mirona-english:max-lesson';
export const normalizeClass = value => value.trim().replace(/\s+/gu, ' ').toUpperCase();
export const cachedMax = () => Number(localStorage.getItem(KEY) ?? LAST_LESSON);

// Trả về bài cao nhất được mở, hoặc 0 nếu lớp chưa được cô lưu.
export async function classMax(name) {
  let max = LAST_LESSON;
  if (online) {
    const { data, error } = await (await db()).from('class_access').select('max_lesson').eq('class_name', normalizeClass(name)).maybeSingle();
    // Chưa chạy migration thì giữ như cũ: mở tất cả.
    if (error && !['42P01', 'PGRST205'].includes(error.code)) throw new Error('Chưa kiểm tra được lớp. Hãy thử lại.');
    if (!error) max = data?.max_lesson ?? 0;
  }
  localStorage.setItem(KEY, String(max));
  return max;
}

export async function listClasses() {
  return check(await (await db()).from('class_access').select('*').order('class_name'));
}
export async function saveClass(name, max) {
  check(await (await db()).from('class_access').upsert({ class_name: normalizeClass(name), max_lesson: max }));
}
export async function removeClass(name) {
  check(await (await db()).from('class_access').delete().eq('class_name', name));
}
