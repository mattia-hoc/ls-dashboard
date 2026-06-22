export const DASHBOARD_HTML = /* html */ `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Dashboard — Laura Sommaruga</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
<style>
  :root {
    --bg: #0a0a0a;
    --surface: #141414;
    --surface2: #1e1e1e;
    --border: #2a2a2a;
    --accent: #e100a0;
    --accent2: #7c3aed;
    --text: #f0f0f0;
    --text2: #888;
    --green: #10b981;
    --red: #ef4444;
    --yellow: #f59e0b;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.5; min-height: 100vh; }

  /* Layout */
  .shell { display: flex; min-height: 100vh; }
  .sidebar { width: 220px; flex-shrink: 0; background: var(--surface); border-right: 1px solid var(--border); padding: 24px 0; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; overflow-y: auto; }
  .main { flex: 1; padding: 28px 32px; overflow-x: hidden; max-width: calc(100vw - 220px); }

  /* Sidebar */
  .logo { padding: 0 20px 24px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
  .logo-name { font-size: 15px; font-weight: 700; color: var(--text); }
  .logo-sub { font-size: 11px; color: var(--text2); margin-top: 2px; }

  .nav-label { padding: 0 20px 8px; font-size: 10px; color: var(--text2); text-transform: uppercase; letter-spacing: .08em; }
  .nav-item { display: flex; align-items: center; gap: 10px; padding: 9px 20px; color: var(--text2); cursor: pointer; transition: all .15s; font-size: 13px; border-left: 3px solid transparent; }
  .nav-item:hover { color: var(--text); background: var(--surface2); }
  .nav-item.active { color: var(--accent); border-left-color: var(--accent); background: rgba(225,0,160,.07); }
  .nav-icon { width: 16px; text-align: center; opacity: .7; }

  /* Filters panel */
  .filters { background: var(--surface); border-bottom: 1px solid var(--border); padding: 12px 32px; display: flex; align-items: center; gap: 16px; flex-wrap: wrap; position: sticky; top: 0; z-index: 10; }
  .filter-group { display: flex; align-items: center; gap: 8px; }
  .filter-label { font-size: 11px; color: var(--text2); white-space: nowrap; }
  select, input[type=date] { background: var(--surface2); border: 1px solid var(--border); color: var(--text); padding: 5px 10px; border-radius: 6px; font-size: 12px; outline: none; cursor: pointer; }
  select:focus, input[type=date]:focus { border-color: var(--accent); }
  .toggle-group { display: flex; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .toggle-btn { padding: 5px 14px; font-size: 12px; color: var(--text2); background: var(--surface2); cursor: pointer; border: none; transition: all .15s; }
  .toggle-btn.active { background: var(--accent); color: #fff; }
  .btn-refresh { margin-left: auto; padding: 6px 16px; background: var(--accent); color: #fff; border: none; border-radius: 6px; font-size: 12px; cursor: pointer; font-weight: 600; transition: opacity .15s; }
  .btn-refresh:hover { opacity: .8; }
  .btn-refresh:disabled { opacity: .4; cursor: default; }

  /* Sections */
  .section { display: none; }
  .section.active { display: block; }

  /* KPI cards */
  .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 14px; margin-bottom: 28px; }
  .kpi-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 18px 20px; }
  .kpi-label { font-size: 11px; color: var(--text2); text-transform: uppercase; letter-spacing: .06em; margin-bottom: 8px; }
  .kpi-value { font-size: 28px; font-weight: 700; line-height: 1; }
  .kpi-sub { font-size: 11px; color: var(--text2); margin-top: 6px; }
  .kpi-trend { display: inline-flex; align-items: center; gap: 3px; font-size: 11px; margin-top: 6px; }
  .trend-up { color: var(--green); }
  .trend-down { color: var(--red); }

  /* Charts */
  .chart-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
  .chart-full { grid-column: 1 / -1; }
  .chart-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 20px; }
  .chart-title { font-size: 13px; font-weight: 600; margin-bottom: 16px; color: var(--text); }
  .chart-wrap { position: relative; height: 220px; }
  .chart-wrap.tall { height: 280px; }

  /* Funnel */
  .funnel-wrap { display: flex; align-items: stretch; gap: 0; margin-top: 8px; }
  .funnel-stage { flex: 1; background: var(--surface2); border: 1px solid var(--border); padding: 16px; text-align: center; position: relative; }
  .funnel-stage:not(:last-child)::after { content: '→'; position: absolute; right: -12px; top: 50%; transform: translateY(-50%); color: var(--text2); font-size: 18px; z-index: 1; background: var(--bg); padding: 4px; }
  .funnel-stage:first-child { border-radius: 8px 0 0 8px; }
  .funnel-stage:last-child { border-radius: 0 8px 8px 0; }
  .funnel-stage-label { font-size: 10px; color: var(--text2); text-transform: uppercase; letter-spacing: .08em; margin-bottom: 8px; }
  .funnel-stage-value { font-size: 24px; font-weight: 700; }
  .funnel-stage-sub { font-size: 11px; color: var(--text2); margin-top: 4px; }
  .funnel-drop { font-size: 11px; margin-top: 6px; }
  .funnel-bar { height: 4px; border-radius: 2px; margin-top: 10px; background: var(--accent); transition: width .5s; }
  .funnel-stage:nth-child(1) .funnel-bar { background: var(--accent); }
  .funnel-stage:nth-child(2) .funnel-bar { background: var(--accent2); }
  .funnel-stage:nth-child(3) .funnel-bar { background: var(--green); }
  .funnel-stage:nth-child(4) .funnel-bar { background: var(--yellow); }

  /* Table */
  .table-wrap { overflow-x: auto; margin-top: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; padding: 10px 12px; font-size: 11px; color: var(--text2); text-transform: uppercase; letter-spacing: .06em; border-bottom: 1px solid var(--border); white-space: nowrap; cursor: pointer; user-select: none; }
  th:hover { color: var(--text); }
  td { padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: var(--surface2); }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; }
  .badge-awareness { background: rgba(124,58,237,.2); color: #a78bfa; }
  .badge-interest { background: rgba(59,130,246,.2); color: #93c5fd; }
  .badge-consideration { background: rgba(245,158,11,.2); color: #fcd34d; }
  .badge-conversion { background: rgba(16,185,129,.2); color: #6ee7b7; }
  .badge-null { background: var(--surface2); color: var(--text2); }
  .ctr-bar { display: flex; align-items: center; gap: 8px; }
  .ctr-track { flex: 1; height: 4px; background: var(--surface2); border-radius: 2px; overflow: hidden; max-width: 60px; }
  .ctr-fill { height: 100%; background: var(--accent); border-radius: 2px; }

  /* Loading / error */
  .loading { display: flex; align-items: center; justify-content: center; height: 200px; color: var(--text2); font-size: 13px; }
  .spinner { width: 20px; height: 20px; border: 2px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; margin-right: 10px; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .error-box { background: rgba(239,68,68,.1); border: 1px solid rgba(239,68,68,.3); border-radius: 8px; padding: 16px 20px; color: #fca5a5; font-size: 13px; margin-bottom: 20px; }

  /* Geo table */
  .geo-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
  .geo-country { width: 30px; font-size: 11px; color: var(--text2); font-weight: 600; }
  .geo-bar-wrap { flex: 1; height: 6px; background: var(--surface2); border-radius: 3px; overflow: hidden; }
  .geo-bar { height: 100%; border-radius: 3px; background: linear-gradient(90deg, var(--accent), var(--accent2)); }
  .geo-value { font-size: 12px; color: var(--text2); width: 60px; text-align: right; }

  /* Responsive */
  @media (max-width: 900px) {
    .sidebar { display: none; }
    .main { padding: 16px; max-width: 100vw; }
    .chart-grid { grid-template-columns: 1fr; }
    .funnel-wrap { flex-direction: column; }
    .funnel-stage:not(:last-child)::after { content: '↓'; right: 50%; top: auto; bottom: -14px; }
    .funnel-stage:first-child, .funnel-stage:last-child, .funnel-stage { border-radius: 8px; margin-bottom: 2px; }
  }
</style>
</head>
<body>
<div class="shell">

<!-- Sidebar -->
<nav class="sidebar">
  <div class="logo">
    <div class="logo-name">Laura Sommaruga</div>
    <div class="logo-sub">Linkscale Dashboard</div>
  </div>
  <div class="nav-label">Sezioni</div>
  <div class="nav-item active" data-section="overview">
    <span class="nav-icon">◈</span> Overview
  </div>
  <div class="nav-item" data-section="channels">
    <span class="nav-icon">⊞</span> Canali
  </div>
  <div class="nav-item" data-section="funnel">
    <span class="nav-icon">⌥</span> Funnel
  </div>
  <div class="nav-item" data-section="links">
    <span class="nav-icon">⊡</span> Link
  </div>
  <div class="nav-item" data-section="geo">
    <span class="nav-icon">◎</span> Geo
  </div>
</nav>

<!-- Main -->
<div style="flex:1; display:flex; flex-direction:column;">

  <!-- Filters bar -->
  <div class="filters">
    <div class="filter-group">
      <span class="filter-label">Dal</span>
      <input type="date" id="f-from" />
    </div>
    <div class="filter-group">
      <span class="filter-label">Al</span>
      <input type="date" id="f-to" />
    </div>
    <div class="filter-group">
      <span class="filter-label">Canale</span>
      <select id="f-folder">
        <option value="">Tutti</option>
      </select>
    </div>
    <div class="filter-group">
      <span class="filter-label">Granularità</span>
      <div class="toggle-group">
        <button class="toggle-btn active" data-gran="day">Giorno</button>
        <button class="toggle-btn" data-gran="week">Settimana</button>
      </div>
    </div>
    <button class="btn-refresh" id="btn-refresh">↻ Aggiorna</button>
  </div>

  <div class="main">
    <div id="error-box" class="error-box" style="display:none;"></div>

    <!-- Overview -->
    <div id="s-overview" class="section active">
      <div class="kpi-grid" id="kpi-grid">
        <div class="loading"><div class="spinner"></div> Caricamento...</div>
      </div>
      <div class="chart-grid">
        <div class="chart-card chart-full">
          <div class="chart-title">Visite giornaliere — Reali vs Bot</div>
          <div class="chart-wrap tall"><canvas id="chart-daily"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-title">Sorgente social</div>
          <div class="chart-wrap"><canvas id="chart-social"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-title">Top referrer</div>
          <div class="chart-wrap"><canvas id="chart-referrers"></canvas></div>
        </div>
      </div>
    </div>

    <!-- Channels -->
    <div id="s-channels" class="section">
      <div class="chart-grid">
        <div class="chart-card chart-full">
          <div class="chart-title">Visite per canale</div>
          <div class="chart-wrap"><canvas id="chart-folders"></canvas></div>
        </div>
      </div>
    </div>

    <!-- Funnel -->
    <div id="s-funnel" class="section">
      <div class="chart-card" style="margin-bottom:20px;">
        <div class="chart-title">Funnel traffico → OF</div>
        <div id="funnel-vis" class="funnel-wrap">
          <div class="loading"><div class="spinner"></div> Caricamento...</div>
        </div>
        <div style="margin-top:16px; font-size:11px; color:var(--text2);">
          * Il click proxy su OF è calcolato dai btn_v (click sui pulsanti OF nelle landing page).
          La conversione reale su OF è stimata al 25–50% a causa della perdita cookie.
        </div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Trend conversion proxy (click OF) vs Visite</div>
        <div class="chart-wrap tall"><canvas id="chart-funnel-trend"></canvas></div>
      </div>
    </div>

    <!-- Links table -->
    <div id="s-links" class="section">
      <div class="chart-card">
        <div class="chart-title">Performance link <span id="links-count" style="color:var(--text2); font-weight:400;"></span></div>
        <div class="table-wrap">
          <table id="links-table">
            <thead>
              <tr>
                <th data-col="slug">Slug</th>
                <th data-col="source_channel">Canale</th>
                <th data-col="funnel_stage">Fase</th>
                <th data-col="visits">Visite ↓</th>
                <th data-col="unique_visitors">Unici</th>
                <th data-col="of_clicks">Click OF</th>
                <th data-col="ctr">CTR</th>
                <th data-col="bots">Bot</th>
              </tr>
            </thead>
            <tbody id="links-tbody">
              <tr><td colspan="8"><div class="loading"><div class="spinner"></div> Caricamento...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Geo -->
    <div id="s-geo" class="section">
      <div class="chart-card">
        <div class="chart-title">Traffico per paese (top 15)</div>
        <div id="geo-list" style="padding-top:8px;">
          <div class="loading"><div class="spinner"></div> Caricamento...</div>
        </div>
      </div>
    </div>

  </div><!-- /main -->
</div><!-- /flex -->
</div><!-- /shell -->

<script>
// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  granularity: 'day',
  sortCol: 'visits',
  sortDir: -1,
  data: null,
  linksData: null,
  foldersData: null,
  loading: false,
};

// ─── Init dates ───────────────────────────────────────────────────────────────
function toDateStr(d) {
  return d.toISOString().split('T')[0];
}
function yesterday() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return toDateStr(d);
}
function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return toDateStr(d);
}

document.getElementById('f-to').value = yesterday();
document.getElementById('f-from').value = daysAgo(30);

// ─── Navigation ──────────────────────────────────────────────────────────────
let activeSection = 'overview';
document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => {
    const sec = el.dataset.section;
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    el.classList.add('active');
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById('s-' + sec).classList.add('active');
    activeSection = sec;
    if (sec === 'links' && !state.linksData) loadLinks();
  });
});

// ─── Granularity toggle ───────────────────────────────────────────────────────
document.querySelectorAll('.toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.granularity = btn.dataset.gran;
    if (state.data) renderAll();
  });
});

// ─── Refresh ─────────────────────────────────────────────────────────────────
document.getElementById('btn-refresh').addEventListener('click', () => load());

// ─── Folder filter populate ───────────────────────────────────────────────────
function populateFolderFilter(folders) {
  const sel = document.getElementById('f-folder');
  while (sel.options.length > 1) sel.remove(1);
  folders.forEach(f => {
    const o = document.createElement('option');
    o.value = f.id;
    o.textContent = f.name;
    sel.appendChild(o);
  });
}

// ─── API fetch helpers ────────────────────────────────────────────────────────
async function apiFetch(path) {
  const from = document.getElementById('f-from').value;
  const to = document.getElementById('f-to').value;
  const url = path + (path.includes('?') ? '&' : '?') + 'from=' + from + '&to=' + to;
  const res = await fetch(url);
  if (!res.ok) throw new Error('API ' + res.status + ': ' + await res.text());
  return res.json();
}

function showError(msg) {
  const box = document.getElementById('error-box');
  box.textContent = '⚠ ' + msg;
  box.style.display = 'block';
}
function hideError() {
  document.getElementById('error-box').style.display = 'none';
}

// ─── Load ─────────────────────────────────────────────────────────────────────
async function load() {
  if (state.loading) return;
  state.loading = true;
  hideError();
  const btn = document.getElementById('btn-refresh');
  btn.disabled = true;
  btn.textContent = '↻ Caricamento...';

  try {
    const overview = await apiFetch('/api/overview');
    state.data = overview;
    // folders data is embedded in overview
    state.foldersData = { folders: overview.folders ?? [], date_range: overview.date_range };
    populateFolderFilter(overview.folders ?? []);
    state.linksData = null; // reset so links reload with new dates
    renderAll();
    if (activeSection === 'links') loadLinks();
  } catch (e) {
    showError(e.message);
  } finally {
    state.loading = false;
    btn.disabled = false;
    btn.textContent = '↻ Aggiorna';
  }
}

async function loadLinks() {
  const folderId = document.getElementById('f-folder').value;
  const tbody = document.getElementById('links-tbody');
  tbody.innerHTML = '<tr><td colspan="8"><div class="loading"><div class="spinner"></div> Caricamento link...</div></td></tr>';
  try {
    const path = '/api/links' + (folderId ? '?folder_id=' + folderId : '');
    state.linksData = await apiFetch(path);
    renderLinks();
  } catch (e) {
    tbody.innerHTML = '<tr><td colspan="8" style="color:var(--red);padding:16px;">' + e.message + '</td></tr>';
  }
}

// ─── Render all sections ──────────────────────────────────────────────────────
function renderAll() {
  renderKPIs();
  renderDailyChart();
  renderSocialChart();
  renderReferrersChart();
  renderFolderChart();
  renderFunnel();
  renderFunnelTrend();
  renderGeo();
}

// ─── Number formatter ─────────────────────────────────────────────────────────
function fmt(n) {
  if (n === undefined || n === null) return '—';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toLocaleString('it-IT');
}

// ─── KPI cards ───────────────────────────────────────────────────────────────
function renderKPIs() {
  const d = state.data;
  if (!d) return;
  const s = d.summary;

  // Sum OF clicks from daily traffic urls — approximate from trafficByUrls
  const botRate = s.totalCount > 0 ? Math.round((s.botCount / s.totalCount) * 100) : 0;

  // Social: sum all
  const socialTotal = (d.social_traffic || []).reduce((a, b) => a + b.clicks, 0);
  const igTraffic = (d.social_traffic || []).find(x => x.name === 'Instagram');
  const igShare = socialTotal > 0 && igTraffic
    ? Math.round((igTraffic.clicks / socialTotal) * 100) + '%'
    : '—';

  const cards = [
    { label: 'Visite totali', value: fmt(s.totalCount), sub: 'periodo selezionato' },
    { label: 'Visite reali', value: fmt(s.userCount), sub: 'bot esclusi' },
    { label: 'Visitatori unici', value: fmt(s.uniqueUsers), sub: fmt(s.uniqueUsersNormal) + ' normali' },
    { label: 'Bot filtrati', value: fmt(s.botCount), sub: botRate + '% del totale' },
    { label: 'Da Instagram', value: fmt(igTraffic?.clicks), sub: igShare + ' del social' },
    { label: 'Social totale', value: fmt(socialTotal), sub: (d.social_traffic || []).length + ' canali attivi' },
  ];

  document.getElementById('kpi-grid').innerHTML = cards.map(c => \`
    <div class="kpi-card">
      <div class="kpi-label">\${c.label}</div>
      <div class="kpi-value">\${c.value}</div>
      <div class="kpi-sub">\${c.sub}</div>
    </div>
  \`).join('');
}

// ─── Charts config helper ─────────────────────────────────────────────────────
function darkDefaults() {
  Chart.defaults.color = '#888';
  Chart.defaults.borderColor = '#2a2a2a';
  Chart.defaults.backgroundColor = 'transparent';
}
darkDefaults();

let charts = {};
function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// ─── Daily chart ──────────────────────────────────────────────────────────────
function aggregateByWeek(daily) {
  const weeks = {};
  daily.forEach(d => {
    const date = new Date(d.date);
    // ISO week start (Monday)
    const day = date.getUTCDay() || 7;
    const weekStart = new Date(date);
    weekStart.setUTCDate(date.getUTCDate() - day + 1);
    const key = toDateStr(weekStart);
    if (!weeks[key]) weeks[key] = { date: key, count: 0, users: 0, bots: 0 };
    weeks[key].count += d.count || 0;
    weeks[key].users += d.users || 0;
    weeks[key].bots += d.bots || 0;
  });
  return Object.values(weeks).sort((a, b) => a.date.localeCompare(b.date));
}

function renderDailyChart() {
  const d = state.data;
  if (!d?.daily_traffic) return;
  let traffic = d.daily_traffic || [];
  if (state.granularity === 'week') traffic = aggregateByWeek(traffic);

  const labels = traffic.map(t => t.date);
  const users = traffic.map(t => t.users || 0);
  const bots = traffic.map(t => t.bots || 0);

  destroyChart('daily');
  const ctx = document.getElementById('chart-daily').getContext('2d');
  charts['daily'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Visite reali',
          data: users,
          borderColor: '#e100a0',
          backgroundColor: 'rgba(225,0,160,.1)',
          fill: true,
          tension: .3,
          pointRadius: state.granularity === 'week' ? 4 : 2,
        },
        {
          label: 'Bot',
          data: bots,
          borderColor: '#444',
          backgroundColor: 'transparent',
          tension: .3,
          pointRadius: state.granularity === 'week' ? 4 : 2,
          borderDash: [4, 4],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { boxWidth: 12 } } },
      scales: {
        x: { grid: { color: '#1e1e1e' }, ticks: { maxTicksLimit: 10 } },
        y: { grid: { color: '#1e1e1e' }, beginAtZero: true },
      },
    },
  });
}

// ─── Social pie ───────────────────────────────────────────────────────────────
function renderSocialChart() {
  const d = state.data;
  if (!d?.social_traffic?.length) return;
  const palette = ['#e100a0', '#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  destroyChart('social');
  const ctx = document.getElementById('chart-social').getContext('2d');
  charts['social'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: d.social_traffic.map(s => s.name),
      datasets: [{
        data: d.social_traffic.map(s => s.clicks),
        backgroundColor: palette,
        borderWidth: 0,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 12, padding: 14 } },
      },
      cutout: '65%',
    },
  });
}

// ─── Referrers bar ────────────────────────────────────────────────────────────
function renderReferrersChart() {
  const d = state.data;
  if (!d?.top_referrers?.length) return;
  const refs = d.top_referrers.slice(0, 8);

  destroyChart('referrers');
  const ctx = document.getElementById('chart-referrers').getContext('2d');
  charts['referrers'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: refs.map(r => r.name),
      datasets: [{
        label: 'Click',
        data: refs.map(r => r.value),
        backgroundColor: 'rgba(124,58,237,.6)',
        borderColor: '#7c3aed',
        borderWidth: 1,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: '#1e1e1e' }, beginAtZero: true },
        y: { grid: { display: false } },
      },
    },
  });
}

// ─── Folder chart ─────────────────────────────────────────────────────────────
function renderFolderChart() {
  const d = state.foldersData;
  if (!d?.folders?.length) return;
  const folders = d.folders.sort((a, b) => (b.visits || 0) - (a.visits || 0));

  destroyChart('folders');
  const ctx = document.getElementById('chart-folders').getContext('2d');
  charts['folders'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: folders.map(f => f.name),
      datasets: [
        {
          label: 'Visite',
          data: folders.map(f => f.visits || 0),
          backgroundColor: 'rgba(225,0,160,.7)',
          borderRadius: 4,
        },
        {
          label: 'Click',
          data: folders.map(f => f.clicks || 0),
          backgroundColor: 'rgba(124,58,237,.7)',
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { boxWidth: 12 } } },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: '#1e1e1e' }, beginAtZero: true },
      },
    },
  });
}

// ─── Funnel visualization ─────────────────────────────────────────────────────
function renderFunnel() {
  const d = state.data;
  if (!d) return;
  const s = d.summary;

  // Estimate stages from available data
  const awareness = s.userCount;
  const social_in = (d.social_traffic || []).reduce((a, b) => a + b.clicks, 0);

  // From links: sum all OF clicks (btn_v) — will come from links API if loaded
  const ofClicks = state.linksData
    ? state.linksData.links.reduce((a, b) => a + (b.of_clicks || 0), 0)
    : null;

  const stages = [
    {
      label: 'Awareness',
      value: fmt(awareness),
      sub: 'visite reali totali',
      pct: 100,
    },
    {
      label: 'Social in',
      value: fmt(social_in),
      sub: 'da canali social',
      pct: awareness > 0 ? Math.round((social_in / awareness) * 100) : 0,
      drop: awareness > 0 ? Math.round(((awareness - social_in) / awareness) * 100) : null,
    },
    {
      label: 'Click → OF',
      value: ofClicks !== null ? fmt(ofClicks) : '↓ carica link',
      sub: 'proxy conversione',
      pct: ofClicks && awareness > 0 ? Math.round((ofClicks / awareness) * 100) : 0,
      drop: ofClicks && social_in > 0 ? Math.round(((social_in - ofClicks) / social_in) * 100) : null,
    },
    {
      label: 'OF (stima)',
      value: ofClicks !== null ? fmt(Math.round(ofClicks * 0.35)) : '—',
      sub: '~25-50% per cookie loss',
      pct: ofClicks && awareness > 0 ? Math.round((ofClicks * 0.35 / awareness) * 100) : 0,
    },
  ];

  document.getElementById('funnel-vis').innerHTML = stages.map(stage => \`
    <div class="funnel-stage">
      <div class="funnel-stage-label">\${stage.label}</div>
      <div class="funnel-stage-value">\${stage.value}</div>
      <div class="funnel-stage-sub">\${stage.sub}</div>
      \${stage.drop !== null ? '<div class="funnel-drop trend-down">▼ ' + stage.drop + '% drop-off</div>' : ''}
      <div class="funnel-bar" style="width:\${stage.pct}%"></div>
    </div>
  \`).join('');
}

// ─── Funnel trend (daily OF clicks vs visits) ─────────────────────────────────
function renderFunnelTrend() {
  const d = state.data;
  if (!d?.daily_traffic) return;
  let traffic = d.daily_traffic || [];
  if (state.granularity === 'week') traffic = aggregateByWeek(traffic);

  destroyChart('funnel-trend');
  const ctx = document.getElementById('chart-funnel-trend').getContext('2d');
  charts['funnel-trend'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: traffic.map(t => t.date),
      datasets: [
        {
          label: 'Visite reali',
          data: traffic.map(t => t.users || 0),
          borderColor: '#7c3aed',
          backgroundColor: 'rgba(124,58,237,.07)',
          fill: true,
          tension: .3,
          yAxisID: 'y',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { boxWidth: 12 } } },
      scales: {
        x: { grid: { color: '#1e1e1e' }, ticks: { maxTicksLimit: 10 } },
        y: { grid: { color: '#1e1e1e' }, beginAtZero: true, title: { display: true, text: 'Visite' } },
      },
    },
  });
}

// ─── Links table ──────────────────────────────────────────────────────────────
function renderLinks() {
  const d = state.linksData;
  if (!d) return;

  let links = [...(d.links || [])];
  const col = state.sortCol;
  links.sort((a, b) => {
    const av = a[col] ?? 0, bv = b[col] ?? 0;
    return typeof av === 'string'
      ? av.localeCompare(bv) * state.sortDir
      : (av - bv) * state.sortDir;
  });

  document.getElementById('links-count').textContent = '(' + links.length + ' link)';
  document.getElementById('links-tbody').innerHTML = links.map(l => {
    const stage = l.funnel_stage || 'null';
    const maxCtr = Math.max(...(state.linksData.links.map(x => x.ctr || 0)), 1);
    return \`
    <tr>
      <td>
        <div style="font-weight:600;font-size:12px;">\${l.slug || '—'}</div>
        <div style="color:var(--text2);font-size:11px;">\${l.domain}</div>
      </td>
      <td>\${l.source_channel || '<span style="color:var(--text2)">—</span>'}</td>
      <td><span class="badge badge-\${stage}">\${stage !== 'null' ? stage : '—'}</span></td>
      <td>\${fmt(l.visits)}</td>
      <td>\${fmt(l.unique_visitors)}</td>
      <td style="color:var(--accent);font-weight:600;">\${fmt(l.of_clicks)}</td>
      <td>
        <div class="ctr-bar">
          <span style="font-size:12px;width:36px;">\${l.ctr ?? 0}%</span>
          <div class="ctr-track"><div class="ctr-fill" style="width:\${Math.min((l.ctr/maxCtr)*100,100)}%"></div></div>
        </div>
      </td>
      <td style="color:var(--text2);font-size:12px;">\${fmt(l.bots)}</td>
    </tr>
  \`;
  }).join('');

  // Update funnel now that links are loaded
  renderFunnel();
}

// Sort on header click
document.querySelectorAll('#links-table th[data-col]').forEach(th => {
  th.addEventListener('click', () => {
    const col = th.dataset.col;
    if (state.sortCol === col) state.sortDir *= -1;
    else { state.sortCol = col; state.sortDir = -1; }
    if (state.linksData) renderLinks();
  });
});

// ─── Geo ─────────────────────────────────────────────────────────────────────
function renderGeo() {
  const d = state.data;
  if (!d?.countries?.length) return;
  const countries = d.countries.slice(0, 15);
  const getVal = c => c.visits ?? c.totalCount ?? 0;
  const max = getVal(countries[0]) || 1;

  document.getElementById('geo-list').innerHTML = countries.map(c => \`
    <div class="geo-row">
      <div class="geo-country">\${c.country}</div>
      <div class="geo-bar-wrap">
        <div class="geo-bar" style="width:\${Math.round((getVal(c)/max)*100)}%"></div>
      </div>
      <div class="geo-value">\${fmt(getVal(c))}</div>
    </div>
  \`).join('');
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────
load();
</script>
</body>
</html>`;
