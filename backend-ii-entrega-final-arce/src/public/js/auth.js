/* Formularios de login, registro y recuperacion de contrasena */

const postJSON = async (url, body) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return await response.json();
};

const formToObject = (form) => Object.fromEntries(new FormData(form).entries());

const handle = (formId, onSubmit) => {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      await onSubmit(form);
    } catch (error) {
      showToast(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
};

handle('loginForm', async (form) => {
  const data = await postJSON('/api/sessions/login', formToObject(form));
  if (data.status !== 'success') throw new Error(data.error);
  const next = form.dataset.next;
  window.location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/products';
});

handle('registerForm', async (form) => {
  const body = formToObject(form);
  if (!body.age) delete body.age;
  const data = await postJSON('/api/sessions/register', body);
  if (data.status !== 'success') throw new Error(data.error);
  showToast('Cuenta creada. Ya podes iniciar sesion');
  setTimeout(() => (window.location.href = '/login'), 1200);
});

handle('forgotForm', async (form) => {
  const data = await postJSON('/api/sessions/forgot-password', formToObject(form));
  if (data.status !== 'success') throw new Error(data.error);
  form.reset();
  showToast('Si el email esta registrado, te llegara un correo en unos minutos');
});

handle('resetForm', async (form) => {
  const { password, confirm } = formToObject(form);
  if (password !== confirm) throw new Error('Las contrasenas no coinciden');
  const data = await postJSON('/api/sessions/reset-password', { token: form.dataset.token, password });
  if (data.status !== 'success') throw new Error(data.error);
  showToast('Contrasena actualizada');
  setTimeout(() => (window.location.href = '/login'), 1200);
});
