import { getSavedStudent, login, online } from "./backend.js";

const LOCAL_NAME_KEY = "mirona-english:student-name";

export function getStudentProfile() {
  if (online) {
    const student = getSavedStudent();
    return student?.id && student.display_name ? student : null;
  }

  const name = localStorage.getItem(LOCAL_NAME_KEY) || getSavedStudent()?.display_name;
  return name ? { display_name: name } : null;
}

export async function saveStudentProfile(name) {
  const cleanName = name.trim().replace(/\s+/g, " ").slice(0, 40);
  if (!cleanName) throw new Error("Please enter your name.");

  const current = getStudentProfile();
  if (current?.display_name === cleanName) return current;
  if (online) return login(cleanName);

  localStorage.setItem(LOCAL_NAME_KEY, cleanName);
  return { display_name: cleanName };
}

export function enterLesson() {
  const profile = getStudentProfile();
  if (!profile) window.location.replace("./index.html");

  window.addEventListener("pageshow", (event) => {
    if (event.persisted && getStudentProfile()?.display_name !== profile?.display_name) {
      window.location.reload();
    }
  });

  return profile;
}
