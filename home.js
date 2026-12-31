import { config } from "./config.js";
document.querySelectorAll("[data-link]").forEach(el => {
  const link = config[el.dataset.link];
  if (typeof link === "string" && link.startsWith("https://")) el.href = link;
});
const menu = document.getElementById("menu-toggle");
const nav = document.getElementById("navigation");
function closeMenu() { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); }
menu.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menu.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", e => { if (e.target.closest("a")) closeMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
const passage = "Progress begins with one deliberate keystroke.";
const input = document.getElementById("demo-input");
const display = document.getElementById("demo-passage");
const kbd = document.getElementById("demo-keyboard");
const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm", " "];
const keyMap = new Map();
for (const row of rows) {
  const keyRow = document.createElement("div");
  keyRow.className = "key-row";
  for (const key of row) {
    const node = document.createElement("span");
    node.textContent = key === " " ? "SPACE" : key.toUpperCase();
    node.className = key === " " ? "key space" : "key";
    keyMap.set(key, node); keyRow.append(node);
  }
  kbd.append(keyRow);
}
input.maxLength = passage.length;
let start = 0;
function number(el, value, suffix) {
  el.replaceChildren(document.createTextNode(String(value) + (suffix === "WPM" ? " " : "")));
  const small = document.createElement("small"); small.textContent = suffix; el.append(small);
}
function update() {
  const typed = input.value;
  const length = Math.min(typed.length, passage.length);
  let correct = 0;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < passage.length; i++) {
    const span = document.createElement("span");
    span.textContent = passage[i];
    if (i < length) {
      const ok = passage[i] === typed[i];
      if (ok) correct++;
      span.className = ok ? "correct" : "wrong";
    } else if (i === length) span.className = "current";
    frag.append(span);
  }
  display.replaceChildren(frag);
  for (const node of keyMap.values()) node.classList.remove("active");
  keyMap.get(passage[length]?.toLowerCase())?.classList.add("active");
  const elapsed = start ? Math.max((performance.now() - start) / 1000, 1) : 0;
  const wpm = elapsed && length ? Math.round(correct / 5 * 60 / elapsed) : 0;
  const accuracy = length ? Math.round(correct / length * 100) : 100;
  const progress = Math.round(length / passage.length * 100);
  number(document.getElementById("demo-wpm"), wpm, "WPM");
  number(document.getElementById("demo-accuracy"), accuracy, "%");
  number(document.getElementById("demo-progress"), progress, "%");
  document.getElementById("demo-bar").style.width = progress + "%";
  document.getElementById("demo-status").textContent = progress === 100
    ? (accuracy === 100 ? "Great work! Explore the full app for guided lessons." : "Nice effort! Retry to improve your accuracy.")
    : length ? "Keep going — focus on accuracy first." : "Try the mini demo. Your input stays on this page.";
}
input.addEventListener("beforeinput", () => { if (!start) start = performance.now(); });
input.addEventListener("input", () => { if (!start && input.value) start = performance.now(); if (!input.value) start = 0; update(); });
document.getElementById("demo-reset").addEventListener("click", () => { start = 0; input.value = ""; update(); input.focus(); });
update();
const content = {
  learn: {label:"LEARNING WORKSPACE",html:'<h3>Start with the home row.</h3><p>Use guided drills to build accuracy before chasing speed.</p><div class="lesson-list"><div><span>01</span><strong>Home row: F &amp; J</strong><b>Complete</b></div><div><span>02</span><strong>Home row: A S D F</strong><b>Practice</b></div><div><span>03</span><strong>Home row: J K L ;</strong><b>Next</b></div></div>'},
  practice: {label:"PRACTICE WORKSPACE",html:'<h3>Build speed without rushing.</h3><p>Choose a focused exercise or set a personal accuracy goal.</p><div class="exercise-preview"><div class="metric-row"><div><small>Speed</small><strong>42</strong></div><div><small>Accuracy</small><strong>96%</strong></div><div><small>Time left</small><strong>32s</strong></div></div><p>steady practice builds confidence</p><div class="mini-track"><span></span></div></div>'},
  analyze: {label:"SMART TRAINING",html:'<h3>See where you can improve.</h3><p>Review mistakes, key accuracy and recent weak spots. Practice the keys that need more attention.</p><div class="weak-row"><span class="weak">R</span><span>E</span><span class="mid">W</span><span>T</span><span class="weak">O</span><span>A</span></div><div class="lesson-list"><div><span>01</span><strong>Targeted R and O drill</strong><b>Revise</b></div></div>'},
  master: {label:"PROGRESS ANALYTICS",html:'<h3>Measure your improvement.</h3><p>Review past sessions, compare personal records and build toward your goals.</p><div class="metric-row"><div><small>Personal best</small><strong>58</strong></div><div><small>Avg. accuracy</small><strong>97%</strong></div><div><small>Sessions</small><strong>18</strong></div></div><div class="trend" aria-label="Illustrative improvement chart"><div class="trend-1"></div><div class="trend-2"></div><div class="trend-3"></div><div class="trend-4"></div><div class="trend-5"></div><div class="trend-6"></div><div class="trend-7"></div></div>'}
};
const tabs = [...document.querySelectorAll(".journey-tab")];
function activate(tab, focus = false) {
  const data = content[tab.dataset.tab]; if (!data) return;
  tabs.forEach(el => { const active = tab === el; el.classList.toggle("active", active); el.setAttribute("aria-selected", String(active)); el.tabIndex = active ? 0 : -1; });
  document.getElementById("journey-panel").setAttribute("aria-labelledby", tab.id);
  document.querySelector(".preview-label").textContent = data.label;
  // These are fixed markup strings defined above, not visitor input.
  document.getElementById("journey-content").innerHTML = data.html;
  if (focus) tab.focus();
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => activate(tab));
  tab.addEventListener("keydown", e => {
    let target;
    if (["ArrowRight","ArrowDown"].includes(e.key)) target = tabs[(i + 1) % tabs.length];
    if (["ArrowLeft","ArrowUp"].includes(e.key)) target = tabs[(i + tabs.length - 1) % tabs.length];
    if (e.key === "Home") target = tabs[0];
    if (e.key === "End") target = tabs.at(-1);
    if (target) { e.preventDefault(); activate(target, true); }
  });
});
