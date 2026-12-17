/* Vista de productos en tiempo real con websockets */
const socket = io();

const list = document.getElementById('rtList');
const count = document.getElementById('rtCount');
const form = document.getElementById('rtForm');

socket.on('products', (products) => {
  count.textContent = `${products.length} productos`;
  list.innerHTML = products
    .map(
      (product) => `
      <article class="card">
        <div><span class="chip">${product.category}</span></div>
        <h3>${product.title}</h3>
        <p>${product.description}</p>
        <p class="price">$ ${Number(product.price).toFixed(2)}</p>
        <p class="meta"><span>cod ${product.code}</span><span>stock ${product.stock}</span></p>
        <div class="card-actions">
          <button class="btn btn-danger" data-delete="${product._id}">Eliminar</button>
        </div>
      </article>`
    )
    .join('');
});

socket.on('error', (message) => showToast(message, true));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const product = Object.fromEntries(formData.entries());
  product.price = Number(product.price);
  product.stock = Number(product.stock);
  socket.emit('addProduct', product);
  form.reset();
});

list.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  socket.emit('deleteProduct', button.dataset.delete);
});
