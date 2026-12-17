async function sendRequestBill(button, status, track, requestId, token) {
  button.disabled = true;
  status.textContent = 'Sending email...';
  try {
    const response = await fetch('/api/customer/email-request-bill', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({track,requestId,token})});
    const data = await response.json();
    if (!response.ok || !data.ok) throw Error(data.message || 'Email could not be sent.');
    status.textContent = data.message;
  } catch (error) { status.textContent = error.message || 'Email failed. Please try again.'; }
  finally { button.disabled = false; }
}
