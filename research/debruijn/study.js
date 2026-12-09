"use strict";

const themeButton = document.querySelector(".theme-toggle");
try { if (localStorage.getItem("moon-key-theme") === "dark") document.documentElement.dataset.theme = "dark"; } catch {}
function syncTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  themeButton.setAttribute("aria-pressed", String(dark));
  themeButton.setAttribute("aria-label", dark ? "밝은 테마로 전환" : "어두운 테마로 전환");
  themeButton.firstChild.textContent = dark ? "Light " : "Dark ";
}
syncTheme();
themeButton.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("moon-key-theme", next); } catch {}
  syncTheme();
});

const letters = ["A", "C", "G", "T"];
const words = letters.flatMap(a => letters.map(b => a + b));
const svg = document.getElementById("graph");
const grid = document.getElementById("word-grid");
const ns = "http://www.w3.org/2000/svg";
const positions = Object.fromEntries(words.map((word, i) => {
  const angle = -Math.PI / 2 + (2 * Math.PI * i / words.length);
  return [word, { x: 320 + 242 * Math.cos(angle), y: 270 + 220 * Math.sin(angle) }];
}));
const hubs = { A: {x: 320, y: 165}, C: {x: 425, y: 270}, G: {x: 320, y: 375}, T: {x: 215, y: 270} };
function element(name, attrs, parent) {
  const item = document.createElementNS(ns, name);
  for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, String(value));
  parent.appendChild(item);
  return item;
}
const defs = element("defs", {}, svg);
const marker = element("marker", {id: "tip", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse"}, defs);
element("path", {d: "M 0 0 L 10 5 L 0 10 z", class: "arrow-tip"}, marker);
const lineLayer = element("g", {"aria-hidden": "true"}, svg);
const nodeLayer = element("g", {"aria-hidden": "true"}, svg);
const lines = [];
for (const word of words) {
  const p = positions[word], fromHub = hubs[word[0]], toHub = hubs[word[1]];
  for (const [kind, start, end] of [["incoming", p, toHub], ["outgoing", fromHub, p]]) {
    const dx = end.x - start.x, dy = end.y - start.y, length = Math.hypot(dx, dy);
    const startRadius = kind === "incoming" ? 20 : 24, endRadius = kind === "incoming" ? 26 : 22;
    const line = element("line", {x1: start.x + dx / length * startRadius, y1: start.y + dy / length * startRadius, x2: end.x - dx / length * endRadius, y2: end.y - dy / length * endRadius, class: "graph-edge"}, lineLayer);
    lines.push({word, kind, line});
  }
}
const nodes = new Map();
for (const word of words) {
  const p = positions[word];
  const group = element("g", {class: "graph-word"}, nodeLayer);
  element("circle", {cx: p.x, cy: p.y, r: 20}, group);
  element("text", {x: p.x, y: p.y, "text-anchor": "middle", "dominant-baseline": "central"}, group).textContent = word;
  nodes.set(word, group);
}
const hubNodes = new Map();
for (const letter of letters) {
  const p = hubs[letter], group = element("g", {class: "graph-hub"}, nodeLayer);
  element("circle", {cx: p.x, cy: p.y, r: 24}, group);
  element("text", {x: p.x, y: p.y, "text-anchor": "middle", "dominant-baseline": "central"}, group).textContent = letter;
  hubNodes.set(letter, group);
}
const buttons = new Map();
for (const word of words) {
  const button = document.createElement("button");
  button.type = "button"; button.textContent = word;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => selectWord(word));
  grid.appendChild(button); buttons.set(word, button);
}
function selectWord(word) {
  const shared = word[1], next = letters.map(letter => shared + letter);
  for (const [label, button] of buttons) button.setAttribute("aria-pressed", String(label === word));
  for (const [label, node] of nodes) {
    node.classList.toggle("is-start", label === word);
    node.classList.toggle("is-next", next.includes(label));
  }
  for (const [label, node] of hubNodes) node.classList.toggle("is-selected", label === shared);
  for (const {word: label, kind, line} of lines) {
    const active = kind === "incoming" ? label === word : next.includes(label);
    line.classList.toggle("is-active", active);
    if (active) line.setAttribute("marker-end", "url(#tip)"); else line.removeAttribute("marker-end");
  }
  document.getElementById("path-summary").textContent = `${word} → ${shared} → ${next.join(" · ")}`;
  document.getElementById("path-explanation").textContent = `${word}의 마지막 글자 ${shared}가 다음 서열의 첫 글자가 됩니다.`;
  document.getElementById("graph-desc").textContent = `선택된 ${word}는 공통 염기 ${shared}를 지나 ${next.join(", ")}로 이어집니다.`;
}
selectWord("AC");
