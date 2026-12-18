/* localStorage persistence + JSON export/import. */
const Store = (() => {
  const KEYS = { tasks: "todo.tasks", habits: "habits", theme: "todo.theme" };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.warn("Could not read", key, e);
      return fallback;
    }
  }

  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  /** Make sure tasks saved by older versions have the newer fields. */
  function normalizeTask(t) {
    return {
      priority: "medium", tags: [], repeat: "none", completedAt: null, notified: false,
      done: false, starred: false, timer: 0, timerRunning: false, notes: "", color: "blue",
      ...t,
    };
  }

  return {
    loadTasks: () => read(KEYS.tasks, []).map(normalizeTask),
    saveTasks: (tasks) => write(KEYS.tasks, tasks),
    loadHabits: () => read(KEYS.habits, []),
    saveHabits: (habits) => write(KEYS.habits, habits),
    getTheme: () => localStorage.getItem(KEYS.theme),
    setTheme: (theme) => localStorage.setItem(KEYS.theme, theme),

    normalizeTask,

    exportJSON(tasks, habits) {
      return JSON.stringify({ app: "my-todo-list", version: 1, exportedAt: new Date().toISOString(), tasks, habits }, null, 2);
    },

    /** Returns { tasks, habits } or throws an Error with a readable message. */
    parseImport(text) {
      let data;
      try { data = JSON.parse(text); } catch { throw new Error("File is not valid JSON"); }
      if (!data || !Array.isArray(data.tasks)) throw new Error("File has no tasks list");
      const valid = data.tasks.every((t) => t && t.name && t.start && t.end);
      if (!valid) throw new Error("Some tasks are missing name/start/end");
      return { tasks: data.tasks.map(normalizeTask), habits: Array.isArray(data.habits) ? data.habits : [] };
    },
  };
})();
