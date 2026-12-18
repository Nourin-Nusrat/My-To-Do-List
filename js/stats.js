/* Productivity dashboard (pure SVG/CSS, no external libraries so it works offline). */
const statsView = document.getElementById("statsView");

function renderStats() {
  const s = Logic.computeStats(tasks);
  const maxDay = Math.max(1, ...s.last7.map((d) => d.count));
  const maxPriority = Math.max(1, ...Object.values(s.byPriority));
  const hours = (s.timeTracked / 3600).toFixed(1);

  const bars = s.last7
    .map((d, i) => {
      const h = Math.round((d.count / maxDay) * 110);
      const x = 14 + i * 46;
      return `<rect x="${x}" y="${130 - h}" width="30" height="${h}" rx="4" class="bar"/>
              <text x="${x + 15}" y="${124 - h}" class="bar-value">${d.count || ""}</text>
              <text x="${x + 15}" y="148" class="bar-label">${d.label}</text>`;
    })
    .join("");

  const priorityRows = ["high", "medium", "low"]
    .map(
      (p) => `<div class="prio-row">
        <span class="badge priority-${p}">${p}</span>
        <div class="prio-track"><div class="prio-fill priority-${p}" style="width:${(s.byPriority[p] / maxPriority) * 100}%"></div></div>
        <span>${s.byPriority[p]}</span></div>`
    )
    .join("");

  const topHabits = [...habits].sort((a, b) => (b.streak || 0) - (a.streak || 0)).slice(0, 3);
  const habitRows = topHabits.length
    ? topHabits.map((h) => `<li>${escapeHtml(h.name)} <strong>🔥 ${h.streak || 0}</strong> <small>(best ${h.best || 0})</small></li>`).join("")
    : "<li>No habits yet</li>";

  statsView.innerHTML = `
    <div class="stat-cards">
      <div class="stat-card"><div class="stat-num">${s.total}</div><div>Total tasks</div></div>
      <div class="stat-card"><div class="stat-num">${s.completionRate}%</div><div>Completed</div></div>
      <div class="stat-card"><div class="stat-num">${s.overdue}</div><div>Overdue</div></div>
      <div class="stat-card"><div class="stat-num">${hours}h</div><div>Time tracked</div></div>
    </div>
    <section class="panel">
      <h3>Tasks completed, last 7 days</h3>
      <svg viewBox="0 0 330 156" role="img" aria-label="Bar chart of tasks completed per day">${bars}</svg>
    </section>
    <section class="panel"><h3>Tasks by priority</h3>${priorityRows}</section>
    <section class="panel"><h3>Top habit streaks</h3><ul class="habit-streaks">${habitRows}</ul></section>`;
}
window.renderStats = renderStats;
