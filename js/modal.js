/* Add/Edit task modal. */
const addBtn = document.querySelector(".add-btn");
const modal = document.getElementById("taskModal");
const cancelBtn = document.getElementById("cancelBtn");

window.modal = modal;

function clearInputs() {
  ["taskName", "startDateTime", "endDateTime", "taskNotes", "taskTags"].forEach((id) => {
    document.getElementById(id).value = "";
  });
  document.getElementById("taskPriority").value = "medium";
  document.getElementById("taskRepeat").value = "none";
  document.getElementById("taskColor").value = "blue";
  document.getElementById("formError").hidden = true;
  document.getElementById("modalTitle").textContent = "Add Task";
}

function closeTaskModal() {
  modal.classList.remove("active");
  clearInputs();
}

addBtn.addEventListener("click", () => {
  editTaskId = null;
  clearInputs();
  modal.classList.add("active");
  document.getElementById("taskName").focus();
});

cancelBtn.addEventListener("click", () => {
  editTaskId = null;
  closeTaskModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("active")) cancelBtn.click();
});
