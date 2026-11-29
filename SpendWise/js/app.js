/**
 * SpendWise - Personal Expense Tracker
 * Powered by Supabase (Auth + PostgreSQL) with Real-Time Dynamic Calculations,
 * Chart.js Visualizations, Row Level Security, and Responsive UI.
 */

// Category configuration
const CATEGORIES = {
  expense: [
    'Food & Dining',
    'Transportation',
    'Bills & Utilities',
    'Shopping',
    'Entertainment',
    'Health',
    'Education',
    'Other'
  ],
  income: [
    'Salary',
    'Allowance',
    'Freelance',
    'Business',
    'Gift',
    'Other'
  ]
};

// Pastel/modern color palette for charts
const CATEGORY_COLORS = {
  'Food & Dining': '#F87171',
  'Transportation': '#FBBF24',
  'Bills & Utilities': '#60A5FA',
  'Shopping': '#F472B6',
  'Entertainment': '#A78BFA',
  'Health': '#34D399',
  'Education': '#38BDF8',
  'Other': '#94A3B8'
};

const DEFAULT_CHART_COLORS = [
  '#6366F1', '#10B981', '#F59E0B', '#F43F5E',
  '#8B5CF6', '#EC4899', '#06B6D4', '#64748B'
];

// Application State
const state = {
  currentUser: null,
  transactions: [],
  budgets: {}, // { 'YYYY-MM': number }
  selectedMonth: '', // format YYYY-MM
  filterType: 'all', // 'all' | 'income' | 'expense'
  filterCategory: 'all',
  searchQuery: '',
  editingTxId: null,
  isLoadingData: false
};

// Chart instances
let categoryDoughnutChart = null;
let monthlyTrendsBarChart = null;

// DOM Elements
const elements = {
  // Views
  landingView: document.getElementById('landingView'),
  dashboardView: document.getElementById('dashboardView'),
  authModal: document.getElementById('authModal'),
  toastContainer: document.getElementById('toastContainer'),

  // Landing & Auth controls
  navLoginBtn: document.getElementById('navLoginBtn'),
  navSignUpBtn: document.getElementById('navSignUpBtn'),
  heroGetStartedBtn: document.getElementById('heroGetStartedBtn'),
  heroLoginBtn: document.getElementById('heroLoginBtn'),
  footerStartBtn: document.getElementById('footerStartBtn'),
  closeAuthModalBtn: document.getElementById('closeAuthModalBtn'),
  backToIntroBtn: document.getElementById('backToIntroBtn'),
  tabLoginBtn: document.getElementById('tabLoginBtn'),
  tabSignUpBtn: document.getElementById('tabSignUpBtn'),
  googleAuthBtn: document.getElementById('googleAuthBtn'),
  authAlertBanner: document.getElementById('authAlertBanner'),
  loginForm: document.getElementById('loginForm'),
  loginEmail: document.getElementById('loginEmail'),
  loginPassword: document.getElementById('loginPassword'),
  signupForm: document.getElementById('signupForm'),
  signupName: document.getElementById('signupName'),
  signupEmail: document.getElementById('signupEmail'),
  signupPassword: document.getElementById('signupPassword'),
  signupConfirmPassword: document.getElementById('signupConfirmPassword'),

  // Header & User Profile
  monthFilter: document.getElementById('monthFilter'),
  userGreetingName: document.getElementById('userGreetingName'),
  userAvatar: document.getElementById('userAvatar'),
  logoutBtn: document.getElementById('logoutBtn'),

  // Summary Cards
  totalBalance: document.getElementById('totalBalance'),
  totalIncome: document.getElementById('totalIncome'),
  totalExpenses: document.getElementById('totalExpenses'),
  incomePeriodLabel: document.getElementById('incomePeriodLabel'),
  expensePeriodLabel: document.getElementById('expensePeriodLabel'),
  
  // Transaction List & Filters
  typeFilterBtns: document.querySelectorAll('.type-filter-btn'),
  searchTransactions: document.getElementById('searchTransactions'),
  categoryFilter: document.getElementById('categoryFilter'),
  transactionListContainer: document.getElementById('transactionListContainer'),
  
  // Budget
  setBudgetBtn: document.getElementById('setBudgetBtn'),
  budgetSpentAmount: document.getElementById('budgetSpentAmount'),
  budgetTotalLimit: document.getElementById('budgetTotalLimit'),
  budgetProgressBar: document.getElementById('budgetProgressBar'),
  budgetRemainingText: document.getElementById('budgetRemainingText'),
  budgetStatusBadge: document.getElementById('budgetStatusBadge'),
  budgetAlertBanner: document.getElementById('budgetAlertBanner'),
  
  // Charts & Breakdown
  categoryChart: document.getElementById('categoryChart'),
  categoryChartEmpty: document.getElementById('categoryChartEmpty'),
  trendsChart: document.getElementById('trendsChart'),
  trendsChartEmpty: document.getElementById('trendsChartEmpty'),
  breakdownContainer: document.getElementById('breakdownContainer'),
  
  // Transaction Modals
  transactionModal: document.getElementById('transactionModal'),
  modalTitle: document.getElementById('modalTitle'),
  txId: document.getElementById('txId'),
  openAddModalBtn: document.getElementById('openAddModalBtn'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  cancelTxBtn: document.getElementById('cancelTxBtn'),
  transactionForm: document.getElementById('transactionForm'),
  txTypeRadios: document.querySelectorAll('input[name="txType"]'),
  txDescription: document.getElementById('txDescription'),
  txAmount: document.getElementById('txAmount'),
  txCategory: document.getElementById('txCategory'),
  txDate: document.getElementById('txDate'),
  
  // Budget Modal
  budgetModal: document.getElementById('budgetModal'),
  closeBudgetModalBtn: document.getElementById('closeBudgetModalBtn'),
  cancelBudgetBtn: document.getElementById('cancelBudgetBtn'),
  budgetForm: document.getElementById('budgetForm'),
  budgetLimitInput: document.getElementById('budgetLimitInput'),

  // Footer / Settings
  clearDataBtn: document.getElementById('clearDataBtn')
};

/**
 * Toast Notification System
 */
function showToast(message, type = 'info', duration = 3500) {
  if (!elements.toastContainer) return;

  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  
  const icon = type === 'success' 
    ? '✓' 
    : type === 'error' 
      ? '✕' 
      : 'ℹ';

  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-msg">${escapeHTML(message)}</span>
  `;

  elements.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, duration);
}

/**
 * Currency Formatter (Philippine Pesos: ₱0.00)
 */
function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return '₱' + num.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Get current year-month in YYYY-MM format
 */
function getCurrentYearMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Get current date in YYYY-MM-DD format
 */
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format Date to readable label (e.g. Nov 29, 2026)
 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

/**
 * ==============================================================
 * Supabase Database Operations (Transactions & Budgets)
 * ==============================================================
 */

// Fetch all transactions for current user from Supabase
async function fetchTransactionsFromSupabase() {
  if (!state.currentUser || !window.supabaseClient) return [];
  try {
    const { data, error } = await window.supabaseClient
      .from('transactions')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching transactions from Supabase:', error);
      showToast('Failed to fetch transactions from cloud: ' + error.message, 'error');
      return [];
    }

    // Map database fields to application state schema
    return (data || []).map(row => ({
      id: row.id,
      description: row.title,
      amount: parseFloat(row.amount) || 0,
      type: row.type,
      category: row.category,
      date: row.date,
      created_at: row.created_at
    }));
  } catch (err) {
    console.error('Fetch transactions unexpected error:', err);
    return [];
  }
}

// Fetch all budgets for current user from Supabase
async function fetchBudgetsFromSupabase() {
  if (!state.currentUser || !window.supabaseClient) return {};
  try {
    const { data, error } = await window.supabaseClient
      .from('budgets')
      .select('*');

    if (error) {
      console.error('Error fetching budgets from Supabase:', error);
      return {};
    }

    const budgetMap = {};
    (data || []).forEach(row => {
      budgetMap[row.month_key] = parseFloat(row.amount) || 0;
    });
    return budgetMap;
  } catch (err) {
    console.error('Fetch budgets unexpected error:', err);
    return {};
  }
}

// Load and synchronize user cloud data
async function loadUserData() {
  if (!state.currentUser) return;
  state.isLoadingData = true;
  renderLoadingState(true);

  try {
    const [transactions, budgets] = await Promise.all([
      fetchTransactionsFromSupabase(),
      fetchBudgetsFromSupabase()
    ]);

    state.transactions = transactions;
    state.budgets = budgets;
  } catch (err) {
    console.error('Load user data error:', err);
    showToast('Failed to load user financial records.', 'error');
  } finally {
    state.isLoadingData = false;
    renderLoadingState(false);
    updateApp();
  }
}

function renderLoadingState(isLoading) {
  if (isLoading && state.transactions.length === 0) {
    elements.transactionListContainer.innerHTML = `
      <div class="empty-state">
        <div class="spinner"></div>
        <p class="empty-title" style="margin-top: 14px;">Connecting to Supabase...</p>
        <p class="empty-subtitle">Syncing your financial records.</p>
      </div>
    `;
  }
}

/**
 * Get budget limit for a given month
 */
function getBudgetForMonth(monthStr) {
  return parseFloat(state.budgets[monthStr]) || 0;
}

/**
 * Populate Category options in the modal form based on selected type
 */
function updateCategoryOptions(type, selectedCategory = '') {
  const categories = CATEGORIES[type] || [];
  elements.txCategory.innerHTML = categories
    .map(cat => `<option value="${cat}" ${cat === selectedCategory ? 'selected' : ''}>${cat}</option>`)
    .join('');
}

/**
 * Render Summary Cards (Balance, Monthly Income, Monthly Expense)
 */
function renderSummary() {
  let allTimeBalance = 0;
  state.transactions.forEach(t => {
    const val = Number(t.amount) || 0;
    if (t.type === 'income') allTimeBalance += val;
    else if (t.type === 'expense') allTimeBalance -= val;
  });

  let monthlyIncome = 0;
  let monthlyExpenses = 0;

  state.transactions.forEach(t => {
    if (t.date && t.date.startsWith(state.selectedMonth)) {
      const val = Number(t.amount) || 0;
      if (t.type === 'income') {
        monthlyIncome += val;
      } else if (t.type === 'expense') {
        monthlyExpenses += val;
      }
    }
  });

  elements.totalBalance.textContent = formatCurrency(allTimeBalance);
  elements.totalIncome.textContent = formatCurrency(monthlyIncome);
  elements.totalExpenses.textContent = formatCurrency(monthlyExpenses);

  const [year, month] = state.selectedMonth.split('-');
  const dateObj = new Date(Number(year), Number(month) - 1, 1);
  const monthName = dateObj.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  elements.incomePeriodLabel.textContent = `In ${monthName}`;
  elements.expensePeriodLabel.textContent = `In ${monthName}`;
}

/**
 * Filter transactions based on current state (month, type, category, query)
 */
function getFilteredTransactions() {
  return state.transactions.filter(t => {
    if (!t.date || !t.date.startsWith(state.selectedMonth)) {
      return false;
    }

    if (state.filterType !== 'all' && t.type !== state.filterType) {
      return false;
    }

    if (state.filterCategory !== 'all' && t.category !== state.filterCategory) {
      return false;
    }

    if (state.searchQuery.trim() !== '') {
      const q = state.searchQuery.toLowerCase();
      const matchDesc = (t.description || '').toLowerCase().includes(q);
      const matchCat = (t.category || '').toLowerCase().includes(q);
      if (!matchDesc && !matchCat) return false;
    }

    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

/**
 * Render Transaction History List or Friendly Empty State
 */
function renderTransactions() {
  if (state.isLoadingData) return;

  const filtered = getFilteredTransactions();

  if (filtered.length === 0) {
    elements.transactionListContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon-wrap">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="20" height="14" x="2" y="5" rx="2"/>
            <line x1="2" x2="22" y1="10" y2="10"/>
          </svg>
        </div>
        <p class="empty-title">No transactions recorded for this period</p>
        <p class="empty-subtitle">Click "+ Add Transaction" to start tracking your income and expenses.</p>
      </div>
    `;
    return;
  }

  const listItems = filtered.map(t => {
    const isIncome = t.type === 'income';
    const sign = isIncome ? '+' : '-';
    const amountClass = isIncome ? 'income' : 'expense';
    const badgeClass = isIncome ? 'tx-badge-income' : 'tx-badge-expense';

    return `
      <li class="tx-item" data-id="${t.id}">
        <div class="tx-info">
          <div class="tx-badge-icon ${badgeClass}">
            ${isIncome ? '↓' : '↑'}
          </div>
          <div class="tx-desc-box">
            <span class="tx-title">${escapeHTML(t.description)}</span>
            <span class="tx-meta">
              <span>${escapeHTML(t.category)}</span>
              <span class="tx-dot"></span>
              <span>${formatDate(t.date)}</span>
            </span>
          </div>
        </div>
        <div class="tx-right">
          <span class="tx-amount tabular-nums ${amountClass}">
            ${sign}${formatCurrency(t.amount)}
          </span>
          <div class="tx-actions">
            <button class="btn-icon edit-btn" data-id="${t.id}" title="Edit transaction" aria-label="Edit transaction">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
              </svg>
            </button>
            <button class="btn-icon delete-btn" data-id="${t.id}" title="Delete transaction" aria-label="Delete transaction">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </div>
      </li>
    `;
  }).join('');

  elements.transactionListContainer.innerHTML = `
    <ul class="transaction-list">${listItems}</ul>
  `;

  // Attach action handlers
  elements.transactionListContainer.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      openEditModal(id);
    });
  });

  elements.transactionListContainer.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      handleDeleteTransaction(id);
    });
  });
}

/**
 * Render Monthly Budget Tracker Card with color states:
 * - Under 75%: Mint green (#10B981)
 * - 75% to 99%: Amber (#F59E0B) with "Near budget limit" badge
 * - 100% or over: Rose (#F43F5E) with "Over budget!" warning alert
 */
function renderBudget() {
  let monthlyExpenses = 0;
  state.transactions.forEach(t => {
    if (t.type === 'expense' && t.date && t.date.startsWith(state.selectedMonth)) {
      monthlyExpenses += Number(t.amount) || 0;
    }
  });

  const currentBudget = getBudgetForMonth(state.selectedMonth);
  elements.budgetSpentAmount.textContent = formatCurrency(monthlyExpenses);
  elements.budgetTotalLimit.textContent = formatCurrency(currentBudget);

  if (currentBudget <= 0) {
    elements.budgetProgressBar.style.width = '0%';
    elements.budgetProgressBar.className = 'progress-fill';
    elements.budgetRemainingText.textContent = 'No limit set for this month';
    elements.budgetStatusBadge.textContent = 'Unset';
    elements.budgetStatusBadge.className = 'badge';
    elements.budgetAlertBanner.style.display = 'none';
    elements.budgetAlertBanner.className = 'budget-alert-banner';
    elements.budgetAlertBanner.innerHTML = '';
    return;
  }

  const rawPercent = (monthlyExpenses / currentBudget) * 100;
  const progressWidth = Math.min(rawPercent, 100);
  elements.budgetProgressBar.style.width = `${progressWidth}%`;

  const remaining = currentBudget - monthlyExpenses;
  elements.budgetRemainingText.textContent = remaining >= 0
    ? `Remaining: ${formatCurrency(remaining)}`
    : `Over by: ${formatCurrency(Math.abs(remaining))}`;

  // Evaluate budget thresholds
  if (rawPercent >= 100) {
    elements.budgetProgressBar.className = 'progress-fill status-danger';
    elements.budgetStatusBadge.className = 'badge danger';
    elements.budgetStatusBadge.textContent = 'Over budget!';
    elements.budgetAlertBanner.style.display = 'flex';
    elements.budgetAlertBanner.className = 'budget-alert-banner danger';
    elements.budgetAlertBanner.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="12" y1="8" x2="12" y2="12"></line>
        <line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
      <span>Warning: Monthly budget limit exceeded by ${formatCurrency(Math.abs(remaining))}!</span>
    `;
  } else if (rawPercent >= 75) {
    elements.budgetProgressBar.className = 'progress-fill status-warning';
    elements.budgetStatusBadge.className = 'badge warning';
    elements.budgetStatusBadge.textContent = 'Near budget limit';
    elements.budgetAlertBanner.style.display = 'flex';
    elements.budgetAlertBanner.className = 'budget-alert-banner warning';
    elements.budgetAlertBanner.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
        <line x1="12" y1="9" x2="12" y2="13"></line>
        <line x1="12" y1="17" x2="12.01" y2="17"></line>
      </svg>
      <span>Notice: You have spent ${rawPercent.toFixed(0)}% of your monthly budget.</span>
    `;
  } else {
    elements.budgetProgressBar.className = 'progress-fill status-safe';
    elements.budgetStatusBadge.className = 'badge safe';
    elements.budgetStatusBadge.textContent = 'On Track';
    elements.budgetAlertBanner.style.display = 'none';
    elements.budgetAlertBanner.className = 'budget-alert-banner';
    elements.budgetAlertBanner.innerHTML = '';
  }
}

/**
 * Render Category Spending Breakdown (List and Doughnut Chart)
 */
function renderCategoryBreakdownAndChart() {
  const categoryTotals = {};
  let totalExpenseThisMonth = 0;

  state.transactions.forEach(t => {
    if (t.type === 'expense' && t.date && t.date.startsWith(state.selectedMonth)) {
      const amt = Number(t.amount) || 0;
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + amt;
      totalExpenseThisMonth += amt;
    }
  });

  const categories = Object.keys(categoryTotals);

  if (categories.length === 0 || totalExpenseThisMonth === 0) {
    if (categoryDoughnutChart) {
      categoryDoughnutChart.destroy();
      categoryDoughnutChart = null;
    }
    elements.categoryChart.style.display = 'none';
    elements.categoryChartEmpty.style.display = 'flex';
    elements.breakdownContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon-wrap">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
        </div>
        <p class="empty-title">No expense data</p>
        <p class="empty-subtitle">No transactions recorded for this period.</p>
      </div>
    `;
    return;
  }

  elements.categoryChart.style.display = 'block';
  elements.categoryChartEmpty.style.display = 'none';

  const sortedCategories = categories
    .map(cat => ({ category: cat, amount: categoryTotals[cat] }))
    .sort((a, b) => b.amount - a.amount);

  const breakdownHTML = sortedCategories.map(item => {
    const percent = ((item.amount / totalExpenseThisMonth) * 100).toFixed(1);
    const color = CATEGORY_COLORS[item.category] || '#6366F1';
    return `
      <div class="category-bar-item">
        <div class="cat-bar-header">
          <span class="cat-bar-name">${escapeHTML(item.category)}</span>
          <span class="cat-bar-amount tabular-nums">${formatCurrency(item.amount)} (${percent}%)</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width: ${percent}%; background-color: ${color};"></div>
        </div>
      </div>
    `;
  }).join('');

  elements.breakdownContainer.innerHTML = breakdownHTML;

  const labels = sortedCategories.map(i => i.category);
  const data = sortedCategories.map(i => i.amount);
  const bgColors = sortedCategories.map((i, idx) => CATEGORY_COLORS[i.category] || DEFAULT_CHART_COLORS[idx % DEFAULT_CHART_COLORS.length]);

  if (categoryDoughnutChart) {
    categoryDoughnutChart.destroy();
  }

  const ctx = elements.categoryChart.getContext('2d');
  categoryDoughnutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: bgColors,
        borderWidth: 2,
        borderColor: '#FFFFFF',
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            padding: 12,
            font: {
              family: "'Plus Jakarta Sans', sans-serif",
              size: 11,
              weight: 500
            },
            color: '#64748B'
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.parsed || 0;
              const pct = ((value / totalExpenseThisMonth) * 100).toFixed(1);
              return ` ${label}: ${formatCurrency(value)} (${pct}%)`;
            }
          }
        }
      },
      cutout: '68%'
    }
  });
}

/**
 * Render 6-Month Income vs. Expenses Bar Chart
 */
function renderTrendsChart() {
  const [selYear, selMonth] = state.selectedMonth.split('-').map(Number);
  const monthLabels = [];
  const monthKeys = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(selYear, selMonth - 1 - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    monthKeys.push(`${y}-${m}`);
    monthLabels.push(d.toLocaleDateString('en-US', { month: 'short' }));
  }

  const incomeData = new Array(6).fill(0);
  const expenseData = new Array(6).fill(0);
  let hasAnyData = false;

  state.transactions.forEach(t => {
    if (!t.date) return;
    const yyyymm = t.date.substring(0, 7);
    const idx = monthKeys.indexOf(yyyymm);
    if (idx !== -1) {
      const val = Number(t.amount) || 0;
      if (t.type === 'income') {
        incomeData[idx] += val;
        hasAnyData = true;
      } else if (t.type === 'expense') {
        expenseData[idx] += val;
        hasAnyData = true;
      }
    }
  });

  if (!hasAnyData) {
    if (monthlyTrendsBarChart) {
      monthlyTrendsBarChart.destroy();
      monthlyTrendsBarChart = null;
    }
    elements.trendsChart.style.display = 'none';
    elements.trendsChartEmpty.style.display = 'flex';
    return;
  }

  elements.trendsChart.style.display = 'block';
  elements.trendsChartEmpty.style.display = 'none';

  if (monthlyTrendsBarChart) {
    monthlyTrendsBarChart.destroy();
  }

  const ctx = elements.trendsChart.getContext('2d');
  monthlyTrendsBarChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: monthLabels,
      datasets: [
        {
          label: 'Income',
          data: incomeData,
          backgroundColor: '#10B981',
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7
        },
        {
          label: 'Expense',
          data: expenseData,
          backgroundColor: '#F43F5E',
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
            color: '#64748B'
          }
        },
        y: {
          grid: { color: '#F1F5F9' },
          ticks: {
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 10 },
            color: '#94A3B8',
            callback: function(val) {
              return '₱' + (val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val);
            }
          }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            padding: 8,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 },
            color: '#64748B'
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ` ${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
            }
          }
        }
      }
    }
  });
}

/**
 * Re-render all dynamic components
 */
function updateApp() {
  if (!state.currentUser) return;
  renderSummary();
  renderTransactions();
  renderBudget();
  renderCategoryBreakdownAndChart();
  renderTrendsChart();
}

/**
 * Open Modal in Add Mode
 */
function openAddModal() {
  state.editingTxId = null;
  elements.modalTitle.textContent = 'Add Transaction';
  elements.txId.value = '';
  elements.transactionForm.reset();

  const radioExpense = document.querySelector('input[name="txType"][value="expense"]');
  if (radioExpense) radioExpense.checked = true;

  updateCategoryOptions('expense');
  elements.txDate.value = getTodayDateString();
  elements.transactionModal.classList.add('open');
  elements.txDescription.focus();
}

/**
 * Open Modal in Edit Mode pre-filled with data
 */
function openEditModal(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx) return;

  state.editingTxId = id;
  elements.modalTitle.textContent = 'Edit Transaction';
  elements.txId.value = tx.id;
  elements.txDescription.value = tx.description;
  elements.txAmount.value = tx.amount;
  elements.txDate.value = tx.date;

  const targetRadio = document.querySelector(`input[name="txType"][value="${tx.type}"]`);
  if (targetRadio) targetRadio.checked = true;

  updateCategoryOptions(tx.type, tx.category);
  elements.txCategory.value = tx.category;

  elements.transactionModal.classList.add('open');
  elements.txDescription.focus();
}

/**
 * Close Transaction Modal
 */
function closeTxModal() {
  elements.transactionModal.classList.remove('open');
  state.editingTxId = null;
  elements.txId.value = '';
  elements.transactionForm.reset();
}

/**
 * Save Transaction (Add / Edit to Supabase Database)
 */
async function handleSaveTransaction(e) {
  e.preventDefault();
  if (!state.currentUser || !window.supabaseClient) {
    showToast('Please sign in to save transactions.', 'error');
    return;
  }

  const type = document.querySelector('input[name="txType"]:checked').value;
  const description = elements.txDescription.value.trim();
  const amount = parseFloat(elements.txAmount.value);
  const date = elements.txDate.value;
  const category = elements.txCategory.value;

  if (!description || isNaN(amount) || amount <= 0 || !date || !category) {
    showToast('Please provide valid transaction details.', 'error');
    return;
  }

  const submitBtn = elements.transactionForm.querySelector('button[type="submit"]');
  const originalBtnText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    if (state.editingTxId) {
      // Update existing record in Supabase
      const { data, error } = await window.supabaseClient
        .from('transactions')
        .update({
          title: description,
          amount: amount,
          type: type,
          category: category,
          date: date
        })
        .eq('id', state.editingTxId)
        .select()
        .single();

      if (error) throw error;

      // Update in-memory state
      const index = state.transactions.findIndex(t => t.id === state.editingTxId);
      if (index !== -1) {
        state.transactions[index] = {
          ...state.transactions[index],
          description: data.title,
          amount: parseFloat(data.amount) || amount,
          type: data.type,
          category: data.category,
          date: data.date
        };
      }
      showToast('Transaction updated successfully!', 'success');
    } else {
      // Insert new record in Supabase
      const { data, error } = await window.supabaseClient
        .from('transactions')
        .insert([{
          user_id: state.currentUser.id,
          title: description,
          amount: amount,
          type: type,
          category: category,
          date: date
        }])
        .select()
        .single();

      if (error) throw error;

      state.transactions.unshift({
        id: data.id,
        description: data.title,
        amount: parseFloat(data.amount) || amount,
        type: data.type,
        category: data.category,
        date: data.date,
        created_at: data.created_at
      });
      showToast('Transaction recorded to cloud!', 'success');
    }

    closeTxModal();
    updateApp();
  } catch (err) {
    console.error('Error saving transaction to Supabase:', err);
    showToast('Failed to save transaction: ' + (err.message || 'Network error'), 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalBtnText;
  }
}

/**
 * Delete a transaction from Supabase
 */
async function handleDeleteTransaction(id) {
  const tx = state.transactions.find(t => t.id === id);
  if (!tx || !window.supabaseClient) return;

  const confirmed = window.confirm(`Are you sure you want to delete "${tx.description}"?`);
  if (!confirmed) return;

  try {
    const { error } = await window.supabaseClient
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;

    state.transactions = state.transactions.filter(t => t.id !== id);
    showToast('Transaction deleted from cloud.', 'success');
    updateApp();
  } catch (err) {
    console.error('Error deleting transaction from Supabase:', err);
    showToast('Failed to delete transaction: ' + (err.message || 'Network error'), 'error');
  }
}

/**
 * Open Budget Modal for current month
 */
function openBudgetModal() {
  const currentBudget = getBudgetForMonth(state.selectedMonth);
  elements.budgetLimitInput.value = currentBudget > 0 ? currentBudget : '';
  elements.budgetModal.classList.add('open');
  elements.budgetLimitInput.focus();
}

/**
 * Close Budget Modal
 */
function closeBudgetModal() {
  elements.budgetModal.classList.remove('open');
}

/**
 * Save Budget for selected month (Upsert to Supabase)
 */
async function handleSaveBudget(e) {
  e.preventDefault();
  if (!state.currentUser || !window.supabaseClient) {
    showToast('Please sign in to update budget limits.', 'error');
    return;
  }

  const limit = parseFloat(elements.budgetLimitInput.value) || 0;
  const budgetVal = Math.max(0, limit);

  const submitBtn = elements.budgetForm.querySelector('button[type="submit"]');
  const originalBtnText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Updating...';

  try {
    const { data, error } = await window.supabaseClient
      .from('budgets')
      .upsert({
        user_id: state.currentUser.id,
        month_key: state.selectedMonth,
        amount: budgetVal
      }, {
        onConflict: 'user_id,month_key'
      })
      .select()
      .single();

    if (error) throw error;

    state.budgets[state.selectedMonth] = budgetVal;
    showToast(`Monthly budget set to ${formatCurrency(budgetVal)}!`, 'success');
    renderBudget();
    closeBudgetModal();
  } catch (err) {
    console.error('Error saving budget to Supabase:', err);
    showToast('Failed to update budget: ' + (err.message || 'Network error'), 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalBtnText;
  }
}

/**
 * Reset / Clear all data for current user from Supabase
 */
async function handleClearAllData() {
  if (!state.currentUser || !window.supabaseClient) return;

  const confirmed = window.confirm(
    'Are you sure you want to clear your data? This will permanently delete all your transactions and budget limits in Supabase.'
  );

  if (!confirmed) return;

  try {
    // Delete transactions and budgets for this user
    await Promise.all([
      window.supabaseClient.from('transactions').delete().eq('user_id', state.currentUser.id),
      window.supabaseClient.from('budgets').delete().eq('user_id', state.currentUser.id)
    ]);

    state.transactions = [];
    state.budgets = {};
    showToast('All your cloud records have been reset.', 'info');
    updateApp();
  } catch (err) {
    console.error('Error clearing data in Supabase:', err);
    showToast('Failed to clear records: ' + err.message, 'error');
  }
}

/**
 * UI View Switching: Landing Page vs. Dashboard
 */
function showLandingView() {
  elements.landingView.style.display = 'flex';
  elements.dashboardView.style.display = 'none';
  elements.authModal.classList.remove('open');

  // Clean up chart instances when logging out
  if (categoryDoughnutChart) {
    categoryDoughnutChart.destroy();
    categoryDoughnutChart = null;
  }
  if (monthlyTrendsBarChart) {
    monthlyTrendsBarChart.destroy();
    monthlyTrendsBarChart = null;
  }
}

function showDashboardView(user) {
  state.currentUser = user;
  elements.landingView.style.display = 'none';
  elements.dashboardView.style.display = 'flex';
  elements.authModal.classList.remove('open');

  // Set user greeting from user_metadata.full_name or user_metadata.name (Google OAuth) or fallback to email prefix
  const metadata = user.user_metadata || {};
  const fullName = metadata.full_name || metadata.name || user.email?.split('@')[0] || 'User';
  elements.userGreetingName.textContent = fullName;
  elements.userAvatar.textContent = fullName.charAt(0).toUpperCase();

  // Load live data from Supabase
  loadUserData();
}

/**
 * Auth Modal Controls
 */
function openAuthModal(defaultTab = 'login') {
  elements.authAlertBanner.style.display = 'none';
  elements.authAlertBanner.textContent = '';
  switchAuthTab(defaultTab);
  elements.authModal.classList.add('open');
}

function closeAuthModal() {
  elements.authModal.classList.remove('open');
}

function switchAuthTab(tab) {
  if (tab === 'login') {
    elements.tabLoginBtn.classList.add('active');
    elements.tabSignUpBtn.classList.remove('active');
    elements.loginForm.style.display = 'flex';
    elements.signupForm.style.display = 'none';
    elements.loginEmail.focus();
  } else {
    elements.tabSignUpBtn.classList.add('active');
    elements.tabLoginBtn.classList.remove('active');
    elements.signupForm.style.display = 'flex';
    elements.loginForm.style.display = 'none';
    elements.signupName.focus();
  }
  elements.authAlertBanner.style.display = 'none';
}

function showAuthAlert(message, type = 'error') {
  elements.authAlertBanner.textContent = message;
  elements.authAlertBanner.className = `auth-alert ${type}`;
  elements.authAlertBanner.style.display = 'block';
}

/**
 * Event Listeners & Setup
 */
function initEventListeners() {
  // Landing Page Buttons
  if (elements.navLoginBtn) elements.navLoginBtn.addEventListener('click', () => openAuthModal('login'));
  if (elements.navSignUpBtn) elements.navSignUpBtn.addEventListener('click', () => openAuthModal('signup'));
  if (elements.heroGetStartedBtn) elements.heroGetStartedBtn.addEventListener('click', () => openAuthModal('signup'));
  if (elements.heroLoginBtn) elements.heroLoginBtn.addEventListener('click', () => openAuthModal('login'));
  if (elements.footerStartBtn) elements.footerStartBtn.addEventListener('click', () => openAuthModal('signup'));

  // Auth Modal Toggles
  if (elements.closeAuthModalBtn) elements.closeAuthModalBtn.addEventListener('click', closeAuthModal);
  if (elements.backToIntroBtn) elements.backToIntroBtn.addEventListener('click', closeAuthModal);
  if (elements.tabLoginBtn) elements.tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
  if (elements.tabSignUpBtn) elements.tabSignUpBtn.addEventListener('click', () => switchAuthTab('signup'));

  // Google OAuth Button
  if (elements.googleAuthBtn) {
    elements.googleAuthBtn.addEventListener('click', async () => {
      const originalContent = elements.googleAuthBtn.innerHTML;
      elements.googleAuthBtn.disabled = true;
      elements.googleAuthBtn.innerHTML = `
        <div class="spinner" style="width: 16px; height: 16px; border-width: 2px;"></div>
        <span>Connecting to Google...</span>
      `;

      const res = await window.SpendWiseAuth.signInWithGoogle();
      if (!res.success) {
        elements.googleAuthBtn.disabled = false;
        elements.googleAuthBtn.innerHTML = originalContent;
        showAuthAlert(res.message, 'error');
      }
      // On success, browser redirects to Google's consent screen automatically
    });
  }

  // Login Form Submission
  if (elements.loginForm) {
    elements.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = elements.loginForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Authenticating...';

      const res = await window.SpendWiseAuth.logIn(elements.loginEmail.value, elements.loginPassword.value);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Log In to SpendWise';

      if (res.success) {
        elements.loginForm.reset();
        showToast('Welcome back to SpendWise!', 'success');
        showDashboardView(res.user);
      } else {
        showAuthAlert(res.message, 'error');
      }
    });
  }

  // Sign Up Form Submission
  if (elements.signupForm) {
    elements.signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = elements.signupForm.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating Account...';

      const res = await window.SpendWiseAuth.signUp(
        elements.signupName.value,
        elements.signupEmail.value,
        elements.signupPassword.value,
        elements.signupConfirmPassword.value
      );
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Free Account';

      if (res.success) {
        if (res.needsEmailConfirmation) {
          showAuthAlert(res.message, 'success');
          elements.signupForm.reset();
        } else {
          elements.signupForm.reset();
          showToast('Account registered successfully!', 'success');
          showDashboardView(res.user);
        }
      } else {
        showAuthAlert(res.message, 'error');
      }
    });
  }

  // Logout Button
  if (elements.logoutBtn) {
    elements.logoutBtn.addEventListener('click', async () => {
      await window.SpendWiseAuth.logOut();
      state.currentUser = null;
      state.transactions = [];
      state.budgets = {};
      showToast('You have been logged out.', 'info');
      showLandingView();
    });
  }

  // Month selector
  elements.monthFilter.addEventListener('change', (e) => {
    state.selectedMonth = e.target.value;
    updateApp();
  });

  // Type filter buttons
  elements.typeFilterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      elements.typeFilterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filterType = btn.getAttribute('data-type');
      renderTransactions();
    });
  });

  // Search input
  elements.searchTransactions.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderTransactions();
  });

  // Category filter dropdown
  elements.categoryFilter.addEventListener('change', (e) => {
    state.filterCategory = e.target.value;
    renderTransactions();
  });

  // Transaction Modal Open/Close
  elements.openAddModalBtn.addEventListener('click', openAddModal);
  elements.closeModalBtn.addEventListener('click', closeTxModal);
  elements.cancelTxBtn.addEventListener('click', closeTxModal);

  // Type radio toggle in Modal
  elements.txTypeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      updateCategoryOptions(e.target.value);
    });
  });

  // Transaction form submit
  elements.transactionForm.addEventListener('submit', handleSaveTransaction);

  // Budget Modal Open/Close
  elements.setBudgetBtn.addEventListener('click', openBudgetModal);
  elements.closeBudgetModalBtn.addEventListener('click', closeBudgetModal);
  elements.cancelBudgetBtn.addEventListener('click', closeBudgetModal);
  elements.budgetForm.addEventListener('submit', handleSaveBudget);

  // Clear all data
  if (elements.clearDataBtn) {
    elements.clearDataBtn.addEventListener('click', handleClearAllData);
  }

  // Close modals on backdrop click
  window.addEventListener('click', (e) => {
    if (e.target === elements.transactionModal) closeTxModal();
    if (e.target === elements.budgetModal) closeBudgetModal();
    if (e.target === elements.authModal) closeAuthModal();
  });

  // Close modals on Escape key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (elements.transactionModal.classList.contains('open')) closeTxModal();
      if (elements.budgetModal.classList.contains('open')) closeBudgetModal();
      if (elements.authModal.classList.contains('open')) closeAuthModal();
    }
  });
}

/**
 * App Initialization & Supabase Session Detection
 */
async function init() {
  state.selectedMonth = getCurrentYearMonth();
  elements.monthFilter.value = state.selectedMonth;

  updateCategoryOptions('expense');
  initEventListeners();

  // Listen to Supabase auth changes
  if (window.SpendWiseAuth) {
    window.SpendWiseAuth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        if (!state.currentUser || state.currentUser.id !== session.user.id) {
          showDashboardView(session.user);
        }
      } else if (event === 'SIGNED_OUT') {
        state.currentUser = null;
        showLandingView();
      }
    });

    // Check initial active session
    const initialUser = await window.SpendWiseAuth.getCurrentUser();
    if (initialUser) {
      showDashboardView(initialUser);
    } else {
      showLandingView();
    }
  }
}

// Start app once DOM is ready
document.addEventListener('DOMContentLoaded', init);
