import { loadSavedState } from "./core/storage.js";
import { getStudentProfile, saveStudentProfile } from "./services/student-profile.js";

const form = document.querySelector("#student-profile");
const input = document.querySelector("#student-name");
const status = document.querySelector("#profile-status");
const lessonPages = { alphabet: "./alphabet.html", numbers: "./numbers.html" };
const buttons = Array.from(form.elements).filter((element) => element.type === "submit");

function showSavedName() {
  input.value = getStudentProfile()?.display_name || loadSavedState().learnerName || "";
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
  status.textContent = "Saving your name…";

  try {
    const profile = await saveStudentProfile(input.value);
    input.value = profile.display_name;
    if (lesson) window.location.assign(lesson);
    else status.textContent = "Your name is saved.";
  } catch (error) {
    status.textContent = error.message || "Could not save your name. Please try again.";
    input.focus();
  } finally {
    input.readOnly = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
});
