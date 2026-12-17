const params = new URLSearchParams(window.location.search);
const storage = Number(params.get('storage') || 0);
const period = Number(params.get('storagePeriod') || 0);
const periodUnit = params.get('storagePeriodUnit') || 'months';
const tier = ['premium', 'standard', 'infrequent', 'archive'].includes(params.get('storageTier'))
  ? params.get('storageTier')
  : 'standard';
const months = periodUnit === 'years' ? period * 12 : period;
const providerButtons = Array.from(document.querySelectorAll('[data-provider]'));
const providerMessage = document.getElementById('providerMessage');
const pricingStatus = document.getElementById('pricingStatus');
const priceByProvider = new Map();
let selectedProvider = '';

document.getElementById('requiredStorage').textContent = `${storage} GB`;
document.getElementById('storageDuration').textContent = `${period} ${periodUnit}`;

function formatRate(rate) {
  const digits = rate < 0.001 ? 5 : rate < 0.01 ? 4 : 3;
  return `$${rate.toFixed(digits)} / GB/month`;
}

function updatePaymentSummary() {
  const pricing = priceByProvider.get(selectedProvider);
  if (!pricing || !Number.isFinite(pricing.rate)) {
    document.getElementById('storageRate').textContent = 'Select a provider';
    document.getElementById('storageTotal').textContent = '-';
    return;
  }
  const total = storage * pricing.rate * months;
  document.getElementById('storageRate').textContent = formatRate(pricing.rate);
  document.getElementById('storageTotal').textContent = `$${total.toFixed(2)}`;
}

function describePriceSource(pricing) {
  if (pricing.pricingType === 'live') {
    const date = pricing.effectiveDate ? ` · effective ${pricing.effectiveDate.slice(0, 10)}` : '';
    return `${pricing.sourceLabel}${date}`;
  }
  if (pricing.pricingType === 'unavailable') return pricing.sourceLabel;
  return `${pricing.sourceLabel}${pricing.statusNote ? ` · ${pricing.statusNote}` : ''}`;
}

function renderPrices(prices) {
  prices.forEach((pricing) => {
    priceByProvider.set(pricing.provider, pricing);
    const button = providerButtons.find((item) => item.dataset.provider === pricing.provider);
    if (!button) return;
    const rate = button.querySelector('.provider-rate');
    const source = button.querySelector('.provider-source');
    rate.textContent = Number.isFinite(pricing.rate) ? formatRate(pricing.rate) : 'Not offered';
    source.replaceChildren();
    if (pricing.source && pricing.pricingType === 'live') {
      const link = document.createElement('a');
      link.href = pricing.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = describePriceSource(pricing);
      source.appendChild(link);
    } else {
      source.textContent = describePriceSource(pricing);
    }
    button.disabled = !Number.isFinite(pricing.rate);
    button.setAttribute('aria-label', `${button.querySelector('.provider-text strong').textContent}: ${rate.textContent}; ${describePriceSource(pricing)}`);
  });
  updatePaymentSummary();
}

function apiPricingUrl() {
  const endpoint = window.location.port === '5500'
    ? `http://${window.location.hostname}:3000/api/cloud-pricing`
    : '/api/cloud-pricing';
  const url = new URL(endpoint, window.location.href);
  url.searchParams.set('tier', tier);
  return url;
}

async function loadProviderPrices() {
  try {
    const estimateResponse = await fetch('data/cloud-pricing-estimates.json');
    if (!estimateResponse.ok) throw new Error('Could not load the supplied estimate list.');
    const estimates = await estimateResponse.json();
    if (!Array.isArray(estimates[tier])) throw new Error('No estimate list is available for this storage type.');
    renderPrices(estimates[tier].map((item) => ({
      ...item,
      pricingType: item.rate === null ? 'unavailable' : 'estimate',
      sourceLabel: item.rate === null ? 'Not offered in supplied price list' : 'Supplied sample price list'
    })));
    pricingStatus.textContent = 'Estimate prices are shown while official catalogs are checked.';
  } catch (error) {
    pricingStatus.textContent = error.message || 'Could not load provider price estimates.';
    providerMessage.textContent = pricingStatus.textContent;
    return;
  }

  try {
    const response = await fetch(apiPricingUrl());
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.message || 'Live provider prices could not be loaded.');
    renderPrices(result.data.providers);
    const liveCount = result.data.providers.filter((item) => item.pricingType === 'live').length;
    pricingStatus.textContent = `${liveCount} provider prices refreshed from official catalogs. ${result.data.region}. Other rates are estimates.`;
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Unknown pricing service error.';
    pricingStatus.textContent = `Live prices are unavailable right now (${reason}). Supplied estimates remain shown for comparison.`;
  }
}

providerButtons.forEach((button) => button.addEventListener('click', () => {
  const provider = button.dataset.provider;
  const pricing = priceByProvider.get(provider);
  if (!pricing || !Number.isFinite(pricing.rate)) return;
  selectedProvider = provider;
  providerButtons.forEach((item) => item.classList.toggle('selected', item === button));
  updatePaymentSummary();
  providerMessage.textContent = '';
}));

document.getElementById('providerForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const pricing = priceByProvider.get(selectedProvider);
  if (!pricing || !Number.isFinite(pricing.rate)) {
    providerMessage.textContent = 'Select a provider with an available price to continue.';
    return;
  }

  params.set('cloudProvider', selectedProvider);
  params.set('providerRate', String(pricing.rate));
  params.set('providerPricingType', pricing.pricingType);
  if (pricing.effectiveDate) params.set('providerPriceEffectiveDate', pricing.effectiveDate);
  else params.delete('providerPriceEffectiveDate');
  params.set('providerPricingRegion', 'India');
  const profile = JSON.parse(localStorage.getItem('cloudwiseUserProfile') || '{}');
  profile.cloudProvider = selectedProvider;
  profile.providerRate = pricing.rate;
  profile.providerPricingType = pricing.pricingType;
  profile.providerPriceEffectiveDate = pricing.effectiveDate || null;
  profile.providerPricingRegion = 'India';
  profile.storage = `${storage} GB`;
  profile.storageTier = tier;
  localStorage.setItem('cloudwiseUserProfile', JSON.stringify(profile));
  const button=document.querySelector('#providerForm [type=submit]');if(button)button.disabled=true;
  try{const r=await fetch('/api/service-requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({track:'storage',fullName:profile.name||params.get('name')||'',email:profile.email||params.get('email')||'',provider:selectedProvider,storageGb:storage,durationMonths:months,tier,estimatedRate:pricing.rate})});const j=await r.json();if(!r.ok||!j.ok)throw Error(j.message);sessionStorage.setItem('cloudwiseStorageRequest', JSON.stringify({
      requestId: j.requestId,
      token: j.token
    }));
    alert('Storage request submitted. Save your tracking token: '+j.token+'\n'+(j.delivery?.message||''));window.location.href = `dashboard.html?${params.toString()}`;}catch(e){providerMessage.textContent=e.message;if(button)button.disabled=false;}
});

loadProviderPrices();