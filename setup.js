const setupForm = document.getElementById('setupForm');
const params = new URLSearchParams(window.location.search);
const username = params.get('name') || localStorage.getItem('cloudwiseUsername') || 'CloudWise user';
const role = params.get('role') || 'user';
const email = params.get('email') || '';
const countryCode = params.get('countryCode') || '';
const country = params.get('country') || '';
const phone = params.get('phone') || '';
const companyName = document.getElementById('companyName');
if (params.get('action') !== 'upload') {
  const choiceQuery = new URLSearchParams({ name: username, role });
  if (email) choiceQuery.set('email', email);
  if (countryCode) choiceQuery.set('countryCode', countryCode);
  if (country) choiceQuery.set('country', country);
  if (phone) choiceQuery.set('phone', phone);
  window.location.replace(`storage-choice.html?${choiceQuery.toString()}`);
}
const storagePeriod = document.getElementById('storagePeriod');
const storagePeriodUnit = document.getElementById('storagePeriodUnit');
const durationEquivalent = document.getElementById('durationEquivalent');
let previousStorageUnit = storagePeriodUnit.value;
const storageTier = document.getElementById('storageTier');
const storageTierDescription = document.getElementById('storageTierDescription');
const tierRates = { premium: 0.15, standard: 0.1, infrequent: 0.06, archive: 0.02 };
const tierDescriptions = {
  premium: 'Choose this for files you use often. It gives you faster access.',
  standard: 'Choose this for everyday files. It balances speed and cost.',
  infrequent: 'Choose this for files you do not use often. It costs less, but may take longer to open.',
  archive: 'Choose this for files you rarely need. It costs the least, but may take longer to retrieve.'
};

if (role === 'admin') {
  window.location.replace(`admin-info.html${window.location.search}`);
}

const setupGreeting = document.querySelector('.card > p');
if (setupGreeting && username !== 'CloudWise user') {
  setupGreeting.textContent = `Welcome, ${username}. Choose your cloud and storage preferences.`;
}

function updateDurationEquivalent() {
  const totalMonths = storagePeriodUnit.value === 'years' ? Number(storagePeriod.value || 0) * 12 : Number(storagePeriod.value || 0);
  const equivalent = storagePeriodUnit.value === 'years'
    ? `${totalMonths.toFixed(0)} month${totalMonths === 1 ? '' : 's'}`
    : `${(totalMonths / 12).toFixed(2).replace(/\.00$/, '')} year${totalMonths === 12 ? '' : 's'}`;
  durationEquivalent.textContent = totalMonths > 0 ? `Equivalent duration: ${equivalent}` : '';
}

function updateStorageTierDescription() {
  storageTierDescription.textContent = tierDescriptions[storageTier.value] || '';
}

[storagePeriod, storagePeriodUnit].forEach((control) => {
  control.addEventListener('input', updateDurationEquivalent);
  control.addEventListener('change', updateDurationEquivalent);
});
storageTier.addEventListener('input', updateStorageTierDescription);
storageTier.addEventListener('change', updateStorageTierDescription);
storagePeriodUnit.addEventListener('change', () => {
  const enteredValue = Number(storagePeriod.value || 0);
  if (enteredValue <= 0) return;
  const totalMonths = previousStorageUnit === 'years' ? enteredValue * 12 : enteredValue;
  if (storagePeriodUnit.value === 'years') {
    storagePeriod.value = (totalMonths / 12).toFixed(2).replace(/\.00$/, '');
  } else {
    storagePeriod.value = String(Math.round(totalMonths));
  }
  previousStorageUnit = storagePeriodUnit.value;
  updateDurationEquivalent();
});
updateStorageTierDescription();
updateDurationEquivalent();

setupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = new URLSearchParams({
    name: username,
    role,
    email,
    companyName: companyName.value.trim(),
    countryCode,
    country,
    phone,
    storage: storageAmount.value,
    storagePeriod: storagePeriod.value,
    storagePeriodUnit: storagePeriodUnit.value,
    storageTier: storageTier.value,
    currency: 'USD'
  });
  localStorage.setItem('cloudwiseUserProfile', JSON.stringify({
    name: username,
    email,
    role,
    countryCode,
    country,
    phone,
    companyName: companyName.value.trim(),
    storage: `${storageAmount.value} GB`,
    storageTier: storageTier.value,
    storageRate: tierRates[storageTier.value]
  }));
  window.location.href = `cloud-provider.html?${query.toString()}`;
});
