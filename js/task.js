/* Task state, rendering and actions. */
let tasks = Store.loadTasks();
let editTaskId = null;
let currentView = "today";

const filters = { query: "", priority: "all", status: "all", sort: "due" };

const taskList = document.querySelector(".task-list");
const saveTaskBtn = document.getElementById("saveTaskBtn");
const formError = document.getElementById("formError");
const pageTitle = document.querySelector(".navbar h1");

const VIEW_TITLES = {
  today: "Today's Tasks",
  all: "All Tasks",
  important: "Important Tasks",
  stats: "Dashboard",
};

const persist = () => Store.saveTasks(tasks);

// ==========================
// SAVE / EDIT TASK
// ==========================
saveTaskBtn.addEventListener("click", () => {
  const name = document.getElementById("taskName").value.trim();
  const start = document.getElementById("startDateTime").value;
  const end = document.getElementById("endDateTime").value;

  if (!name || !start || !end) return showFormError("Task name, start and end time are required.");
  if (new Date(end) <= new Date(start)) return showFormError("End time must be after the start time.");

  const fields = {
    name,
    start,
    end,
    notes: document.getElementById("taskNotes").value.trim(),
    color: document.getElementById("taskColor").value,
    priority: document.getElementById("taskPriority").value,
    repeat: document.getElementById("taskRepeat").value,
    tags: Logic.parseTags(document.getElementById("taskTags").value),
  };

  if (editTaskId !== null) {
    const task = tasks.find((t) => t.id === editTaskId);
    if (task) Object.assign(task, fields, { notified: false });
    showToast("Task updated");
  } else {
    tasks.push(Store.normalizeTask({ id: Date.now(), ...fields }));
    showToast("Task added");
  }

  editTaskId = null;
  persist();
  closeTaskModal();
  refresh();
});

function showFormError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

// ==========================
// RENDER
// ==========================
function visibleTasks(view = currentView) {
  const filtered = Logic.filterTasks(tasks, { ...filters, view });
  return Logic.sortTasks(filtered, filters.sort);
}

function renderTasks(view = currentView) {
  currentView = view === "home" ? "today" : view;
  const list = visibleTasks(currentView);
  const now = new Date();

  if (!list.length) {
    const filtering = filters.query || filters.priority !== "all" || filters.status !== "all";
    taskList.innerHTML = `<div class="empty-state">${
      filtering ? "No tasks match your filters." : "No tasks here yet. Tap + to add one."
    }</div>`;
    return;
  }

  taskList.innerHTML = list.map((task) => taskCardHtml(task, now)).join("");
}

function taskCardHtml(task, now) {
  const start = formatDateTime(task.start);
  const end = formatDateTime(task.end);
  const overdue = Logic.isOverdue(task, now);
  const tags = (task.tags || []).map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join("");
  const repeat = task.repeat && task.repeat !== "none" ? `<span class="tag repeat">🔁 ${escapeHtml(task.repeat)}</span>` : "";

  return `
  <div class="task-card ${task.done ? "is-done" : ""} ${overdue ? "is-overdue" : ""}" data-id="${task.id}"
       style="border-left:8px solid ${escapeHtml(task.color)}">
    <div class="task-top">
      <div class="task-left">
        <button class="star-btn" data-action="star" aria-label="Toggle important">${task.starred ? "★" : "☆"}</button>
        <div class="task-info">
          <h3 class="task-title">${escapeHtml(task.name)}</h3>
          <div class="task-meta">
            <span class="badge priority-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
            ${repeat}${tags}
          </div>
          <div class="task-start">${start.date} • ${start.time}</div>
          <p class="task-notes">${escapeHtml(task.notes)}</p>
        </div>
      </div>
      <div class="task-right">
        <div class="remaining-label">Ends In</div>
        <div class="remaining-time ${overdue ? "expired" : ""}" data-role="remaining">${task.done ? "Completed" : getRemainingTime(task.end)}</div>
        <div class="end-date">${end.time} | ${end.date}</div>
      </div>
    </div>
    <div class="task-timer">
      <div class="timer-display" data-role="timer">${formatTimer(task.timer)}</div>
      <div class="timer-buttons">
        <button class="start-timer" data-action="timer">${task.timerRunning ? "Pause" : "Start"}</button>
        <button class="reset-timer" data-action="reset">Reset</button>
      </div>
    </div>
    <div class="task-actions">
      <button class="done-btn" data-action="done">${task.done ? "✓ Done" : "○ Done"}</button>
      <button class="edit-btn" data-action="edit">✎ Edit</button>
      <button class="delete-btn" data-action="delete">🗑 Delete</button>
    </div>
  </div>`;
}

// ==========================
// ACTIONS (event delegation)
// ==========================
taskList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  const card = event.target.closest(".task-card");
  if (!button || !card) return;

  const task = tasks.find((t) => t.id === Number(card.dataset.id));
  if (!task) return;

  const actions = {
    star() {
      task.starred = !task.starred;
    },
    done() {
      task.done = !task.done;
      task.completedAt = task.done ? new Date().toISOString() : null;
      task.timerRunning = false;
      if (task.done) {
        const next = Logic.nextOccurrence(task);
        if (next && !task.spawned) {
          task.spawned = true;
          tasks.push(next);
          showToast(`Next ${task.repeat} task created`);
        }
      }
    },
    edit() {
      openEditModal(task);
    },
    delete() {
      tasks = tasks.filter((t) => t.id !== task.id);
      showToast("Task deleted");
    },
    timer() {
      task.timerRunning = !task.timerRunning;
    },
    reset() {
      task.timer = 0;
      task.timerRunning = false;
    },
  };

  actions[button.dataset.action]();
  if (button.dataset.action !== "edit") {
    persist();
    refresh();
  }
});

function openEditModal(task) {
  editTaskId = task.id;
  document.getElementById("modalTitle").textContent = "Edit Task";
  document.getElementById("taskName").value = task.name;
  document.getElementById("startDateTime").value = task.start;
  document.getElementById("endDateTime").value = task.end;
  document.getElementById("taskNotes").value = task.notes;
  document.getElementById("taskColor").value = task.color;
  document.getElementById("taskPriority").value = task.priority;
  document.getElementById("taskRepeat").value = task.repeat;
  document.getElementById("taskTags").value = (task.tags || []).join(", ");
  formError.hidden = true;
  window.modal.classList.add("active");
}

// ==========================
// LIVE TIMER + REMINDERS
// ==========================
let ticks = 0;

setInterval(() => {
  ticks++;
  let running = false;

  tasks.forEach((task) => {
    if (!task.timerRunning) return;
    task.timer++;
    running = true;
    const el = taskList.querySelector(`[data-id="${task.id}"] [data-role="timer"]`);
    if (el) el.textContent = formatTimer(task.timer);
  });

  // refresh countdown labels once a minute, save running timers every 10s
  if (ticks % 60 === 0) refresh();
  if (running && ticks % 10 === 0) persist();
  if (ticks % 30 === 0) checkReminders();
}, 1000);

function checkReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const now = Date.now();
  tasks.forEach((task) => {
    const msLeft = new Date(task.end) - now;
    if (!task.done && !task.notified && msLeft > 0 && msLeft <= 10 * 60 * 1000) {
      task.notified = true;
      new Notification("Task due soon", { body: `"${task.name}" ends in ${getRemainingTime(task.end)}` });
      persist();
    }
  });
}

// ==========================
// TITLE / REFRESH
// ==========================
function updateTitle(view) {
  if (pageTitle) pageTitle.textContent = VIEW_TITLES[view] || "Tasks";
}

/** Re-render whatever is on screen (list or dashboard). */
function refresh() {
  if (currentView === "stats") {
    if (window.renderStats) renderStats();
  } else {
    renderTasks(currentView);
  }
}

window.renderTasks = renderTasks;
