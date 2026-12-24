import { units } from "../units.js";
import { loadSavedState } from "./core/storage.js";
import { formatStudentProfile, getStudentProfile, saveStudentProfile } from "./services/student-profile.js";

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
const buttons = Array.from(form.elements).filter((element) => element.type === "submit");

function showSavedName() {
  input.value = formatStudentProfile(getStudentProfile()) || loadSavedState().learnerName || "";
}

showSavedName();
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    showSavedName();
    status.textContent = "";
  }
});

input.addEventListener("input", () => {
  status.textContent = "";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const lesson = lessonPages[event.submitter?.value];
  input.readOnly = true;
  buttons.forEach((button) => { button.disabled = true; });
  status.textContent = "Đang lưu thông tin…";

  try {
    const profile = await saveStudentProfile(input.value);
    input.value = formatStudentProfile(profile);
    if (lesson) window.location.assign(lesson);
    else status.textContent = "Đã lưu tên và lớp.";
  } catch (error) {
    status.textContent = error.message || "Chưa lưu được tên và lớp. Hãy thử lại.";
    input.focus();
  } finally {
    input.readOnly = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
});
