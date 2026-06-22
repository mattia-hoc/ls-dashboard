export const DASHBOARD_HTML = /* html */ `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Dashboard — Laura Sommaruga</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
<style>
:root {
  --bg:#0a0a0a; --surface:#141414; --surface2:#1e1e1e; --border:#2a2a2a;
  --accent:#e100a0; --accent2:#7c3aed; --accent3:#3b82f6;
  --text:#f0f0f0; --text2:#888;
  --green:#10b981; --red:#ef4444; --yellow:#f59e0b;
  --market-it:#e100a0; --market-es:#f59e0b; --market-en:#3b82f6;
  --sidebar:220px;
}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.5;min-height:100vh}

/* ── Layout ── */
.shell{display:flex;min-height:100vh}
.sidebar{width:var(--sidebar);flex-shrink:0;background:var(--surface);border-right:1px solid var(--border);padding:24px 0;display:flex;flex-direction:column;position:sticky;top:0;height:100vh;overflow-y:auto}
.main{flex:1;padding:24px 28px;overflow-x:hidden;max-width:calc(100vw - var(--sidebar))}
.bottomnav{display:none}

/* ── Sidebar ── */
.logo{padding:0 20px 20px;border-bottom:1px solid var(--border);margin-bottom:16px}
.logo-name{font-size:15px;font-weight:700}
.logo-sub{font-size:11px;color:var(--text2);margin-top:2px}
.nav-label{padding:0 20px 6px;font-size:10px;color:var(--text2);text-transform:uppercase;letter-spacing:.08em}
.nav-item{display:flex;align-items:center;gap:10px;padding:9px 20px;color:var(--text2);cursor:pointer;font-size:13px;border-left:3px solid transparent;transition:all .15s}
.nav-item:hover{color:var(--text);background:var(--surface2)}
.nav-item.active{color:var(--accent);border-left-color:var(--accent);background:rgba(225,0,160,.07)}
.nav-icon{font-size:16px;width:20px;text-align:center}

/* ── Filters ── */
.filters{background:var(--surface);border-bottom:1px solid var(--border);padding:10px 28px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;position:sticky;top:0;z-index:10}
.filter-group{display:flex;align-items:center;gap:6px}
.filter-label{font-size:11px;color:var(--text2);white-space:nowrap}
select,input[type=date]{background:var(--surface2);border:1px solid var(--border);color:var(--text);padding:5px 10px;border-radius:6px;font-size:12px;outline:none;cursor:pointer}
select:focus,input[type=date]:focus{border-color:var(--accent)}
.toggle-group{display:flex;border:1px solid var(--border);border-radius:6px;overflow:hidden}
.toggle-btn{padding:5px 12px;font-size:12px;color:var(--text2);background:var(--surface2);cursor:pointer;border:none;transition:all .15s}
.toggle-btn.active{background:var(--accent);color:#fff}
.btn-refresh{margin-left:auto;padding:6px 16px;background:var(--accent);color:#fff;border:none;border-radius:6px;font-size:12px;cursor:pointer;font-weight:600;transition:opacity .15s;white-space:nowrap}
.btn-refresh:hover{opacity:.8}
.btn-refresh:disabled{opacity:.4;cursor:default}

/* ── Sections ── */
.section{display:none}.section.active{display:block}

/* ── KPI Grid ── */
.kpi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-bottom:24px}
.kpi-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:16px 18px}
.kpi-label{font-size:10px;color:var(--text2);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px}
.kpi-value{font-size:26px;font-weight:700;line-height:1}
.kpi-sub{font-size:11px;color:var(--text2);margin-top:5px}

/* ── Chart cards ── */
.chart-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px}
.chart-full{grid-column:1/-1}
.chart-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:18px 20px}
.chart-title{font-size:13px;font-weight:600;margin-bottom:14px}
.chart-wrap{position:relative;height:220px}
.chart-wrap.tall{height:270px}
.chart-wrap.short{height:180px}

/* ── Mercati ── */
.market-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:20px}
.market-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:20px;display:flex;flex-direction:column;gap:12px}
.market-header{display:flex;align-items:center;justify-content:space-between}
.market-badge{font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;letter-spacing:.05em}
.market-badge.IT{background:rgba(225,0,160,.15);color:var(--market-it)}
.market-badge.ES{background:rgba(245,158,11,.15);color:var(--market-es)}
.market-badge.EN{background:rgba(59,130,246,.15);color:var(--market-en)}
.market-total{font-size:28px;font-weight:700}
.market-sub{font-size:11px;color:var(--text2);margin-top:2px}
.market-donut{position:relative;height:180px}
.market-links{margin-top:4px}
.market-link-row{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--border);font-size:12px}
.market-link-row:last-child{border-bottom:none}
.market-link-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.market-link-name{flex:1;color:var(--text2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.market-link-val{font-weight:600;white-space:nowrap}
.market-link-pct{color:var(--text2);font-size:11px;width:36px;text-align:right}

/* ── Funnel ── */
.funnel-wrap{display:flex;align-items:stretch;gap:0;margin-top:8px}
.funnel-stage{flex:1;background:var(--surface2);border:1px solid var(--border);padding:14px;text-align:center;position:relative}
.funnel-stage:not(:last-child)::after{content:'→';position:absolute;right:-12px;top:50%;transform:translateY(-50%);color:var(--text2);font-size:18px;z-index:1;background:var(--bg);padding:4px}
.funnel-stage:first-child{border-radius:8px 0 0 8px}.funnel-stage:last-child{border-radius:0 8px 8px 0}
.funnel-stage-label{font-size:10px;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px}
.funnel-stage-value{font-size:22px;font-weight:700}
.funnel-stage-sub{font-size:11px;color:var(--text2);margin-top:4px}
.funnel-drop{font-size:11px;margin-top:5px;color:var(--red)}
.funnel-bar{height:3px;border-radius:2px;margin-top:8px;background:var(--accent)}

/* ── Links table ── */
.table-wrap{overflow-x:auto;margin-top:8px}
table{width:100%;border-collapse:collapse;font-size:13px}
th{text-align:left;padding:9px 12px;font-size:11px;color:var(--text2);text-transform:uppercase;letter-spacing:.06em;border-bottom:1px solid var(--border);white-space:nowrap;cursor:pointer;user-select:none}
th:hover{color:var(--text)}
td{padding:9px 12px;border-bottom:1px solid var(--border);vertical-align:middle}
tr:last-child td{border-bottom:none}
tr:hover td{background:var(--surface2)}
.badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:600;text-transform:uppercase}
.badge-awareness{background:rgba(124,58,237,.2);color:#a78bfa}
.badge-interest{background:rgba(59,130,246,.2);color:#93c5fd}
.badge-consideration{background:rgba(245,158,11,.2);color:#fcd34d}
.badge-conversion{background:rgba(16,185,129,.2);color:#6ee7b7}
.badge-null{background:var(--surface2);color:var(--text2)}
.ctr-bar{display:flex;align-items:center;gap:6px}
.ctr-track{flex:1;height:4px;background:var(--surface2);border-radius:2px;overflow:hidden;max-width:56px}
.ctr-fill{height:100%;background:var(--accent);border-radius:2px}

/* ── Geo ── */
.geo-row{display:flex;align-items:center;gap:10px;margin-bottom:7px}
.geo-country{width:30px;font-size:11px;color:var(--text2);font-weight:600}
.geo-bar-wrap{flex:1;height:6px;background:var(--surface2);border-radius:3px;overflow:hidden}
.geo-bar{height:100%;border-radius:3px;background:linear-gradient(90deg,var(--accent),var(--accent2))}
.geo-value{font-size:12px;color:var(--text2);width:56px;text-align:right}

/* ── Loading / Error ── */
.loading{display:flex;align-items:center;justify-content:center;height:160px;color:var(--text2);font-size:13px}
.spinner{width:18px;height:18px;border:2px solid var(--border);border-top-color:var(--accent);border-radius:50%;animation:spin .7s linear infinite;margin-right:10px}
@keyframes spin{to{transform:rotate(360deg)}}
.error-box{background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.3);border-radius:8px;padding:14px 18px;color:#fca5a5;font-size:13px;margin-bottom:16px}

/* ── Mobile ── */
@media(max-width:768px){
  .sidebar{display:none}
  .main{padding:12px 14px;max-width:100vw}
  .bottomnav{display:flex;position:fixed;bottom:0;left:0;right:0;background:var(--surface);border-top:1px solid var(--border);z-index:100;padding-bottom:env(safe-area-inset-bottom)}
  .bottomnav-item{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;color:var(--text2);cursor:pointer;font-size:10px;transition:color .15s}
  .bottomnav-item.active{color:var(--accent)}
  .bottomnav-icon{font-size:20px}
  body{padding-bottom:70px}
  .filters{padding:8px 12px;gap:8px}
  .kpi-grid{grid-template-columns:1fr 1fr}
  .chart-grid{grid-template-columns:1fr}
  .market-grid{grid-template-columns:1fr}
  .funnel-wrap{flex-direction:column}
  .funnel-stage:not(:last-child)::after{content:'↓';right:50%;bottom:-14px;top:auto}
  .funnel-stage{border-radius:8px;margin-bottom:2px}
}
@media(max-width:380px){
  .kpi-grid{grid-template-columns:1fr}
}
</style>
</head>
<body>
<div class="shell">
<!-- Sidebar desktop -->
<nav class="sidebar">
  <div class="logo">
    <div class="logo-name">Laura Sommaruga</div>
    <div class="logo-sub">Linkscale Dashboard</div>
  </div>
  <div class="nav-label">Sezioni</div>
  <div class="nav-item active" data-section="overview"><span class="nav-icon">◈</span>Overview</div>
  <div class="nav-item" data-section="mercati"><span class="nav-icon">🌍</span>Mercati</div>
  <div class="nav-item" data-section="channels"><span class="nav-icon">⊞</span>Canali</div>
  <div class="nav-item" data-section="funnel"><span class="nav-icon">⌥</span>Funnel</div>
  <div class="nav-item" data-section="links"><span class="nav-icon">⊡</span>Link</div>
  <div class="nav-item" data-section="geo"><span class="nav-icon">◎</span>Geo</div>
</nav>

<div style="flex:1;display:flex;flex-direction:column;min-width:0">
<!-- Filters -->
<div class="filters">
  <div class="filter-group"><span class="filter-label">Dal</span><input type="date" id="f-from"/></div>
  <div class="filter-group"><span class="filter-label">Al</span><input type="date" id="f-to"/></div>
  <div class="filter-group"><span class="filter-label">Canale</span>
    <select id="f-folder"><option value="">Tutti</option></select>
  </div>
  <div class="filter-group"><span class="filter-label">Grana</span>
    <div class="toggle-group">
      <button class="toggle-btn active" data-gran="day">Giorno</button>
      <button class="toggle-btn" data-gran="week">Sett.</button>
    </div>
  </div>
  <button class="btn-refresh" id="btn-refresh">↻ Aggiorna</button>
</div>

<div class="main">
  <div id="error-box" class="error-box" style="display:none"></div>

  <!-- Overview -->
  <div id="s-overview" class="section active">
    <div class="kpi-grid" id="kpi-grid"><div class="loading"><div class="spinner"></div>Caricamento...</div></div>
    <div class="chart-grid">
      <div class="chart-card chart-full">
        <div class="chart-title">Visite giornaliere — Reali vs Bot</div>
        <div class="chart-wrap tall"><canvas id="chart-daily"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Sorgente social</div>
        <div class="chart-wrap short"><canvas id="chart-social"></canvas></div>
      </div>
      <div class="chart-card">
        <div class="chart-title">Top referrer</div>
        <div class="chart-wrap short"><canvas id="chart-referrers"></canvas></div>
      </div>
    </div>
  </div>

  <!-- Mercati -->
  <div id="s-mercati" class="section">
    <div class="market-grid" id="market-grid">
      <div class="loading"><div class="spinner"></div>Caricamento mercati...</div>
    </div>
  </div>

  <!-- Canali -->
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
    <div class="chart-card" style="margin-bottom:16px">
      <div class="chart-title">Funnel traffico → OF</div>
      <div id="funnel-vis" class="funnel-wrap"><div class="loading"><div class="spinner"></div>Caricamento...</div></div>
      <div style="margin-top:12px;font-size:11px;color:var(--text2)">* Click proxy OF da btn_v. Conversione reale stimata al 25-50% per perdita cookie.</div>
    </div>
    <div class="chart-card">
      <div class="chart-title">Trend visite vs mercati</div>
      <div class="chart-wrap tall"><canvas id="chart-funnel-trend"></canvas></div>
    </div>
  </div>

  <!-- Link -->
  <div id="s-links" class="section">
    <div class="chart-card">
      <div class="chart-title">Performance link <span id="links-count" style="color:var(--text2);font-weight:400"></span></div>
      <div class="table-wrap">
        <table id="links-table">
          <thead><tr>
            <th data-col="slug">Slug</th>
            <th data-col="folder_name">Cartella</th>
            <th data-col="visits">Visite ↓</th>
            <th data-col="of_clicks">Click OF</th>
            <th data-col="ctr">CTR</th>
            <th data-col="bots">Bot</th>
          </tr></thead>
          <tbody id="links-tbody"><tr><td colspan="6"><div class="loading"><div class="spinner"></div>Caricamento...</div></td></tr></tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- Geo -->
  <div id="s-geo" class="section">
    <div class="chart-card">
      <div class="chart-title">Traffico per paese (top 20)</div>
      <div id="geo-list" style="padding-top:8px"><div class="loading"><div class="spinner"></div>Caricamento...</div></div>
    </div>
  </div>
</div><!-- /main -->
</div><!-- /flex -->
</div><!-- /shell -->

<!-- Bottom nav mobile -->
<nav class="bottomnav">
  <div class="bottomnav-item active" data-section="overview"><span class="bottomnav-icon">◈</span>Overview</div>
  <div class="bottomnav-item" data-section="mercati"><span class="bottomnav-icon">🌍</span>Mercati</div>
  <div class="bottomnav-item" data-section="channels"><span class="bottomnav-icon">⊞</span>Canali</div>
  <div class="bottomnav-item" data-section="links"><span class="bottomnav-icon">⊡</span>Link</div>
  <div class="bottomnav-item" data-section="geo"><span class="bottomnav-icon">◎</span>Geo</div>
</nav>

<script>
// ── State ──────────────────────────────────────────────────────────────────
const state = { granularity:'day', sortCol:'visits', sortDir:-1, data:null, linksData:null, marketsData:null };

// ── Dates ──────────────────────────────────────────────────────────────────
const toDateStr = d => d.toISOString().split('T')[0];
function yesterday(){ const d=new Date(); d.setUTCDate(d.getUTCDate()-1); return toDateStr(d); }
function daysAgo(n){ const d=new Date(); d.setUTCDate(d.getUTCDate()-n); return toDateStr(d); }
document.getElementById('f-to').value = yesterday();
document.getElementById('f-from').value = daysAgo(30);

// ── Navigation ─────────────────────────────────────────────────────────────
let activeSection = 'overview';
function switchSection(sec) {
  document.querySelectorAll('.nav-item,.bottomnav-item').forEach(el => el.classList.toggle('active', el.dataset.section === sec));
  document.querySelectorAll('.section').forEach(s => s.classList.toggle('active', s.id === 's-'+sec));
  activeSection = sec;
  if (sec === 'links' && !state.linksData) loadLinks();
  if (sec === 'mercati' && !state.marketsData) loadMarkets();
}
document.querySelectorAll('.nav-item,.bottomnav-item').forEach(el => el.addEventListener('click', () => switchSection(el.dataset.section)));
document.querySelectorAll('.toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.granularity = btn.dataset.gran;
    if (state.data) renderAll();
  });
});
document.getElementById('btn-refresh').addEventListener('click', load);

// ── API ────────────────────────────────────────────────────────────────────
async function apiFetch(path) {
  const from = document.getElementById('f-from').value;
  const to   = document.getElementById('f-to').value;
  const sep  = path.includes('?') ? '&' : '?';
  const res  = await fetch(path + sep + 'from='+from+'&to='+to);
  if (!res.ok) throw new Error('API '+res.status+': '+await res.text());
  return res.json();
}

function showError(msg){ const b=document.getElementById('error-box'); b.textContent='⚠ '+msg; b.style.display='block'; }
function hideError(){ document.getElementById('error-box').style.display='none'; }

function populateFolderFilter(folders) {
  const sel = document.getElementById('f-folder');
  while (sel.options.length > 1) sel.remove(1);
  (folders||[]).forEach(f => { const o=document.createElement('option'); o.value=f.id||f.name; o.textContent=f.name; sel.appendChild(o); });
}

// ── Load ───────────────────────────────────────────────────────────────────
async function load() {
  const btn = document.getElementById('btn-refresh');
  btn.disabled=true; btn.textContent='↻ Caric...'; hideError();
  state.linksData=null; state.marketsData=null;
  try {
    state.data = await apiFetch('/api/overview');
    populateFolderFilter(state.data.folders);
    renderAll();
    if (activeSection==='links')   loadLinks();
    if (activeSection==='mercati') loadMarkets();
  } catch(e){ showError(e.message); }
  finally { btn.disabled=false; btn.textContent='↻ Aggiorna'; }
}

async function loadLinks() {
  document.getElementById('links-tbody').innerHTML = '<tr><td colspan="6"><div class="loading"><div class="spinner"></div>Caricamento...</div></td></tr>';
  try {
    const folder = document.getElementById('f-folder').value;
    state.linksData = await apiFetch('/api/links'+(folder?'?folder='+encodeURIComponent(folder):''));
    renderLinks();
  } catch(e){ document.getElementById('links-tbody').innerHTML='<tr><td colspan="6" style="color:var(--red);padding:16px">'+e.message+'</td></tr>'; }
}

async function loadMarkets() {
  document.getElementById('market-grid').innerHTML = '<div class="loading"><div class="spinner"></div>Caricamento mercati...</div>';
  try {
    state.marketsData = await apiFetch('/api/markets');
    renderMarkets();
  } catch(e){ document.getElementById('market-grid').innerHTML='<div style="color:var(--red);padding:16px">'+e.message+'</div>'; }
}

// ── Rendering ──────────────────────────────────────────────────────────────
function renderAll() {
  renderKPIs(); renderDaily(); renderSocial(); renderReferrers(); renderFolders(); renderFunnel(); renderGeo();
}

const fmt = n => {
  if (n==null) return '—';
  if (n>=1000000) return (n/1000000).toFixed(1)+'M';
  if (n>=1000) return (n/1000).toFixed(1)+'K';
  return n.toLocaleString('it-IT');
};

// ── KPI Cards ──────────────────────────────────────────────────────────────
function renderKPIs() {
  const d=state.data; if(!d) return;
  const s=d.summary;
  const botRate = s.totalCount>0 ? Math.round(s.botCount/s.totalCount*100):'—';
  const social  = (d.social_traffic||[]).reduce((a,b)=>a+(b.clicks||0),0);
  const ig      = (d.social_traffic||[]).find(x=>x.name==='Instagram');
  document.getElementById('kpi-grid').innerHTML = [
    {l:'Visite totali',  v:fmt(s.totalCount),  s:'periodo selezionato'},
    {l:'Visite reali',   v:fmt(s.userCount),   s:'bot esclusi'},
    {l:'Visitatori unici',v:fmt(s.uniqueUsers), s:'sessioni distinte'},
    {l:'Bot filtrati',   v:fmt(s.botCount),    s:botRate+'% del totale'},
    {l:'Da Instagram',   v:fmt(ig?.clicks),    s:'principale sorgente'},
    {l:'Social totale',  v:fmt(social),        s:(d.social_traffic||[]).length+' canali'},
  ].map(c=>\`<div class="kpi-card"><div class="kpi-label">\${c.l}</div><div class="kpi-value">\${c.v}</div><div class="kpi-sub">\${c.s}</div></div>\`).join('');
}

// ── Charts helpers ─────────────────────────────────────────────────────────
Chart.defaults.color='#888'; Chart.defaults.borderColor='#2a2a2a';
const charts={};
function destroyChart(id){ if(charts[id]){charts[id].destroy();delete charts[id];} }

function aggregateByWeek(arr){
  const w={};
  arr.forEach(d=>{
    const dt=new Date(d.date), day=dt.getUTCDay()||7;
    const ws=new Date(dt); ws.setUTCDate(dt.getUTCDate()-day+1);
    const k=toDateStr(ws);
    if(!w[k]) w[k]={date:k,users:0,bots:0};
    w[k].users+=(d.users||0); w[k].bots+=(d.bots||0);
  });
  return Object.values(w).sort((a,b)=>a.date.localeCompare(b.date));
}

// ── Daily chart ────────────────────────────────────────────────────────────
function renderDaily(){
  const d=state.data; if(!d?.daily_traffic) return;
  let t=d.daily_traffic;
  if(state.granularity==='week') t=aggregateByWeek(t);
  destroyChart('daily');
  charts['daily']=new Chart(document.getElementById('chart-daily'),{
    type:'line',
    data:{labels:t.map(x=>x.date),datasets:[
      {label:'Visite reali',data:t.map(x=>x.users||0),borderColor:'#e100a0',backgroundColor:'rgba(225,0,160,.1)',fill:true,tension:.3,pointRadius:state.granularity==='week'?4:2},
      {label:'Bot',data:t.map(x=>x.bots||0),borderColor:'#444',tension:.3,pointRadius:0,borderDash:[4,4]}
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{boxWidth:12}}},scales:{x:{grid:{color:'#1e1e1e'},ticks:{maxTicksLimit:10}},y:{grid:{color:'#1e1e1e'},beginAtZero:true}}}
  });
}

// ── Social donut ───────────────────────────────────────────────────────────
function renderSocial(){
  const d=state.data; if(!d?.social_traffic?.length) return;
  destroyChart('social');
  const pal=['#e100a0','#7c3aed','#3b82f6','#10b981','#f59e0b','#ef4444'];
  charts['social']=new Chart(document.getElementById('chart-social'),{
    type:'doughnut',
    data:{labels:d.social_traffic.map(x=>x.name),datasets:[{data:d.social_traffic.map(x=>x.clicks),backgroundColor:pal,borderWidth:0,hoverOffset:6}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'right',labels:{boxWidth:12,padding:12}}},cutout:'65%'}
  });
}

// ── Referrers bar ──────────────────────────────────────────────────────────
function renderReferrers(){
  const d=state.data; if(!d?.top_referrers?.length) return;
  const refs=d.top_referrers.slice(0,6);
  destroyChart('referrers');
  charts['referrers']=new Chart(document.getElementById('chart-referrers'),{
    type:'bar',
    data:{labels:refs.map(r=>r.name),datasets:[{label:'Click',data:refs.map(r=>r.value),backgroundColor:'rgba(124,58,237,.6)',borderColor:'#7c3aed',borderWidth:1,borderRadius:4}]},
    options:{responsive:true,maintainAspectRatio:false,indexAxis:'y',plugins:{legend:{display:false}},scales:{x:{grid:{color:'#1e1e1e'},beginAtZero:true},y:{grid:{display:false}}}}
  });
}

// ── Folder bar ─────────────────────────────────────────────────────────────
function renderFolders(){
  const d=state.data; if(!d?.folders?.length) return;
  const folders=[...d.folders].sort((a,b)=>(b.visits||0)-(a.visits||0));
  destroyChart('folders');
  charts['folders']=new Chart(document.getElementById('chart-folders'),{
    type:'bar',
    data:{labels:folders.map(f=>f.name),datasets:[
      {label:'Visite',data:folders.map(f=>f.visits||0),backgroundColor:'rgba(225,0,160,.7)',borderRadius:4},
      {label:'Bot',data:folders.map(f=>f.bots||0),backgroundColor:'rgba(68,68,68,.6)',borderRadius:4}
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{boxWidth:12}}},scales:{x:{grid:{display:false}},y:{grid:{color:'#1e1e1e'},beginAtZero:true}}}
  });
}

// ── Funnel ─────────────────────────────────────────────────────────────────
function renderFunnel(){
  const d=state.data; if(!d) return;
  const s=d.summary;
  const social=(d.social_traffic||[]).reduce((a,b)=>a+(b.clicks||0),0);
  const ofClicks=state.linksData ? state.linksData.links.reduce((a,b)=>a+(b.of_clicks||0),0) : null;
  const stages=[
    {l:'Awareness',v:fmt(s.userCount),s:'visite reali totali',pct:100},
    {l:'Social in',v:fmt(social),s:'da canali social',pct:s.userCount>0?Math.round(social/s.userCount*100):0,drop:s.userCount>0?Math.round((s.userCount-social)/s.userCount*100):null},
    {l:'Click → OF',v:ofClicks!=null?fmt(ofClicks):'↓ carica link',s:'proxy conversione',pct:ofClicks&&s.userCount>0?Math.round(ofClicks/s.userCount*100):0},
    {l:'OF (stima)',v:ofClicks!=null?fmt(Math.round(ofClicks*.35)):'—',s:'~35% per cookie loss',pct:ofClicks&&s.userCount>0?Math.round(ofClicks*.35/s.userCount*100):0},
  ];
  document.getElementById('funnel-vis').innerHTML=stages.map((st,i)=>\`
    <div class="funnel-stage">
      <div class="funnel-stage-label">\${st.l}</div>
      <div class="funnel-stage-value">\${st.v}</div>
      <div class="funnel-stage-sub">\${st.s}</div>
      \${st.drop!=null?'<div class="funnel-drop">▼ '+st.drop+'% drop-off</div>':''}
      <div class="funnel-bar" style="width:\${st.pct}%;background:\${['#e100a0','#7c3aed','#10b981','#f59e0b'][i]}"></div>
    </div>
  \`).join('');

  // Trend chart
  let t=d.daily_traffic||[];
  if(state.granularity==='week') t=aggregateByWeek(t);
  destroyChart('funnel-trend');
  charts['funnel-trend']=new Chart(document.getElementById('chart-funnel-trend'),{
    type:'line',
    data:{labels:t.map(x=>x.date),datasets:[
      {label:'Visite reali',data:t.map(x=>x.users||0),borderColor:'#7c3aed',backgroundColor:'rgba(124,58,237,.08)',fill:true,tension:.3}
    ]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{boxWidth:12}}},scales:{x:{grid:{color:'#1e1e1e'},ticks:{maxTicksLimit:10}},y:{grid:{color:'#1e1e1e'},beginAtZero:true}}}
  });
}

// ── Mercati ─────────────────────────────────────────────────────────────────
const MARKET_COLORS = {
  IT: ['#e100a0','#f472b6','#be185d','#9d174d','#fce7f3','#a21caf','#db2777','#ec4899'],
  ES: ['#f59e0b','#fbbf24','#d97706','#92400e','#fef3c7','#b45309','#f97316','#ea580c'],
  EN: ['#3b82f6','#60a5fa','#1d4ed8','#1e3a8a','#eff6ff','#2563eb','#0284c7','#0ea5e9'],
};
const MARKET_LABEL = {IT:'🇮🇹 Italia',ES:'🇪🇸 Spagnolo',EN:'🌐 Internazionale'};

function renderMarkets(){
  const d=state.marketsData; if(!d) return;
  const totalAll = (d.totals||[]).reduce((s,r)=>s+(r.visits||0),0);
  const totMap = Object.fromEntries((d.totals||[]).map(r=>[r.market,r.visits||0]));

  const cards = ['IT','ES','EN'].map(mkt => {
    const links = (d.by_market?.[mkt]||[]).slice().sort((a,b)=>(b.visits||0)-(a.visits||0));
    const total = totMap[mkt]||0;
    const top8  = links.slice(0,8);
    const otherV= links.slice(8).reduce((s,r)=>s+(r.visits||0),0);
    const colors= MARKET_COLORS[mkt];
    const pct   = totalAll>0 ? Math.round(total/totalAll*100) : 0;

    const donutData   = [...top8.map(r=>r.visits||0), ...(otherV>0?[otherV]:[])];
    const donutLabels = [...top8.map(r=>r.slug||r.link_id), ...(otherV>0?['Altro']:[])];
    const donutColors = [...colors.slice(0,top8.length), ...(otherV>0?['#444']:[])];

    return \`
    <div class="market-card">
      <div class="market-header">
        <span class="market-badge \${mkt}">\${mkt}</span>
        <span style="font-size:11px;color:var(--text2)">\${pct}% del totale</span>
      </div>
      <div>
        <div class="market-total">\${fmt(total)}</div>
        <div class="market-sub">\${MARKET_LABEL[mkt]}</div>
      </div>
      <div class="market-donut"><canvas id="chart-market-\${mkt}"></canvas></div>
      <div class="market-links">
        \${top8.slice(0,5).map((r,i)=>\`
          <div class="market-link-row">
            <div class="market-link-dot" style="background:\${colors[i]}"></div>
            <div class="market-link-name" title="\${r.slug}">\${r.slug||r.link_id}</div>
            <div class="market-link-val">\${fmt(r.visits)}</div>
            <div class="market-link-pct">\${total>0?Math.round((r.visits||0)/total*100):0}%</div>
          </div>
        \`).join('')}
        \${otherV>0?\`<div class="market-link-row"><div class="market-link-dot" style="background:#444"></div><div class="market-link-name">Altri (\${links.length-8})</div><div class="market-link-val">\${fmt(otherV)}</div><div class="market-link-pct">\${total>0?Math.round(otherV/total*100):0}%</div></div>\`:''}
      </div>
    </div>
  \`;
  });

  document.getElementById('market-grid').innerHTML = cards.join('');

  // Render donut charts after DOM update
  requestAnimationFrame(()=>{
    ['IT','ES','EN'].forEach(mkt=>{
      const links = (d.by_market?.[mkt]||[]).slice().sort((a,b)=>(b.visits||0)-(a.visits||0));
      const top8  = links.slice(0,8);
      const otherV= links.slice(8).reduce((s,r)=>s+(r.visits||0),0);
      const colors= MARKET_COLORS[mkt];
      const donutData   = [...top8.map(r=>r.visits||0), ...(otherV>0?[otherV]:[])];
      const donutLabels = [...top8.map(r=>r.slug||r.link_id), ...(otherV>0?['Altro']:[])];
      const donutColors = [...colors.slice(0,top8.length), ...(otherV>0?['#444']:[])];
      destroyChart('market-'+mkt);
      const ctx=document.getElementById('chart-market-'+mkt);
      if(!ctx) return;
      charts['market-'+mkt]=new Chart(ctx,{
        type:'doughnut',
        data:{labels:donutLabels,datasets:[{data:donutData,backgroundColor:donutColors,borderWidth:0,hoverOffset:8}]},
        options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+c.label+': '+fmt(c.raw)+' ('+Math.round(c.raw/(donutData.reduce((a,b)=>a+b,0)||1)*100)+'%)'}}},cutout:'60%'}
      });
    });
  });
}

// ── Links table ─────────────────────────────────────────────────────────────
function renderLinks(){
  const d=state.linksData; if(!d) return;
  let links=[...(d.links||[])];
  links.sort((a,b)=>{ const av=a[state.sortCol]??0, bv=b[state.sortCol]??0; return typeof av==='string'?av.localeCompare(bv)*state.sortDir:(av-bv)*state.sortDir; });
  document.getElementById('links-count').textContent='('+links.length+' link)';
  const maxCtr=Math.max(...links.map(x=>x.ctr||0),1);
  document.getElementById('links-tbody').innerHTML=links.map(l=>\`
    <tr>
      <td><div style="font-weight:600;font-size:12px">\${l.slug||'—'}</div><div style="color:var(--text2);font-size:11px">\${l.domain||''}</div></td>
      <td style="color:var(--text2)">\${l.folder_name||'—'}</td>
      <td>\${fmt(l.visits)}</td>
      <td style="color:var(--accent);font-weight:600">\${fmt(l.of_clicks)}</td>
      <td><div class="ctr-bar"><span style="font-size:12px;width:34px">\${l.ctr??0}%</span><div class="ctr-track"><div class="ctr-fill" style="width:\${Math.min((l.ctr/maxCtr)*100,100)}%"></div></div></div></td>
      <td style="color:var(--text2);font-size:12px">\${fmt(l.bots)}</td>
    </tr>
  \`).join('');
  renderFunnel(); // update funnel with OF clicks
}
document.querySelectorAll('#links-table th[data-col]').forEach(th=>{
  th.addEventListener('click',()=>{ if(state.sortCol===th.dataset.col)state.sortDir*=-1; else{state.sortCol=th.dataset.col;state.sortDir=-1;} if(state.linksData)renderLinks(); });
});

// ── Geo ─────────────────────────────────────────────────────────────────────
function renderGeo(){
  const d=state.data; if(!d?.countries?.length) return;
  const getV=c=>c.visits??c.totalCount??0;
  const countries=d.countries.slice(0,20);
  const max=getV(countries[0])||1;
  document.getElementById('geo-list').innerHTML=countries.map(c=>\`
    <div class="geo-row">
      <div class="geo-country">\${c.country}</div>
      <div class="geo-bar-wrap"><div class="geo-bar" style="width:\${Math.round(getV(c)/max*100)}%"></div></div>
      <div class="geo-value">\${fmt(getV(c))}</div>
    </div>
  \`).join('');
}

// ── Init ─────────────────────────────────────────────────────────────────────
load();
</script>
</body>
</html>`;
