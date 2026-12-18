const L = require("../js/logic");

const task = (o = {}) => ({
  id: 1, name: "Task", notes: "", start: "2026-03-10T09:00", end: "2026-03-10T17:00",
  priority: "medium", tags: [], done: false, starred: false, repeat: "none", ...o,
});
const NOW = new Date(2026, 2, 10, 12, 0); // 10 Mar 2026, 12:00 local

describe("parseTags", () => {
  test("trims, lower-cases, strips # and de-duplicates", () => {
    expect(L.parseTags(" Work, #study ,work,, ")).toEqual(["work", "study"]);
  });
  test("handles empty input", () => expect(L.parseTags("")).toEqual([]));
});

describe("filterTasks", () => {
  const list = [
    task({ id: 1, name: "Buy milk", tags: ["home"], priority: "low" }),
    task({ id: 2, name: "Write report", notes: "quarterly", priority: "high", starred: true }),
    task({ id: 3, name: "Old task", start: "2026-03-01T09:00", end: "2026-03-02T09:00" }),
    task({ id: 4, name: "Finished", done: true }),
  ];
  const ids = (r) => r.map((t) => t.id);

  test("today view keeps tasks whose range includes today", () => {
    expect(ids(L.filterTasks(list, { view: "today" }, NOW))).toEqual([1, 2, 4]);
  });
  test("important view keeps starred tasks", () => {
    expect(ids(L.filterTasks(list, { view: "important" }, NOW))).toEqual([2]);
  });
  test("search matches name, notes and #tags", () => {
    expect(ids(L.filterTasks(list, { query: "milk" }, NOW))).toEqual([1]);
    expect(ids(L.filterTasks(list, { query: "quarterly" }, NOW))).toEqual([2]);
    expect(ids(L.filterTasks(list, { query: "#home" }, NOW))).toEqual([1]);
  });
  test("priority and status filters", () => {
    expect(ids(L.filterTasks(list, { priority: "high" }, NOW))).toEqual([2]);
    expect(ids(L.filterTasks(list, { status: "done" }, NOW))).toEqual([4]);
    expect(ids(L.filterTasks(list, { status: "overdue" }, NOW))).toEqual([3]);
    expect(ids(L.filterTasks(list, { status: "active" }, NOW))).toEqual([1, 2, 3]);
  });
});

describe("sortTasks", () => {
  test("completed tasks sink to the bottom", () => {
    const r = L.sortTasks([task({ id: 1, done: true }), task({ id: 2 })]);
    expect(r.map((t) => t.id)).toEqual([2, 1]);
  });
  test("priority sort puts high first", () => {
    const r = L.sortTasks([task({ id: 1, priority: "low" }), task({ id: 2, priority: "high" })], "priority");
    expect(r.map((t) => t.id)).toEqual([2, 1]);
  });
  test("does not mutate the input", () => {
    const input = [task({ id: 2, name: "b" }), task({ id: 1, name: "a" })];
    L.sortTasks(input, "name");
    expect(input[0].id).toBe(2);
  });
});

describe("nextOccurrence", () => {
  test("daily moves start and end by one day and resets state", () => {
    const next = L.nextOccurrence(task({ repeat: "daily", done: true, timer: 50 }), 99);
    expect(next).toMatchObject({ id: 99, start: "2026-03-11T09:00", end: "2026-03-11T17:00", done: false, timer: 0 });
  });
  test("weekly moves by seven days", () => {
    expect(L.nextOccurrence(task({ repeat: "weekly" })).end).toBe("2026-03-17T17:00");
  });
  test("non-recurring returns null", () => expect(L.nextOccurrence(task())).toBeNull());
});

describe("computeStats", () => {
  test("counts, completion rate and last 7 days", () => {
    const done = task({ id: 2, done: true, completedAt: new Date(2026, 2, 10, 9).toISOString(), timer: 3600 });
    const s = L.computeStats([task(), done, task({ id: 3, end: "2026-03-09T10:00" })], NOW);
    expect(s).toMatchObject({ total: 3, done: 1, overdue: 1, completionRate: 33, timeTracked: 3600 });
    expect(s.last7).toHaveLength(7);
    expect(s.last7[6].count).toBe(1);
  });
  test("empty list gives 0% without dividing by zero", () => {
    expect(L.computeStats([], NOW).completionRate).toBe(0);
  });
});

describe("habit streaks", () => {
  test("consecutive days build a streak, gaps reset it", () => {
    const h = { id: 1, name: "Read" };
    L.completeHabit(h, "2026-03-09");
    L.refreshHabits([h], "2026-03-10");
    expect(h.done).toBe(false);
    L.completeHabit(h, "2026-03-10");
    expect(h.streak).toBe(2);
    L.refreshHabits([h], "2026-03-13");
    expect(h.streak).toBe(0);
  });
  test("undo restores the previous streak", () => {
    const h = { id: 1, name: "Read" };
    L.completeHabit(h, "2026-03-09");
    L.completeHabit(h, "2026-03-10");
    L.undoHabit(h);
    expect(h).toMatchObject({ done: false, streak: 1, lastDone: "2026-03-09" });
  });
  test("month boundary counts as consecutive", () => {
    const h = { id: 1 };
    L.completeHabit(h, "2026-02-28");
    L.completeHabit(h, "2026-03-01");
    expect(h.streak).toBe(2);
  });
});
