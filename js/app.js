/* App wiring: views, filters, theme, data tools, notifications, service worker. */
const habitSection = document.querySelector(".habit-section");
const filterBar = document.getElementById("filterBar");

// ==========================
// VIEWS
// ==========================
function showView(view) {
  currentView = view;
  const isStats = view === "stats";

  taskList.hidden = isStats;
  filterBar.hidden = isStats;
  statsView.hidden = !isStats;
  habitSection.style.display = view === "today" ? "block" : "none";

  document.querySelectorAll(".menu-item").forEach((li) => li.classList.toggle("selected", li.dataset.page === view));
  updateTitle(view);
  refresh();
}

document.querySelectorAll(".menu-item").forEach((item) => {
  item.addEventListener("click", () => {
    showView(item.dataset.page);
    closeSidebar();
  });
});

// ==========================
// FILTERS
// ==========================
function bindFilter(id, key, event = "input") {
  document.getElementById(id).addEventListener(event, (e) => {
    filters[key] = e.target.value;
    refresh();
  });
}
bindFilter("searchInput", "query");
bindFilter("priorityFilter", "priority", "change");
bindFilter("statusFilter", "status", "change");
bindFilter("sortBy", "sort", "change");

// ==========================
// THEME
// ==========================
const themeBtn = document.getElementById("themeBtn");

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#0f172a" : "#111827";
}

applyTheme(Store.getTheme() || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

themeBtn.addEventListener("click", () => {
  const next = document.body.classList.contains("dark") ? "light" : "dark";
  Store.setTheme(next);
  applyTheme(next);
});

// ==========================
// EXPORT / IMPORT
// ==========================
document.getElementById("exportBtn").addEventListener("click", () => {
  const blob = new Blob([Store.exportJSON(tasks, habits)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `todo-backup-${Logic.dateKey(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Backup downloaded");
});

const importFile = document.getElementById("importFile");
document.getElementById("importBtn").addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  importFile.value = "";
  if (!file) return;
  try {
    const data = Store.parseImport(await file.text());
    if (!confirm(`Replace current data with ${data.tasks.length} tasks from this file?`)) return;
    tasks = data.tasks;
    habits = Logic.refreshHabits(data.habits, Logic.dateKey(new Date()));
    Store.saveTasks(tasks);
    Store.saveHabits(habits);
    renderHomeHabits();
    refresh();
    showToast("Data imported");
  } catch (err) {
    showToast(err.message, "error");
  }
});

// ==========================
// NOTIFICATIONS
// ==========================
const notifyBtn = document.getElementById("notifyBtn");
if (!("Notification" in window)) notifyBtn.hidden = true;
notifyBtn.addEventListener("click", async () => {
  const result = await Notification.requestPermission();
  showToast(result === "granted" ? "Reminders on: you'll be alerted 10 min before a task ends" : "Notifications blocked", result === "granted" ? "info" : "error");
});

// ==========================
// PWA
// ==========================
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch((err) => console.warn("SW failed", err));
}

// initial view
showView("today");
