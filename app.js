const patterns = {
  color: [
    { rule: "Alternating blue and purple", sequence: ["blue", "purple", "blue", "purple"], answer: "blue" },
    { rule: "Repeating green, green, yellow", sequence: ["green", "green", "yellow", "green", "green"], answer: "yellow" },
    { rule: "Blue, green, purple cycle", sequence: ["blue", "green", "purple", "blue", "green"], answer: "purple" }
  ],
  shape: [
    { rule: "Square, circle alternation", sequence: ["square", "circle", "square", "circle"], answer: "square" },
    { rule: "Diamond appears every third tile", sequence: ["circle", "circle", "diamond", "circle", "circle"], answer: "diamond" },
    { rule: "Square, diamond, circle cycle", sequence: ["square", "diamond", "circle", "square", "diamond"], answer: "circle" }
  ],
  mixed: [
    { rule: "Blue square and purple circle alternate", sequence: ["blue-square", "purple-circle", "blue-square", "purple-circle"], answer: "blue-square" },
    { rule: "Green circle, yellow diamond, blue square cycle", sequence: ["green-circle", "yellow-diamond", "blue-square", "green-circle", "yellow-diamond"], answer: "blue-square" },
    { rule: "Purple diamond repeats after two blue tiles", sequence: ["blue-circle", "blue-circle", "purple-diamond", "blue-circle", "blue-circle"], answer: "purple-diamond" }
  ]
};

const optionPools = {
  color: ["blue", "purple", "green", "yellow"],
  shape: ["square", "circle", "diamond"],
  mixed: ["blue-square", "purple-circle", "green-circle", "yellow-diamond", "blue-circle", "purple-diamond"]
};

const STORAGE_KEY = "focusFlowBest";
let state = { score: 0, streak: 0, round: 1, current: null, active: false, timeLeft: 15, timerId: null };
let best = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"score":0,"streak":0}');

const scoreEl = document.querySelector("#score");
const streakEl = document.querySelector("#streak");
const roundEl = document.querySelector("#round");
const modeSelect = document.querySelector("#modeSelect");
const timerEl = document.querySelector("#timer");
const sequenceEl = document.querySelector("#sequence");
const optionsEl = document.querySelector("#options");
const startBtn = document.querySelector("#startBtn");
const resetBtn = document.querySelector("#resetBtn");
const liveStatus = document.querySelector("#liveStatus");
const insightList = document.querySelector("#insightList");

function pickPattern() {
  const mode = modeSelect.value;
  const list = patterns[mode];
  return list[Math.floor(Math.random() * list.length)];
}

function shuffle(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function classForToken(token) {
  const parts = token.split("-");
  const color = ["blue", "purple", "green", "yellow"].find(item => parts.includes(item)) || "blue";
  const shape = ["circle", "diamond", "square"].find(item => parts.includes(item)) || "square";
  return `c-${color} shape-${shape}`;
}

function labelForToken(token) {
  const map = { blue: "Blue", purple: "Purple", green: "Green", yellow: "Yellow", square: "Square", circle: "Circle", diamond: "Diamond" };
  return token.split("-").map(part => map[part] || part).join(" ");
}

function renderSequence() {
  sequenceEl.innerHTML = "";
  if (!state.current) return;
  [...state.current.sequence, "?"].forEach(token => {
    const item = document.createElement("div");
    item.className = token === "?" ? "pattern-item hidden" : `pattern-item ${classForToken(token)}`;
    item.innerHTML = `<span>${token === "?" ? "?" : ""}</span>`;
    item.setAttribute("aria-label", token === "?" ? "unknown next pattern" : labelForToken(token));
    sequenceEl.appendChild(item);
  });
}

function renderOptions() {
  optionsEl.innerHTML = "";
  if (!state.current) return;
  const mode = modeSelect.value;
  const wrong = optionPools[mode].filter(item => item !== state.current.answer);
  const options = shuffle([state.current.answer, ...shuffle(wrong).slice(0, 3)]);
  options.forEach(token => {
    const btn = document.createElement("button");
    btn.className = `option-btn ${classForToken(token)}`;
    btn.setAttribute("aria-label", labelForToken(token));
    btn.innerHTML = `<span>${mode === "color" ? labelForToken(token)[0] : ""}</span>`;
    btn.addEventListener("click", () => chooseAnswer(token, btn));
    optionsEl.appendChild(btn);
  });
}

function setStatus(message, type = "default") {
  liveStatus.textContent = message;
  liveStatus.style.color = type === "success" ? "var(--green)" : type === "error" ? "var(--red)" : "var(--yellow)";
}

function startRound() {
  clearInterval(state.timerId);
  state.current = pickPattern();
  state.active = true;
  state.timeLeft = Math.max(7, 16 - Math.floor(state.round / 3));
  timerEl.textContent = state.timeLeft;
  renderSequence();
  renderOptions();
  setStatus("Observe the rule and choose the next pattern.");
  state.timerId = setInterval(() => {
    state.timeLeft -= 1;
    timerEl.textContent = state.timeLeft;
    if (state.timeLeft <= 0) timeoutRound();
  }, 1000);
}

function chooseAnswer(token, button) {
  if (!state.active) return;
  clearInterval(state.timerId);
  state.active = false;
  const correct = token === state.current.answer;
  button.classList.add(correct ? "correct" : "wrong");
  if (correct) {
    const bonus = state.timeLeft;
    state.streak += 1;
    state.score += 10 + bonus + Math.min(state.streak * 2, 20);
    setStatus(`Correct! Rule: ${state.current.rule}.`, "success");
  } else {
    state.streak = 0;
    setStatus(`Not quite. Rule: ${state.current.rule}. Correct answer: ${labelForToken(state.current.answer)}.`, "error");
  }
  state.round += 1;
  updateBest();
  renderStats();
  renderInsights();
}

function timeoutRound() {
  clearInterval(state.timerId);
  state.active = false;
  state.streak = 0;
  state.round += 1;
  setStatus(`Time's up. Rule: ${state.current.rule}. Try the next round.`, "error");
  renderStats();
  renderInsights();
}

function updateBest() {
  best.score = Math.max(best.score, state.score);
  best.streak = Math.max(best.streak, state.streak);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(best));
}

function renderStats() {
  scoreEl.textContent = state.score;
  streakEl.textContent = state.streak;
  roundEl.textContent = state.round;
}

function renderInsights() {
  insightList.innerHTML = "";
  const insights = [
    ["Best Score", best.score],
    ["Best Streak", best.streak],
    ["Current Mode", modeSelect.options[modeSelect.selectedIndex].text]
  ];
  insights.forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "insight-item";
    item.innerHTML = `<strong>${value}</strong><span>${label}</span>`;
    insightList.appendChild(item);
  });
}

function resetSession() {
  clearInterval(state.timerId);
  state = { score: 0, streak: 0, round: 1, current: null, active: false, timeLeft: 15, timerId: null };
  timerEl.textContent = 15;
  sequenceEl.innerHTML = "";
  optionsEl.innerHTML = "";
  renderStats();
  renderInsights();
  setStatus("Session reset. Press Start Round to train again.");
}

startBtn.addEventListener("click", startRound);
resetBtn.addEventListener("click", resetSession);
modeSelect.addEventListener("change", resetSession);

renderStats();
renderInsights();
