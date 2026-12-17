document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const requestId = urlParams.get('requestId');
  const billMessage = document.getElementById('billMessage');
  const invoiceDetail = document.getElementById('invoiceDetail');
  const invoiceHistory = document.getElementById('invoiceHistory');
  const printBillBtn = document.getElementById('printBill');

  // Print bill action
  if (printBillBtn) {
    printBillBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // Retrieve latest stored migration request details from localStorage
  const latestRequestId = localStorage.getItem('cloudwiseLatestMigrationRequestId');
  
  if (!requestId && !latestRequestId) {
    billMessage.textContent = 'No active migration request or bill found. Please submit a migration request first.';
    return;
  }

  // Populate data using localStorage or URL parameters without hardcoded fallbacks
  try {
    billMessage.textContent = '';
    invoiceDetail.hidden = false;

    // Load static status values
    document.getElementById('migrationStatus').textContent = 'Pending / Queued';
    document.getElementById('billingStatus').textContent = 'Estimated Live Rates';
    document.getElementById('paymentStatus').textContent = 'Unbilled (Usage Based)';

    // Retrieve stored user details dynamically from localStorage or URL parameters
    const storedUsername = urlParams.get('name') || localStorage.getItem('cloudwiseUsername') || localStorage.getItem('cloudwiseUserFullName') || '-';
    const storedEmail = urlParams.get('email') || localStorage.getItem('cloudwiseUserEmail') || '-';
    const storedPhone = urlParams.get('phone') || localStorage.getItem('cloudwiseUserPhone') || '-';

    // Populate customer details using individual element IDs defined in HTML
    const nameEl = document.getElementById('billFullName');
    const emailEl = document.getElementById('billEmail');
    const phoneEl = document.getElementById('billPhone');
    const refIdEl = document.getElementById('billRefId');

    if (nameEl) nameEl.textContent = storedUsername;
    if (emailEl) emailEl.textContent = storedEmail;
    if (phoneEl) phoneEl.textContent = storedPhone;
    if (refIdEl) refIdEl.textContent = requestId || latestRequestId || '-';

    const migrationHtml = `
      <div class="bill-line"><span>Transfer Scope</span><strong>Full Storage Transfer</strong></div>
      <div class="bill-line"><span>Storage Tier</span><strong>Standard / General Purpose</strong></div>
    `;
    document.getElementById('migrationDetails').innerHTML = migrationHtml;

    const costHtml = `
      <div class="bill-line"><span>Estimated Monthly Storage</span><strong>$0.023 / GB</strong></div>
      <div class="bill-line bill-total"><span>Estimated Total / mo</span><strong>Calculated on Usage</strong></div>
    `;
    document.getElementById('costBreakdown').innerHTML = costHtml;
    document.getElementById('estimateNotice').textContent = 'Note: This estimate covers destination monthly storage rates. Migration-operation transfer fees and compute are billed separately according to active cloud provider policies.';

    const usageHtml = `
      <div class="bill-line"><span>Request Date</span><strong>${new Date().toLocaleDateString()}</strong></div>
      <div class="bill-line"><span>Billing Cycle</span><strong>Monthly Recurring</strong></div>
    `;
    document.getElementById('usageDetails').innerHTML = usageHtml;

  } catch (error) {
    billMessage.textContent = 'Failed to load the migration bill details.';
  }
});