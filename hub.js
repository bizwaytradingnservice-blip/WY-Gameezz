const cards = document.querySelectorAll(".game-card");
const modal = document.getElementById("playerModal");
const frame = document.getElementById("gameFrame");
const titleEl = document.getElementById("playerTitle");
const backBtn = document.getElementById("backBtn");
const reloadBtn = document.getElementById("reloadGameBtn");

let currentUrl = "";

function openGame(url, title) {
  currentUrl = url;
  titleEl.textContent = title;
  frame.src = url;
  modal.hidden = false;
  history.pushState({ game: url }, "", `#game`);
}

function closeGame() {
  modal.hidden = true;
  frame.src = "about:blank";
  currentUrl = "";
}

cards.forEach((card) => {
  card.addEventListener("click", () => {
    openGame(card.dataset.game, card.dataset.title);
  });
});

backBtn.addEventListener("click", () => {
  if (history.state && history.state.game) {
    history.back();
  } else {
    closeGame();
  }
});

reloadBtn.addEventListener("click", () => {
  if (currentUrl) frame.src = currentUrl;
});

window.addEventListener("popstate", () => {
  if (!modal.hidden) closeGame();
});