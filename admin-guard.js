document.documentElement.style.visibility = 'hidden';

function allowAdminPage() {
  document.documentElement.style.visibility = 'visible';
}

fetch('/api/admin/session', { credentials: 'same-origin' })
  .then(async (response) => {
    const result = await response.json();
    if (response.ok && result.adminId) {
      allowAdminPage();
      return;
    }
    const localAdminId = sessionStorage.getItem('cloudwiseLocalAdminSession');
    if (response.status === 404 && localAdminId && sessionStorage.getItem('cloudwiseAdminLocalMode') === 'true') {
      allowAdminPage();
      return;
    }
    window.location.replace(response.ok ? 'admin-login.html' : 'admin-gate.html');
  })
  .catch(() => {
    if (sessionStorage.getItem('cloudwiseAdminLocalMode') === 'true'
      && sessionStorage.getItem('cloudwiseLocalAdminSession')) {
      allowAdminPage();
      return;
    }
    window.location.replace('admin-gate.html');
  });
