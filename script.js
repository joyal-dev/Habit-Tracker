const taskList = document.getElementById("taskList");
const streakEl = document.getElementById("streak");
const darkToggle = document.getElementById("darkToggle");
const resetStreakBtn = document.getElementById("resetStreak");

let today = new Date().toDateString();

let data = JSON.parse(localStorage.getItem("habitData")) || {
  streak: 0,
  lastDate: today,
  streakLastDate: null,
  tasks: [],
  darkMode: false
};

/* 🔔 Browser Notification Permission */
if (Notification.permission !== "granted") {
  Notification.requestPermission();
}

function saveData() {
  localStorage.setItem("habitData", JSON.stringify(data));
}

/* 🌙 Dark Mode */
if (data.darkMode) document.body.classList.add("dark");

darkToggle.onclick = () => {
  document.body.classList.toggle("dark");
  data.darkMode = document.body.classList.contains("dark");
  saveData();
};

/* 🔄 Custom Confirm Dialog Logic */
function showConfirm(message, onConfirm) {
    const modal = document.getElementById("customModal");
    const msgEl = document.getElementById("modalMessage");
    const confirmBtn = document.getElementById("modalConfirm");
    const cancelBtn = document.getElementById("modalCancel");

    msgEl.textContent = message;
    modal.classList.add("show");

    confirmBtn.onclick = () => {
        onConfirm();
        modal.classList.remove("show");
    };

    cancelBtn.onclick = () => {
        modal.classList.remove("show");
    };
}

/* 🔄 Reset Streak Logic */
resetStreakBtn.onclick = () => {
    showConfirm("Reset your streak to 0?", () => {
        data.streak = 0;
        data.streakLastDate = null;
        saveData();
        updateStreak();
    });
};

/* 🔁 Streak Reset Logic */
function checkStreak() {
  if (data.lastDate !== today) {
    const allDone = data.tasks.length > 0 && data.tasks.every(t => t.completed);
    if (!allDone) data.streak = 0;
    data.tasks = [];
    data.lastDate = today;
  }
  saveData();
}

/* ➕ Add Task */
function addTask() {
  const name = taskName.value.trim();
  const time = Number(taskTime.value);
  const category = document.getElementById("category").value;

  if (!name || time <= 0) {
    alert("Invalid input");
    return;
  }

  data.tasks.push({
    name,
    time,
    category,
    completed: false,
    secondsLeft: time * 60,
    timerStatus: 'idle' // 'idle', 'running', 'paused'
  });

  saveData();
  renderTasks();

  taskName.value = "";
  taskTime.value = "";
}

const timerIntervals = {};

/* ⏱️ Timer with Notification */
function toggleTimer(index, btn) {
  const task = data.tasks[index];
  
  if (task.timerStatus === 'running') {
    // PAUSE
    clearInterval(timerIntervals[index]);
    task.timerStatus = 'paused';
    btn.textContent = "Resume";
    btn.classList.remove("running");
  } else {
    // START / RESUME
    task.timerStatus = 'running';
    btn.classList.add("running");
    
    timerIntervals[index] = setInterval(() => {
      task.secondsLeft--;
      
      const mins = Math.floor(task.secondsLeft / 60);
      const secs = task.secondsLeft % 60;
      btn.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

      if (task.secondsLeft <= 0) {
        clearInterval(timerIntervals[index]);
        task.timerStatus = 'idle';
        task.secondsLeft = task.time * 60;
        btn.textContent = "Done! ✨";
        btn.classList.remove("running");
        
        if (Notification.permission === "granted") {
          new Notification("Habit Finished! 🎯", {
            body: `Time is up for: ${task.name}. Great job!`,
            icon: "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=100&q=80"
          });
        } else {
          alert(`⏰ Time is up for: ${task.name}`);
        }
        
        setTimeout(() => {
          btn.textContent = "Start";
        }, 5000);
      }
      saveData();
    }, 1000);
  }
  saveData();
}

/* ✔️ Complete Task */
function toggleComplete(index) {
  data.tasks[index].completed = !data.tasks[index].completed;

  const allDone = data.tasks.length > 0 && data.tasks.every(t => t.completed);

  if (allDone && data.streakLastDate !== today) {
    data.streak += 1;
    data.streakLastDate = today;
  }
  
  saveData();
  updateStreak();
  renderTasks();
}

/* 🗑️ Delete Task */
function deleteTask(index) {
  showConfirm("Delete this habit?", () => {
    data.tasks.splice(index, 1);
    saveData();
    renderTasks();
  });
}

/* 🔄 Render */
function renderTasks() {
  taskList.innerHTML = "";

  data.tasks.forEach((task, index) => {
    const li = document.createElement("li");

    const info = document.createElement("div");
    info.className = "task-info";
    info.innerHTML = `
      <strong>${task.name}</strong>
      <div class="category">${task.category}</div>
    `;
    if (task.completed) info.classList.add("task-done");

    const actions = document.createElement("div");
    actions.className = "li-actions";

    const timerBtn = document.createElement("button");
    timerBtn.className = "timer-btn";
    
    // Set text based on status
    if (task.timerStatus === 'running') {
        const mins = Math.floor(task.secondsLeft / 60);
        const secs = task.secondsLeft % 60;
        timerBtn.textContent = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
        timerBtn.classList.add("running");
        // We might need to restart intervals on refresh, but for now let's just make it toggleable
    } else if (task.timerStatus === 'paused') {
        timerBtn.textContent = "Resume";
    } else {
        timerBtn.textContent = "Start";
    }

    timerBtn.onclick = () => toggleTimer(index, timerBtn);

    const completeBtn = document.createElement("button");
    completeBtn.className = "complete-btn";
    completeBtn.innerHTML = "✓"; // Tick mark
    if (task.completed) completeBtn.classList.add("completed");
    completeBtn.onclick = () => toggleComplete(index);

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.innerHTML = "🗑️";
    delBtn.onclick = () => deleteTask(index);

    actions.append(timerBtn, completeBtn, delBtn);
    li.append(info, actions);
    taskList.appendChild(li);
  });
}

function updateStreak() {
  streakEl.textContent = data.streak;
}

/* INIT */
checkStreak();
updateStreak();
renderTasks();
