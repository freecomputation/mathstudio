// Call with the content element of an open dialog. All event handlers live on the keypad.
window.studioCalculator = function studioCalculator(container) {
  'use strict';
  const root = document.createElement('div');
  root.className = 'calc';
  root.tabIndex = -1;
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Calculator');
  root.innerHTML = `
    <style>
      .calc {
        box-sizing:border-box; width:min(100%,268px); margin:auto; padding:6px;
        display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px;
        grid-template-rows:repeat(6,clamp(30px,11vh,44px));
        color:#0a1542; background:#c1c4d0; container-type:inline-size;
      }
      .calc:focus-visible { outline:2px dotted #132975; outline-offset:-2px }
      .calc output {
        grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between;
        padding:0 7px; color:#102b30; background:#bcf4d0; white-space:nowrap;
        border:2px solid; border-color:#3d475c white white #3d475c;
        box-shadow:inset 2px 2px #70b19b; font:inherit; line-height:1; font-size:20px;
        font-size:min(24px,10cqi); font-variant-numeric:tabular-nums;
      }
      .calc output[data-long] { font-size:14px; font-size:min(22px,8.5cqi) }
      .calc output[data-error] { color:#801324; background:#fff0c7; box-shadow:inset 2px 2px #ba8862 }
      .calc .calc-op { color:#175948; font-size:.8em }
      .calc button {
        border:2px solid; border-color:#fff #35384e #35384e #fff; border-radius:0; padding:0;
        box-shadow:inset -2px -2px #80869d,inset 1px 1px #f7f6ff;
        color:inherit; background:#dfe1ea; font:inherit; line-height:1; font-size:20px;
        font-size:min(24px,10cqi); min-width:0; min-height:0; touch-action:manipulation;
        cursor:pointer; user-select:none;
      }
      .calc button[data-op] { color:#0d267d; background:#c6d9ff }
      .calc button[data-key="C"],.calc button[data-key="Backspace"] { color:#9d172d }
      .calc button[data-key="0"] { grid-column:span 2 }
      .calc button[data-key="="] { background:#ffdf74 }
      .calc button:focus-visible { outline:2px dashed #102c91; outline-offset:-6px }
      @media(hover:hover) { .calc button:hover { filter:brightness(1.06) } }
      .calc button:active {
        border-color:#35384e white white #35384e; padding:2px 0 0 2px;
        box-shadow:inset 2px 2px #80869d;
      }
    </style>
    <output aria-label="Display" aria-live="polite" aria-atomic="true"><span class="calc-op"></span><span>0</span></output>`;
  const screen = root.querySelector('output');
  const [indicator, digits] = screen.children;
  const operators = { '+': '+', '-': '−', '*': '×', '/': '÷' };
  const labels = {
    C: 'Clear', sign: 'Change sign', Backspace: 'Delete last digit', '/': 'Divide',
    '*': 'Multiply', '-': 'Subtract', '+': 'Add', '.': 'Decimal point', '=': 'Equals'
  };
  const keys = ['C','sign','Backspace','/', '7','8','9','*', '4','5','6','-', '1','2','3','+', '0','.','='];
  for (const key of keys) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.key = key;
    if (operators[key]) button.dataset.op = '';
    button.textContent = operators[key] || ({sign:'±', Backspace:'←'})[key] || key;
    if (labels[key]) {
      button.title = labels[key];
      button.setAttribute('aria-label', labels[key]);
    }
    root.append(button);
  }

  // A desk calculator evaluates in keypress order. Keep the full result for chaining.
  let entry, left, pending, again, fresh, error;
  function reset() {
    entry = '0';
    left = 0;
    pending = '';
    again = null;
    fresh = true;
    error = '';
  }
  function display() {
    let text = error || entry;
    if (!error && fresh) {
      const value = Number(entry);
      for (let places = 12; places >= 6; places--) {
        text = value.toPrecision(places);
        if (!text.includes('e')) text = String(Number(text));
        if (text.length <= 13) break;
      }
    }
    indicator.textContent = error ? '' : operators[pending] || '';
    digits.textContent = text;
    screen.toggleAttribute('data-error', !!error);
    screen.toggleAttribute('data-long', text.length > 9);
  }
  function apply(a, op, b) {
    if (op === '/' && b === 0) {
      error = 'Divide by zero';
      return;
    }
    const result = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
    if (!Number.isFinite(result)) error = 'Out of range';
    else entry = String(Number(result.toPrecision(15)));
  }
  function press(key) {
    const numeric = /^[0-9.]$/.test(key);
    if (key === 'C' || (error && (numeric || key === 'Backspace'))) reset();
    if (error || key === 'C') return;
    if (numeric) {
      if (fresh) entry = '0';
      fresh = false;
      again = null;
      if (entry.replace(/[-.]/g, '').length >= 10) return;
      if (key === '.') {
        if (!entry.includes('.')) entry += '.';
      } else {
        entry = entry.replace(/^(-?)0$/, '$1') + key;
      }
    } else if (key === 'Backspace') {
      if (!fresh) entry = entry.slice(0,-1).replace(/^-?$/, '0');
    } else if (key === 'sign') {
      if (pending && fresh) {
        entry = '0';
        fresh = false;
      }
      if (entry === '0') fresh = false;
      entry = entry.startsWith('-') ? entry.slice(1) : '-' + entry;
      again = null;
    } else if (operators[key]) {
      if (pending && !fresh) apply(left, pending, Number(entry));
      left = Number(entry);
      pending = key;
      again = null;
      fresh = true;
    } else if (key === '=') {
      if (pending) again = [pending, Number(entry)];
      if (again) apply(pending ? left : Number(entry), ...again);
      pending = '';
      fresh = true;
    }
  }
  function use(key) {
    press(key);
    display();
    const digit=/^[0-9.]$/.test(key);
    const cue=error?'retry':digit?'digit':key==='='?'equals':['Backspace','C'].includes(key)?'clear':'operator';
    window.MathStudioAudio?.cue(cue, digit ? (Number(key)||0)%2 : 0);
  }
  root.addEventListener('click', event => {
    const key = event.target.closest('button')?.dataset.key;
    if (key) use(key);
  });
  root.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (event.key === 'Enter' && event.target !== root && event.target.matches(':focus-visible')) return;
    const key = ({Enter:'=', Delete:'C', c:'C', x:'*', X:'*', ',':'.', F9:'sign', '±':'sign'})[event.key] || event.key;
    if (!keys.includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    root.focus({preventScroll:true});
    use(key);
  });
  reset();
  display();
  container.replaceChildren(root);
  root.focus({preventScroll:true});
  return root;
};
