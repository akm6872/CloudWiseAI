const DATA_URL = './data/demo_data.json';
let demo = null;
const USER_KEY = 'cloudwiseUserName';

function getStoredUserName(){
  return localStorage.getItem(USER_KEY) || '';
}

function updateUserBadge(){
  const badge = document.getElementById('userBadge');
  if (!badge) return;

  const userName = getStoredUserName();
  if (!userName) {
    badge.textContent = 'Guest';
    badge.classList.add('hidden');
    return;
  }

  badge.textContent = `Welcome, ${userName}`;
  badge.classList.remove('hidden');
}

async function loadDemo(){
  const res = await fetch(DATA_URL);
  demo = await res.json();
}

function $(sel){return document.querySelector(sel)}

function renderLogin(){
  const content = $('#content');
  if (!content) return;

  document.getElementById('pageTitle').textContent = 'Login';
  content.innerHTML = `
    <div class="login-shell">
      <div class="panel login-card">
        <div class="login-badge">CloudWise AI</div>
        <h2>Welcome back</h2>
        <p>Please enter your name to continue.</p>
        <form id="loginForm" class="login-form">
          <label for="nameInput">Your name</label>
          <input id="nameInput" name="name" type="text" maxlength="30" placeholder="Enter your name" required />
          <button type="submit" class="button">Continue</button>
        </form>
      </div>
    </div>
  `;

  const loginForm = document.getElementById('loginForm');
  const nameInput = document.getElementById('nameInput');
  nameInput.focus();

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const enteredName = nameInput.value.trim();
    if (!enteredName) {
      nameInput.focus();
      return;
    }

    localStorage.setItem(USER_KEY, enteredName);
    updateUserBadge();
    if (!location.hash || location.hash === '#login') {
      location.hash = '#dashboard';
    }
    navTo(location.hash.replace('#', '') || 'dashboard');
  });
}

function navTo(hash){
  const validHash = hash || 'dashboard';
  document.querySelectorAll('.nav-link').forEach(a=>a.classList.toggle('active', '#'+a.getAttribute('href').slice(1)===validHash));
  $('#pageTitle').textContent = validHash[0].toUpperCase()+validHash.slice(1);

  if (!getStoredUserName()) {
    renderLogin();
    return;
  }

  if(validHash==='dashboard') renderDashboard();
  if(validHash==='cost') renderCost();
  if(validHash==='resources') renderResources();
  if(validHash==='recommendations') renderRecommendations();
  if(validHash==='alerts') renderAlerts();
  if(validHash==='settings') renderSettings();
}

function mount(){
  updateUserBadge();

  window.addEventListener('hashchange', ()=>{
    if (!getStoredUserName()) {
      renderLogin();
      return;
    }
    navTo(location.hash.replace('#','')||'dashboard');
  });

  document.querySelectorAll('.nav-link').forEach(a=>a.addEventListener('click',e=>{document.querySelectorAll('.nav-link').forEach(n=>n.classList.remove('active'));a.classList.add('active')}));
  const menuToggle = document.getElementById('menuToggle');
  menuToggle && menuToggle.addEventListener('click', ()=>{
    const sb = document.querySelector('.sidebar');
    sb.classList.toggle('visible');
  });

  if (!getStoredUserName()) {
    renderLogin();
    return;
  }

  if(!location.hash) location.hash='#dashboard';
  navTo(location.hash.replace('#','')||'dashboard');
}

function formatINR(v){return '₹'+Number(v).toLocaleString('en-IN')}

function renderDashboard(){
  const content = $('#content');
  content.innerHTML = `
    <div>
      <div class="panel kpi-grid">
        <div class="kpi"><h3>Total Cost</h3><p>${formatINR(demo.totals.total)}</p></div>
        <div class="kpi"><h3>Forecast</h3><p>${formatINR(demo.totals.forecast)}</p></div>
        <div class="kpi"><h3>Potential Savings</h3><p>${formatINR(demo.totals.potential_savings)}</p></div>
      </div>

      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0 0 12px 0;color:var(--muted)">Cost & Utilization</h3>
        <div class="chart-wrap"><canvas id="trendChart"></canvas></div>
      </div>

      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0 0 12px 0;color:var(--muted)">Active Resources</h3>
        <table class="table"><thead><tr><th>Resource</th><th>Type</th><th>CPU</th><th>RAM</th><th>Cost</th></tr></thead><tbody id="resourceList"></tbody></table>
      </div>
    </div>

    <aside class="right-column">
      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Cloud Breakdown</h3>
        <canvas id="cloudPie" style="height:160px"></canvas>
      </div>

      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Recent Alerts</h3>
        <div id="alerts"></div>
      </div>
    </aside>
  `;

  // populate resources
  const tbody = $('#resourceList');
  tbody.innerHTML = demo.resources.map(r=>`<tr><td>${r.name}</td><td>${r.type}</td><td>${r.cpu}%</td><td>${r.ram}%</td><td>${formatINR(r.monthly_cost)}</td></tr>`).join('');

  // trend chart
  const ctx = document.getElementById('trendChart').getContext('2d');
  new Chart(ctx,{
    type:'line',
    data:{labels:demo.trend.labels,datasets:[{label:'Cost',data:demo.trend.cost,borderColor:'#60a5fa',backgroundColor:'rgba(96,165,250,0.08)',fill:true}]},
    options:{plugins:{legend:{display:false}}}
  });

  // cloud pie
  const ctx2 = document.getElementById('cloudPie').getContext('2d');
  new Chart(ctx2,{type:'doughnut',data:{labels:Object.keys(demo.cloud_breakdown),datasets:[{data:Object.values(demo.cloud_breakdown),backgroundColor:['#4f46e5','#06b6d4','#10b981']}]},options:{plugins:{legend:{position:'bottom'}}}});

  // alerts
  const alerts = $('#alerts');
  alerts.innerHTML = demo.alerts.map(a=>`<div class="recommendation"><strong>${a.title}</strong><div style="color:var(--muted);font-size:13px">${a.body}</div></div>`).join('');
}

function renderCost(){
  const content = $('#content');
  content.innerHTML = `
    <div>
      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Current Expenditure</h3>
        <p style="font-size:22px;font-weight:700;margin-top:8px">${formatINR(demo.totals.current)}</p>
      </div>

      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0 0 12px 0;color:var(--muted)">Historical Cost</h3>
        <canvas id="histChart"></canvas>
      </div>

      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0 0 12px 0;color:var(--muted)">Cost Calculator</h3>
        <label>Monthly compute hours: <input id="calcHours" type="number" value="100" style="width:100px;margin-left:8px"/></label>
        <div style="margin-top:10px"><button id="calcBtn">Estimate</button><div id="calcResult" style="margin-top:8px;color:var(--muted)"></div></div>
      </div>
    </div>

    <aside class="right-column">
      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Cost Breakout</h3>
        <table class="table"><thead><tr><th>Category</th><th>Amount</th></tr></thead><tbody>${Object.entries(demo.cost_breakdown).map(([k,v])=>`<tr><td>${k}</td><td>${formatINR(v)}</td></tr>`).join('')}</tbody></table>
      </div>
    </aside>
  `;

  const ctx = document.getElementById('histChart').getContext('2d');
  new Chart(ctx,{type:'bar',data:{labels:demo.trend.labels,datasets:[{label:'Cost',data:demo.trend.cost,backgroundColor:'#f97316'}]}});

  $('#calcBtn').addEventListener('click',()=>{
    const hrs = Number($('#calcHours').value||0);
    const rate = demo.calculator.compute_hourly;
    $('#calcResult').textContent = `Estimate: ${formatINR(hrs*rate)}/month`;
  });
}

function renderResources(){
  const content = $('#content');
  content.innerHTML = `
    <div>
      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">CPU Utilization</h3>
        <canvas id="cpuChart"></canvas>
      </div>

      <div class="panel" style="margin-top:12px">
        <h3 style="margin:0;color:var(--muted)">Top Idle Resources</h3>
        <div id="idleList"></div>
      </div>
    </div>

    <aside class="right-column">
      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Storage Overview</h3>
        <table class="table"><thead><tr><th>Bucket</th><th>Size</th></tr></thead><tbody>${demo.storage.map(s=>`<tr><td>${s.name}</td><td>${s.size_gb} GB</td></tr>`).join('')}</tbody></table>
      </div>

      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Network</h3>
        <div style="color:var(--muted);font-size:13px">Total Transfer: ${demo.network.total_gb} GB</div>
      </div>
    </aside>
  `;

  const ctx = document.getElementById('cpuChart').getContext('2d');
  new Chart(ctx,{type:'line',data:{labels:demo.trend.labels,datasets:demo.resources.slice(0,3).map((r,i)=>({label:r.name,data:r.cpu_history.map(x=>x),borderColor:['#60a5fa','#10b981','#f472b6'][i],fill:false}))}});

  $('#idleList').innerHTML = demo.resources.filter(r=>r.cpu<20).map(r=>`<div class="recommendation"><strong>${r.name}</strong><div style="color:var(--muted);font-size:13px">CPU ${r.cpu}%, RAM ${r.ram}% — last active ${r.last_active_days} days ago</div></div>`).join('');
}

function recommendForResource(r){
  // simple heuristic
  if(r.cpu<30 && r.ram<40){
    const saving = Math.round(r.monthly_cost*0.32);
    return {title:`Resize ${r.name} → smaller instance`,why:`CPU ${r.cpu}% and RAM ${r.ram}% low for 14 days`,saving};
  }
  return null;
}

function renderRecommendations(){
  const content = $('#content');
  content.innerHTML = `<div><div class="panel"><h3 style="margin:0;color:var(--muted)">AI Recommendations</h3><div id="recoList" style="margin-top:12px"></div></div></div><aside class="right-column"><div class="panel"><h3 style="margin:0;color:var(--muted)">Explainability</h3><div id="explainArea" style="margin-top:8px;color:var(--muted)"></div></div></aside>`;

  const list = $('#recoList');
  const explain = $('#explainArea');
  const recos = demo.resources.map(recommendForResource).filter(Boolean);
  list.innerHTML = recos.map(r=>`<div class="recommendation"><strong>${r.title}</strong><div style="color:var(--muted);font-size:13px">${r.why}</div><div style="margin-top:6px;font-weight:700">Estimated saving: ${formatINR(r.saving)}</div><button data-title="${r.title}" class="explainBtn" style="margin-top:8px">Explain</button></div>`).join('');

  document.querySelectorAll('.explainBtn').forEach(b=>b.addEventListener('click',()=>{explain.textContent = 'The model looked at 14 days of CPU and RAM; low utilization suggests downsizing safely while keeping headroom.'}));
}

function renderAlerts(){
  const content = $('#content');
  const alertRows = demo.alerts.map((alert, index)=>({
    ...alert,
    severity: index === 0 ? 'Medium' : 'High',
    status: 'Open',
    source: index === 0 ? 'Resource Analytics' : 'Network Monitor'
  }));

  content.innerHTML = `
    <div>
      <div class="panel kpi-grid">
        <div class="kpi"><h3>Open alerts</h3><p id="openAlertCount">${alertRows.length}</p></div>
        <div class="kpi"><h3>High severity</h3><p>${alertRows.filter(a=>a.severity==='High').length}</p></div>
        <div class="kpi"><h3>Detected anomalies</h3><p>${demo.anomalies.length}</p></div>
      </div>

      <div class="panel" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0;color:var(--muted)">Alert centre</h3>
            <p style="margin:6px 0 0;color:var(--muted);font-size:13px">Review unusual cost, usage, and network activity.</p>
          </div>
          <select id="alertFilter" aria-label="Filter alerts by severity">
            <option value="All">All severities</option>
            <option value="High">High severity</option>
            <option value="Medium">Medium severity</option>
          </select>
        </div>
        <div id="alertTable" style="margin-top:14px"></div>
      </div>
    </div>

    <aside class="right-column">
      <div class="panel">
        <h3 style="margin:0;color:var(--muted)">Latest anomaly</h3>
        <div class="recommendation" style="margin-top:12px">
          <strong>${demo.anomalies[0].resource}</strong>
          <div style="color:var(--muted);font-size:13px;margin-top:5px">${demo.anomalies[0].detail}</div>
          <div style="margin-top:8px;color:#fbbf24;font-size:13px">Requires investigation</div>
        </div>
      </div>
    </aside>
  `;

  const table = $('#alertTable');
  const renderRows = (severity='All') => {
    const visibleRows = alertRows.filter(alert => severity === 'All' || alert.severity === severity);
    table.innerHTML = visibleRows.length ? `
      <table class="table"><thead><tr><th>Alert</th><th>Severity</th><th>Source</th><th>Status</th><th></th></tr></thead>
      <tbody>${visibleRows.map(alert=>`<tr data-alert-title="${alert.title}"><td><strong>${alert.title}</strong><br><span style="color:var(--muted);font-size:13px">${alert.body}</span></td><td>${alert.severity}</td><td>${alert.source}</td><td class="alert-status">${alert.status}</td><td><button class="resolveBtn" type="button">Resolve</button></td></tr>`).join('')}</tbody></table>
    ` : '<p style="color:var(--muted)">No alerts match this filter.</p>';

    table.querySelectorAll('.resolveBtn').forEach(button=>button.addEventListener('click', event=>{
      const row = event.target.closest('tr');
      row.querySelector('.alert-status').textContent = 'Resolved';
      event.target.remove();
      $('#openAlertCount').textContent = Math.max(0, Number($('#openAlertCount').textContent) - 1);
    }));
  };

  renderRows();
  $('#alertFilter').addEventListener('change', event=>renderRows(event.target.value));
}

function renderSettings(){
  const content = $('#content');
  content.innerHTML = `<div class="panel"><h3 style="margin:0;color:var(--muted)">Cloud Accounts</h3><div style="color:var(--muted);font-size:13px;margin-top:8px">Demo only — no credentials stored or used. Connectors will be added later.</div></div>`;
}

(async()=>{await loadDemo();mount();})();
// close sidebar on navigation (mobile)
document.addEventListener('click', (e)=>{
  const target = e.target;
  if(target.classList && target.classList.contains('nav-link')){
    const sb = document.querySelector('.sidebar');
    if(window.innerWidth <= 980 && sb.classList.contains('visible')) sb.classList.remove('visible');
  }
});
