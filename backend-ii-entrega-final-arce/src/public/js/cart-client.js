/* Carrito del navegador. El carrito ya no se guarda en localStorage:
   cada usuario tiene su propio carrito (asignado al registrarse) y el
   servidor lo identifica por la cookie con el JWT. */

const showToast = (message, isError = false) => {
  const toast = document.getElementById('toast');
  if (!toast) return alert(message);
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
};

const session = {
  role: document.body.dataset.role || '',
  cart: document.body.dataset.cart || '',
};

const addToCart = async (productId, quantity = 1) => {
  const response = await fetch(`/api/carts/${session.cart}/product/${productId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity: Number(quantity) || 1 }),
  });
  const data = await response.json();
  if (data.status !== 'success') throw new Error(data.error || 'No se pudo agregar el producto');
  return data.payload;
};

document.addEventListener('click', async (event) => {
  const button = event.target.closest('.add-to-cart');
  if (button) {
    event.preventDefault();

    if (!session.role) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
      return;
    }
    if (session.role !== 'user') {
      showToast('Solo los usuarios pueden agregar productos al carrito', true);
      return;
    }

    const qtyInput = button.dataset.qtyInput ? document.getElementById(button.dataset.qtyInput) : null;
    button.disabled = true;
    try {
      await addToCart(button.dataset.id, qtyInput ? qtyInput.value : 1);
      showToast('Producto agregado al carrito');
    } catch (error) {
      showToast(error.message, true);
    } finally {
      button.disabled = false;
    }
    return;
  }

  const logout = event.target.closest('#logoutLink');
  if (logout) {
    event.preventDefault();
    await fetch('/api/sessions/logout', { method: 'POST' });
    window.location.href = '/login';
  }
});
