// grid dimensions
const ROWS = 10;
const COLS = 10;

let mode = 'wall'; // 'wall', 'start', 'end'
const gridEl = document.getElementById('grid');
const msgEl = document.getElementById('msg');

let grid = []; // 0 empty, 1 wall
let start = [0, 0];
let end = [ROWS - 1, COLS - 1];

// create grid DOM and data
function initGrid() {
  gridEl.innerHTML = '';
  grid = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.addEventListener('click', onCellClick);
      gridEl.appendChild(cell);
      row.push(0);
    }
    grid.push(row);
  }
  setStart(start[0], start[1]);
  setEnd(end[0], end[1]);
  showMsg('Click cells to add walls. Choose "Set Start" or "Set End" to place them.');
}

function onCellClick(ev) {
  const r = parseInt(this.dataset.r);
  const c = parseInt(this.dataset.c);
  if (mode === 'wall') {
    // toggle wall, but don't allow overriding start/end
    if (!isStart(r, c) && !isEnd(r, c)) {
      grid[r][c] = grid[r][c] === 1 ? 0 : 1;
      this.classList.toggle('wall', grid[r][c] === 1);
      this.classList.remove('path');
    }
  } else if (mode === 'start') {
    if (!isEnd(r, c)) {
      clearStart();
      setStart(r, c);
    }
  } else if (mode === 'end') {
    if (!isStart(r, c)) {
      clearEnd();
      setEnd(r, c);
    }
  }
}

function isStart(r,c){ return start[0] === r && start[1] === c; }
function isEnd(r,c){ return end[0] === r && end[1] === c; }

function setStart(r,c){
  start = [r,c];
  const el = getCellEl(r,c);
  el.classList.add('start');
  el.classList.remove('wall','path');
}

function setEnd(r,c){
  end = [r,c];
  const el = getCellEl(r,c);
  el.classList.add('end');
  el.classList.remove('wall','path');
}

function clearStart(){
  const [r,c] = start;
  const el = getCellEl(r,c);
  el.classList.remove('start');
}

function clearEnd(){
  const [r,c] = end;
  const el = getCellEl(r,c);
  el.classList.remove('end');
}

function getCellEl(r,c){
  return gridEl.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

function clearPathVisuals(){
  document.querySelectorAll('.cell.path').forEach(el => el.classList.remove('path'));
}

function clearWalls(){
  for (let r=0;r<ROWS;r++){
    for (let c=0;c<COLS;c++){
      grid[r][c] = 0;
      const el = getCellEl(r,c);
      el.classList.remove('wall','path');
    }
  }
  // restore start/end visuals
  setStart(start[0], start[1]);
  setEnd(end[0], end[1]);
}

function resetAll(){
  clearWalls();
  clearStart();
  clearEnd();
  start = [0,0];
  end = [ROWS-1, COLS-1];
  setStart(start[0], start[1]);
  setEnd(end[0], end[1]);
  showMsg('Reset grid.');
}

// UI buttons
document.getElementById('mode-wall').addEventListener('click', () => setMode('wall'));
document.getElementById('mode-start').addEventListener('click', () => setMode('start'));
document.getElementById('mode-end').addEventListener('click', () => setMode('end'));
document.getElementById('clear-btn').addEventListener('click', () => {
  clearWalls();
  showMsg('Walls cleared.');
});
document.getElementById('reset-btn').addEventListener('click', () => resetAll());
document.getElementById('solve-btn').addEventListener('click', () => solveMaze());

function setMode(m){
  mode = m;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  if (m === 'wall') document.getElementById('mode-wall').classList.add('active');
  if (m === 'start') document.getElementById('mode-start').classList.add('active');
  if (m === 'end') document.getElementById('mode-end').classList.add('active');
  showMsg('Mode: ' + m);
}

function showMsg(txt){
  msgEl.textContent = txt;
}

// send maze to backend
async function solveMaze(){
  clearPathVisuals();
  showMsg('Solving...');
  const payload = {
    grid: grid,
    start: start,
    end: end
  };
  try {
    const resp = await fetch('/solve', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!data.success) {
      showMsg('Error: ' + (data.error || 'Unknown error'));
      return;
    }
    const path = data.path; // array of [r,c]
    if (!path || path.length === 0) {
      showMsg('No path returned.');
      return;
    }
    // Visualize path (skip start and end or include; we'll include but keep classes)
    for (let i = 0; i < path.length; i++) {
      const [r,c] = path[i];
      const el = getCellEl(r,c);
      // avoid overwriting start/end classes
      if (!isStart(r,c) && !isEnd(r,c)) {
        el.classList.add('path');
      }
    }
    showMsg('Path found! Length: ' + (path.length - 1) + ' steps.');
  } catch (err) {
    console.error(err);
    showMsg('Request failed: ' + err.message);
  }
}

// initialize
initGrid();
