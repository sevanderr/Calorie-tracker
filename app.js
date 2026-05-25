/* ============================================
   CalTrack — Calorie Tracker Application Logic
   ============================================ */

(function () {
  'use strict';

  // ─── Constants ─────────────────────────────────────────
  const STORAGE_KEY = 'caltrack_entries';
  const GOAL_KEY = 'caltrack_goal';
  const DEFAULT_GOAL = 2000;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 78; // ~490.09

  const MEAL_EMOJIS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  // ─── State ─────────────────────────────────────────────
  let currentDate = getTodayStr();
  let selectedMeal = 'breakfast';

  // ─── DOM Elements ──────────────────────────────────────
  const $ = (id) => document.getElementById(id);

  const els = {
    dateLabel: $('date-label'),
    dateFull: $('date-full'),
    btnPrevDay: $('btn-prev-day'),
    btnNextDay: $('btn-next-day'),
    progressCalories: $('progress-calories'),
    ringProgress: $('ring-progress'),
    infoGoal: $('info-goal'),
    infoRemaining: $('info-remaining'),
    infoEntries: $('info-entries'),
    macroBreakfast: $('macro-breakfast-val'),
    macroLunch: $('macro-lunch-val'),
    macroDinner: $('macro-dinner-val'),
    macroSnack: $('macro-snack-val'),
    foodLogList: $('food-log-list'),
    emptyState: $('empty-state'),
    chartContainer: $('chart-container'),
    fab: $('fab-add'),
    modalAdd: $('modal-add'),
    modalAddClose: $('modal-add-close'),
    formAdd: $('form-add'),
    inputFood: $('input-food'),
    inputCalories: $('input-calories'),
    mealTypeGrid: $('meal-type-grid'),
    btnSubmitEntry: $('btn-submit-entry'),
    btnSettings: $('btn-settings'),
    modalGoal: $('modal-goal'),
    modalGoalClose: $('modal-goal-close'),
    formGoal: $('form-goal'),
    inputGoal: $('input-goal'),
    btnClearToday: $('btn-clear-today'),
    modalConfirm: $('modal-confirm'),
    btnConfirmCancel: $('btn-confirm-cancel'),
    btnConfirmDelete: $('btn-confirm-delete'),
    toastContainer: $('toast-container'),
  };

  // ─── Utility Functions ─────────────────────────────────

  /** Get today's date as YYYY-MM-DD string */
  function getTodayStr() {
    return formatDateStr(new Date());
  }

  /** Format a Date object to YYYY-MM-DD */
  function formatDateStr(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /** Parse YYYY-MM-DD to Date */
  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  /** Format date for display */
  function formatDateDisplay(str) {
    const date = parseDate(str);
    return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  /** Get relative label for a date */
  function getDateRelativeLabel(str) {
    const today = getTodayStr();
    if (str === today) return 'Today';
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (str === formatDateStr(yesterday)) return 'Yesterday';
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (str === formatDateStr(tomorrow)) return 'Tomorrow';
    const d = parseDate(str);
    return DAY_LABELS[d.getDay()];
  }

  /** Generate unique ID */
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ─── Storage ───────────────────────────────────────────

  function getAllEntries() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  }

  function getEntriesForDate(dateStr) {
    const all = getAllEntries();
    return all[dateStr] || [];
  }

  function saveEntries(all) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  function addEntry(dateStr, entry) {
    const all = getAllEntries();
    if (!all[dateStr]) all[dateStr] = [];
    all[dateStr].push(entry);
    saveEntries(all);
  }

  function removeEntry(dateStr, entryId) {
    const all = getAllEntries();
    if (!all[dateStr]) return;
    all[dateStr] = all[dateStr].filter((e) => e.id !== entryId);
    if (all[dateStr].length === 0) delete all[dateStr];
    saveEntries(all);
  }

  function clearEntriesForDate(dateStr) {
    const all = getAllEntries();
    delete all[dateStr];
    saveEntries(all);
  }

  function getGoal() {
    const g = parseInt(localStorage.getItem(GOAL_KEY), 10);
    return isNaN(g) ? DEFAULT_GOAL : g;
  }

  function setGoal(val) {
    localStorage.setItem(GOAL_KEY, val.toString());
  }

  // ─── Rendering ─────────────────────────────────────────

  function render() {
    renderDate();
    renderDashboard();
    renderFoodLog();
    renderWeeklyChart();
  }

  function renderDate() {
    els.dateLabel.textContent = getDateRelativeLabel(currentDate);
    els.dateFull.textContent = formatDateDisplay(currentDate);

    // Disable next button if date is today or future
    const isToday = currentDate === getTodayStr();
    els.btnNextDay.style.opacity = isToday ? '0.3' : '1';
    els.btnNextDay.style.pointerEvents = isToday ? 'none' : 'auto';
  }

  function renderDashboard() {
    const entries = getEntriesForDate(currentDate);
    const goal = getGoal();
    const total = entries.reduce((sum, e) => sum + e.calories, 0);
    const remaining = Math.max(0, goal - total);
    const isOver = total > goal;

    // Animate calorie count
    animateNumber(els.progressCalories, total);
    els.infoGoal.textContent = goal.toLocaleString();
    els.infoRemaining.textContent = remaining.toLocaleString();
    els.infoEntries.textContent = entries.length;

    // Color remaining if over
    els.infoRemaining.style.color = isOver ? 'var(--danger-start)' : '';
    if (isOver) {
      els.infoRemaining.textContent = '+' + (total - goal).toLocaleString();
    }

    // Progress ring
    const ratio = Math.min(total / goal, 1);
    const offset = RING_CIRCUMFERENCE * (1 - ratio);
    els.ringProgress.style.strokeDashoffset = offset;

    if (isOver) {
      els.ringProgress.classList.add('over-goal');
    } else {
      els.ringProgress.classList.remove('over-goal');
    }

    // Macro breakdown
    const macros = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    entries.forEach((e) => {
      if (macros.hasOwnProperty(e.meal)) macros[e.meal] += e.calories;
    });
    els.macroBreakfast.textContent = macros.breakfast.toLocaleString();
    els.macroLunch.textContent = macros.lunch.toLocaleString();
    els.macroDinner.textContent = macros.dinner.toLocaleString();
    els.macroSnack.textContent = macros.snack.toLocaleString();
  }

  function animateNumber(element, target) {
    const current = parseInt(element.textContent.replace(/,/g, ''), 10) || 0;
    if (current === target) return;

    const duration = 500;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(current + (target - current) * eased);
      element.textContent = value.toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  function renderFoodLog() {
    const entries = getEntriesForDate(currentDate);
    els.foodLogList.innerHTML = '';

    if (entries.length === 0) {
      els.emptyState.classList.add('visible');
      return;
    }

    els.emptyState.classList.remove('visible');

    // Render in reverse chronological order (newest first)
    [...entries].reverse().forEach((entry, i) => {
      const el = document.createElement('div');
      el.className = 'food-entry';
      el.style.animationDelay = `${i * 0.05}s`;
      el.dataset.id = entry.id;

      el.innerHTML = `
        <span class="entry-emoji">${MEAL_EMOJIS[entry.meal] || '🍽️'}</span>
        <div class="entry-info">
          <span class="entry-name">${escapeHtml(entry.name)}</span>
          <span class="entry-meta">${entry.meal} · ${entry.time || ''}</span>
        </div>
        <span class="entry-calories">${entry.calories} kcal</span>
        <button class="entry-delete" aria-label="Delete entry" title="Delete entry">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
        </button>
      `;

      // Delete handler
      el.querySelector('.entry-delete').addEventListener('click', () => {
        el.classList.add('removing');
        setTimeout(() => {
          removeEntry(currentDate, entry.id);
          render();
          showToast('Entry removed', 'info');
        }, 300);
      });

      els.foodLogList.appendChild(el);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderWeeklyChart() {
    els.chartContainer.innerHTML = '';
    const goal = getGoal();
    const today = new Date();
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      days.push(formatDateStr(d));
    }

    // Find max value for scaling
    let maxVal = goal;
    days.forEach((d) => {
      const entries = getEntriesForDate(d);
      const total = entries.reduce((sum, e) => sum + e.calories, 0);
      if (total > maxVal) maxVal = total;
    });

    // Goal line position
    const goalLinePercent = (goal / maxVal) * 100;
    const goalLine = document.createElement('div');
    goalLine.className = 'chart-goal-line';
    goalLine.style.bottom = `${goalLinePercent}%`;
    const goalLabel = document.createElement('span');
    goalLabel.className = 'chart-goal-label';
    goalLabel.textContent = `Goal: ${goal.toLocaleString()}`;
    goalLine.appendChild(goalLabel);
    els.chartContainer.appendChild(goalLine);

    days.forEach((dateStr) => {
      const entries = getEntriesForDate(dateStr);
      const total = entries.reduce((sum, e) => sum + e.calories, 0);
      const isToday = dateStr === getTodayStr();
      const isOver = total > goal;
      const heightPercent = maxVal > 0 ? (total / maxVal) * 100 : 0;

      const dayEl = document.createElement('div');
      dayEl.className = 'chart-day';

      const date = parseDate(dateStr);
      const label = document.createElement('span');
      label.className = 'chart-label' + (isToday ? ' today' : '');
      label.textContent = DAY_LABELS[date.getDay()];

      const barWrapper = document.createElement('div');
      barWrapper.className = 'chart-bar-wrapper';

      const bar = document.createElement('div');
      bar.className = 'chart-bar' + (isToday ? ' today' : '') + (isOver ? ' over' : '');
      bar.style.height = '0%';

      const tooltip = document.createElement('span');
      tooltip.className = 'chart-bar-tooltip';
      tooltip.textContent = `${total.toLocaleString()} kcal`;
      bar.appendChild(tooltip);

      barWrapper.appendChild(bar);
      dayEl.appendChild(barWrapper);
      dayEl.appendChild(label);
      els.chartContainer.appendChild(dayEl);

      // Animate bar height in
      requestAnimationFrame(() => {
        setTimeout(() => {
          bar.style.height = `${Math.max(heightPercent, 2)}%`;
        }, 100);
      });
    });
  }

  // ─── Modal Helpers ─────────────────────────────────────

  function openModal(modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    [els.modalAdd, els.modalGoal, els.modalConfirm].forEach(closeModal);
  }

  // ─── Toast ─────────────────────────────────────────────

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 300);
    }, 2200);
  }

  // ─── Event Handlers ────────────────────────────────────

  // Date navigation
  els.btnPrevDay.addEventListener('click', () => {
    const d = parseDate(currentDate);
    d.setDate(d.getDate() - 1);
    currentDate = formatDateStr(d);
    render();
  });

  els.btnNextDay.addEventListener('click', () => {
    const d = parseDate(currentDate);
    d.setDate(d.getDate() + 1);
    if (formatDateStr(d) > getTodayStr()) return;
    currentDate = formatDateStr(d);
    render();
  });

  // FAB → open add modal
  els.fab.addEventListener('click', () => {
    els.formAdd.reset();
    // Reset meal selection to breakfast
    document.querySelectorAll('.meal-type-btn').forEach((b) => b.classList.remove('active'));
    document.querySelector('[data-meal="breakfast"]').classList.add('active');
    selectedMeal = 'breakfast';
    openModal(els.modalAdd);
    setTimeout(() => els.inputFood.focus(), 350);
  });

  // Close add modal
  els.modalAddClose.addEventListener('click', () => closeModal(els.modalAdd));

  // Meal type selection
  els.mealTypeGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.meal-type-btn');
    if (!btn) return;
    document.querySelectorAll('.meal-type-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    selectedMeal = btn.dataset.meal;
  });

  // Submit add form
  els.formAdd.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.inputFood.value.trim();
    const calories = parseInt(els.inputCalories.value, 10);

    if (!name || isNaN(calories) || calories < 1) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const entry = {
      id: uid(),
      name,
      calories,
      meal: selectedMeal,
      time: timeStr,
    };

    addEntry(currentDate, entry);
    closeModal(els.modalAdd);
    render();
    showToast(`${name} — ${calories} kcal added`, 'success');
  });

  // Settings → open goal modal
  els.btnSettings.addEventListener('click', () => {
    els.inputGoal.value = getGoal();
    openModal(els.modalGoal);
    setTimeout(() => els.inputGoal.focus(), 350);
  });

  // Close goal modal
  els.modalGoalClose.addEventListener('click', () => closeModal(els.modalGoal));

  // Goal presets
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.inputGoal.value = btn.dataset.goal;
    });
  });

  // Submit goal form
  els.formGoal.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = parseInt(els.inputGoal.value, 10);
    if (isNaN(val) || val < 500 || val > 10000) {
      showToast('Goal must be between 500–10,000 kcal', 'error');
      return;
    }
    setGoal(val);
    closeModal(els.modalGoal);
    render();
    showToast(`Daily goal set to ${val.toLocaleString()} kcal`, 'success');
  });

  // Clear today → confirm
  els.btnClearToday.addEventListener('click', () => {
    const entries = getEntriesForDate(currentDate);
    if (entries.length === 0) {
      showToast('No entries to clear', 'info');
      return;
    }
    openModal(els.modalConfirm);
  });

  els.btnConfirmCancel.addEventListener('click', () => closeModal(els.modalConfirm));

  els.btnConfirmDelete.addEventListener('click', () => {
    clearEntriesForDate(currentDate);
    closeModal(els.modalConfirm);
    render();
    showToast('All entries cleared', 'info');
  });

  // Close modals on overlay click
  [els.modalAdd, els.modalGoal, els.modalConfirm].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  // Close modals on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  // ─── Init ──────────────────────────────────────────────
  render();
})();
