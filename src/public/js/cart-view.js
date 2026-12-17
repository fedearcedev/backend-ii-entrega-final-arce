/* Acciones de la vista /carts/:cid */

const reload = () => window.location.reload();

const send = async (url, method, body) => {
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return await response.json();
};

document.querySelectorAll('.cart-qty').forEach((input) => {
  input.addEventListener('change', async () => {
    const { cart, product } = input.dataset;
    const quantity = Number(input.value);

    if (!Number.isInteger(quantity) || quantity < 1) {
      showToast('La cantidad debe ser un entero mayor a 0', true);
      return;
    }

    const data = await send(`/api/carts/${cart}/products/${product}`, 'PUT', { quantity });
    if (data.status !== 'success') return showToast(data.error, true);
    reload();
  });
});

document.querySelectorAll('.remove-item').forEach((button) => {
  button.addEventListener('click', async () => {
    const { cart, product } = button.dataset;
    const data = await send(`/api/carts/${cart}/products/${product}`, 'DELETE');
    if (data.status !== 'success') return showToast(data.error, true);
    reload();
  });
});

const clearButton = document.getElementById('clearCart');
if (clearButton) {
  clearButton.addEventListener('click', async () => {
    if (!confirm('Se van a quitar todos los productos del carrito. Continuar?')) return;
    const data = await send(`/api/carts/${clearButton.dataset.cart}`, 'DELETE');
    if (data.status !== 'success') return showToast(data.error, true);
    reload();
  });
}

const purchaseButton = document.getElementById('purchaseCart');
if (purchaseButton) {
  purchaseButton.addEventListener('click', async () => {
    purchaseButton.disabled = true;
    try {
      const data = await send(`/api/carts/${purchaseButton.dataset.cart}/purchase`, 'POST');
      if (data.status !== 'success') {
        showToast(data.error, true);
        purchaseButton.disabled = false;
        return;
      }
      if (data.notProcessed?.length) {
        alert(`${data.message}\n\nProductos que quedaron en el carrito: ${data.notProcessed.length}`);
      }
      window.location.href = `/tickets/${data.payload.id}`;
    } catch (error) {
      showToast(error.message, true);
      purchaseButton.disabled = false;
    }
  });
}
