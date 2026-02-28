// tokenomics dashboard — vanilla JS + Chart.js
(function () {
  'use strict';

  // ── Chart.js global defaults (dark theme) ──
  Chart.defaults.color = '#c9d1d9';
  Chart.defaults.borderColor = '#21262d';
  Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";

  // ── Color palette ──
  const COLORS = [
    '#58a6ff', // blue
    '#3fb950', // green
    '#bc8cff', // purple
    '#d29922', // yellow
    '#f85149', // red
    '#79c0ff', // light blue
    '#56d364', // light green
    '#d2a8ff', // light purple
    '#e3b341', // light yellow
    '#ff7b72', // light red
  ];

  // ── Utility functions ──
  function formatCurrency(amount) {
    return '$' + Number(amount).toFixed(2);
  }

  function formatTokens(count) {
    if (count >= 1_000_000) return (count / 1_000_000).toFixed(1) + 'M';
    if (count >= 1_000) return (count / 1_000).toFixed(1) + 'K';
    return String(count);
  }

  function formatDuration(seconds) {
    if (!seconds || seconds <= 0) return '0s';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return h + 'h ' + m + 'm';
    if (m > 0) return m + 'm ' + s + 's';
    return s + 's';
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  async function fetchJSON(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.statusText);
      return await res.json();
    } catch (err) {
      console.error('Fetch failed:', url, err);
      return null;
    }
  }

  // ── Chart instance tracking ──
  const charts = {};

  function destroyChart(key) {
    if (charts[key]) {
      charts[key].destroy();
      delete charts[key];
    }
  }

  // ── Tab navigation ──
  function initTabs() {
    const tabs = document.querySelectorAll('.nav-tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        switchTab(tab.dataset.tab);
      });
    });

    // Restore from hash
    const hash = window.location.hash.replace('#', '');
    if (hash && document.getElementById('tab-' + hash)) {
      switchTab(hash);
    }
  }

  function switchTab(tabId) {
    // Update nav
    document.querySelectorAll('.nav-tab').forEach(function (t) {
      t.classList.toggle('active', t.dataset.tab === tabId);
    });

    // Update sections
    document.querySelectorAll('.tab-section').forEach(function (s) {
      s.classList.toggle('active', s.id === 'tab-' + tabId);
    });

    // Update hash
    window.location.hash = tabId;

    // Load data for this tab
    loadTabData(tabId);
  }

  function loadTabData(tabId) {
    switch (tabId) {
      case 'overview': loadOverview(); break;
      case 'sessions': loadSessions(); break;
      case 'by-tool': loadByTool(); break;
      case 'by-model': loadByModel(); break;
      case 'by-feature': loadByFeature(); break;
      case 'rate-limits': loadRateLimits(); break;
      case 'optimization': loadOptimization(); break;
      case 'budget': loadBudget(); break;
    }
  }

  // ── Overview ──
  async function loadOverview() {
    const [summary, dailySpend] = await Promise.all([
      fetchJSON('/api/summary'),
      fetchJSON('/api/daily-spend?days=30'),
    ]);

    if (summary) {
      renderStatCard('today', summary.today);
      renderStatCard('week', summary.week);
      renderStatCard('month', summary.month);
    }

    if (dailySpend) {
      renderDailySpendChart(dailySpend);
      const hasData = dailySpend.some(function (d) { return d.cost > 0; });
      toggleEmpty('overview-empty', !hasData);
    }
  }

  function renderStatCard(period, data) {
    document.getElementById('stat-' + period + '-cost').textContent = formatCurrency(data.cost);
    document.getElementById('stat-' + period + '-input').textContent = formatTokens(data.inputTokens) + ' input';
    document.getElementById('stat-' + period + '-output').textContent = formatTokens(data.outputTokens) + ' output tokens';
    document.getElementById('stat-' + period + '-events').textContent = String(data.events);
  }

  function renderDailySpendChart(data) {
    destroyChart('dailySpend');
    var ctx = document.getElementById('chart-daily-spend');
    if (!ctx) return;

    charts.dailySpend = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map(function (d) { return d.date; }),
        datasets: [{
          label: 'Daily Spend ($)',
          data: data.map(function (d) { return d.cost; }),
          borderColor: '#58a6ff',
          backgroundColor: 'rgba(88, 166, 255, 0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 2,
          pointHoverRadius: 5,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (ctx) { return formatCurrency(ctx.parsed.y); },
            },
          },
        },
        scales: {
          x: {
            grid: { color: '#21262d' },
            ticks: {
              maxTicksLimit: 10,
              font: { size: 11 },
            },
          },
          y: {
            grid: { color: '#21262d' },
            beginAtZero: true,
            ticks: {
              callback: function (v) { return '$' + v; },
              font: { size: 11 },
            },
          },
        },
      },
    });
  }

  // ── Sessions ──
  async function loadSessions() {
    var data = await fetchJSON('/api/sessions');
    var tbody = document.getElementById('sessions-tbody');
    if (!tbody) return;

    if (!data || data.length === 0) {
      tbody.innerHTML = '';
      toggleEmpty('sessions-empty', true);
      return;
    }

    toggleEmpty('sessions-empty', false);
    tbody.innerHTML = data.map(function (s) {
      return '<tr>'
        + '<td>' + esc(s.label || '-') + '</td>'
        + '<td>' + formatDate(s.startedAt) + '</td>'
        + '<td>' + formatDuration(s.durationSec) + '</td>'
        + '<td>' + formatCurrency(s.cost) + '</td>'
        + '<td>' + formatTokens(s.inputTokens) + '</td>'
        + '<td>' + formatTokens(s.outputTokens) + '</td>'
        + '<td>' + esc((s.models || []).join(', ')) + '</td>'
        + '</tr>';
    }).join('');
  }

  // ── By Tool ──
  async function loadByTool() {
    var data = await fetchJSON('/api/by-tool');
    if (!data || data.length === 0) {
      toggleEmpty('by-tool-empty', true);
      destroyChart('byTool');
      document.getElementById('by-tool-tbody').innerHTML = '';
      return;
    }

    toggleEmpty('by-tool-empty', false);

    // Chart
    destroyChart('byTool');
    var ctx = document.getElementById('chart-by-tool');
    if (ctx) {
      charts.byTool = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: data.map(function (d) { return d.tool; }),
          datasets: [{
            data: data.map(function (d) { return d.cost; }),
            backgroundColor: COLORS.slice(0, data.length),
            borderColor: '#161b22',
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { padding: 12, font: { size: 12 } },
            },
            tooltip: {
              callbacks: {
                label: function (ctx) { return ctx.label + ': ' + formatCurrency(ctx.parsed); },
              },
            },
          },
        },
      });
    }

    // Table
    var tbody = document.getElementById('by-tool-tbody');
    if (tbody) {
      tbody.innerHTML = data.map(function (d) {
        return '<tr>'
          + '<td>' + esc(d.tool) + '</td>'
          + '<td>' + formatCurrency(d.cost) + '</td>'
          + '<td>' + formatTokens(d.inputTokens) + '</td>'
          + '<td>' + formatTokens(d.outputTokens) + '</td>'
          + '<td>' + (d.events || 0) + '</td>'
          + '</tr>';
      }).join('');
    }
  }

  // ── By Model ──
  async function loadByModel() {
    var data = await fetchJSON('/api/by-model');
    if (!data || data.length === 0) {
      toggleEmpty('by-model-empty', true);
      destroyChart('byModel');
      document.getElementById('by-model-tbody').innerHTML = '';
      return;
    }

    toggleEmpty('by-model-empty', false);

    // Chart
    destroyChart('byModel');
    var ctx = document.getElementById('chart-by-model');
    if (ctx) {
      charts.byModel = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: data.map(function (d) { return d.model; }),
          datasets: [{
            label: 'Cost ($)',
            data: data.map(function (d) { return d.cost; }),
            backgroundColor: COLORS.slice(0, data.length),
            borderRadius: 4,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          indexAxis: 'y',
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (ctx) { return formatCurrency(ctx.parsed.x); },
              },
            },
          },
          scales: {
            x: {
              grid: { color: '#21262d' },
              beginAtZero: true,
              ticks: {
                callback: function (v) { return '$' + v; },
                font: { size: 11 },
              },
            },
            y: {
              grid: { display: false },
              ticks: { font: { size: 12 } },
            },
          },
        },
      });
    }

    // Table
    var tbody = document.getElementById('by-model-tbody');
    if (tbody) {
      tbody.innerHTML = data.map(function (d) {
        return '<tr>'
          + '<td>' + esc(d.model) + '</td>'
          + '<td>' + formatCurrency(d.cost) + '</td>'
          + '<td>' + formatTokens(d.inputTokens) + '</td>'
          + '<td>' + formatTokens(d.outputTokens) + '</td>'
          + '<td>' + (d.events || 0) + '</td>'
          + '</tr>';
      }).join('');
    }
  }

  // ── By Feature ──
  async function loadByFeature() {
    var data = await fetchJSON('/api/by-label');
    if (!data || data.length === 0) {
      toggleEmpty('by-feature-empty', true);
      destroyChart('byFeature');
      document.getElementById('by-feature-tbody').innerHTML = '';
      return;
    }

    toggleEmpty('by-feature-empty', false);

    // Chart
    destroyChart('byFeature');
    var ctx = document.getElementById('chart-by-feature');
    if (ctx) {
      charts.byFeature = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: data.map(function (d) { return d.label; }),
          datasets: [{
            label: 'Cost ($)',
            data: data.map(function (d) { return d.cost; }),
            backgroundColor: COLORS.slice(0, data.length),
            borderRadius: 4,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (ctx) { return formatCurrency(ctx.parsed.y); },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { size: 12 } },
            },
            y: {
              grid: { color: '#21262d' },
              beginAtZero: true,
              ticks: {
                callback: function (v) { return '$' + v; },
                font: { size: 11 },
              },
            },
          },
        },
      });
    }

    // Table
    var tbody = document.getElementById('by-feature-tbody');
    if (tbody) {
      tbody.innerHTML = data.map(function (d) {
        return '<tr>'
          + '<td>' + esc(d.label) + '</td>'
          + '<td>' + formatCurrency(d.cost) + '</td>'
          + '<td>' + formatTokens(d.inputTokens) + '</td>'
          + '<td>' + formatTokens(d.outputTokens) + '</td>'
          + '<td>' + (d.events || 0) + '</td>'
          + '</tr>';
      }).join('');
    }
  }

  // ── Rate Limits ──
  async function loadRateLimits() {
    var data = await fetchJSON('/api/rate-limits');
    var container = document.getElementById('rate-limits-cards');
    if (!container) return;

    if (!data || data.length === 0) {
      container.innerHTML = '';
      toggleEmpty('rate-limits-empty', true);
      return;
    }

    toggleEmpty('rate-limits-empty', false);
    container.innerHTML = data.map(function (rl) {
      var pct = rl.limit > 0 ? Math.min((rl.current / rl.limit) * 100, 100) : 0;
      var level = pct >= 80 ? 'high' : pct >= 50 ? 'medium' : 'low';
      return '<div class="rate-limit-card">'
        + '<h3>' + esc(rl.tool) + '</h3>'
        + '<div class="progress-bar"><div class="progress-fill ' + level + '" style="width:' + pct + '%"></div></div>'
        + '<div class="progress-label"><span>' + rl.current + ' / ' + rl.limit + '</span><span>' + Math.round(pct) + '%</span></div>'
        + (rl.resetsAt ? '<div style="font-size:0.75rem;color:#8b949e;margin-top:0.35rem">Resets ' + formatDate(rl.resetsAt) + '</div>' : '')
        + '</div>';
    }).join('');
  }

  // ── Optimization ──
  async function loadOptimization() {
    var data = await fetchJSON('/api/optimize');
    var container = document.getElementById('optimization-cards');
    if (!container) return;

    if (!data || data.length === 0) {
      container.innerHTML = '';
      toggleEmpty('optimization-empty', true);
      return;
    }

    toggleEmpty('optimization-empty', false);
    container.innerHTML = data.map(function (s) {
      return '<div class="optimization-card">'
        + '<h3>' + esc(s.title) + '</h3>'
        + '<p>' + esc(s.description) + '</p>'
        + (s.estimatedSavings ? '<div class="optimization-savings">Estimated savings: ' + formatCurrency(s.estimatedSavings) + '/month</div>' : '')
        + '</div>';
    }).join('');
  }

  // ── Budget ──
  async function loadBudget() {
    var [budgets, alerts] = await Promise.all([
      fetchJSON('/api/budgets'),
      fetchJSON('/api/alerts'),
    ]);

    var gaugeContainer = document.getElementById('budget-gauges');
    if (gaugeContainer) {
      if (!budgets || budgets.length === 0) {
        gaugeContainer.innerHTML = '';
        toggleEmpty('budget-empty', true);
      } else {
        toggleEmpty('budget-empty', false);
        gaugeContainer.innerHTML = budgets.map(function (b, i) {
          var chartId = 'budget-gauge-' + i;
          return '<div class="budget-card">'
            + '<h3>' + esc(b.period) + ' Budget</h3>'
            + '<div class="budget-chart-container"><canvas id="' + chartId + '"></canvas></div>'
            + '<div class="budget-spent" style="color:' + (b.spent > b.limit ? '#f85149' : '#58a6ff') + '">' + formatCurrency(b.spent) + '</div>'
            + '<div class="budget-limit">of ' + formatCurrency(b.limit) + '</div>'
            + '</div>';
        }).join('');

        // Render gauge charts
        budgets.forEach(function (b, i) {
          var chartId = 'budget-gauge-' + i;
          destroyChart(chartId);
          var ctx = document.getElementById(chartId);
          if (!ctx) return;
          var spent = Math.min(b.spent, b.limit);
          var remaining = Math.max(b.limit - b.spent, 0);
          var overColor = b.spent > b.limit ? '#f85149' : '#58a6ff';

          charts[chartId] = new Chart(ctx, {
            type: 'doughnut',
            data: {
              labels: ['Spent', 'Remaining'],
              datasets: [{
                data: [spent, remaining],
                backgroundColor: [overColor, '#21262d'],
                borderWidth: 0,
              }],
            },
            options: {
              responsive: true,
              maintainAspectRatio: true,
              cutout: '72%',
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    label: function (ctx) { return ctx.label + ': ' + formatCurrency(ctx.parsed); },
                  },
                },
              },
            },
          });
        });
      }
    }

    // Alerts table
    var alertsTbody = document.getElementById('alerts-tbody');
    if (alertsTbody) {
      if (!alerts || alerts.length === 0) {
        alertsTbody.innerHTML = '';
        toggleEmpty('alerts-empty', true);
      } else {
        toggleEmpty('alerts-empty', false);
        alertsTbody.innerHTML = alerts.map(function (a) {
          return '<tr>'
            + '<td>' + formatDate(a.timestamp) + '</td>'
            + '<td>' + esc(a.type) + '</td>'
            + '<td>' + esc(a.message) + '</td>'
            + '<td>' + (a.threshold != null ? formatCurrency(a.threshold) : '-') + '</td>'
            + '<td>' + (a.actual != null ? formatCurrency(a.actual) : '-') + '</td>'
            + '</tr>';
        }).join('');
      }
    }
  }

  // ── Helpers ──
  function toggleEmpty(elementId, show) {
    var el = document.getElementById(elementId);
    if (el) {
      el.classList.toggle('hidden', !show);
    }
  }

  function esc(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  }

  // ── Auto-refresh ──
  var refreshInterval = null;

  function startAutoRefresh() {
    if (refreshInterval) clearInterval(refreshInterval);
    refreshInterval = setInterval(function () {
      var active = document.querySelector('.nav-tab.active');
      if (active) {
        loadTabData(active.dataset.tab);
      }
    }, 30000);
  }

  // ── Init ──
  document.addEventListener('DOMContentLoaded', function () {
    initTabs();
    loadOverview();
    startAutoRefresh();
  });
})();
