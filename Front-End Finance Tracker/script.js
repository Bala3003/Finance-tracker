let transactions = JSON.parse(localStorage.getItem('ft_transactions') || '[]');

const transactionForm = document.getElementById('transactionForm');
const addTransactionBtn = document.getElementById('addTransactionBtn');
const titleEl = document.getElementById('title');
const amountEl = document.getElementById('amount');
const typeEl = document.getElementById('type');
const categoryEl = document.getElementById('category');
const dateEl = document.getElementById('date');
const incomeDisplay = document.getElementById('incomeDisplay');
const expenseDisplay = document.getElementById('expenseDisplay');
const balanceDisplay = document.getElementById('balanceDisplay');
const transactionTable = document.getElementById('transactionTable');
const searchInput = document.getElementById('search');
const filterCategory = document.getElementById('filterCategory');
const filterType = document.getElementById('filterType');
const downloadBtn = document.getElementById('downloadBtn');


// set default date
if (!dateEl.value) dateEl.value = new Date().toISOString().slice(0,10);

// save helper
function save() { localStorage.setItem('ft_transactions', JSON.stringify(transactions)); }

// format currency
function fmt(n){ return '₹' + Number(n).toLocaleString('en-IN'); }

// add transaction
transactionForm.addEventListener('submit', function(e){
  e.preventDefault();
  addTx();
});

addTransactionBtn && addTransactionBtn.addEventListener('click', function(e){
  e.preventDefault();
  addTx();
});

function addTx(){
  const title = titleEl.value.trim();
  const amount = parseFloat(amountEl.value);
  const type = typeEl.value;
  const category = categoryEl.value;
  const date = dateEl.value || new Date().toISOString().slice(0,10);

  if (!title || isNaN(amount)) {
    alert('Enter valid title and amount');
    return;
  }

  const tx = { id: Date.now(), title, amount: Math.abs(amount), type, category, date };
  transactions.unshift(tx);
  save();
  renderAll();
  transactionForm.reset();
  dateEl.value = new Date().toISOString().slice(0,10);
}

// filters + search events
[searchInput, filterCategory, filterType].forEach(el => {
  el && el.addEventListener('input', renderTable);
});

// get filtered
function getFiltered(){
  const q = (searchInput.value || '').toLowerCase().trim();
  const cat = filterCategory.value || 'all';
  const t = filterType.value || 'all';

  return transactions.filter(tx => {
    if (cat !== 'all' && tx.category !== cat) return false;
    if (t !== 'all' && tx.type !== t) return false;
    if (q && !(`${tx.title} ${tx.category} ${tx.type}`.toLowerCase().includes(q))) return false;
    return true;
  });
}

// render table
function renderTable(){
  const rows = getFiltered();
  transactionTable.innerHTML = '';
  if (!rows.length) {
    transactionTable.innerHTML = `<tr><td colspan="6" class="text-muted" style="opacity:.7">No transactions found</td></tr>`;
    return;
  }
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(r.title)}</td>
      <td>${fmt(r.amount)}</td>
      <td>${r.type}</td>
      <td>${escapeHtml(r.category)}</td>
      <td>${r.date}</td>
      <td class="text-end"><button class="table-action-btn" data-id="${r.id}">Delete</button></td>
    `;
    transactionTable.appendChild(tr);
  }
  // bind delete actions
  transactionTable.querySelectorAll('.table-action-btn').forEach(btn=> {
    btn.addEventListener('click', ()=> {
      const id = Number(btn.dataset.id);
      if (!confirm('Delete this transaction?')) return;
      transactions = transactions.filter(t=> t.id !== id);
      save();
      renderAll();
    });
  });
}

// update dashboard
function updateDashboard(){
  const income = transactions.filter(t=> t.type==='income').reduce((s,a)=> s+a.amount, 0);
  const expense = transactions.filter(t=> t.type==='expense').reduce((s,a)=> s+a.amount, 0);
  incomeDisplay.textContent = fmt(income);
  expenseDisplay.textContent = fmt(expense);
  balanceDisplay.textContent = fmt(income - expense);
}

// EXPORT TO TEXT FILE
document.getElementById("exportBtn").addEventListener("click", function () {
    const transactions = JSON.parse(localStorage.getItem("ft_transactions")) || [];

    if (transactions.length === 0) {
        alert("No data available to export!");
        return;
    }

    // Convert JSON to a clean readable text format
    let textContent = "Finance Tracker Export\n\n";
    transactions.forEach((t, index) => {
        textContent += `#${index + 1}\n`;
        textContent += `Title: ${t.title}\n`;
        textContent += `Amount: ₹${t.amount}\n`;
        textContent += `Type: ${t.type}\n`;
        textContent += `Category: ${t.category}\n`;
        textContent += `Date: ${t.date}\n`;
        textContent += `----------------------\n`;
    });

    // Create a downloadable text file
    const blob = new Blob([textContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    // Create a temporary download link
    const a = document.createElement("a");
    a.href = url;
    a.download = "finance-data.txt";
    a.click();
    URL.revokeObjectURL(url);
});

// escape
function escapeHtml(s){ if (s==null) return ''; return String(s).replace(/[&<>"']/g, c=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c])); }

// chart update (calls charts.js if available)
function updateChart(){
  if (typeof updateExpenseChart === 'function') updateExpenseChart(transactions);
}

// render all
function renderAll(){ renderTable(); updateDashboard(); updateChart(); }

// initial
renderAll();

(function () {
  const THEME_KEY = 'ft_theme'; // localStorage key
  const root = document.documentElement;
  const toggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');

  if (!toggleBtn) return;

  // apply theme on load
  function applyTheme(theme) {
    if (theme === 'light') {
      root.classList.add('light');
      toggleBtn.setAttribute('aria-pressed', 'true');
      toggleBtn.classList.add('active');
      themeIcon.textContent = '☀️';
    } else {
      root.classList.remove('light');
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.classList.remove('active');
      themeIcon.textContent = '🌙';
    }
  }

  // read saved or OS preference
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') {
    applyTheme(saved);
  } else {
    // use system preference when not set
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    applyTheme(prefersLight ? 'light' : 'dark');
  }

  // toggle handler
  toggleBtn.addEventListener('click', () => {
    const isLight = root.classList.contains('light');
    const newTheme = isLight ? 'dark' : 'light';
    applyTheme(newTheme);
    localStorage.setItem(THEME_KEY, newTheme);

    // if you use Chart.js, re-render charts because colors may depend on theme:
    if (typeof updateExpenseChart === 'function') {
      // If your chart uses CSS-based colors, you may want to re-render
      // by calling chart update utilities after a small timeout:
      setTimeout(() => {
        // attempt to re-run chart updates (adjust to your function name)
        try { updateExpenseChart(JSON.parse(localStorage.getItem('transactions') || '[]')); } catch(e) {}
        try { updateExpenseBreakdownUI && updateExpenseBreakdownUI(); } catch(e) {}
      }, 120);
    }
  });

})();