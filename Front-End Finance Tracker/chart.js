
let expenseBreakdownChart = null;

function getTransactionsFromStorage() {
  const keys = ['ft_transactions', 'transactions_v1', 'transactions'];
  for (const k of keys) {
    const raw = localStorage.getItem(k);
    if (raw) {
      try { 
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch(e){}
    }
  }
  return [];
}

function aggregateExpenses(transactions) {
  const map = {};
  transactions.forEach(t => {
    if (!t) return;
    const type = (t.type || '').toLowerCase();
    if (type !== 'expense') return;
    const cat = t.category || 'Others';
    const amt = Number(t.amount) || 0;
    if (!map[cat]) map[cat] = 0;
    map[cat] += Math.abs(amt);
  });
  return map; 
}

function updateExpenseBreakdownUI() {
  const transactions = getTransactionsFromStorage();
  const map = aggregateExpenses(transactions);
  const categories = Object.keys(map);
  const amounts = categories.map(c => map[c]);

  const total = amounts.reduce((s,a)=>s+a,0);
  document.getElementById('totalExpenses').textContent = '₹' + total.toLocaleString('en-IN');

  const palette = [
    '#ff7b7b','#ffb46b','#ffd56b','#b6f28d','#7bdff5','#bda1ff','#f7a8f3',
    '#6ee7b7', '#7dd3fc', '#fca5a5', '#ffd580', '#c7b2ff'
  ];
  const colors = categories.map((_,i) => palette[i % palette.length]);

  // Build / update chart
  const ctx = document.getElementById('expenseBreakdownChart');
  if (!ctx) return;

  if (expenseBreakdownChart) expenseBreakdownChart.destroy();

  expenseBreakdownChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: categories,
      datasets: [{
        data: amounts,
        backgroundColor: colors,
        hoverOffset: 8,
        borderColor: 'rgba(255,255,255,0.06)',
        borderWidth: 1
      }]
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              const value = context.parsed || 0;
              const percent = total ? (value / total * 100).toFixed(1) : 0;
              return `${context.label}: ₹${value.toLocaleString('en-IN')} (${percent}%)`;
            }
          }
        }
      },
      responsive: true,
      maintainAspectRatio: false
    }
  });

  // build legend HTML
  const legendEl = document.getElementById('expenseLegend');
  legendEl.innerHTML = '';
  categories.forEach((cat, idx) => {
    const amt = map[cat];
    const percent = total ? ((amt/total)*100).toFixed(1) : 0;
    const item = document.createElement('div');
    item.className = 'expense-legend-item';
    item.innerHTML = `
      <div class="expense-legend-left">
        <span class="legend-color" style="background:${colors[idx]};"></span>
        <div>
          <div class="expense-category">${escapeHtml(cat)}</div>
          <div style="font-size:12px;color:#bfb7ff">₹${amt.toLocaleString('en-IN')}</div>
        </div>
      </div>
      <div class="expense-percentage">${percent}%</div>
    `;
    legendEl.appendChild(item);
  });

  // build summary list (top 5)
  const listEl = document.getElementById('expenseSummaryList');
  listEl.innerHTML = '';
  const sorted = categories.slice().sort((a,b)=> map[b]-map[a]);
  sorted.slice(0,6).forEach(cat=>{
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `
      <div class="col-8">${escapeHtml(cat)}</div>
      <div class="col-4">₹${map[cat].toLocaleString('en-IN')}</div>
    `;
    listEl.appendChild(row);
  });
}

// helper escape
function escapeHtml(s){ if (s==null) return ''; return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]); }

// export CSV
document.getElementById('exportExpenseCsvBtn')?.addEventListener('click', ()=>{
  const transactions = getTransactionsFromStorage();
  const map = aggregateExpenses(transactions);
  const rows = [['Category','Amount','Percentage']];
  const total = Object.values(map).reduce((s,a)=>s+a,0);
  Object.keys(map).forEach(cat=>{
    const amt = map[cat];
    const pct = total ? ((amt/total)*100).toFixed(2) : 0;
    rows.push([cat, amt, pct+'%']);
  });
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'expense-breakdown.csv'; a.click(); URL.revokeObjectURL(url);
});

// refresh button
document.getElementById('refreshExpenseBtn')?.addEventListener('click', ()=>{
  updateExpenseBreakdownUI();
});

// run at load (call this after your existing renderAll)
updateExpenseBreakdownUI();

// If you already have functions that change transactions (add/delete), call updateExpenseBreakdownUI() after saving transactions.
// e.g. after add/delete: save(); renderAll(); updateExpenseBreakdownUI();
