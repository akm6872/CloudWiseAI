(function () {
  const currentPage = window.location.pathname.split('/').pop().toLowerCase();
  const fallbackPages = {
    'admin-gate.html': 'login.html',
    'admin-info.html': 'admin-login.html',
    'admin-login.html': 'login.html',
    'business-details.html': 'hosted-platform.html',
    'cloud-provider.html': 'setup.html',
    'cloud-migration.html': 'storage-choice.html',
    'forgot-password.html': new URLSearchParams(window.location.search).get('role') === 'admin' ? 'admin-login.html' : 'user-login.html',
    'hosted-platform.html': 'storage-choice.html',
    'index.html': 'login.html',
    'login.html': 'index.html',
    'setup.html': 'storage-choice.html',
    'storage-choice.html': 'user-login.html'
  };
  const fallbackPage = fallbackPages[currentPage] || 'dashboard.html';
  const contextKeys = ['name', 'email', 'role', 'countryCode', 'country', 'phone'];
  const fallbackContext = new URLSearchParams();
  const currentParams = new URLSearchParams(window.location.search);
  contextKeys.forEach((key) => {
    const value = currentParams.get(key);
    if (value) fallbackContext.set(key, value);
  });
  const fallbackQuery = fallbackContext.toString();
  const fallbackUrl = fallbackQuery ? `${fallbackPage}?${fallbackQuery}` : fallbackPage;
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'back-navigation';
  backButton.textContent = '< Back';
  backButton.setAttribute('aria-label', 'Go back to the previous page');

  backButton.addEventListener('click', function () {
    const referrerIsSameOrigin = document.referrer && new URL(document.referrer).origin === window.location.origin;
    if (referrerIsSameOrigin) {
      window.history.back();
      return;
    }
    window.location.href = fallbackUrl;
  });

  document.body.appendChild(backButton);
})();
