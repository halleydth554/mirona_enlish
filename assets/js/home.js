import { units } from "../units.js";
import { classMax } from "./services/classes.js";
import { getStudentProfile, saveStudentProfile, studentClassName } from "./services/student-profile.js";

const form = document.querySelector("#student-profile");
const input = document.querySelector("#student-name");
const status = document.querySelector("#profile-status");
const lessonPages = { alphabet: "./alphabet.html", numbers: "./numbers.html", colors: "./colors.html", colors2: "./colors2.html", colors5: "./colors5.html", shapes: "./shapes.html", shapes7: "./shapes7.html", shapes8: "./lesson8.html" };
for (const unit of units) {
  lessonPages[unit.id] = `./${unit.page}`;
  document.querySelector(".lesson-cards").insertAdjacentHTML("beforeend", `<section class="panel" style="background:#fff1d6">
    <div class="big">${unit.icon}</div><div class="eyebrow">LESSON ${String(unit.number).padStart(2, "0")}</div>
    <h2>${unit.title}</h2><p>${unit.blurb}</p>
    <button class="primary" form="student-profile" name="lesson" value="${unit.id}" type="submit">Let's go! →</button></section>`);
}
const classInput = document.querySelector("#student-class");
const save = document.querySelector("#save-profile");
const lessons = document.querySelector("#lessons");
const buttons = Array.from(form.elements).filter((element) => element.type === "submit");
const order = Object.keys(lessonPages);

const ready = () => Boolean(input.value.trim() && classInput.value.trim());
function refresh() { save.disabled = !ready(); }

function unlock(max) {
  for (const button of buttons) {
    if (button !== save) button.closest("section").hidden = order.indexOf(button.value) >= max;
  }
  lessons.hidden = !max;
  status.textContent = max ? "" : "Lớp này chưa được cô mở. Ba mẹ kiểm tra lại tên lớp nhé.";
}

// Ô đã có sẵn thông tin thì tự lưu, học sinh không cần bấm nút.
function autoSave() {
  const profile = getStudentProfile();
  if (profile) {
    input.value = profile.display_name || "";
    classInput.value = studentClassName(profile);
  }
  refresh();
  lessons.hidden = true;
  status.textContent = "";
  if (ready()) form.requestSubmit(save);
}

refresh();
// pageshow chạy sau khi trình duyệt điền lại ô, kể cả khi bấm nút Back.
window.addEventListener("pageshow", autoSave);
for (const field of [input, classInput]) {
  field.addEventListener("input", () => { status.textContent = ""; lessons.hidden = true; refresh(); });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!ready()) return;
  const lesson = event.submitter?.value;
  buttons.forEach((button) => { button.disabled = true; });
  status.textContent = "Đang lưu thông tin…";
  try {
    const max = await classMax(classInput.value);
    if (max) await saveStudentProfile(`${input.value.trim()} - ${classInput.value.trim()}`);
    unlock(max);
    if (lessonPages[lesson] && order.indexOf(lesson) < max) window.location.assign(lessonPages[lesson]);
  } catch (error) {
    status.textContent = error.message || "Chưa lưu được tên và lớp. Hãy thử lại.";
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
    refresh();
  }
});
