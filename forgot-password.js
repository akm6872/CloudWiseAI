const recoveryParams = new URLSearchParams(window.location.search);
const recoveryRole = recoveryParams.get('role') === 'admin' ? 'admin' : 'user';
const recoveryForm = document.getElementById('recoveryForm');
const recoveryTitle = document.getElementById('recoveryTitle');
const recoveryEmail = document.getElementById('recoveryEmail');
const recoveryMessage = document.getElementById('recoveryMessage');
const backToLogin = document.getElementById('backToLogin');

if (recoveryRole === 'admin') {
  recoveryTitle.textContent = 'Forgot access key?';
  backToLogin.href = 'admin-login.html';
  const email = recoveryParams.get('email');
  if (email) recoveryEmail.value = email;
}

recoveryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  recoveryMessage.textContent = recoveryRole === 'admin'
    ? 'Access-key reset is not enabled in this demo. Contact the system owner to regain access.'
    : 'Password reset is not enabled in this demo. Contact your workspace administrator to regain access.';
});