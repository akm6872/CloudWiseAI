const roleLoginForm = document.getElementById('roleLoginForm');
const isAdminLogin = document.body.dataset.role === 'admin';
const roleNameInput = document.getElementById(isAdminLogin ? 'adminUsername' : 'roleName');
const roleEmailInput = document.getElementById('roleEmail');
const countryCode = document.getElementById('countryCode');
const phoneNumber = document.getElementById('phoneNumber');
const countryFlag = document.getElementById('countryFlag');
const rolePasswordInput = isAdminLogin ? null : document.getElementById('rolePassword');
const roleMessage = document.getElementById('roleMessage');
const passwordStrength = document.getElementById('passwordStrength');
const showPassword = document.getElementById('showPassword');
const selectedRole = document.body.dataset.role;
const rememberedLoginKey = `cloudwiseRememberedLogin-${selectedRole}`;

localStorage.removeItem(rememberedLoginKey);

if (countryCode && countryFlag) {
  const updateCountryFlag = () => {
    countryFlag.textContent = countryCode.selectedOptions[0].dataset.flag;
  };
  countryCode.addEventListener('change', updateCountryFlag);
  updateCountryFlag();
}

function updatePasswordStrength() {
  const password = rolePasswordInput.value;
  passwordStrength.className = 'password-strength';
  if (!password || isAdminLogin) {
    passwordStrength.textContent = '';
    return;
  }

  const hasMixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasNumberOrSymbol = /[0-9\W]/.test(password);
  if (password.length < 8) {
    passwordStrength.textContent = 'Weak password';
    passwordStrength.classList.add('weak');
  } else if (password.length >= 12 && hasMixedCase && hasNumberOrSymbol) {
    passwordStrength.textContent = 'Strong password';
    passwordStrength.classList.add('strong');
  } else {
    passwordStrength.textContent = 'Medium password';
    passwordStrength.classList.add('medium');
  }
}

if (rolePasswordInput) {
  rolePasswordInput.addEventListener('input', updatePasswordStrength);
  showPassword.addEventListener('change', () => {
    rolePasswordInput.type = showPassword.checked ? 'text' : 'password';
  });
}

roleLoginForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!isAdminLogin && rolePasswordInput.value.length < 8) {
    roleMessage.textContent = 'Your password must be at least 8 characters.';
    rolePasswordInput.focus();
    return;
  }

  const name = roleNameInput.value.trim();
  const email = roleEmailInput ? roleEmailInput.value.trim() : '';
  const selectedCountryCode = countryCode ? countryCode.value : '';
    const selectedCountry = countryCode ? countryCode.selectedOptions[0].dataset.country : '';
  const phone = phoneNumber ? phoneNumber.value.trim() : '';
  localStorage.setItem('cloudwiseUsername', name);
  localStorage.removeItem(rememberedLoginKey);
  const query = new URLSearchParams({ name, email, role: selectedRole, countryCode: selectedCountryCode, country: selectedCountry, phone });
  localStorage.setItem('cloudwiseUserProfile', JSON.stringify({
    name,
    email,
    role: selectedRole,
    countryCode: selectedCountryCode,
    country: selectedCountry,
    phone,
    storage: selectedRole === 'user' ? '100 GB' : 'Not available'
  }));
  if (selectedRole === 'admin') {
    window.location.href = `admin-info.html?${query.toString()}`;
    return;
  }

  window.location.href = `storage-choice.html?${query.toString()}`;
});
