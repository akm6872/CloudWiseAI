(function () {
  const app = {
    baseUrl: window.location.origin,
    async request(path, options = {}) {
      const headers = {
        'Content-Type': 'application/json',
        'X-User-Id': localStorage.getItem('cloudwiseUserProfileId') || 'demo-user',
        ...(options.headers || {})
      };

      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers,
        credentials: 'same-origin'
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.message || 'Request failed');
      }
      return json;
    }
  };

  function updateText(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = value;
  }

  function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Number(value || 0));
  }

  async function hydrateDashboard() {
    if (!document.getElementById('totalCost')) return;

    try {
      const response = await app.request('/api/dashboard');
      const { subscription, report } = response.data;
      updateText('totalCost', formatCurrency(subscription.monthlyCostUsd));
      updateText('forecastCost', formatCurrency(subscription.monthlyCostUsd * 1.17));
      updateText('potentialSavings', formatCurrency(subscription.monthlyCostUsd * 0.32));
      updateText('resourceCostOne', formatCurrency(subscription.monthlyCostUsd * 0.62));
      updateText('resourceCostTwo', formatCurrency(subscription.monthlyCostUsd * 0.2));
      updateText('resourceCostThree', formatCurrency(subscription.monthlyCostUsd * 0.06));
      updateText('resourceCostFour', formatCurrency(subscription.monthlyCostUsd * 0.12));
      updateText('cloudBreakdownLabel', `${subscription.usedStorageGb} GB used of ${subscription.storageCapacityGb} GB`);
      const storagePlan = document.getElementById('storagePlan');
      if (storagePlan) {
        storagePlan.innerHTML = `Plan: ${subscription.planName}<br>Storage: ${subscription.usedStorageGb} GB used / ${subscription.storageCapacityGb} GB total<br>Available: ${subscription.availableStorageGb} GB<br>Status: ${subscription.status}<br>Estimated cost: ${formatCurrency(subscription.monthlyCostUsd)}/month`;
      }
      const planText = document.getElementById('storagePlanTitle');
      if (planText) planText.textContent = 'Cloud storage plan (simulated data)';
      const totalCost = document.getElementById('totalCost');
      totalCost.setAttribute('title', 'Estimated values are simulated until live cloud data is connected.');
    } catch (error) {
      console.warn('Dashboard data unavailable:', error.message);
    }
  }

  async function hydrateCostPage() {
    const root = document.querySelector('.content');
    if (!root) return;

    if (!document.getElementById('costPlanSummary')) {
      const section = document.createElement('div');
      section.id = 'costPlanSummary';
      section.className = 'card';
      section.innerHTML = `
        <h4>Cloud storage plan</h4>
        <p id="costPlanStatus" style="margin-top:8px;font-size:12px;color:#8a99ad;">Loading subscription details…</p>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px;">
          <div style="padding:12px;border:1px solid #1e2d42;border-radius:6px;background:#0c1622;">
            <div style="font-size:11px;color:#8a99ad;">Storage plan</div>
            <div id="activePlanName" style="font-weight:700;margin-top:8px;">—</div>
          </div>
          <div style="padding:12px;border:1px solid #1e2d42;border-radius:6px;background:#0c1622;">
            <div style="font-size:11px;color:#8a99ad;">Monthly cost</div>
            <div id="activePlanCost" style="font-weight:700;margin-top:8px;">—</div>
          </div>
          <div style="padding:12px;border:1px solid #1e2d42;border-radius:6px;background:#0c1622;">
            <div style="font-size:11px;color:#8a99ad;">Used storage</div>
            <div id="usedStorageAmount" style="font-weight:700;margin-top:8px;">—</div>
          </div>
          <div style="padding:12px;border:1px solid #1e2d42;border-radius:6px;background:#0c1622;">
            <div style="font-size:11px;color:#8a99ad;">Available</div>
            <div id="availableStorageAmount" style="font-weight:700;margin-top:8px;">—</div>
          </div>
        </div>
        <div style="margin-top:14px;font-size:12px;color:#20c997;">Estimated and simulated values only — no live cloud billing is connected.</div>
      `;
      root.appendChild(section);
    }

    try {
      const response = await app.request('/api/dashboard');
      const { subscription } = response.data;
      updateText('costPlanStatus', `Current service status: ${subscription.status.toUpperCase()} • Estimated values are simulated.`);
      updateText('activePlanName', subscription.planName);
      updateText('activePlanCost', `${formatCurrency(subscription.monthlyCostUsd)}/month`);
      updateText('usedStorageAmount', `${subscription.usedStorageGb} GB`);
      updateText('availableStorageAmount', `${subscription.availableStorageGb} GB`);
    } catch (error) {
      console.warn('Cost page data unavailable:', error.message);
    }
  }

  async function hydrateSubscriptionCard() {
    const root = document.querySelector('.card');
    if (!root) return;
    const hasList = document.getElementById('planListContainer');
    if (hasList) return;

    const container = document.createElement('div');
    container.id = 'planListContainer';
    container.style.marginTop = '18px';
    container.style.display = 'grid';
    container.style.gap = '10px';
    root.parentNode.appendChild(container);

    try {
      const response = await app.request('/api/subscriptions');
      const { current, plans } = response.data;
      container.innerHTML = `
        <div class="card" style="margin-bottom:0;">
          <h4>Active subscription</h4>
          <p style="font-size:12px;color:#8a99ad;margin-top:10px;">Status: <strong style="color:#20c997;">${current.status}</strong></p>
          <p style="font-size:12px;color:#8a99ad;">Current plan: <strong>${current.planName}</strong></p>
          <p style="font-size:12px;color:#8a99ad;">Monthly cost: <strong>${formatCurrency(current.monthlyCostUsd)}</strong></p>
        </div>
        <div class="card" style="margin-bottom:0;">
          <h4>Available plans</h4>
          <div style="display:grid;gap:8px;margin-top:10px;">
            ${plans.map((plan) => `
              <button type="button" data-plan-id="${plan.id}" style="text-align:left;padding:12px;border-radius:6px;border:1px solid #2a3c54;background:#0c1622;color:#fff;cursor:pointer;">
                <strong>${plan.name}</strong><br>
                <span style="font-size:12px;color:#8a99ad;">${plan.capacityGb} GB • ${formatCurrency(plan.priceUsd)}/month</span>
              </button>
            `).join('')}
          </div>
          <button id="upgradePlanButton" type="button" style="margin-top:14px;width:100%;padding:12px;border:none;border-radius:6px;background:#0d8a6a;color:#fff;cursor:pointer;">Choose or upgrade subscription</button>
        </div>
      `;

      const planButtons = container.querySelectorAll('[data-plan-id]');
      planButtons.forEach((button) => {
        button.addEventListener('click', async () => {
          const selectedPlan = plans.find((plan) => plan.id === button.dataset.planId);
          const result = await app.request('/api/subscriptions/select-plan', {
            method: 'POST',
            body: JSON.stringify({ planId: selectedPlan.id })
          });
          alert(result.message || `Plan switched to ${selectedPlan.name}.`);
          location.reload();
        });
      });

      const upgradeButton = document.getElementById('upgradePlanButton');
      if (upgradeButton) {
        upgradeButton.addEventListener('click', () => {
          const planList = plans.map((plan) => `${plan.name} (${formatCurrency(plan.priceUsd)}/mo)`).join('\n');
          alert(`Available plans:\n${planList}`);
        });
      }
    } catch (error) {
      console.warn('Subscription card data unavailable:', error.message);
    }
  }

  async function hydrateSearch() {
    const root = document.querySelector('.content');
    if (!root) return;
    const searchBox = document.getElementById('searchBox');
    if (searchBox) return;

    const widget = document.createElement('div');
    widget.className = 'card';
    widget.id = 'searchBox';
    widget.innerHTML = `
      <h4>Search files and reports</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
        <input id="searchInput" type="search" placeholder="Search files, reports, histories" style="flex:1;min-width:180px;padding:10px;border:1px solid #2a3c54;background:#0c1622;color:#fff;border-radius:6px;" />
        <select id="searchType" style="padding:10px;border:1px solid #2a3c54;background:#0c1622;color:#fff;border-radius:6px;">
          <option value="">All</option>
          <option value="csv">CSV</option>
          <option value="pdf">PDF</option>
          <option value="report">Reports</option>
          <option value="file">Files</option>
        </select>
        <button id="searchButton" type="button" style="padding:10px 14px;border:none;border-radius:6px;background:#0d8a6a;color:#fff;cursor:pointer;">Search</button>
      </div>
      <div id="searchResults" style="margin-top:16px;font-size:12px;color:#8a99ad;">No results yet.</div>
    `;
    root.appendChild(widget);

    const searchButton = document.getElementById('searchButton');
    const searchInput = document.getElementById('searchInput');
    const searchType = document.getElementById('searchType');
    const renderResults = (items, message) => {
      const results = document.getElementById('searchResults');
      if (!results) return;
      if (!items || !items.length) {
        results.innerHTML = `<div style="padding:10px;border:1px solid #1e2d42;border-radius:6px;">${message || 'No results found for the selected search.'}</div>`;
        return;
      }

      results.innerHTML = items.map((item) => `
        <div style="padding:10px;border:1px solid #1e2d42;border-radius:6px;margin-top:10px;">
          <strong>${item.name}</strong><br>
          <span style="color:#8a99ad;">${item.kind === 'report' ? 'Report' : item.type.toUpperCase()} • ${item.uploadedAt ? new Date(item.uploadedAt).toLocaleDateString() : new Date(item.createdAt).toLocaleDateString()}</span>
        </div>
      `).join('');
    };

    const doSearch = async () => {
      try {
        const response = await app.request(`/api/search?q=${encodeURIComponent(searchInput.value)}&type=${encodeURIComponent(searchType.value)}&sort=date`);
        renderResults(response.data.items, response.data.message);
      } catch (error) {
        renderResults([], error.message);
      }
    };

    searchButton.addEventListener('click', doSearch);
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') doSearch();
    });
  }

  async function hydrateChatbot() {
    const root = document.querySelector('.content');
    if (!root) return;
    if (document.getElementById('cloudwiseChatPanel')) return;

    const panel = document.createElement('div');
    panel.id = 'cloudwiseChatPanel';
    panel.className = 'card';
    panel.innerHTML = `
      <h4>CloudWise AI assistant</h4>
      <div id="chatbotMessages" style="margin-top:12px;display:grid;gap:8px;max-height:220px;overflow:auto;padding-right:8px;">
        <div style="padding:10px;border-radius:6px;border:1px solid #1e2d42;background:#0c1622;color:#dfeaf4;">I can help with storage, subscriptions, plans, and cost intelligence. Ask anything about your data placement or cancellation flow.</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px;">
        <input id="chatbotInput" type="text" placeholder="Ask about storage, pricing, or plans" style="flex:1;padding:10px;border:1px solid #2a3c54;background:#0c1622;color:#fff;border-radius:6px;" />
        <button id="chatbotSend" type="button" style="padding:10px 14px;border:none;border-radius:6px;background:#0d8a6a;color:#fff;cursor:pointer;">Send</button>
      </div>
      <div id="chatbotStatus" style="margin-top:8px;font-size:12px;color:#8a99ad;">AI provider status: not configured in this demo. The server will fall back to a local response.</div>
    `;
    root.appendChild(panel);

    const send = async () => {
      const input = document.getElementById('chatbotInput');
      const message = input.value.trim();
      if (!message) return;
      const messages = document.getElementById('chatbotMessages');
      messages.insertAdjacentHTML('beforeend', `<div style="padding:10px;border-radius:6px;background:#162232;border:1px solid #1e2d42;">${message}</div>`);
      input.value = '';
      try {
        const response = await app.request('/api/chatbot', {
          method: 'POST',
          body: JSON.stringify({ message })
        });
        const result = response.data.message;
        messages.insertAdjacentHTML('beforeend', `<div style="padding:10px;border-radius:6px;background:#0c1622;border:1px solid #1e2d42;color:#dfeaf4;">${result}</div>`);
        const statusNode = document.getElementById('chatbotStatus');
        if (statusNode) statusNode.textContent = response.data.configurationNotes;
      } catch (error) {
        messages.insertAdjacentHTML('beforeend', `<div style="padding:10px;border-radius:6px;background:#0c1622;border:1px solid #1e2d42;color:#ffcc00;">The chatbot service is temporarily unavailable. Please try again later.</div>`);
      }
    };

    document.getElementById('chatbotSend').addEventListener('click', send);
    document.getElementById('chatbotInput').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') send();
    });
  }

  async function hydrateCancelFlow() {
    const button = document.querySelector('#cancelSubscriptionButton, [data-action="cancel"], button[data-action="cancel"]');
    if (!button) return;

    button.addEventListener('click', async () => {
      const confirmed = window.confirm('This will start a secure cancellation flow. The backend will send a single-use verification code to your registered email before the plan is cancelled.');
      if (!confirmed) return;

      try {
        const response = await app.request('/api/subscriptions/cancel-request', { method: 'POST', body: JSON.stringify({}) });
        const code = response.demoCode || '';
        const expiresAt = Number(response.expiresAt || Date.now() + 15 * 60 * 1000);

        let panel = document.getElementById('cancelVerificationPanel');
        if (!panel) {
          panel = document.createElement('div');
          panel.id = 'cancelVerificationPanel';
          panel.style.marginTop = '16px';
          panel.style.padding = '16px';
          panel.style.border = '1px solid #2a3c54';
          panel.style.borderRadius = '10px';
          panel.style.background = '#0c1622';
          panel.style.display = 'grid';
          panel.style.gap = '12px';
          button.parentNode.insertBefore(panel, button.nextSibling);
        }

        panel.innerHTML = `
          <div style="font-size:12px;color:#8a99ad;">Verification code</div>
          <div id="cancelVerificationCode" style="font-size:32px;letter-spacing:0.25em;font-weight:800;color:#20c997;text-align:center;padding:8px 12px;border:1px solid #2a3c54;border-radius:8px;background:#08131d;">${code || '••••••'}</div>
          <div id="cancelVerificationStatus" style="font-size:12px;color:#8a99ad;">Valid for 15 minutes. Keep this code visible until you confirm cancellation.</div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input id="cancelVerificationInput" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="Enter 6-digit code" style="flex:1;min-width:160px;padding:10px;border:1px solid #2a3c54;background:#0c1622;color:#fff;border-radius:6px;" />
            <button id="cancelVerificationSubmit" type="button" style="padding:10px 14px;border:none;border-radius:6px;background:#0d8a6a;color:#fff;cursor:pointer;">Confirm</button>
          </div>
          <div id="cancelVerificationTimer" style="font-size:12px;color:#20c997;">15:00 remaining</div>
        `;

        const codeNode = document.getElementById('cancelVerificationCode');
        const timerNode = document.getElementById('cancelVerificationTimer');
        const statusNode = document.getElementById('cancelVerificationStatus');
        const inputNode = document.getElementById('cancelVerificationInput');
        const submitButton = document.getElementById('cancelVerificationSubmit');

        if (code) {
          codeNode.textContent = code;
        }

        const updateExpiry = () => {
          const remainingMs = expiresAt - Date.now();
          if (remainingMs <= 0) {
            timerNode.textContent = 'Code expired';
            statusNode.textContent = 'This verification code expired after 15 minutes. Request a new one to continue.';
            inputNode.disabled = true;
            submitButton.disabled = true;
            return;
          }

          const totalSeconds = Math.ceil(remainingMs / 1000);
          const minutes = Math.floor(totalSeconds / 60);
          const seconds = totalSeconds % 60;
          timerNode.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} remaining`;
          statusNode.textContent = 'Valid for 15 minutes. Keep this code visible until you confirm cancellation.';
        };

        updateExpiry();
        const countdown = setInterval(() => {
          updateExpiry();
          if (Date.now() >= expiresAt) {
            clearInterval(countdown);
          }
        }, 1000);

        submitButton.addEventListener('click', async () => {
          const enteredCode = (inputNode.value || '').trim();
          if (!/^\d{6}$/.test(enteredCode)) {
            alert('Enter the six-digit verification code shown above.');
            return;
          }

          try {
            const confirmResponse = await app.request('/api/subscriptions/cancel-confirm', {
              method: 'POST',
              body: JSON.stringify({ code: enteredCode })
            });
            alert(confirmResponse.message || 'Cancellation completed.');
            clearInterval(countdown);
            timerNode.textContent = 'Confirmed';
            statusNode.textContent = 'Cancellation confirmed. This code is no longer valid.';
            inputNode.disabled = true;
            submitButton.disabled = true;
          } catch (error) {
            alert(error.message || 'Cancellation request failed.');
          }
        });
      } catch (error) {
        alert(error.message || 'Cancellation request failed.');
      }
    });
  }

  async function hydrateStorageChoice() {
    const root = document.querySelector('.card');
    if (!root) return;
    try {
      const response = await app.request('/api/subscriptions');
      const { current, plans } = response.data;
      const section = document.createElement('div');
      section.className = 'card';
      section.style.marginTop = '18px';
      section.innerHTML = `
        <h4>Current storage subscription</h4>
        <p style="font-size:12px;color:#8a99ad;margin-top:8px;">Plan: <strong>${current.planName}</strong></p>
        <p style="font-size:12px;color:#8a99ad;">Status: <strong>${current.status}</strong></p>
        <p style="font-size:12px;color:#8a99ad;">Monthly cost: <strong>${formatCurrency(current.monthlyCostUsd)}</strong></p>
        <div style="margin-top:14px;display:grid;gap:8px;">
          ${plans.map((plan) => `
            <button type="button" data-plan-option="${plan.id}" style="padding:10px;border-radius:6px;border:1px solid #2a3c54;background:#0c1622;color:#fff;text-align:left;cursor:pointer;">
              <strong>${plan.name}</strong><br>
              <span style="font-size:12px;color:#8a99ad;">${plan.capacityGb} GB • ${formatCurrency(plan.priceUsd)}/month</span>
            </button>
          `).join('')}
        </div>
        <button id="cancelSubscriptionButton" type="button" style="margin-top:14px;width:100%;padding:12px;border:none;border-radius:6px;background:#c0392b;color:#fff;cursor:pointer;">Cancel Subscription</button>
      `;
      root.parentNode.appendChild(section);

      section.querySelectorAll('[data-plan-option]').forEach((button) => {
        button.addEventListener('click', async () => {
          const planId = button.dataset.planOption;
          const result = await app.request('/api/subscriptions/select-plan', {
            method: 'POST',
            body: JSON.stringify({ planId })
          });
          alert(result.message || 'Subscription updated.');
          location.reload();
        });
      });

      hydrateCancelFlow();
    } catch (error) {
      console.warn('Storage choice data unavailable:', error.message);
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    try {
      hydrateDashboard();
      hydrateCostPage();
      hydrateStorageChoice();
      hydrateSearch();
      hydrateChatbot();
    } catch (error) {
      console.warn('Runtime bootstrap failed:', error.message);
    }
  });
})();
