const stepsEl = document.getElementById('steps');
const errorEl = document.getElementById('error');
const checkBtn = document.getElementById('check');
const problemListEl = document.getElementById('problem-list');
const customInputEl = document.getElementById('custom-expr');
const addCustomBtn = document.getElementById('add-custom');
const overlayEl = document.getElementById('overlay');
const problemSetSize = 12;

// Generate multiplication problems with progressively larger answers.
// Problem i (0-indexed) targets a product in [minAnswer, maxAnswer] where
// maxAnswer scales linearly from 100 to 1200, and minAnswer is half that.
function generateProblems(count) {
  const problems = [];
  for (let i = 0; i < count; i++) {
    const maxAnswer = 100 + Math.round(1100 * i / count);
    const minAnswer = Math.round(maxAnswer * 0.5);
    const [a, b] = generateFactors(minAnswer, maxAnswer);
    problems.push({ expr: a + ' * ' + b, done: false, history: [] });
  }
  return problems;
}

// Pick two factors whose product is in [min, max],
// with at least one factor >= 10 and both >= 2.
function generateFactors(min, max) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const a = Math.floor(Math.random() * 98) + 2; // 2–99
    const loB = Math.max(2, Math.ceil(min / a));
    const hiB = Math.min(99, Math.floor(max / a));
    if (loB > hiB) continue;
    const b = Math.floor(Math.random() * (hiB - loB + 1)) + loB;
    if (a < 10 && b < 10) continue;
    return Math.random() < 0.5 ? [a, b] : [b, a];
  }
  // Fallback (shouldn't happen with these ranges)
  return [10, Math.round((min + max) / 2 / 10)];
}

const STORAGE_KEY = 'mathcheck-state';

function saveToStorage() {
  saveCurrentState();
  const state = {
    problems: problems.map(p => ({
      expr: p.expr,
      done: p.done,
      custom: p.custom || false,
      savedSteps: p.savedSteps || null
    })),
    currentIndex
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!state.problems || !state.problems.length) return null;
    return state;
  } catch (e) {
    return null;
  }
}

// Load saved state or generate fresh problems
const saved = loadFromStorage();
let problems, currentIndex;
if (saved) {
  problems = saved.problems.map(p => ({
    expr: p.expr,
    done: p.done,
    custom: p.custom || false,
    history: [],
    savedSteps: p.savedSteps || null
  }));
  currentIndex = saved.currentIndex;
} else {
  problems = generateProblems(problemSetSize);
  currentIndex = -1;
}

// Render the sidebar problem list
function renderProblemList() {
  problemListEl.innerHTML = '';
  problems.forEach((p, i) => {
    const item = document.createElement('div');
    item.className = 'problem-item' + (i === currentIndex ? ' active' : '');
    const label = document.createElement('span');
    label.textContent = p.expr;
    const right = document.createElement('span');
    right.className = 'status';
    if (p.done) {
      right.textContent = '\u2764\uFE0F';
    } else if (p.custom) {
      const del = document.createElement('button');
      del.className = 'delete-custom';
      del.textContent = '\u00d7';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteCustomProblem(i);
      });
      right.appendChild(del);
    }
    item.appendChild(label);
    item.appendChild(right);
    item.addEventListener('click', () => selectProblem(i));
    problemListEl.appendChild(item);
  });
}

// Save current working state back to the problem
function saveCurrentState() {
  if (currentIndex < 0) return;
  const problem = problems[currentIndex];
  // Save the DOM state: for each step row, save value and disabled state
  const inputs = stepsEl.querySelectorAll('input');
  const results = stepsEl.querySelectorAll('.result');
  problem.savedSteps = [];
  inputs.forEach((inp, i) => {
    problem.savedSteps.push({
      value: inp.value,
      disabled: inp.disabled,
      resultText: results[i].textContent,
      resultColor: results[i].style.color
    });
  });
}

// Load a problem into the working area
function selectProblem(index) {
  saveCurrentState();
  currentIndex = index;
  const problem = problems[index];
  errorEl.textContent = '';
  stepsEl.innerHTML = '';

  // Restore saved state if it exists
  if (problem.savedSteps && problem.savedSteps.length > 0) {
    // Restore history from saved steps
    problem.history.length = 0;
    problem.savedSteps.forEach((s, i) => {
      const { row, result } = createStepRow(i, s.value, s.disabled);
      result.textContent = s.resultText;
      if (s.resultColor) result.style.color = s.resultColor;
      stepsEl.appendChild(row);
      if (s.disabled) {
        const evalResult = evaluate(s.value);
        if (evalResult.ok) {
          problem.history.push({ value: s.value, result: evalResult.value });
        }
      }
    });
    // Focus the last enabled input
    const lastInput = stepsEl.querySelector('input:not(:disabled)');
    if (lastInput) lastInput.focus();
  } else {
    // Fresh problem — auto-submit the initial expression
    problem.history.length = 0;
    const { row } = createStepRow(0, problem.expr, false);
    stepsEl.appendChild(row);
    check();
  }

  renderProblemList();
}

function createStepRow(index, value, disabled) {
  const row = document.createElement('div');
  row.className = 'step';

  const num = document.createElement('span');
  num.className = 'step-number';
  num.textContent = index + 1;

  const input = document.createElement('input');
  input.type = 'text';
  input.value = value;
  input.disabled = disabled;
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('spellcheck', 'false');

  const result = document.createElement('span');
  result.className = 'result';

  row.appendChild(num);
  row.appendChild(input);
  row.appendChild(result);

  return { row, input, result };
}

function getActiveInput() {
  const inputs = stepsEl.querySelectorAll('input');
  return inputs[inputs.length - 1];
}

function getActiveResultSpan() {
  const spans = stepsEl.querySelectorAll('.result');
  return spans[spans.length - 1];
}

function evaluate(expr) {
  try {
    const result = math.evaluate(expr);
    if (typeof result === 'number' && isFinite(result)) {
      return { ok: true, value: result };
    }
    return { ok: false, error: 'Expression did not produce a number' };
  } catch (e) {
    return { ok: false, error: 'Could not parse expression' };
  }
}

function currentHistory() {
  if (currentIndex < 0) return [];
  return problems[currentIndex].history;
}

function check() {
  if (currentIndex < 0) return;
  errorEl.textContent = '';
  const input = getActiveInput();
  const resultSpan = getActiveResultSpan();
  const expr = input.value.trim();
  const history = currentHistory();

  if (!expr) {
    errorEl.textContent = 'Enter an expression';
    return;
  }

  // Do nothing if expression hasn't changed from the previous step
  if (history.length > 0 && expr === history[history.length - 1].value) {
    return;
  }

  const evalResult = evaluate(expr);
  if (!evalResult.ok) {
    errorEl.textContent = evalResult.error;
    return;
  }

  // Check if the expression is just a plain number (fully reduced)
  const isFinished = String(evalResult.value) === expr;

  // First step — just accept it
  if (history.length === 0) {
    resultSpan.textContent = '\u{1F600}';
    history.push({ value: expr, result: evalResult.value });
    input.disabled = true;
    if (isFinished) {
      markDone(resultSpan);
    } else {
      addNewStep(expr);
      saveToStorage();
    }
    return;
  }

  // Subsequent steps — compare with previous
  const prev = history[history.length - 1];
  if (evalResult.value === prev.result) {
    history.push({ value: expr, result: evalResult.value });
    input.disabled = true;
    if (isFinished) {
      markDone(resultSpan);
    } else {
      resultSpan.textContent = '\u2713';
      resultSpan.style.color = '#5cb85c';
      addNewStep(expr);
      saveToStorage();
    }
  } else {
    resultSpan.textContent = '\u2717';
    resultSpan.style.color = '#d9534f';
    errorEl.textContent = 'Not equal \u2014 check your work';
  }
}

function markDone(resultSpan) {
  resultSpan.textContent = '\u2764\uFE0F';
  problems[currentIndex].done = true;
  saveToStorage();
  renderProblemList();
  checkAllDone();
}

function checkAllDone() {
  if (problems.every(p => p.done)) {
    overlayEl.classList.add('visible');
  }
}

function addNewStep(prevExpr) {
  // Re-emit with only necessary parentheses
  try { prevExpr = math.parse(prevExpr).toString({parenthesis: 'auto'}); } catch (_) { /* parse failed, use original */ }
  const history = currentHistory();
  const index = history.length;
  const { row, input } = createStepRow(index, prevExpr, false);
  stepsEl.appendChild(row);
  input.focus();
  input.select();
}

function startFresh() {
  // Keep custom problems, regenerate the {problemSetSize} standard ones
  const customProblems = problems.filter(p => p.custom);
  problems.length = 0;
  generateProblems(problemSetSize).forEach(p => problems.push(p));
  customProblems.forEach(p => {
    p.done = false;
    p.history = [];
    p.savedSteps = null;
    problems.push(p);
  });
  currentIndex = -1;
  localStorage.removeItem(STORAGE_KEY);
  overlayEl.classList.remove('visible');
  stepsEl.innerHTML = '';
  errorEl.textContent = '';
  renderProblemList();
  selectProblem(0);
}

function resetProgress() {
  if (currentIndex < 0) return;
  const problem = problems[currentIndex];
  problem.done = false;
  problem.history = [];
  problem.savedSteps = null;
  overlayEl.classList.remove('visible');
  stepsEl.innerHTML = '';
  errorEl.textContent = '';
  // Re-load the problem fresh
  const { row } = createStepRow(0, problem.expr, false);
  stepsEl.appendChild(row);
  check();
  saveToStorage();
  renderProblemList();
}

function addCustomProblem() {
  const expr = customInputEl.value.trim();
  if (!expr) return;
  const evalResult = evaluate(expr);
  if (!evalResult.ok) {
    customInputEl.style.borderColor = '#d9534f';
    return;
  }
  customInputEl.style.borderColor = '';
  customInputEl.value = '';
  problems.push({ expr: expr, done: false, custom: true, history: [] });
  saveToStorage();
  renderProblemList();
  selectProblem(problems.length - 1);
}

function deleteCustomProblem(index) {
  if (currentIndex === index) {
    // Switch away before deleting
    const newIndex = index > 0 ? index - 1 : (problems.length > 1 ? 1 : -1);
    if (newIndex >= 0) {
      selectProblem(newIndex);
    } else {
      currentIndex = -1;
      stepsEl.innerHTML = '';
    }
  }
  problems.splice(index, 1);
  // Adjust currentIndex if needed
  if (currentIndex >= problems.length) {
    currentIndex = problems.length - 1;
  }
  saveToStorage();
  renderProblemList();
}

function undo() {
  const history = currentHistory();
  if (history.length === 0) return;
  const input = getActiveInput();
  if (!input || input.disabled) return;
  // Reset the active input to the last committed expression
  input.value = history[history.length - 1].value;
  errorEl.textContent = '';
  // Clear any error marker on this row
  getActiveResultSpan().textContent = '';
  getActiveResultSpan().style.color = '';
  input.focus();
}

checkBtn.addEventListener('click', check);
document.getElementById('undo').addEventListener('click', undo);
document.getElementById('new-problems').addEventListener('click', startFresh);
document.getElementById('reset-link').addEventListener('click', (e) => {
  e.preventDefault();
  startFresh();
});
document.getElementById('reset-progress').addEventListener('click', (e) => {
  e.preventDefault();
  resetProgress();
});
addCustomBtn.addEventListener('click', addCustomProblem);
customInputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.stopPropagation(); // Don't trigger check()
    addCustomProblem();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    check();
  }
});

// Initialize
renderProblemList();
selectProblem(saved ? saved.currentIndex : 0);
