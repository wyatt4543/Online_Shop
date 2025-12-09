// app.js - core interaction logic

// Sample product data (array of objects)
const products = [
  { id: 1, name: "Classic Notebook", price: 9.99, tags: ["stationery"] },
  { id: 2, name: "Mechanical Pencil", price: 2.5, tags: ["stationery","tools"] },
  { id: 3, name: "Water Bottle", price: 14.99, tags: ["home"] },
  { id: 4, name: "Wireless Mouse", price: 24.99, tags: ["electronics"] },
  { id: 5, name: "Desk Lamp", price: 19.99, tags: ["home","electronics"] }
];

let cart = [];

// ----- Utilities -----
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function formatMoney(n) { return n.toFixed(2); }

// ----- Nav & sections -----
$$('.navlink').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const target = link.dataset.target;
    // highlight
    $$('.navlink').forEach(l=>l.classList.remove('active'));
    link.classList.add('active');
    // toggle sections
    $$('.page').forEach(p => p.classList.remove('active'));
    $(`#${target}`).classList.add('active');
  });
});

// ----- Welcome name (storage) -----
const welcomeEl = $('#welcome');
const setNameBtn = $('#setNameBtn');

function loadName() {
  const name = localStorage.getItem('minishop_name');
  if (name) welcomeEl.textContent = `Welcome, ${name}!`;
  else welcomeEl.textContent = "Welcome!";
}
setNameBtn.addEventListener('click', () => {
  const name = prompt('What is your name?');
  if (name && name.trim()) {
    localStorage.setItem('minishop_name', name.trim());
    loadName();
  }
});
loadName();

// ----- About reveal -----
$$('.reveal-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const p = btn.parentElement.querySelector('p');
    p.classList.toggle('hidden');
  });
});

// ----- Products rendering & filtering -----
const productsGrid = $('#productsGrid');
const searchInput = $('#search');
const sortSelect = $('#sort');

function renderProducts(list) {
  productsGrid.innerHTML = '';
  if (!list.length) {
    productsGrid.innerHTML = '<p>No products found.</p>';
    return;
  }
  list.forEach(p => {
    const div = document.createElement('div');
    div.className = 'product';
    div.innerHTML = `
      <h4>${p.name}</h4>
      <div>$${formatMoney(p.price)}</div>
      <button data-id="${p.id}" class="addBtn">Add to cart</button>
    `;
    productsGrid.appendChild(div);
  });
  // attach add listeners
  $$('.addBtn', productsGrid).forEach(b => b.addEventListener('click', () => {
    addToCart(Number(b.dataset.id));
  }));
}

// initial render
renderProducts(products);

// filtering and sorting
function applyFilters() {
  const q = searchInput.value.trim().toLowerCase();
  let out = products.filter(p => p.name.toLowerCase().includes(q) || (p.tags && p.tags.join(' ').includes(q)));
  const sortVal = sortSelect.value;
  if (sortVal === 'price-asc') out = out.sort((a,b)=>a.price-b.price);
  if (sortVal === 'price-desc') out = out.sort((a,b)=>b.price-a.price);
  renderProducts(out);
}
searchInput.addEventListener('input', applyFilters);
sortSelect.addEventListener('change', applyFilters);

// ----- Cart functions -----
const cartItemsEl = $('#cartItems');
const subtotalEl = $('#subtotal');
const taxEl = $('#tax');
const totalEl = $('#total');
const clearCartBtn = $('#clearCart');

function saveCart() {
  localStorage.setItem('minishop_cart', JSON.stringify(cart));
}
function loadCart() {
  const data = localStorage.getItem('minishop_cart');
  cart = data ? JSON.parse(data) : [];
  renderCart();
}
function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const existing = cart.find(i => i.id === id);
  if (existing) existing.qty++;
  else cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  saveCart();
  renderCart();
}
function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}
function changeQty(id, qty) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.max(1, qty);
  saveCart();
  renderCart();
}
function renderCart() {
  cartItemsEl.innerHTML = '';
  if (!cart.length) {
    cartItemsEl.innerHTML = '<p>Your cart is empty.</p>';
  } else {
    cart.forEach(item => {
      const el = document.createElement('div');
      el.className = 'card';
      el.innerHTML = `
        <div><strong>${item.name}</strong></div>
        <div>$${formatMoney(item.price)} x <input type="number" min="1" value="${item.qty}" data-id="${item.id}" class="qtyinput" style="width:60px" /></div>
        <div>Line: $${formatMoney(item.price * item.qty)}</div>
        <button data-id="${item.id}" class="remove">Remove</button>
      `;
      cartItemsEl.appendChild(el);
    });
    // attach qty & remove handlers
    $$('.qtyinput', cartItemsEl).forEach(inp => {
      inp.addEventListener('change', () => changeQty(Number(inp.dataset.id), Number(inp.value)));
    });
    $$('.remove', cartItemsEl).forEach(b => b.addEventListener('click', () => removeFromCart(Number(b.dataset.id))));
  }
  updateTotals();
}
function updateTotals() {
  const subtotal = cart.reduce((s,i)=>s + i.price * i.qty, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;
  subtotalEl.textContent = formatMoney(subtotal);
  taxEl.textContent = formatMoney(tax);
  totalEl.textContent = formatMoney(total);
}
clearCartBtn.addEventListener('click', () => {
  cart = [];
  saveCart();
  renderCart();
});
loadCart();

// ----- Contact form validation -----
const contactForm = $('#contactForm');
const formResult = $('#formResult');

function showErrorFor(fieldId, msg) {
  const err = document.querySelector(`.error[data-for="${fieldId}"]`);
  if (err) err.textContent = msg || '';
}

['cname','cemail','cmsg'].forEach(id => {
  const el = document.getElementById(id);
  el.addEventListener('input', () => {
    validateField(el);
  });
});

function validateField(el) {
  let ok = true;
  if (el.required && !el.value.trim()) { showErrorFor(el.id, 'This field is required'); ok=false; }
  else if (el.minLength && el.value.length < el.minLength) { showErrorFor(el.id, `Minimum ${el.minLength} chars`); ok=false; }
  else if (el.type === 'email' && el.value) {
    // simple email test
    const re = /\S+@\S+\.\S+/;
    if (!re.test(el.value)) { showErrorFor(el.id, 'Invalid email'); ok=false; }
    else showErrorFor(el.id, '');
  } else showErrorFor(el.id, '');
  return ok;
}

contactForm.addEventListener('submit', e => {
  e.preventDefault();
  const fields = ['cname','cemail','cmsg'];
  const valid = fields.map(id => validateField(document.getElementById(id))).every(Boolean);
  if (!valid) {
    formResult.textContent = 'Please fix errors before submitting.';
    formResult.style.color = 'crimson';
    return;
  }
  // simulate successful submit
  formResult.textContent = 'Thanks — your message has been sent!';
  formResult.style.color = 'green';
  contactForm.reset();
});

// --- End of app.js ---
