const VIEWBOX_SIZE = 320;
const baseCoords = [
  [40, 40], [160, 40], [280, 40],
  [40, 160], [160, 160], [280, 160],
  [40, 280], [160, 280], [280, 280]
];

const ADJACENT = {
  0: [1, 3, 4],
  1: [0, 2, 4],
  2: [1, 4, 5],
  3: [0, 4, 6],
  4: [0, 1, 2, 3, 5, 6, 7, 8],
  5: [2, 4, 8],
  6: [3, 4, 7],
  7: [4, 6, 8],
  8: [4, 5, 7]
};

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

const INITIAL_LINES = {
  p1: "0,1,2",
  p2: "6,7,8"
};

const STORAGE = {
  p1Img: "threeBeads_p1Img",
  p2Img: "threeBeads_p2Img",
  p1Color: "threeBeads_p1Color",
  p2Color: "threeBeads_p2Color"
};

const boardWrap = document.getElementById("board-wrap");
const nodesContainer = document.getElementById("nodes");
const statusText = document.getElementById("status");
const turnDot = document.getElementById("turn-dot");
const winLine = document.getElementById("win-line");
const modeSelect = document.getElementById("mode-select");
const p1ColorInput = document.getElementById("p1-color");
const p2ColorInput = document.getElementById("p2-color");
const p1ImgInput = document.getElementById("p1-img-input");
const p2ImgInput = document.getElementById("p2-img-input");
const clearImgBtn = document.getElementById("clear-img-btn");
const restartBtn = document.getElementById("restart-btn");

let board = [];
let currentTurn = "p1";
let selectedIndex = null;
let gameOver = false;
let winningLine = null;
let botTimer = null;

function getScaledCoords() {
  const size = boardWrap.clientWidth || VIEWBOX_SIZE;
  const scale = size / VIEWBOX_SIZE;
  const nodePx = Math.max(38, Math.min(54, Math.round(48 * scale)));
  document.documentElement.style.setProperty("--node-size", `${nodePx}px`);
  return baseCoords.map(([x, y]) => [x * scale, y * scale]);
}

function applyTheme() {
  const p1Color = localStorage.getItem(STORAGE.p1Color) || "#ef4444";
  const p2Color = localStorage.getItem(STORAGE.p2Color) || "#1e293b";
  const p1Img = localStorage.getItem(STORAGE.p1Img);
  const p2Img = localStorage.getItem(STORAGE.p2Img);

  p1ColorInput.value = p1Color;
  p2ColorInput.value = p2Color;

  const root = document.documentElement.style;
  root.setProperty("--p1-color", p1Color);
  root.setProperty("--p2-color", p2Color);

  root.setProperty(
    "--p1-bg",
    p1Img
      ? `url("${p1Img}")`
      : `radial-gradient(circle at 30% 28%, rgba(255, 255, 255, 0.45), ${p1Color} 62%)`
  );
  root.setProperty(
    "--p2-bg",
    p2Img
      ? `url("${p2Img}")`
      : `radial-gradient(circle at 30% 28%, rgba(255, 255, 255, 0.35), ${p2Color} 65%)`
  );
}

function handleImageUpload(input, key) {
  const file = input.files && input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      localStorage.setItem(key, reader.result);
      applyTheme();
    } catch {
      alert("ပုံဖိုင် အရွယ်အစား ကြီးနေလို့ သိမ်းမရပါ။ Color Picker ကို သုံးကြည့်ပါ။");
    }
  };
  reader.readAsDataURL(file);
}

function initGame() {
  clearTimeout(botTimer);
  board = [
    "p1", "p1", "p1",
    null, null, null,
    "p2", "p2", "p2"
  ];
  currentTurn = "p1";
  selectedIndex = null;
  gameOver = false;
  winningLine = null;
  winLine.classList.remove("active");
  winLine.style.opacity = "0";
  updateStatus();
  render();
}

function updateStatus() {
  turnDot.style.background = currentTurn === "p1" ? "var(--p1-bg)" : "var(--p2-bg)";
  if (!gameOver) {
    const label = currentTurn === "p1"
      ? "Player 1"
      : (modeSelect.value === "bot" ? "Bot (Player 2)" : "Player 2");
    statusText.textContent = `အလှည့်: ${label}`;
  }
}

function render() {
  const scaledCoords = getScaledCoords();
  nodesContainer.innerHTML = "";
  const validHints = selectedIndex !== null ? ADJACENT[selectedIndex] : [];

  board.forEach((piece, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "node";
    btn.style.left = `${scaledCoords[idx][0]}px`;
    btn.style.top = `${scaledCoords[idx][1]}px`;

    if (piece) btn.classList.add(piece);
    if (idx === selectedIndex) btn.classList.add("selected");
    if (selectedIndex !== null && piece === null && validHints.includes(idx)) {
      btn.classList.add("hint");
    }
    if (winningLine && winningLine.includes(idx)) {
      btn.classList.add("win-piece");
    }

    btn.addEventListener("click", () => handleClick(idx));
    nodesContainer.appendChild(btn);
  });

  if (winningLine) {
    showWinLine(winningLine);
  }
}

function findWinLine(player) {
  const blockedKey = INITIAL_LINES[player];

  return WIN_LINES.find((line) => {
    const allMatch = line.every((idx) => board[idx] === player);
    if (!allMatch) return false;

    const key = [...line].sort((a, b) => a - b).join(",");
    return key !== blockedKey;
  }) || null;
}

function showWinLine(line) {
  const [startIdx, , endIdx] = line;
  winLine.setAttribute("x1", baseCoords[startIdx][0]);
  winLine.setAttribute("y1", baseCoords[startIdx][1]);
  winLine.setAttribute("x2", baseCoords[endIdx][0]);
  winLine.setAttribute("y2", baseCoords[endIdx][1]);
  winLine.parentNode.appendChild(winLine);
  winLine.style.opacity = "1";
  winLine.classList.add("active");
}

function performMove(fromIdx, toIdx) {
  board[toIdx] = currentTurn;
  board[fromIdx] = null;
  selectedIndex = null;

  const line = findWinLine(currentTurn);
  if (line) {
    gameOver = true;
    winningLine = line;
    render();
    showWinLine(line);
    const winner = currentTurn === "p1" ? "Player 1" : "Player 2";
    statusText.textContent = `🏆 ${winner} အဆက်သုံးခုတန်းပြီး အနိုင်ရသွားပါပြီ!`;
    return;
  }

  currentTurn = currentTurn === "p1" ? "p2" : "p1";
  updateStatus();
  render();

  if (modeSelect.value === "bot" && currentTurn === "p2" && !gameOver) {
    botTimer = setTimeout(makeBotMove, 450);
  }
}

function handleClick(idx) {
  if (gameOver) return;
  if (modeSelect.value === "bot" && currentTurn === "p2") return;

  if (board[idx] === currentTurn) {
    selectedIndex = selectedIndex === idx ? null : idx;
    render();
    return;
  }

  if (selectedIndex !== null && board[idx] === null) {
    if (!ADJACENT[selectedIndex].includes(idx)) return;
    performMove(selectedIndex, idx);
  }
}

function getAllMoves(player) {
  const moves = [];
  board.forEach((piece, from) => {
    if (piece !== player) return;
    ADJACENT[from].forEach((to) => {
      if (board[to] === null) moves.push([from, to]);
    });
  });
  return moves;
}

function makeBotMove() {
  const moves = getAllMoves("p2");
  if (!moves.length) return;

  for (const [from, to] of moves) {
    board[to] = "p2";
    board[from] = null;
    const wins = Boolean(findWinLine("p2"));
    board[from] = "p2";
    board[to] = null;
    if (wins) {
      performMove(from, to);
      return;
    }
  }

  const p1Moves = getAllMoves("p1");
  const urgentTargets = new Set();
  for (const [rFrom, rTo] of p1Moves) {
    board[rTo] = "p1";
    board[rFrom] = null;
    if (findWinLine("p1")) urgentTargets.add(rTo);
    board[rFrom] = "p1";
    board[rTo] = null;
  }

  const blockingMoves = moves.filter(([, to]) => urgentTargets.has(to));
  const chosen = blockingMoves.length
    ? blockingMoves[Math.floor(Math.random() * blockingMoves.length)]
    : moves[Math.floor(Math.random() * moves.length)];

  performMove(chosen[0], chosen[1]);
}

p1ColorInput.addEventListener("input", () => {
  localStorage.removeItem(STORAGE.p1Img);
  localStorage.setItem(STORAGE.p1Color, p1ColorInput.value);
  applyTheme();
});

p2ColorInput.addEventListener("input", () => {
  localStorage.removeItem(STORAGE.p2Img);
  localStorage.setItem(STORAGE.p2Color, p2ColorInput.value);
  applyTheme();
});

p1ImgInput.addEventListener("change", () => handleImageUpload(p1ImgInput, STORAGE.p1Img));
p2ImgInput.addEventListener("change", () => handleImageUpload(p2ImgInput, STORAGE.p2Img));

clearImgBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE.p1Img);
  localStorage.removeItem(STORAGE.p2Img);
  p1ImgInput.value = "";
  p2ImgInput.value = "";
  applyTheme();
});

modeSelect.addEventListener("change", initGame);
restartBtn.addEventListener("click", initGame);

if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(() => render()).observe(boardWrap);
} else {
  window.addEventListener("resize", render);
}

applyTheme();
initGame();
