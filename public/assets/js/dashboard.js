(async () => {
  const $ = (s) => document.querySelector(s);
  const toastEl = $('#toast');
  function toast(msg, type = 'ok') {
    toastEl.textContent = msg;
    toastEl.className = 'toast show ' + type;
    setTimeout(() => (toastEl.className = 'toast'), 3000);
  }

  try {
    const res = await fetch('/api/me', { credentials: 'same-origin' });
    if (!res.ok) throw new Error();
    const { user } = await res.json();
    const first = user.name.split(' ')[0];
    $('#uname').textContent = first;
    $('#hello').textContent = user.email;
    $('#avatar').textContent = first.charAt(0).toUpperCase();
    $('#pEmail').textContent = user.email;
    $('#pSince').textContent = new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    $('#now').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    location.href = '/';
    return;
  }

  $('#logout').addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    toast('Logout ho gaye. Bye! 👋');
    setTimeout(() => (location.href = '/'), 700);
  });
})();
