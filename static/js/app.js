
/* ============================
   DATA STORE
============================= */
let products = [];
let billHistory = [];
let editingId = null;
let billQtys = {};


function productIcon(name) {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
}
const BG_COLORS = ['#FFF3E0','#E8F5E9','#E3F2FD','#FCE4EC','#F3E5F5','#E0F7FA','#FFF8E1'];
function productBg(name) {
  return BG_COLORS[name.charCodeAt(0) % BG_COLORS.length];
}

async function loadProducts() {
  const res = await fetch('/api/products');
  const data = await res.json();

  products = data.map(p => ({
    id: p.id,
    name: p.name,
    price: p.price,
    qty: p.qty,
    reorder: p.reorder_level
  }));

  renderDashboard();
  renderProducts();
  setTimeout(() => {
  billQtys = {};
  renderBilling();
}, 300);
}
async function saveProduct() {
  const name = document.getElementById('f-name').value.trim();
  const price = parseFloat(document.getElementById('f-price').value) || 0;
  const qty = parseInt(document.getElementById('f-qty').value) || 0;
  const reorder = parseInt(document.getElementById('f-reorder').value) || 10;

  if (!name) {
    showToast('⚠️ Product name required');
    return;
  }

  if (editingId) {
    await fetch(`/api/products/${editingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, price, qty, reorder })
    });
    showToast('✅ Updated');
  } else {
    await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, price, qty, reorder })
    });
    showToast('✅ Added');
  }

  editingId = null;
  await loadProducts();
  navTo('page-products');
}
function startApp() {
  const intro = document.getElementById('intro-screen');

  // Start animation
  intro.classList.add('intro-hide');

  setTimeout(() => {
    intro.style.display = 'none';

    // ✅ SHOW LOCK SCREEN (NOT app directly)
    const lock = document.getElementById('lock-screen');
    lock.classList.remove('hidden');

  }, 600);
}
function genId() { return Date.now() + Math.floor(Math.random()*1000); }

/* ============================
   CLOCK
============================= */
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2,'0');
  const mm = String(now.getMinutes()).padStart(2,'0');
  const t = `${hh}:${mm}`;
  document.getElementById('lock-time').textContent = t;
  document.getElementById('app-time').textContent = t;

  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const d = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
  document.getElementById('lock-date').textContent = d;
}
updateClock();
setInterval(updateClock, 10000);

/* ============================
   LOCK / UNLOCK
============================= */
function unlockPhone() {
  document.getElementById('lock-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.add('visible');

  loadProducts();
  loadHistory();
}

/* ============================
   THEME
============================= */
function setTheme(hue, color) {
  document.documentElement.style.setProperty('--c-h', hue);
  document.querySelectorAll('.swatch').forEach(s => {
    s.style.outline = s.dataset.color === color ? '3px solid rgba(255,255,255,0.8)' : '';
    s.style.outlineOffset = '3px';
  });
}

/* ============================
   NAVIGATION
============================= */
function navTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
  document.getElementById('content-wrapper').scrollTop = 0;
}

function switchTab(tab) {
  document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  navTo('page-' + tab);
}

/* ============================
   TOAST
============================= */
let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

/* ============================
   DASHBOARD
============================= */
function renderDashboard() {
  const lowStock = products.filter(p => p.qty <= p.reorder);
  document.getElementById('stat-total').textContent = products.length;
  document.getElementById('stat-low').textContent = lowStock.length;

  const dash = document.getElementById('dash-products');
  if (!products.length) {
    dash.innerHTML = `<div class="empty-state"><div class="empty-icon">📦</div><div class="empty-text">No products yet. Add some!</div></div>`;
    return;
  }

  dash.innerHTML = products.map(p => `
    <div class="product-row" onclick="editProduct(${p.id})">
      <div class="product-icon" style="background:${productBg(p.name)}">${productIcon(p.name)}</div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-price">₹${Number(p.price).toFixed(2)}</div>
      </div>
      <div class="product-qty">
        <div class="qty-num" style="color:${p.qty <= p.reorder ? '#ff3b30':'#111'}">${p.qty}</div>
        <div class="qty-label">units</div>
      </div>
    </div>
  `).join('');
}

/* ============================
   PRODUCTS PAGE
============================= */
function renderProducts() {
  const list = document.getElementById('products-list');
  if (!products.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">📦</div><div class="empty-text">No products yet.<br>Tap + to add one.</div></div>`;
    return;
  }
  list.innerHTML = products.map(p => `
    <div class="product-row" onclick="editProduct(${p.id})">
      <div class="product-icon" style="background:${productBg(p.name)}">${productIcon(p.name)}</div>
      <div class="product-info">
        <div class="product-name">${p.qty <= p.reorder ? '<span class="low-stock-dot"></span>':''}${p.name}</div>
        <div class="product-price">₹${Number(p.price).toFixed(2)} · Stock: ${p.qty} · Reorder: ${p.reorder}</div>
      </div>
      <div style="color:#c7c7cc; font-size:1.2em;">›</div>
    </div>
  `).join('');
}

/* ============================
   ADD / EDIT FORM
============================= */
function showAddForm() {
  editingId = null;
  document.getElementById('add-form-title').textContent = 'Add Product';
  document.getElementById('f-name').value = '';
  document.getElementById('f-price').value = '';
  document.getElementById('f-qty').value = '';
  document.getElementById('f-reorder').value = '10';
  document.getElementById('delete-product-btn').style.display = 'none';
  navTo('page-add');
}

function editProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  document.getElementById('add-form-title').textContent = 'Edit Product';
  document.getElementById('f-name').value = p.name;
  document.getElementById('f-price').value = p.price;
  document.getElementById('f-qty').value = p.qty;
  document.getElementById('f-reorder').value = p.reorder;
  document.getElementById('delete-product-btn').style.display = 'block';
  navTo('page-add');
}

async function deleteProduct() {
  if (!editingId) return;

  await fetch(`/api/products/${editingId}`, {
    method: 'DELETE'
  });

  showToast('🗑 Deleted');
  editingId = null;

  await loadProducts();

// 🔥 SHOW RECEIPT AGAIN AFTER REFRESH

  navTo('page-products');
}

/* ============================
   BILLING
============================= */
function renderBilling() {
  const list = document.getElementById('billing-list');

  if (!products.length) {
    list.innerHTML = `<div class="empty-state">
      <div class="empty-icon">🛒</div>
      <div class="empty-text">Add products first</div>
    </div>`;
    return;
  }

  list.innerHTML = products.map(p => `
    <div class="billing-product-item">
      <div class="product-icon" style="background:${productBg(p.name)}">${productIcon(p.name)}</div>
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-price">₹${Number(p.price).toFixed(2)} · Stock: ${p.qty}</div>
      </div>
      <div class="qty-control">
        <button class="qty-btn" onclick="changeBillQty(${p.id}, -1)">−</button>
        <div class="qty-display" id="bq-${p.id}">${billQtys[p.id] || 0}</div>
        <button class="qty-btn" onclick="changeBillQty(${p.id}, 1)">+</button>
      </div>
    </div>
  `).join('');

  if (!Object.values(billQtys).some(q => q > 0)) {
    document.getElementById('bill-summary').style.display = 'none';
    document.getElementById('generate-bill-area').style.display = 'none';
  }

  // ✅ DO NOT TOUCH RECEIPT HERE
}
function resetBill() {
  billQtys = {};

  document.getElementById('bill-receipt').classList.remove('visible');

  setTimeout(() => {
    billQtys = {};
    renderBilling();
  }, 300);
}

function changeBillQty(id, delta) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  const cur = billQtys[id] || 0;
  const next = Math.max(0, Math.min(p.qty, cur + delta));
  billQtys[id] = next;
  document.getElementById('bq-'+id).textContent = next;
  updateBillSummary();
}

function updateBillSummary() {
  const items = [];
  let total = 0;
  for (const id in billQtys) {
    if (billQtys[id] > 0) {
      const p = products.find(x => x.id == id);
      if (p) {
        items.push({ name: p.name, qty: billQtys[id], price: p.price, sub: p.price * billQtys[id] });
        total += p.price * billQtys[id];
      }
    }
  }

  const summary = document.getElementById('bill-summary');
  const genArea = document.getElementById('generate-bill-area');

  if (items.length > 0) {
    summary.style.display = 'block';
    genArea.style.display = 'block';
    document.getElementById('bill-items-summary').innerHTML = items.map(i =>
      `<div class="bill-row"><span>${i.name} ×${i.qty}</span><span>₹${i.sub.toFixed(2)}</span></div>`
    ).join('');
    document.getElementById('bill-grand-total').textContent = '₹' + total.toFixed(2);
  } else {
    summary.style.display = 'none';
    genArea.style.display = 'none';
  }
}

async function generateBill() {
  const items = [];
  let total = 0;

  for (const id in billQtys) {
    if (billQtys[id] > 0) {
      const p = products.find(x => x.id == id);
      if (p) {
        const qty = billQtys[id];
        const sub = p.price * qty;

        items.push({
          product_id: p.id,
          product_name: p.name,
          qty: qty,
          price: p.price
        });

        total += sub;
      }
    }
  }

  if (!items.length) {
    showToast('⚠️ No items selected');
    return;
  }

  const res = await fetch('/api/bills', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, total })
  });

  const data = await res.json();

  if (data.success) {
    showToast('✅ Bill saved!');

    const receipt = document.getElementById('bill-receipt');
    const receiptItems = document.getElementById('receipt-items');

    receipt.classList.add('visible');

    document.getElementById('receipt-time').textContent =
      new Date().toLocaleString('en-IN');

    receiptItems.innerHTML = items.map(i => `
      <div class="receipt-item">
        <span>${i.product_name} ×${i.qty}</span>
        <span>₹${(i.qty * i.price).toFixed(2)}</span>
      </div>
    `).join('');

    document.getElementById('receipt-total').textContent =
      '₹' + total.toFixed(2);

    // ✅ RESET + REFRESH
// ❌ REMOVE AUTO RESET COMPLETELY

    // ✅ SCROLL ONLY AFTER SUCCESS
    receipt.scrollIntoView({ behavior: 'smooth' });
  }
}
/* ============================
   HISTORY
============================= */
function renderHistory() {
  const list = document.getElementById('bill-history-list');

  if (!billHistory.length) {
    list.innerHTML = `<div class="empty-state">
      <div class="empty-icon">📋</div>
      <div class="empty-text">No bills yet</div>
    </div>`;
    return;
  }

  list.innerHTML = billHistory.slice(0,20).map(b => `
    <div class="ios-field" style="flex-direction:column; align-items:flex-start; gap:0.2em;">
      <div style="display:flex; justify-content:space-between; width:100%;">
        <span style="font-weight:600; color:#111; font-family: var(--font-display);">₹${Number(b.total).toFixed(2)}</span>
        <span style="color:#007AFF; font-weight:600; font-family: var(--font-text);">
          ${(b.items || []).length} item${(b.items || []).length !== 1 ? 's' : ''}
        </span>
      </div>
      <div style="font-size:0.85em; color:#8e8e93; font-family: var(--font-text);">${b.date || 'No Date'}</div>
      <div style="font-size:0.85em; color:#aaa; font-family: var(--font-text);">
        ${(b.items || []).map(i => i.name + '×' + i.qty).join(', ')}
      </div>
    </div>
  `).join('');
}
async function loadHistory() {
  const res = await fetch('/api/bills');
  const data = await res.json();

  billHistory = data.map(b => ({
    id: b.id,

    // ✅ FIX
    total: Number(b.total) || 0,

    // ✅ FIX
    date: b.date,

    // ✅ FIX
    items: (b.items || []).map(i => ({
      name: i.product_name || 'Item',
      qty: i.qty || 0
    }))
  }));

  renderHistory();
}
function exportCSV() {
  const rows = [['Product','Price','Quantity','Reorder Level']];
  products.forEach(p => rows.push([p.name, p.price, p.qty, p.reorder]));
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'stock7flow_export.csv'; a.click();
  showToast('📥 CSV exported!');
}

/* ============================
   SEED DATA (if empty)
============================= */


