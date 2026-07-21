const MAX_SLOTS = 8;
const COLUMN_COUNT = 4;
const CARD_VALUES = [2, 4, 8, 16, 32];
const WIN_VALUE = 2048;
const ASSETS_PATH = "assets/";

const gameState = {
  columns: [],
  currentCard: 0,
  score: 0,
  isGameOver: false,
  isDefeatImminent: false,
};

const scoreEl = document.getElementById("score");
const currentCardEl = document.getElementById("current-card");
const restartBtn = document.getElementById("btn-restart");
const gameStatusEl = document.getElementById("game-status");
const columnEls = document.querySelectorAll(".column");
const appEl = document.querySelector(".app");

function createEmptyColumns() {
  return Array.from({ length: COLUMN_COUNT }, () => []);
}

function generateRandomCard() {
  const index = Math.floor(Math.random() * CARD_VALUES.length);
  return CARD_VALUES[index];
}

function getCardImagePath(value) {
  if (!value) {
    return `${ASSETS_PATH}cartaVacia.png`;
  }

  const cardIndex = Math.log2(value);
  return `${ASSETS_PATH}carta${cardIndex}.png`;
}

function createCardImage(value) {
  const img = document.createElement("img");
  img.src = getCardImagePath(value);
  img.alt = value ? `Carta ${value}` : "Espacio vacío";
  img.className = "card-img";
  img.draggable = false;
  return img;
}

function isColumnFull(columnIndex) {
  return gameState.columns[columnIndex].length >= MAX_SLOTS;
}

function countAvailableSlots() {
  return gameState.columns.reduce(
    (total, column) => total + (MAX_SLOTS - column.length),
    0
  );
}

function hasAvailableMoves() {
  return gameState.columns.some((column) => column.length < MAX_SLOTS);
}

/**
 * RESOLUCIÓN RECURSIVA DE FUSIONES
 * --------------------------------
 * Cada columna es una pila donde el índice 0 es la base y el último índice
 * es la carta superior (la más recientemente depositada).
 *
 * Cuando el jugador suelta una carta, esta queda en la cima. La fusión ocurre
 * únicamente entre la carta recién colocada (cima) y la carta inmediatamente
 * inferior (la antigua "carta superior" de la columna).
 *
 * Regla de fusión:
 *   Si valor(cima) === valor(debajo)  →  se eliminan ambas y se inserta
 *   una sola carta con valor duplicado (2 + 2 = 4, 4 + 4 = 8, etc.).
 *
 * Recursividad (reacción en cadena):
 *   Tras crear la carta fusionada en la cima, esa carta se convierte en la
 *   nueva "cima" y se vuelve a evaluar contra su vecino inferior. Si también
 *   coinciden, el proceso se repite. La recursión termina cuando:
 *     1. La columna tiene menos de 2 cartas (caso base: nada que fusionar).
 *     2. La cima y su vecino inferior tienen valores distintos (cadena rota).
 *     3. La fusión produce 2048 → la columna entera se limpia (regla especial).
 *
 * Ejemplo de cadena:
 *   Columna: [2, 4, 4]  →  depositas 4  →  [2, 4, 4, 4]
 *   Paso 1: fusionan los dos 4 superiores → [2, 4, 8]
 *   Paso 2 (recursivo): 8 ≠ 4 → fin de la cadena.
 *
 *   Columna: [4, 4]  →  depositas 4  →  [4, 4, 4]
 *   Paso 1: 4 + 4 → 8        →  [4, 8]
 *   Paso 2: 8 ≠ 4            →  fin.
 *
 * @param {number} columnIndex - Índice de la columna (0-3) a evaluar.
 * @returns {void}
 */
function resolveMerges(columnIndex) {
  const column = gameState.columns[columnIndex];

  // Caso base: se necesitan al menos dos cartas para comparar cima vs. inferior.
  if (column.length < 2) {
    return;
  }

  const topIndex = column.length - 1;
  const belowIndex = topIndex - 1;
  const topValue = column[topIndex];
  const belowValue = column[belowIndex];

  // Caso base: sin igualdad numérica no hay fusión ni cadena posible.
  if (topValue !== belowValue) {
    return;
  }

  // Fusionar: retirar las dos cartas iguales y calcular el valor resultante.
  column.pop();
  column.pop();
  const mergedValue = topValue * 2;

  gameState.score += mergedValue;

  // Regla de limpieza: alcanzar 2048 vacía la columna por completo.
  if (mergedValue === WIN_VALUE) {
    column.length = 0;
    return;
  }

  // Insertar la carta fusionada en la cima y propagar la cadena hacia abajo.
  column.push(mergedValue);
  resolveMerges(columnIndex);
}

function updateGameStatus() {
  const availableSlots = countAvailableSlots();

  gameState.isGameOver = !hasAvailableMoves();
  gameState.isDefeatImminent = !gameState.isGameOver && availableSlots === 1;

  appEl.classList.toggle("app--game-over", gameState.isGameOver);
  appEl.classList.toggle("app--defeat-imminent", gameState.isDefeatImminent);

  if (gameState.isGameOver) {
    gameStatusEl.hidden = false;
    gameStatusEl.textContent = "Derrota: no hay movimientos posibles.";
    gameStatusEl.dataset.status = "game-over";
    return;
  }

  if (gameState.isDefeatImminent) {
    gameStatusEl.hidden = false;
    gameStatusEl.textContent = "Derrota inminente: solo queda un espacio libre.";
    gameStatusEl.dataset.status = "defeat-imminent";
    return;
  }

  gameStatusEl.hidden = true;
  gameStatusEl.textContent = "";
  gameStatusEl.dataset.status = "";
}

function renderScore() {
  scoreEl.textContent = String(gameState.score);
}

function renderCurrentCard() {
  currentCardEl.replaceChildren(createCardImage(gameState.currentCard));
}

function renderColumns() {
  columnEls.forEach((columnEl, columnIndex) => {
    const slots = columnEl.querySelectorAll(".slot");
    const column = gameState.columns[columnIndex];
    const isFull = column.length >= MAX_SLOTS;

    columnEl.classList.toggle("column--full", isFull);
    columnEl.classList.toggle("column--disabled", gameState.isGameOver);

    slots.forEach((slot, slotIndex) => {
      const value = column[slotIndex] ?? 0;
      slot.replaceChildren(createCardImage(value));
    });
  });
}

function render() {
  renderScore();
  renderCurrentCard();
  renderColumns();
  updateGameStatus();
}

function placeCardInColumn(columnIndex) {
  if (gameState.isGameOver || isColumnFull(columnIndex)) {
    return;
  }

  gameState.columns[columnIndex].push(gameState.currentCard);
  resolveMerges(columnIndex);
  gameState.currentCard = generateRandomCard();
  render();
}

function setupColumnListeners() {
  columnEls.forEach((columnEl, columnIndex) => {
    columnEl.addEventListener("click", () => {
      placeCardInColumn(columnIndex);
    });
  });
}

function initGame() {
  gameState.columns = createEmptyColumns();
  gameState.currentCard = generateRandomCard();
  gameState.score = 0;
  gameState.isGameOver = false;
  gameState.isDefeatImminent = false;
  render();
}

restartBtn.addEventListener("click", initGame);

setupColumnListeners();
initGame();
