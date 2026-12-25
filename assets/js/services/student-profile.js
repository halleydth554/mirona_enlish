import { getSavedStudent, login, online } from "./backend.js";

import { cachedMax } from "./classes.js";

const LOCAL_NAME_KEY = "mirona-english:student-name";
const LOCAL_PROFILE_KEY = "mirona-english:student-profile";

export function studentClassName(profile) {
  const name = profile?.class_name?.trim().replace(/\s+/gu, " ") || "";
  return name === "Alphabet" ? "" : name.toUpperCase();
}

export function formatStudentProfile(profile) {
  if (!profile) return "";
  const className = studentClassName(profile);
  return className ? `${profile.display_name} - ${className}` : profile.display_name;
}

export function getStudentProfile() {
  if (online) {
    const student = getSavedStudent();
    return student?.id && student.display_name ? student : null;
  }

  try {
    const profile = JSON.parse(localStorage.getItem(LOCAL_PROFILE_KEY));
    if (profile?.display_name && profile.class_name) return profile;
  } catch {
    // Fall back to the profile stored before class names were introduced.
  }
  const name = localStorage.getItem(LOCAL_NAME_KEY);
  return name ? { display_name: name } : getSavedStudent();
}

export async function saveStudentProfile(value) {
  const match = /^(.+) [-–—] (.+)$/u.exec(value.trim().replace(/\s+/gu, " "));
  if (!match) throw new Error("Hãy nhập theo mẫu Tên - Lớp, ví dụ Huong - G1 01.");
  const [, name, classValue] = match;
  const className = classValue.toUpperCase();
  if (Array.from(name).length > 40 || Array.from(className).length > 40) {
    throw new Error("Tên và lớp được dùng tối đa 40 ký tự mỗi mục.");
  }

  const current = getStudentProfile();
  // Online thì luôn đăng ký lại, phòng khi server không còn hồ sơ lưu trên máy.
  if (!online && current?.display_name === name && studentClassName(current) === className) return current;
  if (online) return login(name, className);

  const profile = { display_name: name, class_name: className };
  localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

export function enterLesson() {
  const profile = getStudentProfile();
  const page = window.location.pathname.split("/").pop().replace(".html", "");
  const lesson = ["alphabet", "numbers", "colors", "colors2", "colors5", "shapes", "shapes7", "lesson8"].indexOf(page) + 1
    || Number(/^lesson(\d+)$/.exec(page)?.[1] || 0);
  if (!profile || lesson > cachedMax()) window.location.replace("./index.html");

  window.addEventListener("pageshow", (event) => {
    if (event.persisted && formatStudentProfile(getStudentProfile()) !== formatStudentProfile(profile)) {
      window.location.reload();
    }
  });

  return profile;
}
