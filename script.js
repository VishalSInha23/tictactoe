const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6], // diagonals
];

// --- Rules ---

// A board is an array of 9 cells, each 'X', 'O' or null. X always moves first.
const createBoard = () => Array(9).fill(null);

const opponentOf = (mark) => (mark === 'X' ? 'O' : 'X');

const openCells = (board) => board.flatMap((mark, cell) => (mark ? [] : [cell]));

const place = (board, cell, mark) => board.with(cell, mark);

const winningLine = (board) =>
  LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);

const isOver = (board) => Boolean(winningLine(board)) || openCells(board).length === 0;

// --- Computer player (minimax) ---

const knownScores = new Map();

// Best result `mark` can force when it is their turn: positive is a win, 0 a draw, negative a loss.
// Results reached with more cells still open score further from 0, so the computer wins as early
// and loses as late as it can.
function scoreFor(board, mark) {
  const key = board.map((cell) => cell ?? '-').join('');
  if (knownScores.has(key)) return knownScores.get(key);

  const open = openCells(board);
  let score = 0;
  if (winningLine(board)) {
    score = -(open.length + 1); // the opponent has just completed a line
  } else if (open.length > 0) {
    score = Math.max(...open.map((cell) => scoreAfter(board, cell, mark)));
  }

  knownScores.set(key, score);
  return score;
}

// What is good for the opponent is equally bad for `mark`, hence the minus sign.
const scoreAfter = (board, cell, mark) => -scoreFor(place(board, cell, mark), opponentOf(mark));

function bestMove(board, mark) {
  const target = scoreFor(board, mark);
  return openCells(board).find((cell) => scoreAfter(board, cell, mark) === target);
}

// --- Page ---

const setupView = document.querySelector('.setup');
const gameView = document.querySelector('.game');
const statusText = document.querySelector('.status');
const cellButtons = [...document.querySelectorAll('.cell')];

let board = createBoard();
let humanMark = 'X';

function startGame(mark) {
  board = createBoard();
  humanMark = mark;
  if (humanMark === 'O') playComputer();
  render();
}

function playHuman(cell) {
  board = place(board, cell, humanMark);
  if (!isOver(board)) playComputer();
  render();
}

function playComputer() {
  const mark = opponentOf(humanMark);
  board = place(board, bestMove(board, mark), mark);
}

function statusMessage(line) {
  if (line) return board[line[0]] === humanMark ? 'You win!' : 'You lose!';
  return isOver(board) ? 'Draw!' : 'Your turn';
}

function render() {
  const line = winningLine(board);
  const over = isOver(board);

  setupView.hidden = true;
  gameView.hidden = false;
  statusText.textContent = statusMessage(line);

  cellButtons.forEach((button, cell) => {
    button.textContent = board[cell] ?? '';
    button.disabled = over || board[cell] !== null;
    button.classList.toggle('winning', Boolean(line?.includes(cell)));
    button.setAttribute('aria-label', `Cell ${cell + 1}, ${board[cell] ?? 'empty'}`);
  });
}

function showSetup() {
  setupView.hidden = false;
  gameView.hidden = true;
}

document.querySelectorAll('[data-mark]').forEach((button) => {
  button.addEventListener('click', () => startGame(button.dataset.mark));
});
cellButtons.forEach((button, cell) => {
  button.addEventListener('click', () => playHuman(cell));
});
document.querySelector('.replay').addEventListener('click', showSetup);
