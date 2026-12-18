/*
 * Pure, DOM-free logic (filtering, sorting, recurrence, statistics, habit streaks).
 * Works in the browser (window.Logic) and in Node (module.exports) so it can be unit tested.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Logic = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

  const pad = (n) => String(n).padStart(2, "0");

  /** Local "YYYY-MM-DD" key for a Date. */
  function dateKey(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /** Local "YYYY-MM-DDTHH:mm" string (format used by datetime-local inputs). */
  function toLocalInput(d) {
    return `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function isOverdue(task, now = new Date()) {
    return !task.done && new Date(task.end) < now;
  }

  /** "a, b ,,c" -> ["a","b","c"] (lower-cased, unique). */
  function parseTags(text) {
    const seen = new Set();
    String(text || "")
      .split(",")
      .map((t) => t.trim().replace(/^#/, "").toLowerCase())
      .filter(Boolean)
      .forEach((t) => seen.add(t));
    return [...seen];
  }

  /**
   * opts: { view: today|all|important, query, priority: all|high|medium|low,
   *         status: all|active|done|overdue }
   */
  function filterTasks(tasks, opts = {}, now = new Date()) {
    const { view = "all", query = "", priority = "all", status = "all" } = opts;
    const today = dateKey(now);
    const q = query.trim().toLowerCase();

    return tasks.filter((task) => {
      if (view === "today") {
        if (!(today >= task.start.split("T")[0] && today <= task.end.split("T")[0])) return false;
      }
      if (view === "important" && !task.starred) return false;

      if (priority !== "all" && task.priority !== priority) return false;

      if (status === "active" && task.done) return false;
      if (status === "done" && !task.done) return false;
      if (status === "overdue" && !isOverdue(task, now)) return false;

      if (q) {
        const haystack = [task.name, task.notes, ...(task.tags || []).map((t) => "#" + t)]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  /** sortBy: due | priority | name | created. Completed tasks always sink to the bottom. */
  function sortTasks(tasks, sortBy = "due") {
    const byKey = {
      due: (a, b) => new Date(a.end) - new Date(b.end),
      priority: (a, b) =>
        (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1) ||
        new Date(a.end) - new Date(b.end),
      name: (a, b) => a.name.localeCompare(b.name),
      created: (a, b) => b.id - a.id,
    };
    const cmp = byKey[sortBy] || byKey.due;
    return [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || cmp(a, b));
  }

  /** For a recurring task, returns the next occurrence (a new task object) or null. */
  function nextOccurrence(task, newId = Date.now()) {
    const days = { daily: 1, weekly: 7 }[task.repeat];
    if (!days) return null;
    const shift = (s) => {
      const d = new Date(s);
      d.setDate(d.getDate() + days);
      return toLocalInput(d);
    };
    return {
      ...task,
      id: newId,
      start: shift(task.start),
      end: shift(task.end),
      done: false,
      completedAt: null,
      timer: 0,
      timerRunning: false,
      notified: false,
    };
  }

  /** Dashboard numbers: totals, completion rate, per-priority counts, completions for last 7 days. */
  function computeStats(tasks, now = new Date()) {
    const total = tasks.length;
    const done = tasks.filter((t) => t.done).length;
    const overdue = tasks.filter((t) => isOverdue(t, now)).length;

    const byPriority = { high: 0, medium: 0, low: 0 };
    tasks.forEach((t) => {
      byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    });

    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = dateKey(d);
      last7.push({
        key,
        label: d.toLocaleDateString("en-US", { weekday: "short" }),
        count: tasks.filter((t) => t.done && t.completedAt && dateKey(new Date(t.completedAt)) === key).length,
      });
    }

    return {
      total,
      done,
      active: total - done,
      overdue,
      completionRate: total ? Math.round((done / total) * 100) : 0,
      timeTracked: tasks.reduce((sum, t) => sum + (t.timer || 0), 0),
      byPriority,
      last7,
    };
  }

  // ---------- habits ----------

  function yesterdayKey(todayKeyStr) {
    const [y, m, d] = todayKeyStr.split("-").map(Number);
    return dateKey(new Date(y, m - 1, d - 1));
  }

  /** Daily reset: habits completed on an earlier day become "not done"; broken streaks reset to 0. */
  function refreshHabits(habits, today) {
    const yesterday = yesterdayKey(today);
    habits.forEach((h) => {
      if (h.done && h.lastDone !== today) h.done = false;
      if (h.lastDone && h.lastDone !== today && h.lastDone !== yesterday) h.streak = 0;
    });
    return habits;
  }

  function completeHabit(habit, today) {
    habit.prev = { lastDone: habit.lastDone || null, streak: habit.streak || 0 };
    habit.streak = habit.lastDone === yesterdayKey(today) ? (habit.streak || 0) + 1 : 1;
    habit.best = Math.max(habit.best || 0, habit.streak);
    habit.lastDone = today;
    habit.done = true;
    habit.pinned = false;
    return habit;
  }

  function undoHabit(habit) {
    const prev = habit.prev || { lastDone: null, streak: 0 };
    habit.lastDone = prev.lastDone;
    habit.streak = prev.streak;
    habit.done = false;
    return habit;
  }

  return {
    dateKey,
    toLocalInput,
    isOverdue,
    parseTags,
    filterTasks,
    sortTasks,
    nextOccurrence,
    computeStats,
    refreshHabits,
    completeHabit,
    undoHabit,
  };
});
