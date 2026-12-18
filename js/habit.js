/* Daily habits with streaks. Habits reset automatically each new day. */
let habits = Logic.refreshHabits(Store.loadHabits(), Logic.dateKey(new Date()));

const habitGrid = document.querySelector(".habit-grid");
const allHabitsBtn = document.getElementById("allHabitsBtn");
const habitModal = document.getElementById("habitModal");
const habitInput = document.getElementById("habitInput");
const addHabitBtn = document.getElementById("addHabitBtn");
const closeHabitModal = document.getElementById("closeHabitModal");
const habitListEl = habitModal.querySelector(".habit-list");

const todayKey = () => Logic.dateKey(new Date());

function saveHabits() {
  Store.saveHabits(habits);
}

function rerenderHabits() {
  renderHomeHabits();
  renderAllHabits();
  if (currentView === "stats" && window.renderStats) renderStats();
}

function toggleHabit(habit) {
  if (habit.done) Logic.undoHabit(habit);
  else Logic.completeHabit(habit, todayKey());
  saveHabits();
  rerenderHabits();
}

// ---------- home grid (4 slots) ----------
function renderHomeHabits() {
  const ordered = [
    ...habits.filter((h) => h.pinned && !h.done),
    ...habits.filter((h) => !h.pinned && !h.done),
    ...habits.filter((h) => h.done),
  ].slice(0, 4);

  habitGrid.innerHTML = "";
  for (let i = 0; i < 4; i++) {
    const habit = ordered[i];
    const box = document.createElement("div");
    box.className = "habit-box";

    if (!habit) {
      box.innerHTML = `<div class="empty-habit">+</div>`;
    } else {
      box.innerHTML = `
        <div class="habit-name">${escapeHtml(habit.name)}</div>
        ${habit.streak ? `<div class="streak">🔥 ${habit.streak}</div>` : ""}
        <button class="tick" aria-label="Toggle habit">${habit.done ? "✓" : "○"}</button>`;
      box.querySelector(".tick").addEventListener("click", () => toggleHabit(habit));
    }
    habitGrid.appendChild(box);
  }
}

// ---------- all habits modal ----------
function renderAllHabits() {
  habitListEl.innerHTML = "";
  if (!habits.length) {
    habitListEl.innerHTML = `<div class="habit-empty">No habits yet</div>`;
    return;
  }

  habits.forEach((habit) => {
    const item = document.createElement("div");
    item.className = "habit-item";
    item.innerHTML = `
      <span>${escapeHtml(habit.name)} ${habit.streak ? `<small class="streak">🔥 ${habit.streak}</small>` : ""}</span>
      <button class="pin" aria-label="Pin habit">${habit.pinned ? "📌" : "📍"}</button>
      <button class="tick" aria-label="Toggle habit">${habit.done ? "✓" : "○"}</button>
      <button class="delete" aria-label="Delete habit">🗑</button>`;

    item.querySelector(".pin").addEventListener("click", () => {
      const activePinned = habits.filter((h) => h.pinned && !h.done);
      if (!habit.pinned && activePinned.length >= 4) {
        showToast("Only 4 active habits can be pinned", "error");
        return;
      }
      habit.pinned = !habit.pinned;
      saveHabits();
      rerenderHabits();
    });
    item.querySelector(".tick").addEventListener("click", () => toggleHabit(habit));
    item.querySelector(".delete").addEventListener("click", () => {
      habits = habits.filter((h) => h.id !== habit.id);
      saveHabits();
      rerenderHabits();
    });
    habitListEl.appendChild(item);
  });
}

// ---------- events ----------
allHabitsBtn.addEventListener("click", () => {
  habitModal.classList.add("active");
  renderAllHabits();
});
closeHabitModal.addEventListener("click", () => habitModal.classList.remove("active"));

function addHabit() {
  const name = habitInput.value.trim();
  if (!name) return;
  habits.push({ id: Date.now(), name, done: false, pinned: false, streak: 0, best: 0, lastDone: null });
  habitInput.value = "";
  saveHabits();
  rerenderHabits();
}
addHabitBtn.addEventListener("click", addHabit);
habitInput.addEventListener("keydown", (e) => e.key === "Enter" && addHabit());

renderHomeHabits();
