// Jejak Kata — game logic.
// Tebak kata Indonesia 5 huruf dalam 6 giliran. Tiap kata punya petunjuk
// budaya; tebak benar dan kapalmu berlayar ke pulau berikutnya.
// Bantuan "Buka Huruf" mengungkap satu posisi huruf (maks 2 per ronde).
import { WORDS, VALID, ISLANDS } from "./words.js";

const ROWS = 6;
const COLS = 5;
const MAX_HINTS = 2;
const HINT_COST = 15;

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seedParam = params.get("seed");
const shot = params.get("shot");

function pickAnswer() {
  if (seedParam !== null) {
    const n = Math.abs(parseInt(seedParam, 10) || 0);
    return WORDS[n % WORDS.length];
  }
  return WORDS[Math.floor(Math.random() * WORDS.length)];
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- state ----
const state = {
  answer: pickAnswer(),
  guesses: [],          // { word, marks: ["hit"|"near"|"miss"][] }
  current: "",
  revealed: new Map(), // col -> letter, from hints
  hintsUsed: 0,
  status: "playing",   // playing | won | lost
  score: 0,
  streak: 0,
  islandsDone: 0,
  startedAt: Date.now(),
  timerId: 0,
};

function loadStats() {
  try {
    const s = JSON.parse(localStorage.getItem("tkn-stats") || "{}");
    state.score = s.score || 0;
    state.streak = s.streak || 0;
    state.islandsDone = s.islandsDone || 0;
  } catch { /* fresh start */ }
}
function saveStats() {
  try {
    localStorage.setItem("tkn-stats", JSON.stringify({
      score: state.score, streak: state.streak, islandsDone: state.islandsDone,
    }));
  } catch { /* storage unavailable */ }
}

// ---- scoring ----
function roundScore(guessesUsed) {
  return Math.max(20, 100 - (guessesUsed - 1) * 12) + state.streak * 10 - state.hintsUsed * HINT_COST;
}

// ---- evaluation (Wordle rules, duplicate-safe) ----
export function evaluate(guess, answer) {
  const marks = Array(COLS).fill("miss");
  const rest = {};
  for (let i = 0; i < COLS; i++) {
    if (guess[i] === answer[i]) marks[i] = "hit";
    else rest[answer[i]] = (rest[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < COLS; i++) {
    if (marks[i] === "hit") continue;
    if (rest[guess[i]] > 0) { marks[i] = "near"; rest[guess[i]]--; }
  }
  return marks;
}

// ---- rendering ----
const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

function buildBoard() {
  const board = $("board");
  board.innerHTML = "";
  for (let r = 0; r < ROWS; r++) {
    const row = document.createElement("div");
    row.className = "row";
    row.id = "row-" + r;
    for (let c = 0; c < COLS; c++) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.id = `tile-${r}-${c}`;
      row.appendChild(tile);
    }
    board.appendChild(row);
  }
}

function buildKeyboard() {
  const kb = $("keyboard");
  kb.innerHTML = "";
  KEY_ROWS.forEach((letters, ri) => {
    const row = document.createElement("div");
    row.className = "kb-row";
    if (ri === 2) {
      const enter = document.createElement("button");
      enter.className = "key wide";
      enter.textContent = "⏎";
      enter.dataset.key = "Enter";
      enter.addEventListener("click", () => pressKey("Enter"));
      row.appendChild(enter);
    }
    for (const ch of letters) {
      const b = document.createElement("button");
      b.className = "key";
      b.textContent = ch;
      b.id = "key-" + ch;
      b.dataset.key = ch;
      b.addEventListener("click", () => pressKey(ch));
      row.appendChild(b);
    }
    if (ri === 2) {
      const back = document.createElement("button");
      back.className = "key wide";
      back.textContent = "⌫";
      back.dataset.key = "Backspace";
      back.addEventListener("click", () => pressKey("Backspace"));
      row.appendChild(back);
    }
    kb.appendChild(row);
  });
}

function render() {
  // clue + island header
  $("clue").textContent = state.answer.p;
  $("cat").textContent = `${state.answer.c} · Pulau ${state.answer.i}`;
  $("score").textContent = state.score;
  $("streak").textContent = "🔥 " + state.streak;
  renderIslands();
  // board
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const tile = $(`tile-${r}-${c}`);
      tile.className = "tile";
      tile.textContent = "";
    }
  }
  state.guesses.forEach((g, r) => {
    for (let c = 0; c < COLS; c++) {
      const tile = $(`tile-${r}-${c}`);
      tile.textContent = g.word[c];
      tile.classList.add(g.marks[c]);
    }
  });
  if (state.status === "playing") {
    const r = state.guesses.length;
    // Merge hinted (revealed) letters with typed letters, in column order.
    let typed = 0;
    for (let c = 0; c < COLS; c++) {
      const tile = $(`tile-${r}-${c}`);
      if (state.revealed.has(c)) {
        tile.textContent = state.revealed.get(c);
        tile.classList.add("revealed");
      } else if (typed < state.current.length) {
        tile.textContent = state.current[typed++];
        tile.classList.add("filled");
      }
    }
    const active = $(`row-${r}`);
    if (active) active.classList.add("active");
  }
  // keyboard colours: best mark per letter
  const best = {};
  const rank = { miss: 1, near: 2, hit: 3 };
  state.guesses.forEach((g) => {
    for (let c = 0; c < COLS; c++) {
      const ch = g.word[c];
      if (!best[ch] || rank[g.marks[c]] > rank[best[ch]]) best[ch] = g.marks[c];
    }
  });
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const key = $("key-" + ch);
    if (!key) continue;
    key.classList.remove("hit", "near", "miss");
    if (best[ch]) key.classList.add(best[ch]);
  }
  // hint button
  const hintBtn = $("hint");
  hintBtn.disabled = state.status !== "playing" || state.hintsUsed >= MAX_HINTS;
  hintBtn.textContent = `🔍 Buka Huruf (−${HINT_COST} poin) · ${MAX_HINTS - state.hintsUsed} tersisa`;
  $("message").textContent = "";
}

function renderIslands() {
  const el = $("islands");
  el.innerHTML = "";
  const done = state.islandsDone % ISLANDS.length;
  const fullLoop = state.islandsDone > 0 && done === 0;
  ISLANDS.forEach((name, i) => {
    const isDone = fullLoop || i < done;
    const s = document.createElement("span");
    s.className = "island" + (isDone ? " done" : "");
    s.textContent = (isDone ? "✅ " : "🏝️ ") + name;
    el.appendChild(s);
  });
  const next = ISLANDS[state.islandsDone % ISLANDS.length];
  $("journey").textContent = state.islandsDone === 0
    ? "⛵ Berlayar dari Jawa — tebak kata untuk sampai ke pulau berikutnya!"
    : `⛵ ${state.islandsDone} pulau dijelajahi · Berikutnya: ${next}`;
}

function toast(msg) {
  const m = $("message");
  m.textContent = msg;
  m.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => m.classList.remove("show"), 2200);
}

// ---- input ----
function pressKey(k) {
  if (state.status !== "playing") return;
  if (k === "Enter") return submitGuess();
  if (k === "Backspace") {
    state.current = state.current.slice(0, -1);
    render();
    return;
  }
  if (/^[A-Z]$/.test(k) && state.current.length < COLS - state.revealed.size) {
    state.current += k;
    render();
  }
}

// The current row's full 5 letters: hinted columns + typed letters in order.
function currentWord() {
  const letters = [];
  let typed = 0;
  for (let c = 0; c < COLS; c++) {
    if (state.revealed.has(c)) letters.push(state.revealed.get(c));
    else if (typed < state.current.length) letters.push(state.current[typed++]);
    else return null; // incomplete
  }
  return letters.join("");
}

function submitGuess() {
  const word = currentWord();
  if (!word) { toast("Isi dulu 5 huruf!"); return; }
  if (!VALID.has(word)) { toast(`"${word}" bukan kata yang dikenal — coba kata lain.`); return; }
  const marks = evaluate(word, state.answer.w);
  state.guesses.push({ word, marks });
  state.current = "";
  if (word === state.answer.w) return endRound(true);
  if (state.guesses.length >= ROWS) return endRound(false);
  render();
}

function useHint() {
  if (state.status !== "playing" || state.hintsUsed >= MAX_HINTS) return;
  const hidden = [];
  for (let c = 0; c < COLS; c++) if (!state.revealed.has(c)) hidden.push(c);
  if (hidden.length === 0) return;
  const rng = seedParam !== null ? mulberry32(parseInt(seedParam, 10) + state.hintsUsed) : Math.random;
  const col = hidden[Math.floor(rng() * hidden.length)];
  state.revealed.set(col, state.answer.w[col]);
  state.hintsUsed++;
  toast(`Huruf ke-${col + 1} adalah "${state.answer.w[col]}" (−${HINT_COST} poin)`);
  render();
}

function endRound(won) {
  state.status = won ? "won" : "lost";
  if (won) {
    const pts = roundScore(state.guesses.length);
    state.score += pts;
    state.streak += 1;
    state.islandsDone += 1;
    saveStats();
    $("end-title").textContent = "🎉 Benar! Kata hari ini: " + state.answer.w;
    $("end-fact").textContent = "💡 " + state.answer.f;
    $("end-score").textContent = `+${pts} poin · ${state.guesses.length} tebakan · Streak ${state.streak}🔥`;
  } else {
    state.streak = 0;
    saveStats();
    $("end-title").textContent = "😢 Belum ketebak — jawabannya: " + state.answer.w;
    $("end-fact").textContent = "💡 " + state.answer.f;
    $("end-score").textContent = "Coba lagi — kata baru menanti di pulau berikutnya.";
  }
  render();
  $("end").classList.remove("hidden");
  $("share").focus();
}

function shareResult() {
  const emoji = { hit: "🟩", near: "🟨", miss: "⬜" };
  const grid = state.guesses.map((g) => g.marks.map((m) => emoji[m]).join("")).join("\n");
  const text = `Jejak Kata — ${state.answer.w}\n${state.answer.p}\n\n${grid}\n\nSkor: ${state.score} · Streak: ${state.streak}🔥`;
  const done = () => toast("Hasil disalin — bagikan ke temanmu!");
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, done);
  else toast(text);
}

function nextRound() {
  state.answer = pickAnswer();
  state.guesses = [];
  state.current = "";
  state.revealed = new Map();
  state.hintsUsed = 0;
  state.status = "playing";
  state.startedAt = Date.now();
  $("end").classList.add("hidden");
  render();
  startTimer();
}

function startTimer() {
  clearInterval(state.timerId);
  state.timerId = setInterval(() => {
    const s = Math.floor((Date.now() - state.startedAt) / 1000);
    $("timer").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }, 500);
}

// ---- screenshot staging (deterministic, like the flight game's shots) ----
function stageShot(name) {
  document.body.classList.add("shot");
  if (name === "play") {
    // Two staged guesses against BATIK (seed picks it): one miss, one near.
    state.answer = WORDS.find((x) => x.w === "BATIK");
    const g1 = evaluate("GUDEG", "BATIK");
    const g2 = evaluate("BATAK", "BATIK");
    state.guesses = [
      { word: "GUDEG", marks: g1 },
      { word: "BATAK", marks: g2 },
    ];
    state.current = "A";
    state.revealed.set(0, "B");
    render();
  } else if (name === "end") {
    state.answer = WORDS.find((x) => x.w === "BATIK");
    state.guesses = [
      { word: "GUDEG", marks: evaluate("GUDEG", "BATIK") },
      { word: "BATIK", marks: evaluate("BATIK", "BATIK") },
    ];
    state.score = 128;
    state.streak = 3;
    state.islandsDone = 2;
    endRound(true);
    $("end").classList.remove("hidden");
  } else {
    render();
  }
}

// ---- boot ----
loadStats();
buildBoard();
buildKeyboard();
$("start").addEventListener("click", () => {
  $("intro").classList.add("hidden");
  $("game").classList.remove("hidden");
  startTimer();
  render();
});
$("hint").addEventListener("click", useHint);
$("next").addEventListener("click", nextRound);
$("share").addEventListener("click", shareResult);
$("again").addEventListener("click", () => {
  $("end").classList.add("hidden");
  nextRound();
});
document.addEventListener("keydown", (e) => {
  if ($("intro").classList.contains("hidden")) {
    if (e.key === "Enter") pressKey("Enter");
    else if (e.key === "Backspace") pressKey("Backspace");
    else if (/^[a-zA-Z]$/.test(e.key)) pressKey(e.key.toUpperCase());
  } else if (e.key === "Enter" || e.key === " ") {
    $("start").click();
  }
});

if (shot) {
  if (shot === "start") {
    // Cover shot: show the intro screen (title + how to play), not the board.
    render();
  } else {
    $("intro").classList.add("hidden");
    $("game").classList.remove("hidden");
    stageShot(shot);
  }
} else {
  render();
}
