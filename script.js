/* ============================================================
   CALCULATOR — script.js
   Full calculator logic + keyboard support
   ============================================================ */

'use strict';

// ─── DOM References ────────────────────────────────────────
const displayResult     = document.getElementById('result');
const displayExpression = document.getElementById('expression');
const allButtons        = document.querySelectorAll('.btn');

// ─── State ─────────────────────────────────────────────────
let currentInput  = '0';   // Number currently shown on display
let expression    = '';    // Full expression shown above
let storedValue   = null;  // Left-hand operand
let storedOp      = null;  // Pending operator (÷ × − +)
let shouldReset   = false; // Reset display on next digit input
let lastAction    = null;  // Track last button action ('equals' | 'operator' | 'digit')
let activeOpBtn   = null;  // The currently highlighted operator button

// ─── Operator map ───────────────────────────────────────────
const OPS = {
  '÷': (a, b) => b === 0 ? null : a / b,
  '×': (a, b) => a * b,
  '−': (a, b) => a - b,
  '+': (a, b) => a + b,
};

// ─── Utilities ──────────────────────────────────────────────

/** Nicely format a number, avoiding floating point garbage */
function formatNumber(n) {
  if (!isFinite(n)) return 'Error';
  // Round to 10 significant digits to avoid floating-point junk
  const rounded = parseFloat(n.toPrecision(10));
  // Use toLocaleString only for display, keep internal value as plain number string
  const str = String(rounded);
  // If too long, switch to exponential
  if (str.replace('-', '').replace('.', '').length > 12) {
    return rounded.toExponential(5);
  }
  return str;
}

/** Adjust font size based on string length */
function fitDisplay(str) {
  const len = str.length;
  displayResult.classList.remove('shrink', 'shrink-xs');
  if (len > 14)      displayResult.classList.add('shrink-xs');
  else if (len > 9)  displayResult.classList.add('shrink');
}

/** Render state → DOM */
function updateDisplay(animate = false) {
  displayResult.textContent     = currentInput;
  displayExpression.textContent = expression || '\u00A0';
  fitDisplay(currentInput);
  if (animate) {
    displayResult.classList.remove('pop');
    // Force reflow to restart animation
    void displayResult.offsetWidth;
    displayResult.classList.add('pop');
  }
}

/** Highlight active operator button */
function setActiveOp(opSymbol) {
  // Clear previous
  if (activeOpBtn) activeOpBtn.classList.remove('active');
  activeOpBtn = null;

  if (!opSymbol) return;
  const btn = document.querySelector(`.btn-op[data-value="${opSymbol}"]`);
  if (btn) {
    btn.classList.add('active');
    activeOpBtn = btn;
  }
}

/** Flash a button as pressed (for keyboard events) */
function flashButton(selector) {
  const btn = document.querySelector(selector);
  if (!btn) return;
  btn.classList.add('pressed');
  setTimeout(() => btn.classList.remove('pressed'), 140);
}

// ─── Core Actions ────────────────────────────────────────────

function appendDigit(digit) {
  if (shouldReset) {
    currentInput = digit === '.' ? '0.' : digit;
    shouldReset  = false;
  } else {
    if (digit === '.' && currentInput.includes('.')) return; // block double decimal
    if (currentInput === '0' && digit !== '.') {
      currentInput = digit; // replace leading zero
    } else {
      if (currentInput.length >= 16) return; // cap input length
      currentInput += digit;
    }
  }
  lastAction = 'digit';
  // Clear operator highlight when typing
  setActiveOp(null);
  updateDisplay(false);
}

function setOperator(op) {
  const current = parseFloat(currentInput);

  // Chain operations: evaluate pending op before storing new one
  if (storedOp && storedValue !== null && lastAction !== 'operator') {
    const result = OPS[storedOp](storedValue, current);
    if (result === null) {
      handleError();
      return;
    }
    const formatted = formatNumber(result);
    currentInput  = formatted;
    storedValue   = result;
    expression    = `${formatted} ${op}`;
  } else {
    storedValue = current;
    expression  = `${formatNumber(current)} ${op}`;
  }

  storedOp    = op;
  shouldReset = true;
  lastAction  = 'operator';
  setActiveOp(op);
  updateDisplay(false);
}

function calculate() {
  if (storedOp === null || storedValue === null) return;

  const current = parseFloat(currentInput);
  const result  = OPS[storedOp](storedValue, current);

  // Build expression label
  const exprStr = `${formatNumber(storedValue)} ${storedOp} ${formatNumber(current)} =`;

  if (result === null) {
    handleError(exprStr);
    return;
  }

  const formatted = formatNumber(result);
  expression    = exprStr;
  currentInput  = formatted;
  storedValue   = null;
  storedOp      = null;
  shouldReset   = true;
  lastAction    = 'equals';
  setActiveOp(null);
  updateDisplay(true);
}

function clearAll() {
  currentInput = '0';
  expression   = '';
  storedValue  = null;
  storedOp     = null;
  shouldReset  = false;
  lastAction   = null;
  setActiveOp(null);
  updateDisplay(false);
}

function toggleSign() {
  if (currentInput === '0' || currentInput === 'Error') return;
  const n = parseFloat(currentInput);
  currentInput = formatNumber(-n);
  updateDisplay(true);
}

function applyPercent() {
  if (currentInput === 'Error') return;
  const n = parseFloat(currentInput);
  // If there's a stored value, calculate % relative to it (like iOS calculator)
  const base = storedValue !== null ? storedValue : 100;
  currentInput = formatNumber((n / 100) * base);
  updateDisplay(true);
}

function deleteLast() {
  if (shouldReset || currentInput === 'Error') {
    clearAll();
    return;
  }
  if (currentInput.length <= 1) {
    currentInput = '0';
  } else {
    currentInput = currentInput.slice(0, -1);
    // Clean up trailing dot
    if (currentInput.endsWith('.')) currentInput = currentInput.slice(0, -1) || '0';
  }
  updateDisplay(false);
}

function handleError(expr = '') {
  currentInput = 'Error';
  expression   = expr || expression;
  storedValue  = null;
  storedOp     = null;
  shouldReset  = true;
  setActiveOp(null);
  updateDisplay(true);
}

// ─── Button Event Delegation ─────────────────────────────────

document.querySelector('.buttons').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const action = btn.dataset.action;
  const value  = btn.dataset.value;

  switch (action) {
    case 'digit':    appendDigit(value); break;
    case 'decimal':  appendDigit('.');   break;
    case 'operator': setOperator(value); break;
    case 'equals':   calculate();        break;
    case 'clear':    clearAll();         break;
    case 'sign':     toggleSign();       break;
    case 'percent':  applyPercent();     break;
  }
});

// ─── Keyboard Support ────────────────────────────────────────

const KEY_MAP = {
  '0': () => { appendDigit('0');  flashButton('#btn-0'); },
  '1': () => { appendDigit('1');  flashButton('#btn-1'); },
  '2': () => { appendDigit('2');  flashButton('#btn-2'); },
  '3': () => { appendDigit('3');  flashButton('#btn-3'); },
  '4': () => { appendDigit('4');  flashButton('#btn-4'); },
  '5': () => { appendDigit('5');  flashButton('#btn-5'); },
  '6': () => { appendDigit('6');  flashButton('#btn-6'); },
  '7': () => { appendDigit('7');  flashButton('#btn-7'); },
  '8': () => { appendDigit('8');  flashButton('#btn-8'); },
  '9': () => { appendDigit('9');  flashButton('#btn-9'); },
  '.': () => { appendDigit('.');  flashButton('#btn-dot'); },
  ',': () => { appendDigit('.');  flashButton('#btn-dot'); },
  '+': () => { setOperator('+');  flashButton('#btn-add'); },
  '-': () => { setOperator('−');  flashButton('#btn-sub'); },
  '*': () => { setOperator('×');  flashButton('#btn-mul'); },
  '/': () => { setOperator('÷');  flashButton('#btn-div'); },
  'Enter':     () => { calculate();  flashButton('#btn-eq');  },
  '=':         () => { calculate();  flashButton('#btn-eq');  },
  'Escape':    () => { clearAll();   flashButton('#btn-ac');  },
  'Backspace': () => { deleteLast(); },
  '%':         () => { applyPercent(); flashButton('#btn-pct'); },
};

document.addEventListener('keydown', (e) => {
  // Don't intercept if user is typing in an input field
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const handler = KEY_MAP[e.key];
  if (handler) {
    e.preventDefault();
    handler();
  }
});

// ─── Initial render ──────────────────────────────────────────
updateDisplay(false);
