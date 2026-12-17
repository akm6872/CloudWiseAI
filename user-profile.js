(function () {
  let profile = {}; try { profile = JSON.parse(localStorage.getItem('cloudwiseUserProfile') || '{}'); if ('password' in profile) { delete profile.password; localStorage.setItem('cloudwiseUserProfile', JSON.stringify(profile)); } } catch (_) {}
  const params = new URLSearchParams(window.location.search);
  const countryCode = params.get('countryCode') || profile.countryCode || '';
  const country = params.get('country') || profile.country || 'Not provided';
  const phone = params.get('phone') || profile.phone || '';
  const name = params.get('name') || profile.name || 'CloudWise user';
  const email = params.get('email') || profile.email || 'Not provided';
  const phoneText = phone ? `${countryCode} ${phone}`.trim() : 'Not provided';

  // Update profile menu display elements if they exist
  document.querySelectorAll('[data-user-profile]').forEach((profileMenu) => {
    const nameEl = profileMenu.querySelector('[data-profile-name]');
    const emailEl = profileMenu.querySelector('[data-profile-email]');
    const phoneEl = profileMenu.querySelector('[data-profile-phone]');
    const countryEl = profileMenu.querySelector('[data-profile-country]');

    if (nameEl) nameEl.textContent = name;
    if (emailEl) emailEl.textContent = email;
    if (phoneEl) phoneEl.textContent = phoneText;
    if (countryEl) countryEl.textContent = country;
  });

  // Country select flag switcher & sync logic
  const countrySelect = document.getElementById('countryCode');
  const countryFlag = document.getElementById('countryFlag');

  function updateFlag() {
    if (!countrySelect || !countryFlag) return;
    const selectedOption = countrySelect.options[countrySelect.selectedIndex];
    if (selectedOption) {
      const flag = selectedOption.getAttribute('data-flag');
      if (flag) countryFlag.textContent = flag;
    }
  }

  if (countrySelect) {
    countrySelect.addEventListener('change', updateFlag);
    updateFlag();
  }

  // Auth mode & form elements from user-login.html
  const toggleAuthModeBtn = document.getElementById('toggleAuthMode');
  const formHeading = document.getElementById('formHeading');
  const formSubheading = document.getElementById('formSubheading');
  const roleLoginForm = document.getElementById('roleLoginForm');
  const roleNameInput = document.getElementById('roleName');
  const roleEmailInput = document.getElementById('roleEmail');
  const phoneNumberInput = document.getElementById('phoneNumber');
  const rolePasswordInput = document.getElementById('rolePassword');
  const confirmPasswordGroup = document.getElementById('confirmPasswordGroup');
  const confirmRolePasswordInput = document.getElementById('confirmRolePassword');
  const showPasswordCheckbox = document.getElementById('showPassword');
  const openForgotPasswordBtn = document.getElementById('openForgotPassword');
  const passwordStrengthEl = document.getElementById('passwordStrength');
  const rememberRow = document.getElementById('rememberRow');
  const rememberMeCheckbox = document.getElementById('rememberMe');
  const authSubmitBtn = document.getElementById('authSubmitBtn');

  const forgotPasswordForm = document.getElementById('forgotPasswordForm');
  const forgotEmailInput = document.getElementById('forgotEmail');
  const oldPasswordInput = document.getElementById('oldPassword');
  const newPasswordInput = document.getElementById('newPassword');
  const showForgotPasswordCheckbox = document.getElementById('showForgotPassword');
  const backToLoginBtn = document.getElementById('backToLoginBtn');
  const roleMessageEl = document.getElementById('roleMessage');

  let isRegisterMode = false;

  function setMessage(text, isSuccess) {
    if (!roleMessageEl) return;
    roleMessageEl.textContent = text || '';
    roleMessageEl.style.color = isSuccess ? '#087f5b' : '#c0392b';
  }

  function evaluateStrength(pwd) {
    if (!pwd) return { label: '', cls: '' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1 || pwd.length < 8) return { label: 'Weak password', cls: 'weak' };
    if (score <= 3) return { label: 'Medium password', cls: 'medium' };
    return { label: 'Strong password', cls: 'strong' };
  }

  function updatePasswordStrength() {
    if (!passwordStrengthEl || !rolePasswordInput) return;
    const { label, cls } = evaluateStrength(rolePasswordInput.value);
    passwordStrengthEl.textContent = label;
    passwordStrengthEl.className = cls ? `password-strength ${cls}` : 'password-strength';
  }

  function syncAuthModeUI() {
    if (!roleLoginForm || !forgotPasswordForm) return;
    forgotPasswordForm.hidden = true;
    roleLoginForm.hidden = false;

    if (isRegisterMode) {
      if (formHeading) formHeading.textContent = 'Create user account';
      if (formSubheading) formSubheading.textContent = 'Enter your details below to register your CloudWise AI workspace.';
      if (toggleAuthModeBtn) toggleAuthModeBtn.textContent = 'Already have an account? Sign in';
      if (confirmPasswordGroup) confirmPasswordGroup.hidden = false;
      if (confirmRolePasswordInput) confirmRolePasswordInput.required = true;
      if (rolePasswordInput) rolePasswordInput.setAttribute('autocomplete', 'new-password');
      if (rememberRow) rememberRow.hidden = true;
      if (openForgotPasswordBtn) openForgotPasswordBtn.hidden = true;
      if (authSubmitBtn) authSubmitBtn.textContent = 'Create Account';
    } else {
      if (formHeading) formHeading.textContent = 'User login';
      if (formSubheading) formSubheading.textContent = 'Sign in to view your cloud workspace and cost insights.';
      if (toggleAuthModeBtn) toggleAuthModeBtn.textContent = 'New to CloudWise? Create an account';
      if (confirmPasswordGroup) confirmPasswordGroup.hidden = true;
      if (confirmRolePasswordInput) {
        confirmRolePasswordInput.required = false;
        confirmRolePasswordInput.value = '';
      }
      if (rolePasswordInput) rolePasswordInput.setAttribute('autocomplete', 'current-password');
      if (rememberRow) rememberRow.hidden = false;
      if (openForgotPasswordBtn) openForgotPasswordBtn.hidden = false;
      if (authSubmitBtn) authSubmitBtn.textContent = 'Continue as User';
    }
    setMessage('');
  }

  if (toggleAuthModeBtn) {
    toggleAuthModeBtn.addEventListener('click', () => {
      isRegisterMode = !isRegisterMode;
      syncAuthModeUI();
    });
  }

  if (showPasswordCheckbox && rolePasswordInput) {
    showPasswordCheckbox.addEventListener('change', () => {
      const type = showPasswordCheckbox.checked ? 'text' : 'password';
      rolePasswordInput.type = type;
      if (confirmRolePasswordInput) confirmRolePasswordInput.type = type;
    });
  }

  if (rolePasswordInput) {
    rolePasswordInput.addEventListener('input', updatePasswordStrength);
  }

  if (openForgotPasswordBtn && forgotPasswordForm && roleLoginForm) {
    openForgotPasswordBtn.addEventListener('click', () => {
      roleLoginForm.hidden = true;
      forgotPasswordForm.hidden = false;
      if (formHeading) formHeading.textContent = 'Reset password';
      if (formSubheading) formSubheading.textContent = 'Enter your registered email, old password or emailed reset code, and a new password.';
      if (forgotEmailInput && roleEmailInput && roleEmailInput.value.trim()) {
        forgotEmailInput.value = roleEmailInput.value.trim();
      }
      if (oldPasswordInput) oldPasswordInput.value = '';
      if (newPasswordInput) newPasswordInput.value = '';
      setMessage('');
    });
  }

  if (backToLoginBtn) {
    backToLoginBtn.addEventListener('click', () => {
      syncAuthModeUI();
    });
  }

  if (showForgotPasswordCheckbox) {
    showForgotPasswordCheckbox.addEventListener('change', () => {
      const type = showForgotPasswordCheckbox.checked ? 'text' : 'password';
      if (oldPasswordInput) oldPasswordInput.type = type;
      if (newPasswordInput) newPasswordInput.type = type;
    });
  }

  async function auth(action, body) {
    const r = await fetch('/api/user-auth/'+action, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d = await r.json(); if (!r.ok) throw new Error(d.message); return d;
  }
  if (roleLoginForm && document.body.dataset.role === 'user') {
    roleLoginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const body = {name:roleNameInput.value.trim(),email:roleEmailInput.value.trim(),phone:phoneNumberInput.value.trim(),countryCode:countrySelect.value,country:countrySelect.selectedOptions[0].dataset.country,password:rolePasswordInput.value,confirmation:confirmRolePasswordInput.value,remember:rememberMeCheckbox.checked};
      try {
        const d = await auth(isRegisterMode?'register':'login',body);
        if(isRegisterMode){isRegisterMode=false;syncAuthModeUI();rolePasswordInput.value='';setMessage('Account created. Please sign in.',true);return;}
        localStorage.setItem('cloudwiseUserProfile',JSON.stringify(d.profile));
        localStorage.setItem('cloudwiseUsername',d.profile.name);
        location.href='storage-choice.html';
      } catch(err){setMessage(err.message,false);}
    });
  }
  if(forgotPasswordForm) forgotPasswordForm.addEventListener('submit',async e=>{
    e.preventDefault();try{await auth('reset',{email:forgotEmailInput.value,password:oldPasswordInput.value,newPassword:newPasswordInput.value});syncAuthModeUI();setMessage('Password updated. Please sign in.',true);}catch(err){setMessage(err.message,false);}
  });
})();
