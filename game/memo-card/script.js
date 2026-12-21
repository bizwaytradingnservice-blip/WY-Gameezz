const allEmojis = [
  "🍎", "🍌", "🍇", "🍉", "🍓", "🍒",
  "🥝", "🍍", "🍑", "🥭", "🍋", "🍊"
];

const gameBoard = document.getElementById("game-board");
const movesText = document.getElementById("moves");
const levelText = document.getElementById("level");
const restartBtn = document.getElementById("restart-btn");

let currentLevel = 1;
let currentPairs = 0;
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let moves = 0;
let matchedPairs = 0;

function createBoard() {
  gameBoard.innerHTML = "";
  levelText.innerText = currentLevel;

  let columns = 4;
  if (currentLevel === 1) {
    currentPairs = 2;  // 2x2
    columns = 2;
  } else if (currentLevel === 2) {
    currentPairs = 8;  // 4x4
    columns = 4;
  } else {
    currentPairs = 12; // 6x4 (ဖုန်းမှာ 4 ကော်လံထားချင်ရင် columns = 4 လို့ ပြောင်းလို့ရတယ်)
    columns = 6;
  }

  gameBoard.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;

  const selectedEmojis = allEmojis.slice(0, currentPairs);
  const gameEmojis = [...selectedEmojis, ...selectedEmojis].sort(() => Math.random() - 0.5);

  for (let i = 0; i < gameEmojis.length; i++) {
    const card = document.createElement("button");
    card.type = "button";
    card.classList.add("card");
    card.dataset.emoji = gameEmojis[i];
    card.innerText = "?";
    card.addEventListener("click", flipCard);
    gameBoard.appendChild(card);
  }
}

function flipCard() {
  if (lockBoard || this === firstCard || this.classList.contains("flipped")) return;

  this.classList.add("flipped");
  this.innerText = this.dataset.emoji;

  if (!firstCard) {
    firstCard = this;
  } else {
    secondCard = this;
    moves++;
    movesText.innerText = moves;
    checkMatch();
  }
}

function checkMatch() {
  if (firstCard.dataset.emoji === secondCard.dataset.emoji) {
    matchedPairs++;
    resetBoard();

    if (matchedPairs === currentPairs) {
      setTimeout(() => {
        if (currentLevel < 3) {
          alert(`🎉 Level ${currentLevel} အောင်မြင်ပါတယ်! Level ${currentLevel + 1} ကို ဆက်သွားပါမယ်။`);
          currentLevel++;
          moves = 0;
          matchedPairs = 0;
          movesText.innerText = moves;
          createBoard();
        } else {
          alert("🏆 ဂုဏ်ယူပါတယ်! Level အားလုံးကို အောင်မြင်စွာ ဆော့ပြီးသွားပါပြီ။");
        }
      }, 400);
    }
  } else {
    lockBoard = true;
    setTimeout(() => {
      firstCard.classList.remove("flipped");
      firstCard.innerText = "?";
      secondCard.classList.remove("flipped");
      secondCard.innerText = "?";
      resetBoard();
    }, 800);
  }
}

function resetBoard() {
  firstCard = null;
  secondCard = null;
  lockBoard = false;
}

function restartGame() {
  currentLevel = 1;
  moves = 0;
  matchedPairs = 0;
  movesText.innerText = moves;
  resetBoard();
  createBoard();
}

restartBtn.addEventListener("click", restartGame);
createBoard();
