const migrationForm = document.getElementById('migrationForm');
const migrationMessage = document.getElementById('migrationMessage');
const migrationResult = document.getElementById('migrationResult');
const migrationToken = document.getElementById('migrationToken');
const migrationTokenInstruction = document.getElementById('migrationTokenInstruction');
const migrationRouteSummary = document.getElementById('migrationRouteSummary');
const migrationReference = document.getElementById('migrationReference');
const migrationBillingNotice = document.getElementById('migrationBillingNotice');
const viewMigrationBill = document.getElementById('viewMigrationBill');
const startAnotherMigration = document.getElementById('startAnotherMigration');
const partialStorageField = document.getElementById('partialStorageField');
const partialStoragePercent = document.getElementById('partialStoragePercent');
const partialStorageEstimate = document.getElementById('partialStorageEstimate');
const customStorageField = document.getElementById('customStorageField');
const storageToMigrate = document.getElementById('storageToMigrateGb');
const currentStorage = document.getElementById('currentStorageGb');
const storageTier = document.getElementById('storageTier');
const storageLimitHelp = document.getElementById('storageLimitHelp');
const submitMigration = document.getElementById('submitMigration');
const query = new URLSearchParams(window.location.search);
const idempotencyKeyStorage = 'cloudwiseMigrationIdempotencyKey';
const latestRequestStorage = 'cloudwiseLatestMigrationRequestId';
let idempotencyKey = localStorage.getItem(idempotencyKeyStorage);
if (!idempotencyKey) {
  idempotencyKey = crypto.randomUUID();
  localStorage.setItem(idempotencyKeyStorage, idempotencyKey);
}
const countrySelect = document.getElementById('country');
const phoneCountryCode = document.getElementById('phoneCountryCode');
const phoneInput = document.getElementById('phone');
const customReasonField = document.getElementById('customReasonField');
const customReason = document.getElementById('customReason');
const providers = [
  { id: 'AWS', name: 'Amazon Web Services', icon: 'fa-brands fa-aws', color: 'aws' },
  { id: 'Azure', name: 'Microsoft Azure', icon: 'fa-brands fa-microsoft', color: 'azure' },
  { id: 'GCP', name: 'Google Cloud', label: 'G', color: 'gcp' },
  { id: 'Oracle', name: 'Oracle Cloud', icon: 'fa-solid fa-database', color: 'oracle' },
  { id: 'IBM', name: 'IBM Cloud', icon: 'fa-solid fa-server', color: 'ibm' },
  { id: 'Alibaba', name: 'Alibaba Cloud', icon: 'fa-solid fa-shield-halved', color: 'alibaba' },
  { id: 'DigitalOcean', name: 'DigitalOcean', icon: 'fa-solid fa-cloud', color: 'digitalocean' },
  { id: 'Linode', name: 'Linode', icon: 'fa-solid fa-network-wired', color: 'linode' },
  { id: 'Vultr', name: 'Vultr', icon: 'fa-solid fa-bolt', color: 'vultr' },
  { id: 'Scaleway', name: 'Scaleway', icon: 'fa-solid fa-globe', color: 'scaleway' }
];

// Provider portal subscription links mapping
const cloudPortalLinks = {
  "aws": "https://aws.amazon.com/free/",
  "azure": "https://azure.microsoft.com/en-in/get-started/azure-free-account",
  "gcp": "https://cloud.google.com/free",
  "oracle": "https://www.oracle.com/cloud/free/",
  "alibaba": "https://www.alibabacloud.com/campaign/free-tier",
  "digitalocean": "https://www.digitalocean.com/",
  "linode": "https://www.linode.com/",
  "vultr": "https://www.vultr.com/",
  "scaleway": "https://www.scaleway.com/",
  "ibm": "https://www.ibm.com/cloud"
};

const providerPickers = {
  sourceProvider: {
    trigger: document.getElementById('sourceProviderTrigger'),
    menu: document.getElementById('sourceProviderMenu'),
  },
  destinationProvider: {
    trigger: document.getElementById('destinationProviderTrigger'),
    menu: document.getElementById('destinationProviderMenu'),
  }
};
const selectedProviders = { sourceProvider: '', destinationProvider: '' };

document.getElementById('fullName').value = query.get('name') || localStorage.getItem('cloudwiseUsername') || '';
document.getElementById('email').value = query.get('email') || '';
const countryCode = query.get('countryCode') || '';
const phone = query.get('phone') || '';
const country = query.get('country') || '';
const matchedCountry = Array.from(countrySelect.options).find((option) =>
  (country && option.value === country) || (!country && countryCode && option.dataset.countryCode === countryCode)
);
if (matchedCountry) countrySelect.value = matchedCountry.value;
phoneCountryCode.textContent = countrySelect.selectedOptions[0].dataset.countryCode;
let localPhone = phone.replace(/\D/g, '');
const selectedCountryCode = phoneCountryCode.textContent.replace(/\D/g, '');
if (localPhone.length > 10 && localPhone.startsWith(selectedCountryCode)) {
  localPhone = localPhone.slice(selectedCountryCode.length);
}
phoneInput.value = localPhone;

countrySelect.addEventListener('change', () => {
  phoneCountryCode.textContent = countrySelect.selectedOptions[0].dataset.countryCode;
});

function renderProviderMenus() {
  Object.entries(providerPickers).forEach(([field, picker]) => {
    const otherField = field === 'sourceProvider' ? 'destinationProvider' : 'sourceProvider';
    const unavailableProvider = selectedProviders[otherField];
    picker.menu.replaceChildren();
    providers.filter((provider) => provider.id !== unavailableProvider).forEach((provider) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'provider-option';
      option.dataset.provider = provider.id;
      option.setAttribute('aria-selected', String(selectedProviders[field] === provider.id));
      const icon = document.createElement('span');
      icon.className = `provider-icon ${provider.color}`;
      icon.setAttribute('aria-hidden', 'true');
      if (provider.icon) {
        const logo = document.createElement('i');
        logo.className = provider.icon;
        icon.appendChild(logo);
      } else {
        icon.textContent = provider.label;
      }
      const name = document.createElement('span');
      name.className = 'provider-name';
      name.textContent = provider.name;
      option.append(icon, name);
      option.addEventListener('click', () => selectProvider(field, provider));
      picker.menu.appendChild(option);
    });
  });
}

function selectProvider(field, provider) {
  selectedProviders[field] = provider.id;
  const picker = providerPickers[field];
  const selectedIcon = picker.menu.querySelector(`[data-provider="${provider.id}"] .provider-icon`).cloneNode(true);
  const selectedLabel = document.createElement('span');
  selectedLabel.className = 'provider-label';
  selectedLabel.textContent = provider.name;
  const chevron = picker.trigger.querySelector('.fa-chevron-down');
  picker.trigger.replaceChildren(selectedIcon, selectedLabel, chevron);
  picker.trigger.setAttribute('aria-expanded', 'false');
  picker.menu.hidden = true;
  renderProviderMenus();
  migrationMessage.textContent = '';
}

Object.entries(providerPickers).forEach(([field, picker]) => {
  picker.trigger.addEventListener('click', () => {
    const isOpen = picker.trigger.getAttribute('aria-expanded') === 'true';
    Object.values(providerPickers).forEach((item) => {
      item.trigger.setAttribute('aria-expanded', 'false');
      item.menu.hidden = true;
    });
    picker.trigger.setAttribute('aria-expanded', String(!isOpen));
    picker.menu.hidden = isOpen;
  });
});
renderProviderMenus();

function updateMigrationScope() {
  const scope = migrationForm.elements.migrationScope.value;
  const isPartial = scope === 'partial';
  const isCustom = scope === 'custom';
  partialStorageField.hidden = !isPartial;
  partialStoragePercent.disabled = !isPartial;
  customStorageField.hidden = !isCustom;
  storageToMigrate.disabled = !isCustom;
  storageToMigrate.required = isCustom;
  updateStorageLimit();
}

function updateStorageLimit() {
  const availableStorage = Number(currentStorage.value);
  const hasStorageLimit = currentStorage.value !== '' && Number.isFinite(availableStorage) && availableStorage > 0;
  if (hasStorageLimit) {
    const partialAmount = availableStorage * Number(partialStoragePercent.value) / 100;
    partialStorageEstimate.textContent = `${partialStoragePercent.value}% of ${availableStorage} GB = ${partialAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })} GB to migrate.`;
  } else {
    partialStorageEstimate.textContent = 'Enter your current storage to see the amount to migrate.';
  }
  if (hasStorageLimit) {
    storageToMigrate.max = String(availableStorage);
    storageLimitHelp.textContent = `You can migrate up to ${availableStorage} GB.`;
  } else {
    storageToMigrate.removeAttribute('max');
    storageLimitHelp.textContent = 'Enter your current storage first. You cannot migrate more than you have.';
  }

  const requestedStorage = Number(storageToMigrate.value);
  const isFullAmountSelectedAsPartial = migrationForm.elements.migrationScope.value === 'custom' &&
    hasStorageLimit &&
    storageToMigrate.value !== '' &&
    Number.isFinite(requestedStorage) &&
    requestedStorage === availableStorage;
  const exceedsAvailableStorage = hasStorageLimit &&
    storageToMigrate.value !== '' &&
    Number.isFinite(requestedStorage) &&
    requestedStorage > availableStorage;
  if (isFullAmountSelectedAsPartial) {
    storageLimitHelp.textContent = 'You entered your full storage amount. Please choose Full storage instead.';
    storageToMigrate.setCustomValidity('Please choose Full storage instead of Custom amount.');
  } else {
    storageToMigrate.setCustomValidity(exceedsAvailableStorage
      ? `You can migrate no more than your current storage (${availableStorage} GB).`
      : '');
  }
}

document.querySelectorAll('input[name="migrationScope"]').forEach((radio) => {
  radio.addEventListener('change', updateMigrationScope);
});
partialStoragePercent.addEventListener('change', updateStorageLimit);
currentStorage.addEventListener('input', updateStorageLimit);
currentStorage.addEventListener('change', updateStorageLimit);
storageToMigrate.addEventListener('input', updateStorageLimit);
updateStorageLimit();

function updateCustomReason() {
  const isCustomReason = migrationForm.elements.migrationReason.value === 'custom';
  customReasonField.hidden = !isCustomReason;
  customReason.disabled = !isCustomReason;
  customReason.required = isCustomReason;
}

document.querySelectorAll('input[name="migrationReason"]').forEach((radio) => {
  radio.addEventListener('change', updateCustomReason);
});

function migrationApiUrl() {
  return new URL('/api/cloud-migrations', window.location.origin);
}

function billApiUrl(requestId) {
  const url = migrationApiUrl();
  url.pathname = `${url.pathname}/${encodeURIComponent(requestId)}/bill`;
  return url;
}

function setMigrationFormDisabled(disabled) {
  migrationForm.querySelectorAll('input, select, textarea, button').forEach((control) => {
    control.disabled = disabled;
  });
}

function showMigrationResult(request, invoice, token) {
  const sourceName = providers.find((provider) => provider.id === request.sourceProvider)?.name || request.sourceProvider;
  const destinationName = providers.find((provider) => provider.id === request.destinationProvider)?.name || request.destinationProvider;
  migrationRouteSummary.textContent = `${sourceName} → ${destinationName}`;
  migrationToken.textContent = token || '';
  migrationToken.hidden = !token;
  migrationTokenInstruction.textContent = token
    ? 'Your unique six-digit request token is shown below. Save it for your records; it will not be issued again.'
    : 'This request token was shown once and is not reissued.';
  migrationReference.textContent = `Migration reference: ${request.requestId}`;
  viewMigrationBill.href = `migration-bill.html?requestId=${encodeURIComponent(request.requestId)}`;
  viewMigrationBill.hidden = false;
  startAnotherMigration.hidden = false;
  migrationBillingNotice.textContent = invoice && Number.isFinite(invoice.estimatedMonthlyStorageUsd)
    ? `Estimated destination storage: ${new Intl.NumberFormat(undefined, { style: 'currency', currency: invoice.currency || 'USD' }).format(invoice.estimatedMonthlyStorageUsd)} per month. This is not a migration-operation charge; transfer, compute, taxes, and other services are not included. The final bill is pending actual usage.`
    : 'No live destination storage price is available for this selection. No amount has been estimated or charged. The final bill is pending actual usage.';
  
  // Populate bill details & actions
  const fullName = document.getElementById('fullName').value.trim();
  const email = document.getElementById('email').value.trim();
  const countryVal = countrySelect.value;
  const phoneVal = phoneInput.value.trim();
  const currentStorageVal = currentStorage.value;
  const storageTierVal = storageTier.value;
  const migrationScopeVal = migrationForm.elements.migrationScope.value;

  let scopeText = "Full storage";
  if (migrationScopeVal === 'partial') scopeText = `Partial (${partialStoragePercent.value}%)`;
  if (migrationScopeVal === 'custom') scopeText = `Custom (${storageToMigrate.value} GB)`;

  let reasonText = migrationForm.elements.migrationReason.value;
  if (reasonText === 'custom') reasonText = customReason.value.trim();

  document.getElementById('billName').textContent = fullName;
  document.getElementById('billEmail').textContent = email;
  document.getElementById('billCountry').textContent = countryVal;
  document.getElementById('billPhone').textContent = phoneVal;
  document.getElementById('billStorage').textContent = currentStorageVal;
  document.getElementById('billTier').textContent = storageTierVal;
  document.getElementById('billScope').textContent = scopeText;
  document.getElementById('billReason').textContent = reasonText;

  const emailButton = document.getElementById('emailBillLink');
  const emailStatus = document.getElementById('emailBillStatus');
  emailStatus.textContent = '';
  emailButton.disabled = !token;
  emailButton.onclick = () => sendRequestBill(emailButton, emailStatus, 'migration', request.requestId, token);

  // Set destination provider subscription link
  const destKey = selectedProviders.destinationProvider.toLowerCase();
  const subLink = cloudPortalLinks[destKey] || "https://cloud.google.com";
  const subBtn = document.getElementById('providerSubscriptionLink');
  subBtn.href = subLink;
  subBtn.textContent = `🚀 Subscribe / Portal (${destinationName})`;

  migrationResult.hidden = false;
  migrationMessage.textContent = '';
  setMigrationFormDisabled(true);
  submitMigration.disabled = false;
  submitMigration.textContent = 'Submit migration request';
  migrationResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function restoreSubmittedRequest() {
  const requestId = localStorage.getItem(latestRequestStorage);
  if (!requestId) return;
  submitMigration.disabled = true;
  try {
    const response = await fetch(billApiUrl(requestId));
    const responseText = await response.text();
    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      result = { ok: false, message: responseText };
    }
    if (!response.ok || !result.ok) {
      throw new Error(result.message || 'The previous migration request could not be loaded.');
    }
    showMigrationResult(result.data.request, result.data.invoice, '');
  } catch (error) {
    localStorage.removeItem(latestRequestStorage);
    submitMigration.disabled = false;
    migrationMessage.textContent = error instanceof Error
      ? error.message
      : 'The previous migration request could not be loaded.';
  }
}

migrationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  migrationMessage.textContent = '';
  migrationResult.hidden = true;
  if (!selectedProviders.sourceProvider || !selectedProviders.destinationProvider) {
    migrationMessage.textContent = 'Choose both a source provider and a destination provider.';
    const missingField = selectedProviders.sourceProvider ? 'destinationProvider' : 'sourceProvider';
    providerPickers[missingField].trigger.focus();
    return;
  }
  if (selectedProviders.sourceProvider === selectedProviders.destinationProvider) {
    migrationMessage.textContent = 'Source and destination providers must be different.';
    return;
  }

  const currentStorageGb = Number(document.getElementById('currentStorageGb').value);
  const migrationScope = migrationForm.elements.migrationScope.value;
  const storageToMigrateGb = migrationScope === 'full'
    ? currentStorageGb
    : migrationScope === 'partial'
      ? currentStorageGb * Number(partialStoragePercent.value) / 100
      : Number(storageToMigrate.value);
  const selectedReason = migrationForm.elements.migrationReason.value;
  const reason = selectedReason === 'custom' ? customReason.value.trim() : selectedReason;
  if (!Number.isFinite(storageToMigrateGb) || storageToMigrateGb <= 0 || storageToMigrateGb > currentStorageGb) {
    migrationMessage.textContent = 'Storage to migrate must be greater than zero and no more than your current storage.';
    storageToMigrate.focus();
    return;
  }
  if (migrationScope !== 'full' && storageToMigrateGb === currentStorageGb) {
    migrationMessage.textContent = 'You entered your full storage amount. Please choose Full storage instead.';
    storageToMigrate.focus();
    return;
  }

  submitMigration.disabled = true;
  submitMigration.textContent = 'Submitting request…';

  try {
    const response=await fetch('/api/cloud-migrations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fullName:document.getElementById('fullName').value,email:document.getElementById('email').value,phone:phoneInput.value,country:countrySelect.value,countryCode:phoneCountryCode.textContent,sourceProvider:selectedProviders.sourceProvider,destinationProvider:selectedProviders.destinationProvider,currentStorageGb,migrationScope,storageToMigrateGb,reason,tier:storageTier.value})});
    const result=await response.json(); if(!response.ok||!result.ok) throw Error(result.message||'Request failed');
    const token=result.token, request={requestId:result.requestId,sourceProvider:selectedProviders.sourceProvider,destinationProvider:selectedProviders.destinationProvider},invoice={estimatedMonthlyStorageUsd:currentStorageGb*0.023,currency:'USD'};
    localStorage.removeItem(latestRequestStorage);
    showMigrationResult(request, invoice, token);
  } catch (error) {
    if (error instanceof Error && error.message.includes('different migration details')) {
      idempotencyKey = crypto.randomUUID();
      localStorage.setItem(idempotencyKeyStorage, idempotencyKey);
    }
    migrationMessage.textContent = error instanceof Error
      ? error.message
      : 'The migration request could not be submitted. Please try again.';
    submitMigration.disabled = false;
    submitMigration.textContent = 'Submit migration request';
  }
});

startAnotherMigration.addEventListener('click', () => {
  localStorage.removeItem(latestRequestStorage);
  idempotencyKey = crypto.randomUUID();
  localStorage.setItem(idempotencyKeyStorage, idempotencyKey);
  migrationResult.hidden = true;
  migrationToken.hidden = false;
  migrationToken.textContent = '';
  migrationTokenInstruction.textContent = 'Your unique six-digit request token is shown below. Save it for your records; it will not be issued again.';
  viewMigrationBill.hidden = true;
  startAnotherMigration.hidden = true;
  setMigrationFormDisabled(false);
  migrationMessage.textContent = '';
  submitMigration.textContent = 'Submit migration request';
  updateMigrationScope();
  updateCustomReason();
  updateStorageLimit();
});

localStorage.removeItem(latestRequestStorage); // Tokens are issued once; no public bill lookup.