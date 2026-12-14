(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  $('#year').textContent = new Date().getFullYear();

  // ---------- toast ----------
  const toastEl = $('#toast');
  let tt;
  function toast(msg, type = 'ok') {
    toastEl.textContent = msg;
    toastEl.className = 'toast show ' + type;
    clearTimeout(tt);
    tt = setTimeout(() => (toastEl.className = 'toast'), 3200);
  }

  // ---------- Rive bear ----------
  const inputs = {};
  const SM = 'Login Machine';
  const setBool = (n, v) => { if (inputs[n]) inputs[n].value = v; };
  const setNum = (n, v) => { if (inputs[n]) inputs[n].value = v; };
  const fire = (n) => { if (inputs[n]) inputs[n].fire(); };

  try {
    if (!window.rive) throw new Error('rive runtime missing');
    window.rive.RuntimeLoader.setWasmUrl('/vendor/rive.wasm');
    const r = new window.rive.Rive({
      src: '/assets/bear.riv',
      canvas: $('#bear'),
      autoplay: true,
      stateMachines: SM,
      onLoad: () => {
        r.resizeDrawingSurfaceToCanvas();
        (r.stateMachineInputs(SM) || []).forEach((i) => (inputs[i.name] = i));
        $('#bearFallback').classList.add('hide');
      },
    });
    window.addEventListener('resize', () => r.resizeDrawingSurfaceToCanvas());
  } catch (e) {
    console.warn('Bear animation load nahi hua:', e);
  }

  // bear reacts to fields: data-role="email" => follows text, data-role="password" => covers eyes
  $$('input[data-role]').forEach((inp) => {
    const role = inp.dataset.role;
    inp.addEventListener('focus', () => {
      if (role === 'password') {
        setBool('isChecking', false);
        setBool('isHandsUp', inp.type === 'password');
      } else {
        setBool('isHandsUp', false);
        setBool('isChecking', true);
        setNum('numLook', Math.min(100, inp.value.length * 3.5));
      }
    });
    inp.addEventListener('input', () => {
      if (role !== 'password') {
        setBool('isHandsUp', false);
        setBool('isChecking', true);
        setNum('numLook', Math.min(100, inp.value.length * 3.5));
      }
      inp.closest('.field').classList.remove('invalid');
    });
    inp.addEventListener('blur', () => {
      setBool('isChecking', false);
      setBool('isHandsUp', false);
    });
  });

  // show / hide password (hands go down when visible)
  $$('.eye').forEach((b) => {
    b.addEventListener('mousedown', (e) => e.preventDefault()); // focus na jaye
    b.addEventListener('click', () => {
      const inp = $('input', b.parentElement);
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.textContent = show ? '🙈' : '👁️';
      setBool('isHandsUp', !show && document.activeElement === inp);
      inp.focus();
      if (show) { setBool('isHandsUp', false); setBool('isChecking', true); setNum('numLook', 30); }
    });
  });

  // ---------- tabs ----------
  const tabs = $('.tabs');
  const forms = { login: $('#loginForm'), register: $('#registerForm') };
  function go(which) {
    tabs.classList.toggle('reg', which === 'register');
    $('#tabLogin').classList.toggle('active', which === 'login');
    $('#tabRegister').classList.toggle('active', which === 'register');
    forms.login.classList.toggle('show', which === 'login');
    forms.register.classList.toggle('show', which === 'register');
    $$('.msg').forEach((m) => (m.textContent = ''));
    $$('.field.invalid').forEach((f) => f.classList.remove('invalid'));
  }
  $('#tabLogin').addEventListener('click', () => go('login'));
  $('#tabRegister').addEventListener('click', () => go('register'));
  $$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go); }));
  $('#forgot').addEventListener('click', (e) => { e.preventDefault(); toast('Forgot password feature jaldi aa raha hai 🙂'); });
  $('#topLink').addEventListener('click', (e) => { e.preventDefault(); toast('Help: hello@example.com par mail karo 📧'); });

  // ---------- submit ----------
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const card = $('#card');

  function fail(form, msgEl, text, field) {
    msgEl.className = 'msg';
    msgEl.textContent = text;
    if (field) form.elements[field].closest('.field').classList.add('invalid');
    fire('trigFail');
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  }

  async function post(url, body) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Kuch galat ho gaya. Dobara try karo.');
    return data;
  }

  function wire(form, msgEl, validate, send, okText) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msgEl.textContent = '';
      $$('.field', form).forEach((f) => f.classList.remove('invalid'));
      document.activeElement && document.activeElement.blur();
      const v = validate(form.elements);
      if (v) return fail(form, msgEl, v.text, v.field);
      const btn = $('.btn', form);
      btn.classList.add('loading');
      try {
        await send(form.elements);
        msgEl.className = 'msg ok';
        msgEl.textContent = okText;
        fire('trigSuccess');
        setTimeout(() => (location.href = '/dashboard'), 1700);
      } catch (err) {
        btn.classList.remove('loading');
        fail(form, msgEl, err.message);
      }
    });
  }

  wire(forms.login, $('#loginMsg'),
    (f) => {
      if (!emailRe.test(f.email.value.trim())) return { text: 'Valid email daalo.', field: 'email' };
      if (!f.password.value) return { text: 'Password daalo.', field: 'password' };
    },
    (f) => post('/api/login', { email: f.email.value, password: f.password.value, remember: f.remember.checked }),
    'Login successful! 🎉');

  wire(forms.register, $('#registerMsg'),
    (f) => {
      if (f.name.value.trim().length < 2) return { text: 'Apna naam daalo.', field: 'name' };
      if (!emailRe.test(f.email.value.trim())) return { text: 'Valid email daalo.', field: 'email' };
      if (f.password.value.length < 8) return { text: 'Password kam se kam 8 characters ka ho.', field: 'password' };
      if (!f.terms.checked) return { text: 'Terms & conditions accept karo.' };
    },
    (f) => post('/api/register', { name: f.name.value, email: f.email.value, password: f.password.value }),
    'Account ban gaya! Welcome 🎉');

  // pehle se login hai to seedha dashboard
  fetch('/api/me', { credentials: 'same-origin' }).then((r) => { if (r.ok) location.replace('/dashboard'); }).catch(() => {});
})();
