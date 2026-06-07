document.addEventListener('DOMContentLoaded', () => {
  redirectIfAuthed();

  const form = document.getElementById('loginForm');
  const errorEl = document.getElementById('authError');
  const registerToggle = document.getElementById('registerToggle');
  let isRegister = false;

  registerToggle?.addEventListener('click', (e) => {
    e.preventDefault();
    isRegister = !isRegister;
    document.getElementById('nameField')?.classList.toggle('hidden', !isRegister);
    registerToggle.textContent = isRegister ? 'Sign in instead' : 'Request Access';
    form.querySelector('button[type="submit"]').textContent = isRegister
      ? 'Create Account'
      : 'Initiate Session';
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const name = document.getElementById('name')?.value.trim() || 'Architect User';

    try {
      if (isRegister) {
        await ArchitectAPI.register(name, email, password);
      } else {
        await ArchitectAPI.login(email, password);
      }
      window.location.href = '/dashboard.html';
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
});
