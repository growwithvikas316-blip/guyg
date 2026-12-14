(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const overlay = $('#overlay');
  const loginBox = $('#loginBox');
  const registerBox = $('#registerBox');
  const openBtn = $('#openAuth');
  let loggedIn = false;

  $('#year').textContent = new Date().getFullYear();

  // ---------- toast ----------
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg, type = 'ok') {
    toastEl.textContent = msg;
    toastEl.className = 'toast show ' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.className = 'toast'), 3200);
  }

  // ---------- modal ----------
  function showForm(which, fromLeft) {
    const target = which === 'register' ? registerBox : loginBox;
    const other = which === 'register' ? loginBox : registerBox;
    other.classList.remove('show', 'from-left');
    target.classList.toggle('from-left', !!fromLeft);
    target.classList.add('show');
    $$('.form-error').forEach((e) => (e.textContent = ''));
    $$('.input-box.invalid').forEach((e) => e.classList.remove('invalid'));
    setTimeout(() => $('input', target).focus(), 250);
  }
  function openAuth(which = 'login') {
    if (loggedIn) return (location.href = '/dashboard');
    showForm(which);
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeAuth() {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  openBtn.addEventListener('click', () => openAuth('login'));
  $('#heroRegister').addEventListener('click', () => openAuth('register'));
  $('#closeAuth').addEventListener('click', closeAuth);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeAuth(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAuth(); });
  $('#toRegister').addEventListener('click', (e) => { e.preventDefault(); showForm('register'); });
  $('#toLogin').addEventListener('click', (e) => { e.preventDefault(); showForm('login', true); });
  $('#forgot').addEventListener('click', (e) => { e.preventDefault(); toast('Forgot password feature jaldi aa raha hai 🙂', 'ok'); });

  // mobile nav
  const nav = $('#nav');
  $('#navToggle').addEventListener('click', () => nav.classList.toggle('open'));
  $$('#nav a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')));

  // show / hide password
  $$('.toggle-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = $('input', btn.parentElement);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      $('ion-icon', btn).setAttribute('name', show ? 'eye-off-outline' : 'eye-outline');
    });
  });

  // password strength
  const strength = $('#strength');
  $('#regPass').addEventListener('input', (e) => {
    const v = e.target.value;
    let s = 0;
    if (v.length >= 8) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) s++;
    if (!v) s = 0;
    strength.dataset.s = s;
    $('#strengthText').textContent = ['', 'Weak', 'Okay', 'Good', 'Strong'][s];
  });

  // ---------- API ----------
  async function api(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Kuch galat ho gaya. Dobara try karo.');
    return data;
  }

  function handleSubmit(form, errEl, validate, send, successMsg) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.textContent = '';
      $$('.input-box', form).forEach((b) => b.classList.remove('invalid'));
      const msg = validate(form);
      if (msg) {
        errEl.textContent = msg.text;
        if (msg.field) $(`[name="${msg.field}"]`, form).closest('.input-box')?.classList.add('invalid');
        return;
      }
      const btn = $('button[type="submit"]', form);
      btn.classList.add('loading');
      try {
        await send(new FormData(form));
        toast(successMsg, 'ok');
        setTimeout(() => (location.href = '/dashboard'), 600);
      } catch (err) {
        errEl.textContent = err.message;
        btn.classList.remove('loading');
      }
    });
  }

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  handleSubmit(
    $('#loginForm'), $('#loginError'),
    (f) => {
      if (!emailRe.test(f.email.value.trim())) return { text: 'Valid email daalo.', field: 'email' };
      if (!f.password.value) return { text: 'Password daalo.', field: 'password' };
    },
    (fd) => api('/api/login', { email: fd.get('email'), password: fd.get('password'), remember: fd.get('remember') === 'on' }),
    'Login successful! Redirecting…'
  );

  handleSubmit(
    $('#registerForm'), $('#registerError'),
    (f) => {
      if (f.name.value.trim().length < 2) return { text: 'Apna naam daalo.', field: 'name' };
      if (!emailRe.test(f.email.value.trim())) return { text: 'Valid email daalo.', field: 'email' };
      if (f.password.value.length < 8) return { text: 'Password kam se kam 8 characters ka ho.', field: 'password' };
      if (!f.terms.checked) return { text: 'Terms & conditions accept karo.' };
    },
    (fd) => api('/api/register', { name: fd.get('name'), email: fd.get('email'), password: fd.get('password') }),
    'Account ban gaya! Welcome 🎉'
  );

  // already logged in? nav button -> Dashboard
  fetch('/api/me', { credentials: 'same-origin' })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d && d.user) {
        loggedIn = true;
        openBtn.textContent = 'Dashboard';
        $('#heroRegister').textContent = 'Go to Dashboard';
      }
    })
    .catch(() => {});
})();
