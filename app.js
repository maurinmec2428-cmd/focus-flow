let currentUser = null;
let timerInterval;
let startTime;
let distraction = 0;
let switches = 0;
let microChecks = 0;
let leaveTime;

// Screen Navigation
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

// Authentication
function register() {
  localStorage.setItem(regUser.value, regPass.value);
  alert("Account created!");
  showScreen("login");
}

function login() {
  if (localStorage.getItem(loginUser.value) === loginPass.value) {
    currentUser = loginUser.value;
    showScreen("taskSetup");
  } else alert("Invalid login");
}

function logout() {
  currentUser = null;
  showScreen("welcome");
}

// Focus Mode
function startFocus() {
  document.getElementById("focusTask").innerText = taskName.value;
  showScreen("focusMode");

  startTime = Date.now();
  distraction = 0;
  switches = 0;
  microChecks = 0;

  let duration = taskDuration.value * 60;

  timerInterval = setInterval(() => {
    duration--;
    let m = Math.floor(duration / 60);
    let s = duration % 60;
    timer.innerText = `${m}:${s < 10 ? '0' + s : s}`;
    if (duration <= 0) stopSession();
  }, 1000);
}

// Tab Behavior Tracking
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    switches++;
    leaveTime = Date.now();
  } else if (leaveTime) {
    let diff = (Date.now() - leaveTime) / 1000;
    distraction += diff;
    if (diff < 20) microChecks++;
    leaveTime = null;
  }
});

// Stop Session
function stopSession() {
  clearInterval(timerInterval);
  let actual = (Date.now() - startTime) / 1000;

  let score = 100 - (distraction * 0.5 + switches * 2 + microChecks);
  if (score < 0) score = 0;

  saveSession({
    task: focusTask.innerText,
    duration: actual,
    distraction,
    switches,
    microChecks,
    focusScore: score,
    date: new Date().toISOString()
  });

  showReport(score);
}

// Save
function saveSession(data) {
  let sessions = JSON.parse(localStorage.getItem("sessions_" + currentUser)) || [];
  sessions.push(data);
  localStorage.setItem("sessions_" + currentUser, JSON.stringify(sessions));
}

// Show Report
function showReport(score) {
  showScreen("report");
  drawCircle(score);
  showBreakdown();
  generateInsight(score);
  drawBarGraph();
  drawLineGraph();
}

// Circular Score
function drawCircle(score) {
  let ctx = scoreCircle.getContext("2d");
  ctx.clearRect(0, 0, 220, 220);

  ctx.beginPath();
  ctx.arc(110, 110, 90, 0, 2 * Math.PI);
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 12;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(110, 110, 90, -Math.PI / 2,
    (2 * Math.PI) * (score / 100) - Math.PI / 2);
  ctx.strokeStyle = "#00f2ff";
  ctx.lineWidth = 12;
  ctx.stroke();

  scoreText.innerText = Math.round(score) + "%";
}

// Breakdown
function showBreakdown() {
  let sessions = JSON.parse(localStorage.getItem("sessions_" + currentUser));
  let last = sessions[sessions.length - 1];

  sessionBreakdown.innerHTML = `
    <h3>Session Metrics</h3>
    <p>⏳ Distraction Time: ${last.distraction.toFixed(2)} sec</p>
    <p>⚡ Micro-Checks: ${last.microChecks}</p>
    <p>🔁 Tab Switches: ${last.switches}</p>
    <p>🎯 Focus Score: ${Math.round(last.focusScore)}%</p>
  `;
}

// Insight
function generateInsight(score) {
  let message = "";
  if (score > 85) message = "Excellent deep work session.";
  else if (score > 60) message = "Good focus, minor distractions.";
  else message = "High distraction detected. Try shorter sessions.";

  insightBox.innerHTML = `<h3>Behavioral Insight</h3><p>${message}</p>`;
}

// Bar Graph
function drawBarGraph() {
  let sessions = JSON.parse(localStorage.getItem("sessions_" + currentUser));
  let labels = sessions.map((s, i) => "Session " + (i + 1));
  let scores = sessions.map(s => s.focusScore);

  new Chart(barChart, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Focus Score (%)',
        data: scores,
        backgroundColor: '#00f2ff'
      }]
    },
    options: { scales: { y: { beginAtZero: true, max: 100 } } }
  });
}

// Line Graph
function drawLineGraph() {
  let sessions = JSON.parse(localStorage.getItem("sessions_" + currentUser));
  let labels = sessions.map((s, i) => "S" + (i + 1));
  let scores = sessions.map(s => s.focusScore);

  new Chart(lineChart, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Progress Trend',
        data: scores,
        borderColor: '#6366f1',
        tension: 0.4
      }]
    },
    options: { scales: { y: { beginAtZero: true, max: 100 } } }
  });
}

// Export CSV
function exportCSV() {
  let sessions = JSON.parse(localStorage.getItem("sessions_" + currentUser));
  let csv = "date,task,duration,distraction,switches,microChecks,focusScore\n";

  sessions.forEach(s => {
    csv += `${s.date},${s.task},${s.duration},${s.distraction},${s.switches},${s.microChecks},${s.focusScore}\n`;
  });

  let blob = new Blob([csv], { type: "text/csv" });
  let link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "focus_data.csv";
  link.click();
}
