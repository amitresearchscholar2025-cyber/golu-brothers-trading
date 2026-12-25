/* Golu Brothers Trading Company — Application Logic */
(function () {
  'use strict';

  const STORAGE_KEYS = {
    lang: 'gb_lang_v1',
    settings: 'gb_settings_v1',
    products: 'gb_products_v1',
    orders: 'gb_orders_v1',
    cart: 'gb_cart_v1'
  };

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return clone(fallback);
      return JSON.parse(raw);
    } catch (e) {
      return clone(fallback);
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      // Ignore storage quota errors in private previews
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtINR(n) {
    const num = Math.round(Number(n) || 0);
    return '₹' + num.toLocaleString('en-IN');
  }

  function imgSrc(keyOrPath) {
    if (window.GB_EMBED_IMAGES && window.GB_EMBED_IMAGES[keyOrPath]) {
      return window.GB_EMBED_IMAGES[keyOrPath];
    }
    return keyOrPath;
  }

  // Deterministic visual QR-like SVG matrix representing the UPI URI string
  function renderUpiQrSvg(dataStr) {
    const size = 21;
    let hash = 2166136261;
    for (let i = 0; i < dataStr.length; i++) {
      hash ^= dataStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    function finder(ox, oy, x, y) {
      const lx = x - ox, ly = y - oy;
      if (lx < 0 || ly < 0 || lx > 6 || ly > 6) return null;
      if (lx === 0 || lx === 6 || ly === 0 || ly === 6) return true;
      if (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4) return true;
      return false;
    }
    let rects = '';
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let on = finder(0, 0, x, y);
        if (on === null) on = finder(size - 7, 0, x, y);
        if (on === null) on = finder(0, size - 7, x, y);
        if (on === null) {
          // Separator quiet border around finders
          const inSep = (x <= 7 && y <= 7) || (x >= size - 8 && y <= 7) || (x <= 7 && y >= size - 8);
          if (inSep) {
            on = false;
          } else {
            let s = (hash ^ Math.imul(x + 11, 374761393) ^ Math.imul(y + 17, 668265263)) >>> 0;
            s = Math.imul(s ^ (s >>> 13), 1274126177) >>> 0;
            on = (s % 100) < 52;
          }
        }
        if (on) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="#1E242B"/>`;
      }
    }
    return `<svg viewBox="-1 -1 ${size + 2} ${size + 2}" width="100%" height="100%" role="img" aria-label="UPI QR Code"><rect x="-1" y="-1" width="${size + 2}" height="${size + 2}" fill="#FFFFFF"/>${rects}</svg>`;
  }

  const ICONS = {
    truck: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
    layers: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    cart: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
    calc: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="10" y2="11"/><line x1="14" y1="11" x2="16" y2="11"/><line x1="8" y1="15" x2="10" y2="15"/><line x1="14" y1="15" x2="16" y2="15"/><line x1="8" y1="19" x2="16" y2="19"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.55 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42zM12.07 21.8h-.01a9.88 9.88 0 0 1-5.04-1.38l-.36-.22-3.75.98 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.24c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.89 7c0 5.45-4.44 9.89-9.88 9.89zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    print: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>'
  };

  const state = {
    lang: localStorage.getItem(STORAGE_KEYS.lang) || 'en',
    settings: loadJson(STORAGE_KEYS.settings, window.GB_DEFAULT_SETTINGS),
    products: loadJson(STORAGE_KEYS.products, window.GB_DEFAULT_PRODUCTS),
    orders: loadJson(STORAGE_KEYS.orders, window.GB_DEMO_ORDERS),
    cart: loadJson(STORAGE_KEYS.cart, []),
    view: 'home', // home | catalog | calc | track | admin
    category: 'all',
    search: '',
    sort: 'featured',
    selectedVariants: {},
    cartOpen: false,
    checkout: {
      fulfillment: 'delivery',
      zone: 'local',
      name: '',
      phone: '',
      address: '',
      notes: '',
      paymentMode: 'cod',
      utr: ''
    },
    calc: {
      mode: 'slab',
      slabL: 20,
      slabW: 15,
      slabT: 5,
      wallL: 12,
      wallH: 10,
      wallT: '9'
    },
    trackId: '',
    trackPhone: '',
    trackSearched: false,
    trackError: '',
    verifiedOrderIds: [],
    adminUnlocked: false,
    adminTab: 'overview',
    adminOrderFilter: 'all',
    adminPinError: '',
    invoiceOrderId: null,
    confirmedOrderId: null,
    addProdModal: false,
    toast: '',
    toastTimer: null,
    pwaPrompt: null,
    showPwaBanner: false
  };

  // Expose store reference for easy future Firebase/Firestore integration
  window.GBStore = state;

  function t(key) {
    return (window.GB_I18N[state.lang] && window.GB_I18N[state.lang][key]) || window.GB_I18N.en[key] || key;
  }

  function showToast(msg) {
    state.toast = msg;
    renderToastOnly();
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      state.toast = '';
      renderToastOnly();
    }, 2600);
  }

  function renderToastOnly() {
    let el = document.getElementById('gb-toast');
    if (!state.toast) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'gb-toast';
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = state.toast;
  }

  function getActiveVariant(p) {
    if (!p.variants || !p.variants.length) return { label: '', price: p.price };
    const idx = state.selectedVariants[p.id] || 0;
    return p.variants[idx] || p.variants[0];
  }

  function getCartItem(prodId, variantLabel) {
    return state.cart.find((c) => c.id === prodId && (c.variant || '') === (variantLabel || ''));
  }

  function getCartTotals() {
    const subtotal = state.cart.reduce((s, item) => s + item.price * item.qty, 0);
    let deliveryFee = 0;
    if (state.cart.length > 0 && state.checkout.fulfillment === 'delivery') {
      const s = state.settings;
      const map = {
        local: Number(s.deliveryLocal) || 0,
        near: Number(s.deliveryNear) || 300,
        sitapur: Number(s.deliverySitapur) || 600,
        far: Number(s.deliveryFar) || 1000
      };
      deliveryFee = map[state.checkout.zone] != null ? map[state.checkout.zone] : 0;
    }
    return {
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      count: state.cart.length
    };
  }

  function addToCart(prodId, variantLabel, qtyOverride) {
    const p = state.products.find((x) => x.id === prodId);
    if (!p || p.stock === 'out') return;
    const vObj = (p.variants || []).find((v) => v.label === variantLabel) || getActiveVariant(p);
    const label = vObj.label || '';
    const existing = getCartItem(p.id, label);
    const addAmt = qtyOverride || p.minQty || 1;
    if (existing) {
      existing.qty += qtyOverride || p.step || 1;
    } else {
      state.cart.push({
        id: p.id,
        nameEn: p.nameEn,
        nameHi: p.nameHi,
        image: p.image,
        variant: label,
        price: Number(vObj.price || p.price),
        unitEn: p.unitEn,
        unitHi: p.unitHi,
        step: p.step || 1,
        minQty: p.minQty || 1,
        qty: addAmt
      });
    }
    saveJson(STORAGE_KEYS.cart, state.cart);
    showToast((state.lang === 'hi' ? 'कार्ट में जोड़ा: ' : 'Added: ') + (state.lang === 'hi' ? p.nameHi : p.nameEn));
    render();
  }

  function updateCartQty(prodId, variantLabel, delta) {
    const idx = state.cart.findIndex((c) => c.id === prodId && (c.variant || '') === (variantLabel || ''));
    if (idx === -1) return;
    const item = state.cart[idx];
    const step = delta > 0 ? (item.step || 1) : -(item.step || 1);
    const next = item.qty + (Math.abs(delta) === 1 ? step : delta);
    if (next <= 0 || next < (item.minQty || 1)) {
      state.cart.splice(idx, 1);
    } else {
      item.qty = next;
    }
    saveJson(STORAGE_KEYS.cart, state.cart);
    render();
  }

  function buildWhatsappUrl(orderObj) {
    const s = state.settings;
    const shop = state.lang === 'hi' ? s.shopNameHi : s.shopNameEn;
    let lines = [];
    if (orderObj) {
      lines.push(state.lang === 'hi' ? `*नया ऑर्डर — ${shop}*` : `*New Order — ${shop}*`);
      lines.push(`Order ID: *${orderObj.id}*`);
      lines.push(`Name: ${orderObj.customerName} (${orderObj.phone})`);
      lines.push(`Mode: ${orderObj.fulfillment === 'pickup' ? 'Self Pickup' : 'Site Delivery'}`);
      if (orderObj.address) lines.push(`Address: ${orderObj.address}`);
      lines.push(`Payment: ${orderObj.paymentMode === 'upi' ? 'Online/UPI' : 'Cash on Delivery'}${orderObj.utr ? ' (UTR: ' + orderObj.utr + ')' : ''}`);
      lines.push('---');
      orderObj.items.forEach((it) => {
        const nm = state.lang === 'hi' ? it.nameHi : it.nameEn;
        const unit = state.lang === 'hi' ? it.unitHi : it.unitEn;
        lines.push(`• ${nm}${it.variant ? ' (' + it.variant + ')' : ''}: ${it.qty} ${unit} × ${fmtINR(it.price)} = ${fmtINR(it.qty * it.price)}`);
      });
      lines.push('---');
      lines.push(`Subtotal: ${fmtINR(orderObj.subtotal)}`);
      lines.push(`Delivery: ${orderObj.deliveryFee === 0 ? 'FREE' : fmtINR(orderObj.deliveryFee)}`);
      lines.push(`*Total: ${fmtINR(orderObj.total)}*`);
      if (orderObj.notes) lines.push(`Note: ${orderObj.notes}`);
    } else if (state.cart.length > 0) {
      const totals = getCartTotals();
      lines.push(state.lang === 'hi' ? `नमस्ते ${shop}, मुझे यह सामग्री ऑर्डर करनी है:` : `Hello ${shop}, I would like to order:`);
      state.cart.forEach((it) => {
        const nm = state.lang === 'hi' ? it.nameHi : it.nameEn;
        const unit = state.lang === 'hi' ? it.unitHi : it.unitEn;
        lines.push(`• ${nm}${it.variant ? ' (' + it.variant + ')' : ''}: ${it.qty} ${unit} — ${fmtINR(it.qty * it.price)}`);
      });
      lines.push(`*Approx Total: ${fmtINR(totals.total)}*`);
      if (state.checkout.address) lines.push(`Address: ${state.checkout.address}`);
    } else {
      lines.push(state.lang === 'hi'
        ? `नमस्ते ${shop}, मुझे बिल्डिंग मटेरियल (सरिया, गिट्टी, मौरंग, सीमेंट) का ताज़ा रेट जानना है।`
        : `Hello ${shop}, please share today's rates for Sariya, Gitti, Maurang & Cement.`);
    }
    const waNum = String(s.whatsapp || '919876543210').replace(/\D/g, '');
    return `https://wa.me/${waNum}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function findProductPrice(id) {
    const p = state.products.find((x) => x.id === id);
    return p ? Number(p.price) : 0;
  }

  function computeEstimate() {
    const c = state.calc;
    const pCement = findProductPrice('cement-bag') || 385;
    const pSariya = findProductPrice('sariya-tmt') || 68;
    const pMaurang = findProductPrice('maurang-red') || 62;
    const pGitti = findProductPrice('gitti-20mm') || 54;
    const pBricks = findProductPrice('red-bricks') || 7400;
    const pWire = findProductPrice('binding-wire') || 92;

    if (c.mode === 'slab') {
      const L = Math.max(1, Number(c.slabL) || 0);
      const W = Math.max(1, Number(c.slabW) || 0);
      const T = Math.max(2, Number(c.slabT) || 5);
      const area = L * W;
      const wetVol = area * (T / 12);
      const dryVol = wetVol * 1.54;
      // M20 (1 : 1.5 : 3) sum = 5.5
      const cementBags = Math.ceil((dryVol * 1 / 5.5) / 1.25);
      const maurangCft = Math.ceil(dryVol * 1.5 / 5.5);
      const gittiCft = Math.ceil(dryVol * 3 / 5.5);
      const sariyaKg = Math.ceil(wetVol * 2.5); // ~90 kg/m3 thumb rule
      const wireKg = Math.max(1, Math.ceil(sariyaKg * 0.012));
      const rows = [
        { id: 'cement-bag', variant: 'PPC', nameEn: 'Cement (50kg Bag)', nameHi: 'सीमेंट (50 किलो बोरी)', qty: cementBags, unitEn: 'bag', unitHi: 'बोरी', price: pCement },
        { id: 'maurang-red', variant: 'Standard', nameEn: 'Red Maurang Sand', nameHi: 'लाल मौरंग', qty: maurangCft, unitEn: 'cft', unitHi: 'क्यू.फीट', price: pMaurang },
        { id: 'gitti-20mm', variant: '20mm RCC', nameEn: 'Gitti (20mm)', nameHi: 'गिट्टी (20mm)', qty: gittiCft, unitEn: 'cft', unitHi: 'क्यू.फीट', price: pGitti },
        { id: 'sariya-tmt', variant: '12mm', nameEn: 'TMT Sariya (approx)', nameHi: 'टीएमटी सरिया (अनुमानित)', qty: sariyaKg, unitEn: 'kg', unitHi: 'किलो', price: pSariya },
        { id: 'binding-wire', variant: '20 Gauge', nameEn: 'Binding Wire', nameHi: 'बाइंडिंग वायर', qty: wireKg, unitEn: 'kg', unitHi: 'किलो', price: pWire }
      ];
      return { area, volume: Math.round(wetVol), rows, total: rows.reduce((s, r) => s + r.qty * r.price, 0) };
    } else {
      const L = Math.max(1, Number(c.wallL) || 0);
      const H = Math.max(1, Number(c.wallH) || 0);
      const isNine = c.wallT === '9';
      const area = L * H;
      const bricksCount = Math.ceil(area * (isNine ? 10 : 5));
      const bricksUnits = Math.max(1, Math.round((bricksCount / 1000) * 10) / 10);
      const volCft = area * (isNine ? 0.75 : 0.375);
      const mortarDry = volCft * 0.25 * 1.33;
      const cementBags = Math.max(1, Math.ceil((mortarDry / 7) / 1.25));
      const maurangCft = Math.max(10, Math.ceil((mortarDry * 6) / 7));
      const rows = [
        { id: 'red-bricks', variant: 'Awwal #1', nameEn: `Red Bricks (~${bricksCount} pcs)`, nameHi: `लाल ईंट (~${bricksCount} ईंट)`, qty: Math.ceil(bricksUnits), unitEn: '1000 pcs', unitHi: '1000 ईंट', price: pBricks, exactNote: `${bricksCount}` },
        { id: 'cement-bag', variant: 'PPC', nameEn: 'Cement (50kg Bag)', nameHi: 'सीमेंट (50 किलो बोरी)', qty: cementBags, unitEn: 'bag', unitHi: 'बोरी', price: pCement },
        { id: 'maurang-red', variant: 'Standard', nameEn: 'Maurang Sand (Mortar)', nameHi: 'मौरंग (मसाला हेतु)', qty: maurangCft, unitEn: 'cft', unitHi: 'क्यू.फीट', price: pMaurang }
      ];
      return { area, bricksCount, rows, total: rows.reduce((s, r) => s + r.qty * r.price, 0) };
    }
  }

  function renderTicker() {
    const keyItems = state.products.slice(0, 6).map((p) => {
      let nm = state.lang === 'hi' ? p.nameHi.split(' (')[0] : p.nameEn.split(' (')[0];
      nm = nm.replace('Crushed Stone ', '').replace('Red River Sand', 'Maurang').replace('Fine Plaster Sand', 'Balu').replace('Premium ', '').replace('Awwal ', '');
      const u = state.lang === 'hi' ? p.unitHi : p.unitEn;
      return `<span class="ticker-item">${esc(nm)} <span class="ticker-price">${fmtINR(p.price)}/${esc(u)}</span></span>`;
    }).join('');
    return `
      <div class="rate-ticker">
        <div class="container rate-ticker-inner">
          <span class="ticker-label">${esc(t('tickerLabel'))} • ${esc(state.lang === 'hi' ? 'उरदौली' : 'Urdauli')}</span>
          ${keyItems}
        </div>
      </div>`;
  }

  function renderHeader() {
    const s = state.settings;
    const totals = getCartTotals();
    const shopName = state.lang === 'hi' ? s.shopNameHi : s.shopNameEn;
    const shopSub = state.lang === 'hi' ? 'उरदौली, सीतापुर' : 'Urdauli, Sitapur';
    return `
      ${state.showPwaBanner ? `
        <div class="pwa-banner">
          <div class="container pwa-banner-inner">
            <span>${esc(t('installApp'))}</span>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-primary btn-sm" data-action="install-pwa">${esc(t('installBtn'))}</button>
              <button class="btn btn-outline btn-sm" data-action="dismiss-pwa">${esc(t('dismiss'))}</button>
            </div>
          </div>
        </div>` : ''}
      <header class="site-header">
        <div class="container header-inner">
          <button class="brand" data-nav="home" aria-label="Home">
            <span class="brand-mark">GB</span>
            <span class="brand-text">
              <div class="brand-name">${esc(shopName)}</div>
              <div class="brand-sub">${esc(shopSub)}</div>
            </span>
          </button>
          <nav class="desktop-nav" aria-label="Primary">
            <button class="nav-btn ${state.view === 'home' ? 'active' : ''}" data-nav="home">${esc(t('navHome'))}</button>
            <button class="nav-btn ${state.view === 'catalog' ? 'active' : ''}" data-nav="catalog">${esc(t('navCatalog'))}</button>
            <button class="nav-btn ${state.view === 'calc' ? 'active' : ''}" data-nav="calc">${esc(t('navCalc'))}</button>
            <button class="nav-btn ${state.view === 'track' ? 'active' : ''}" data-nav="track">${esc(t('navTrack'))}</button>
            <button class="nav-btn ${state.view === 'admin' ? 'active' : ''}" data-nav="admin">${esc(t('navAdmin'))}</button>
          </nav>
          <div class="header-actions">
            <div class="lang-toggle" role="group" aria-label="Language">
              <button class="lang-btn ${state.lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
              <button class="lang-btn ${state.lang === 'hi' ? 'active' : ''}" data-lang="hi">हिन्दी</button>
            </div>
            <button class="cart-btn" data-action="open-cart" id="header-cart-btn">
              ${ICONS.cart}
              <span class="cart-text-lbl">${esc(t('cart'))}</span>
              <span class="cart-count">${totals.count}</span>
            </button>
          </div>
        </div>
      </header>`;
  }

  function renderProductCard(p) {
    const v = getActiveVariant(p);
    const activeLabel = v.label || '';
    const displayPrice = Number(v.price || p.price);
    const nm = state.lang === 'hi' ? p.nameHi : p.nameEn;
    const desc = state.lang === 'hi' ? p.descHi : p.descEn;
    const unit = state.lang === 'hi' ? p.unitHi : p.unitEn;
    const catObj = window.GB_CATEGORIES.find((c) => c.id === p.category);
    const catLabel = catObj ? (state.lang === 'hi' ? catObj.hi : catObj.en) : p.category;
    const stockMap = {
      in: ['stock-in', t('stockIn')],
      low: ['stock-low', t('stockLow')],
      out: ['stock-out', t('stockOut')]
    };
    const [stockCls, stockText] = stockMap[p.stock] || stockMap.in;
    const cartEntry = getCartItem(p.id, activeLabel);
    const variantsHtml = (p.variants && p.variants.length)
      ? `<div class="variant-row">${p.variants.map((vr, i) => {
          const isAct = (state.selectedVariants[p.id] || 0) === i;
          return `<button class="var-btn ${isAct ? 'active' : ''}" data-variant="${esc(p.id)}:${i}">${esc(vr.label)}</button>`;
        }).join('')}</div>`
      : '';

    return `
      <article class="product-card" id="prod-${esc(p.id)}">
        <div class="product-media">
          <img src="${esc(imgSrc(p.image))}" alt="${esc(nm)}" loading="lazy" />
          <span class="stock-badge ${stockCls}">${esc(stockText)}</span>
        </div>
        <div class="product-body">
          <div class="product-cat">${esc(catLabel)}</div>
          <h3 class="product-title">${esc(nm)}</h3>
          <p class="product-desc">${esc(desc)}</p>
          ${variantsHtml}
          <div class="product-footer">
            <div class="price-wrap">
              <div class="price-main">${fmtINR(displayPrice)}</div>
              <div class="price-unit">/ ${esc(unit)}</div>
            </div>
            ${p.stock === 'out'
              ? `<button class="btn btn-outline btn-sm" disabled>${esc(t('stockOut'))}</button>`
              : cartEntry
                ? `<div class="qty-control">
                     <button class="qty-btn" data-qty-dec="${esc(p.id)}::${esc(activeLabel)}" aria-label="Decrease">−</button>
                     <span class="qty-val">${cartEntry.qty}</span>
                     <button class="qty-btn" data-qty-inc="${esc(p.id)}::${esc(activeLabel)}" aria-label="Increase">+</button>
                   </div>`
                : `<button class="btn btn-primary btn-sm" data-add="${esc(p.id)}::${esc(activeLabel)}">+ ${esc(t('addToCart'))}</button>`
            }
          </div>
        </div>
      </article>`;
  }

  function renderCatalogSection(showHeader) {
    const q = state.search.trim().toLowerCase();
    let list = state.products.filter((p) => {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (q) {
        const hay = (p.nameEn + ' ' + p.nameHi + ' ' + p.descEn + ' ' + p.category).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (state.sort === 'low') list = list.slice().sort((a, b) => a.price - b.price);
    else if (state.sort === 'high') list = list.slice().sort((a, b) => b.price - a.price);

    return `
      <section class="section" id="catalog-section">
        ${showHeader ? `
          <div class="section-head">
            <div>
              <h2>${esc(t('catalogTitle'))}</h2>
              <p>${esc(t('catalogSub'))}</p>
            </div>
          </div>` : ''}
        <div class="catalog-toolbar">
          <div class="cat-pills">
            ${window.GB_CATEGORIES.map((c) => `
              <button class="pill ${state.category === c.id ? 'active' : ''}" data-cat="${esc(c.id)}">${esc(state.lang === 'hi' ? c.hi : c.en)}</button>
            `).join('')}
          </div>
          <div class="search-sort">
            <div class="search-box">
              ${ICONS.search}
              <input type="search" class="input" id="catalog-search" placeholder="${esc(t('searchPh'))}" value="${esc(state.search)}" />
            </div>
            <select class="select" id="catalog-sort" style="width:auto;min-width:130px;">
              <option value="featured" ${state.sort === 'featured' ? 'selected' : ''}>${esc(t('sortFeatured'))}</option>
              <option value="low" ${state.sort === 'low' ? 'selected' : ''}>${esc(t('sortLow'))}</option>
              <option value="high" ${state.sort === 'high' ? 'selected' : ''}>${esc(t('sortHigh'))}</option>
            </select>
          </div>
        </div>
        ${list.length
          ? `<div class="product-grid">${list.map(renderProductCard).join('')}</div>`
          : `<div class="panel empty-state">${esc(state.lang === 'hi' ? 'कोई सामग्री नहीं मिली।' : 'No matching materials found.')}</div>`
        }
      </section>`;
  }

  function renderHomeView() {
    const s = state.settings;
    const addr = state.lang === 'hi' ? s.addressHi : s.addressEn;
    return `
      <div class="container">
        <section class="hero">
          <img class="hero-bg" src="${esc(imgSrc('assets/hero.jpg'))}" alt="${esc(s.shopNameEn)}" />
          <div class="hero-scrim"></div>
          <div class="hero-content">
            <div class="hero-location">${ICONS.pin} ${esc(addr)}</div>
            <h1>${esc(t('heroTitle'))}</h1>
            <p>${esc(t('heroSub'))}</p>
            <div class="hero-ctas">
              <button class="btn btn-primary" data-nav="catalog">${esc(t('heroShopBtn'))}</button>
              <a class="btn btn-whatsapp" href="${esc(buildWhatsappUrl(null))}" target="_blank" rel="noopener">${ICONS.wa} ${esc(t('heroWaBtn'))}</a>
              <button class="btn hero-ghost" data-nav="calc">${esc(t('navCalc'))}</button>
            </div>
          </div>
        </section>

        <div class="trust-strip">
          <div class="trust-card"><div class="trust-icon">${ICONS.truck}</div><div><div class="trust-title">${esc(t('trust1T'))}</div><div class="trust-desc">${esc(t('trust1D'))}</div></div></div>
          <div class="trust-card"><div class="trust-icon">${ICONS.shield}</div><div><div class="trust-title">${esc(t('trust2T'))}</div><div class="trust-desc">${esc(t('trust2D'))}</div></div></div>
          <div class="trust-card"><div class="trust-icon">${ICONS.wallet}</div><div><div class="trust-title">${esc(t('trust3T'))}</div><div class="trust-desc">${esc(t('trust3D'))}</div></div></div>
          <div class="trust-card"><div class="trust-icon">${ICONS.layers}</div><div><div class="trust-title">${esc(t('trust4T'))}</div><div class="trust-desc">${esc(t('trust4D'))}</div></div></div>
        </div>

        ${renderCatalogSection(true)}

        <div class="calc-banner">
          <div>
            <h3>${esc(t('calcPromoT'))}</h3>
            <p>${esc(t('calcPromoD'))}</p>
          </div>
          <button class="btn btn-primary" data-nav="calc">${esc(t('calcPromoBtn'))}</button>
        </div>
      </div>`;
  }

  function renderCalcView() {
    const c = state.calc;
    const est = computeEstimate();
    return `
      <div class="container">
        <section class="section">
          <div class="section-head">
            <div>
              <h2>${esc(t('calcTitle'))}</h2>
              <p>${esc(t('calcSub'))}</p>
            </div>
          </div>
          <div class="panel">
            <div class="calc-tabs">
              <button class="calc-tab ${c.mode === 'slab' ? 'active' : ''}" data-calc-mode="slab">${esc(t('calcTabSlab'))}</button>
              <button class="calc-tab ${c.mode === 'wall' ? 'active' : ''}" data-calc-mode="wall">${esc(t('calcTabWall'))}</button>
            </div>
            <div class="calc-grid">
              <div>
                ${c.mode === 'slab' ? `
                  <div class="field-row">
                    <div class="field">
                      <label for="c-slabL">${esc(t('lengthFt'))}</label>
                      <input class="input" id="c-slabL" type="number" min="1" max="200" value="${c.slabL}" data-calc-field="slabL" />
                    </div>
                    <div class="field">
                      <label for="c-slabW">${esc(t('widthFt'))}</label>
                      <input class="input" id="c-slabW" type="number" min="1" max="200" value="${c.slabW}" data-calc-field="slabW" />
                    </div>
                  </div>
                  <div class="field">
                    <label for="c-slabT">${esc(t('thicknessIn'))}</label>
                    <select class="select" id="c-slabT" data-calc-field="slabT">
                      <option value="4" ${Number(c.slabT) === 4 ? 'selected' : ''}>4 in (${state.lang === 'hi' ? 'हल्की छत' : 'Light slab'})</option>
                      <option value="5" ${Number(c.slabT) === 5 ? 'selected' : ''}>5 in (${state.lang === 'hi' ? 'सामान्य छत (स्टैंडर्ड)' : 'Standard RCC slab'})</option>
                      <option value="6" ${Number(c.slabT) === 6 ? 'selected' : ''}>6 in (${state.lang === 'hi' ? 'मज़बूत/हैवी छत' : 'Heavy duty slab'})</option>
                    </select>
                  </div>
                  <div class="note-box">${state.lang === 'hi' ? `क्षेत्रफल: <b>${est.area} वर्ग फीट</b> • गीला आयतन: <b>${est.volume} क्यू.फीट</b>` : `Area: <b>${est.area} sq.ft</b> • Wet volume: <b>${est.volume} cu.ft</b>`}</div>
                ` : `
                  <div class="field-row">
                    <div class="field">
                      <label for="c-wallL">${esc(t('lengthFt'))}</label>
                      <input class="input" id="c-wallL" type="number" min="1" max="300" value="${c.wallL}" data-calc-field="wallL" />
                    </div>
                    <div class="field">
                      <label for="c-wallH">${esc(t('heightFt'))}</label>
                      <input class="input" id="c-wallH" type="number" min="1" max="40" value="${c.wallH}" data-calc-field="wallH" />
                    </div>
                  </div>
                  <div class="field">
                    <label for="c-wallT">${esc(t('wallThick'))}</label>
                    <select class="select" id="c-wallT" data-calc-field="wallT">
                      <option value="4.5" ${c.wallT === '4.5' ? 'selected' : ''}>4.5 in (${state.lang === 'hi' ? 'आधी ईंट (पार्टिशन)' : 'Half-brick partition'})</option>
                      <option value="9" ${c.wallT === '9' ? 'selected' : ''}>9 in (${state.lang === 'hi' ? 'पूरी ईंट (मुख्य दीवार)' : 'Full-brick main wall'})</option>
                    </select>
                  </div>
                  <div class="note-box">${state.lang === 'hi' ? `दीवार क्षेत्रफल: <b>${est.area} वर्ग फीट</b> • अनुमानित ईंट: <b>~${est.bricksCount} पीस</b>` : `Wall area: <b>${est.area} sq.ft</b> • Approx. bricks: <b>~${est.bricksCount} pcs</b>`}</div>
                `}
                <p style="font-size:12.5px;color:var(--ink-muted);margin:6px 0 0;">${esc(t('estNote'))}</p>
              </div>
              <div>
                <h3 style="margin:0 0 10px;font-size:15px;font-weight:800;">${esc(t('estBreakdown'))}</h3>
                <div>
                  ${est.rows.map((r) => `
                    <div class="est-row">
                      <div>
                        <div style="font-weight:700;">${esc(state.lang === 'hi' ? r.nameHi : r.nameEn)}</div>
                        <div style="font-size:12px;color:var(--ink-muted);">${r.qty}${/^\d/.test(r.unitEn) ? ' × ' : ' '}${esc(state.lang === 'hi' ? r.unitHi : r.unitEn)} × ${fmtINR(r.price)}</div>
                      </div>
                      <div style="font-weight:800;font-variant-numeric:tabular-nums;">${fmtINR(r.qty * r.price)}</div>
                    </div>`).join('')}
                </div>
                <div class="est-total">
                  <span style="font-weight:700;font-size:13.5px;">${esc(t('estTotalLabel'))}</span>
                  <span class="est-total-val">${fmtINR(est.total)}</span>
                </div>
                <button class="btn btn-primary btn-block" style="margin-top:12px;" data-action="add-estimate">${esc(t('addEstToCart'))}</button>
              </div>
            </div>
          </div>
        </section>
      </div>`;
  }

  function renderTimeline(status) {
    if (status === 'cancelled') {
      return `<div class="warn-box">${esc(t('status_cancelled'))}</div>`;
    }
    const steps = ['pending', 'confirmed', 'dispatched', 'delivered'];
    const labels = [t('stepPending'), t('stepConfirmed'), t('stepDispatched'), t('stepDelivered')];
    const idx = steps.indexOf(status);
    return `
      <div class="timeline">
        ${steps.map((st, i) => {
          const cls = i < idx ? 'done' : (i === idx ? 'current' : '');
          return `<div class="t-step ${cls}"><div class="t-dot">${i < idx ? '✓' : i + 1}</div><div class="t-label">${esc(labels[i])}</div></div>`;
        }).join('')}
      </div>`;
  }

  function normalizePhone(val) {
    const digits = String(val || '').replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  }

  function canViewOrder(orderId) {
    return state.adminUnlocked || state.verifiedOrderIds.includes(orderId);
  }

  function renderTrackView() {
    const idQ = state.trackId.trim().toLowerCase();
    const phoneQ = normalizePhone(state.trackPhone);
    const matches = state.trackSearched && idQ && phoneQ.length === 10
      ? state.orders.filter((o) =>
          String(o.id || '').toLowerCase() === idQ &&
          normalizePhone(o.phone) === phoneQ
        )
      : [];
    return `
      <div class="container">
        <section class="section">
          <div class="section-head">
            <div>
              <h2>${esc(t('trackTitle'))}</h2>
              <p>${esc(t('trackSub'))}</p>
            </div>
          </div>
          <div class="panel" style="margin-bottom:18px;max-width:740px;">
            <form id="track-form">
              <div class="field-row">
                <div class="field">
                  <label for="track-id-input">${esc(t('trackIdLabel'))} *</label>
                  <input class="input" id="track-id-input" required placeholder="${esc(t('trackIdPh'))}" value="${esc(state.trackId)}" autocomplete="off" />
                </div>
                <div class="field">
                  <label for="track-phone-input">${esc(t('trackPhoneLabel'))} *</label>
                  <input class="input" id="track-phone-input" type="tel" inputmode="numeric" maxlength="10" pattern="[0-9]{10}" required placeholder="${esc(t('trackPhonePh'))}" value="${esc(state.trackPhone)}" autocomplete="off" />
                </div>
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                <button type="submit" class="btn btn-primary">${esc(t('trackBtn'))}</button>
                ${(state.trackSearched || state.trackId || state.trackPhone) ? `<button type="button" class="btn btn-outline btn-sm" data-action="clear-track">${esc(t('trackClear'))}</button>` : ''}
              </div>
            </form>
            <div class="note-box" style="margin:14px 0 0;">${esc(t('trackPrivacyNote'))}</div>
          </div>

          ${state.trackError ? `<div class="warn-box" style="max-width:740px;">${esc(state.trackError)}</div>` : ''}
          ${state.trackSearched && !state.trackError && !matches.length ? `<div class="panel empty-state" style="max-width:740px;">${esc(t('noOrderFound'))}</div>` : ''}
          ${matches.map((o) => `
            <div class="panel" style="margin-bottom:16px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:12px;color:var(--ink-muted);font-weight:700;">${esc(t('orderIdLabel'))}</div>
                  <div style="font-size:20px;font-weight:800;">${esc(o.id)}</div>
                  <div style="font-size:13px;color:var(--ink-soft);margin-top:2px;">${esc(o.customerName)} • ${esc(o.phone)} • ${new Date(o.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                </div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                  <span class="badge badge-${esc(o.status)}">${esc(t('status_' + o.status))}</span>
                  <span class="badge ${o.paymentStatus === 'paid' ? 'badge-delivered' : 'badge-pending'}">${o.paymentMode === 'upi' ? 'UPI' : 'COD'} • ${o.paymentStatus === 'paid' ? 'PAID' : 'PENDING'}</span>
                </div>
              </div>
              ${renderTimeline(o.status)}
              <div style="font-size:13px;color:var(--ink-soft);margin-bottom:12px;">
                <b>${o.fulfillment === 'pickup' ? esc(t('optPickup')) : esc(t('optDelivery'))}:</b> ${esc(o.address || state.settings.addressEn)}
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Material</th><th>Qty</th><th>Rate</th><th style="text-align:right;">Amount</th></tr></thead>
                  <tbody>
                    ${o.items.map((it) => `<tr><td>${esc(state.lang === 'hi' ? it.nameHi : it.nameEn)}${it.variant ? ` <span style="color:var(--ink-muted);">(${esc(it.variant)})</span>` : ''}</td><td>${it.qty} ${esc(state.lang === 'hi' ? it.unitHi : it.unitEn)}</td><td>${fmtINR(it.price)}</td><td style="text-align:right;font-weight:700;">${fmtINR(it.qty * it.price)}</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:14px;">
                <div style="font-size:18px;font-weight:800;">${esc(t('grandTotal'))}: ${fmtINR(o.total)}</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button class="btn btn-outline btn-sm" data-invoice="${esc(o.id)}">${ICONS.print} ${esc(t('viewInvoice'))}</button>
                  <a class="btn btn-whatsapp btn-sm" href="${esc(buildWhatsappUrl(o))}" target="_blank" rel="noopener">${ICONS.wa} ${esc(t('sendWa'))}</a>
                </div>
              </div>
            </div>`).join('')}
        </section>
      </div>`;
  }

  function renderAdminView() {
    if (!state.adminUnlocked) {
      const isDefaultPin = String(state.settings.adminPin || '1234') === '1234';
      return `
        <div class="container">
          <section class="section" style="max-width:440px;margin:20px auto;">
            <div class="panel">
              <h2 style="margin:0 0 6px;font-size:21px;font-weight:800;">${esc(t('adminPinTitle'))}</h2>
              <p style="margin:0 0 16px;font-size:13.5px;color:var(--ink-muted);">${esc(t('adminPinDesc'))}${isDefaultPin ? (state.lang === 'hi' ? ' (डेमो पिन: 1234 — लॉगिन के बाद सेटिंग में बदल लें।)' : ' (Default demo PIN: 1234 — change it in Settings after login.)') : ''}</p>
              ${state.adminPinError ? `<div class="warn-box">${esc(state.adminPinError)}</div>` : ''}
              <form id="admin-pin-form">
                <div class="field">
                  <label for="admin-pin-input">PIN</label>
                  <input class="input" id="admin-pin-input" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autofocus />
                </div>
                <button type="submit" class="btn btn-dark btn-block">${esc(t('adminLogin'))}</button>
              </form>
            </div>
          </section>
        </div>`;
    }

    const totalRev = state.orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total || 0), 0);
    const activeOrders = state.orders.filter((o) => ['pending', 'confirmed', 'dispatched'].includes(o.status)).length;
    const lowStockCount = state.products.filter((p) => p.stock !== 'in').length;
    const filteredOrders = state.adminOrderFilter === 'all'
      ? state.orders
      : state.orders.filter((o) => o.status === state.adminOrderFilter);

    return `
      <div class="container">
        <section class="section">
          <div class="section-head">
            <div>
              <h2>${esc(t('adminTitle'))}</h2>
              <p>${esc(t('adminSub'))}</p>
            </div>
            <button class="btn btn-outline btn-sm" data-action="admin-logout">${esc(t('adminLogout'))}</button>
          </div>

          <div class="admin-stats">
            <div class="stat-card"><div class="stat-label">${esc(t('statRevenue'))}</div><div class="stat-val">${fmtINR(totalRev)}</div></div>
            <div class="stat-card"><div class="stat-label">${esc(t('statOrders'))}</div><div class="stat-val">${state.orders.length}</div></div>
            <div class="stat-card"><div class="stat-label">${esc(t('statPending'))}</div><div class="stat-val">${activeOrders}</div></div>
            <div class="stat-card"><div class="stat-label">${esc(t('statLowStock'))}</div><div class="stat-val">${lowStockCount}</div></div>
          </div>

          <div class="admin-tabs">
            <button class="admin-tab ${state.adminTab === 'overview' ? 'active' : ''}" data-atab="overview">${esc(t('tabOverview'))}</button>
            <button class="admin-tab ${state.adminTab === 'inventory' ? 'active' : ''}" data-atab="inventory">${esc(t('tabInventory'))}</button>
            <button class="admin-tab ${state.adminTab === 'orders' ? 'active' : ''}" data-atab="orders">${esc(t('tabOrders'))}</button>
            <button class="admin-tab ${state.adminTab === 'settings' ? 'active' : ''}" data-atab="settings">${esc(t('tabSettings'))}</button>
          </div>

          ${state.adminTab === 'overview' ? `
            <div class="panel">
              <div class="note-box">${esc(t('footerNote'))}</div>
              <h3 style="margin:0 0 12px;font-size:16px;font-weight:800;">Recent Orders</h3>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Order ID</th><th>Customer</th><th>Payment</th><th>Total</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    ${state.orders.slice(0, 6).map((o) => `
                      <tr>
                        <td style="font-weight:700;">${esc(o.id)}</td>
                        <td>${esc(o.customerName)}<br/><span style="font-size:12px;color:var(--ink-muted);">${esc(o.phone)}</span></td>
                        <td>${o.paymentMode === 'upi' ? 'UPI' : 'COD'} (${o.paymentStatus})</td>
                        <td style="font-weight:700;">${fmtINR(o.total)}</td>
                        <td><span class="badge badge-${esc(o.status)}">${esc(t('status_' + o.status))}</span></td>
                        <td><button class="btn btn-outline btn-sm" data-invoice="${esc(o.id)}">${esc(t('viewInvoice'))}</button></td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>` : ''}

          ${state.adminTab === 'inventory' ? `
            <div class="panel">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
                <h3 style="margin:0;font-size:16px;font-weight:800;">${esc(t('tabInventory'))}</h3>
                <button class="btn btn-primary btn-sm" data-action="open-add-prod">${esc(t('addProductBtn'))}</button>
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Material</th><th>Base Rate (₹)</th><th>Unit</th><th>Stock</th><th>Action</th></tr></thead>
                  <tbody>
                    ${state.products.map((p) => `
                      <tr>
                        <td>
                          <div style="display:flex;align-items:center;gap:10px;">
                            <img src="${esc(imgSrc(p.image))}" alt="" style="width:44px;height:36px;border-radius:6px;object-fit:cover;background:var(--surface-alt);" />
                            <div>
                              <div style="font-weight:700;">${esc(state.lang === 'hi' ? p.nameHi : p.nameEn)}</div>
                              <div style="font-size:12px;color:var(--ink-muted);">${esc(p.category)}</div>
                            </div>
                          </div>
                        </td>
                        <td><input class="input" type="number" min="1" id="adm-price-${esc(p.id)}" value="${p.price}" style="width:100px;" /></td>
                        <td>${esc(state.lang === 'hi' ? p.unitHi : p.unitEn)}</td>
                        <td>
                          <select class="select" id="adm-stock-${esc(p.id)}" style="width:130px;">
                            <option value="in" ${p.stock === 'in' ? 'selected' : ''}>${esc(t('stockIn'))}</option>
                            <option value="low" ${p.stock === 'low' ? 'selected' : ''}>${esc(t('stockLow'))}</option>
                            <option value="out" ${p.stock === 'out' ? 'selected' : ''}>${esc(t('stockOut'))}</option>
                          </select>
                        </td>
                        <td>
                          <div style="display:flex;gap:6px;">
                            <button class="btn btn-dark btn-sm" data-save-prod="${esc(p.id)}">${esc(t('saveRate'))}</button>
                            <button class="btn btn-danger btn-sm" data-del-prod="${esc(p.id)}">×</button>
                          </div>
                        </td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>` : ''}

          ${state.adminTab === 'orders' ? `
            <div class="panel">
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
                ${['all', 'pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'].map((st) => `
                  <button class="pill ${state.adminOrderFilter === st ? 'active' : ''}" data-ofilter="${st}">${st === 'all' ? 'All' : esc(t('status_' + st))}</button>
                `).join('')}
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Order</th><th>Customer / Site</th><th>Amount</th><th>Status</th><th>Payment</th><th>Actions</th></tr></thead>
                  <tbody>
                    ${filteredOrders.map((o) => `
                      <tr>
                        <td style="font-weight:700;">${esc(o.id)}<br/><span style="font-size:11.5px;color:var(--ink-muted);">${new Date(o.createdAt).toLocaleDateString('en-IN')}</span></td>
                        <td style="max-width:220px;"><b>${esc(o.customerName)}</b> (${esc(o.phone)})<br/><span style="font-size:12px;color:var(--ink-muted);">${esc(o.address || 'Pickup')}</span>${o.utr ? `<br/><span style="font-size:11.5px;color:var(--blue);">UTR: ${esc(o.utr)}</span>` : ''}</td>
                        <td style="font-weight:800;">${fmtINR(o.total)}</td>
                        <td>
                          <select class="select" data-order-status="${esc(o.id)}" style="width:135px;padding:6px 8px;font-size:12.5px;">
                            ${['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'].map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${esc(t('status_' + st))}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <select class="select" data-order-pay="${esc(o.id)}" style="width:105px;padding:6px 8px;font-size:12.5px;">
                            <option value="pending" ${o.paymentStatus === 'pending' ? 'selected' : ''}>Pending</option>
                            <option value="paid" ${o.paymentStatus === 'paid' ? 'selected' : ''}>Paid</option>
                          </select>
                        </td>
                        <td>
                          <div style="display:flex;gap:6px;">
                            <button class="btn btn-outline btn-sm" data-invoice="${esc(o.id)}">${ICONS.print}</button>
                            <a class="btn btn-whatsapp btn-sm" href="${esc(buildWhatsappUrl(o))}" target="_blank" rel="noopener">${ICONS.wa}</a>
                          </div>
                        </td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>` : ''}

          ${state.adminTab === 'settings' ? `
            <div class="panel" style="max-width:680px;">
              <form id="settings-form">
                <div class="field-row">
                  <div class="field"><label>Shop Name (English)</label><input class="input" name="shopNameEn" value="${esc(state.settings.shopNameEn)}" /></div>
                  <div class="field"><label>Shop Name (Hindi)</label><input class="input" name="shopNameHi" value="${esc(state.settings.shopNameHi)}" /></div>
                </div>
                <div class="field"><label>Address (English)</label><input class="input" name="addressEn" value="${esc(state.settings.addressEn)}" /></div>
                <div class="field"><label>Address (Hindi)</label><input class="input" name="addressHi" value="${esc(state.settings.addressHi)}" /></div>
                <div class="field-row">
                  <div class="field"><label>Call Phone Number</label><input class="input" name="phone" value="${esc(state.settings.phone)}" /></div>
                  <div class="field"><label>WhatsApp Number (with 91)</label><input class="input" name="whatsapp" value="${esc(state.settings.whatsapp)}" /></div>
                </div>
                <div class="field-row">
                  <div class="field"><label>Merchant UPI ID</label><input class="input" name="upiId" value="${esc(state.settings.upiId)}" /></div>
                  <div class="field"><label>Admin PIN</label><input class="input" name="adminPin" value="${esc(state.settings.adminPin)}" /></div>
                </div>
                <div class="field-row">
                  <div class="field"><label>Urdauli Delivery (₹)</label><input class="input" type="number" name="deliveryLocal" value="${state.settings.deliveryLocal}" /></div>
                  <div class="field"><label>1–8 km Delivery (₹)</label><input class="input" type="number" name="deliveryNear" value="${state.settings.deliveryNear}" /></div>
                </div>
                <div class="field-row">
                  <div class="field"><label>Sitapur 8–20 km (₹)</label><input class="input" type="number" name="deliverySitapur" value="${state.settings.deliverySitapur}" /></div>
                  <div class="field"><label>20+ km Delivery (₹)</label><input class="input" type="number" name="deliveryFar" value="${state.settings.deliveryFar}" /></div>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;">
                  <button type="submit" class="btn btn-primary">Save Settings</button>
                  <button type="button" class="btn btn-danger" data-action="reset-demo">Reset Demo Data</button>
                </div>
              </form>
            </div>` : ''}
        </section>
      </div>`;
  }

  function renderCartDrawer() {
    if (!state.cartOpen) return '';
    const totals = getCartTotals();
    const s = state.settings;
    const upiUri = `upi://pay?pa=${encodeURIComponent(s.upiId)}&pn=${encodeURIComponent(s.upiName || s.shopNameEn)}&am=${totals.total}&cu=INR&tn=${encodeURIComponent('Order Golu Brothers')}`;
    return `
      <div class="overlay" data-overlay="cart">
        <aside class="drawer" role="dialog" aria-label="${esc(t('yourCart'))}">
          <div class="drawer-head">
            <h3>${esc(t('yourCart'))} (${totals.count})</h3>
            <button class="icon-close" data-action="close-cart" aria-label="Close">×</button>
          </div>
          <div class="drawer-body">
            ${!state.cart.length ? `
              <div class="empty-state">
                <p>${esc(t('emptyCart'))}</p>
                <button class="btn btn-primary btn-sm" data-nav="catalog">${esc(t('heroShopBtn'))}</button>
              </div>` : `
              <div style="margin-bottom:16px;">
                ${state.cart.map((it) => `
                  <div class="cart-item">
                    <img class="cart-thumb" src="${esc(imgSrc(it.image))}" alt="" />
                    <div class="cart-info">
                      <div class="cart-name">${esc(state.lang === 'hi' ? it.nameHi : it.nameEn)}</div>
                      <div class="cart-meta">${it.variant ? esc(it.variant) + ' • ' : ''}${fmtINR(it.price)} / ${esc(state.lang === 'hi' ? it.unitHi : it.unitEn)}</div>
                    </div>
                    <div class="cart-right">
                      <div style="font-weight:800;font-size:13.5px;font-variant-numeric:tabular-nums;">${fmtINR(it.price * it.qty)}</div>
                      <div class="qty-control">
                        <button class="qty-btn" data-qty-dec="${esc(it.id)}::${esc(it.variant || '')}">−</button>
                        <span class="qty-val">${it.qty}</span>
                        <button class="qty-btn" data-qty-inc="${esc(it.id)}::${esc(it.variant || '')}">+</button>
                      </div>
                    </div>
                  </div>`).join('')}
              </div>

              <div class="field">
                <label>${esc(t('fulfillment'))}</label>
                <div class="pay-options">
                  <button type="button" class="pay-card ${state.checkout.fulfillment === 'delivery' ? 'active' : ''}" data-fulfill="delivery">
                    <div class="pay-card-title">${esc(state.lang === 'hi' ? 'साइट डिलीवरी' : 'Site Delivery')}</div>
                    <div class="pay-card-desc">${esc(state.lang === 'hi' ? 'ट्रैक्टर / डंपर से' : 'Tractor / Dumper')}</div>
                  </button>
                  <button type="button" class="pay-card ${state.checkout.fulfillment === 'pickup' ? 'active' : ''}" data-fulfill="pickup">
                    <div class="pay-card-title">${esc(state.lang === 'hi' ? 'दुकान से पिकअप' : 'Shop Pickup')}</div>
                    <div class="pay-card-desc">${esc(state.lang === 'hi' ? 'उरदौली — मुफ़्त' : 'Urdauli — Free')}</div>
                  </button>
                </div>
              </div>

              ${state.checkout.fulfillment === 'delivery' ? `
                <div class="field">
                  <label for="co-zone">${esc(t('zoneLabel'))}</label>
                  <select class="select" id="co-zone" data-co="zone">
                    <option value="local" ${state.checkout.zone === 'local' ? 'selected' : ''}>${esc(t('zoneLocal'))} — ${Number(s.deliveryLocal) === 0 ? esc(t('free')) : fmtINR(s.deliveryLocal)}</option>
                    <option value="near" ${state.checkout.zone === 'near' ? 'selected' : ''}>${esc(t('zoneNear'))} — ${fmtINR(s.deliveryNear)}</option>
                    <option value="sitapur" ${state.checkout.zone === 'sitapur' ? 'selected' : ''}>${esc(t('zoneSitapur'))} — ${fmtINR(s.deliverySitapur)}</option>
                    <option value="far" ${state.checkout.zone === 'far' ? 'selected' : ''}>${esc(t('zoneFar'))} — ${fmtINR(s.deliveryFar)}</option>
                  </select>
                </div>` : ''}

              <form id="checkout-form">
                <div style="font-weight:800;font-size:13.5px;margin:14px 0 8px;">${esc(t('custDetails'))}</div>
                <div class="field"><label>${esc(t('custName'))} *</label><input class="input" required data-co="name" value="${esc(state.checkout.name)}" placeholder="${state.lang === 'hi' ? 'जैसे: राम कुमार वर्मा' : 'e.g. Ram Kumar Verma'}" /></div>
                <div class="field"><label>${esc(t('custPhone'))} *</label><input class="input" required type="tel" pattern="[0-9]{10}" maxlength="10" data-co="phone" value="${esc(state.checkout.phone)}" placeholder="98XXXXXXXX" /></div>
                ${state.checkout.fulfillment === 'delivery' ? `<div class="field"><label>${esc(t('custAddress'))} *</label><input class="input" required data-co="address" value="${esc(state.checkout.address)}" placeholder="${state.lang === 'hi' ? 'गाँव, लैंडमार्क, सीतापुर' : 'Village, landmark, Sitapur'}" /></div>` : ''}
                <div class="field"><label>${esc(t('custNotes'))}</label><input class="input" data-co="notes" value="${esc(state.checkout.notes)}" /></div>

                <div class="field">
                  <label>${esc(t('paymentMode'))}</label>
                  <div class="pay-options">
                    <button type="button" class="pay-card ${state.checkout.paymentMode === 'cod' ? 'active' : ''}" data-pay="cod">
                      <div class="pay-card-title">${esc(t('payCod'))}</div>
                      <div class="pay-card-desc">${esc(t('payCodDesc'))}</div>
                    </button>
                    <button type="button" class="pay-card ${state.checkout.paymentMode === 'upi' ? 'active' : ''}" data-pay="upi">
                      <div class="pay-card-title">${esc(t('payUpi'))}</div>
                      <div class="pay-card-desc">${esc(t('payUpiDesc'))}</div>
                    </button>
                  </div>
                </div>

                ${state.checkout.paymentMode === 'upi' ? `
                  <div class="upi-box">
                    <div style="font-size:12.5px;font-weight:700;">${esc(t('upiTitle'))}</div>
                    <div class="qr-wrap">${renderUpiQrSvg(upiUri)}</div>
                    <div style="font-size:13px;font-weight:800;margin-bottom:8px;">${esc(s.upiId)} • ${fmtINR(totals.total)}</div>
                    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:10px;">
                      <button type="button" class="btn btn-outline btn-sm" data-action="copy-upi">${esc(t('copyUpi'))}</button>
                      <a class="btn btn-dark btn-sm" href="${esc(upiUri)}">${esc(t('openUpiApp'))}</a>
                    </div>
                    <input class="input" data-co="utr" value="${esc(state.checkout.utr)}" placeholder="${esc(t('utrLabel'))}" style="font-size:12.5px;" />
                    <div style="font-size:11px;color:var(--ink-muted);margin-top:6px;">${esc(t('demoPayNote'))}</div>
                  </div>` : ''}
              </form>
            `}
          </div>
          ${state.cart.length ? `
            <div class="drawer-foot">
              <div class="sum-row"><span>${esc(t('subtotal'))}</span><span>${fmtINR(totals.subtotal)}</span></div>
              <div class="sum-row"><span>${esc(t('deliveryFee'))}</span><span>${totals.deliveryFee === 0 ? esc(t('free')) : fmtINR(totals.deliveryFee)}</span></div>
              <div class="sum-grand"><span>${esc(t('grandTotal'))}</span><span>${fmtINR(totals.total)}</span></div>
              <div style="display:grid;grid-template-columns:1fr;gap:8px;margin-top:12px;">
                <button type="submit" form="checkout-form" class="btn btn-primary btn-block">${esc(t('placeOrder'))} — ${fmtINR(totals.total)}</button>
                <a class="btn btn-whatsapp btn-block" href="${esc(buildWhatsappUrl(null))}" target="_blank" rel="noopener">${ICONS.wa} ${esc(t('orderOnWa'))}</a>
              </div>
            </div>` : ''}
        </aside>
      </div>`;
  }

  function renderOrderConfirmModal() {
    if (!state.confirmedOrderId) return '';
    const o = state.orders.find((x) => x.id === state.confirmedOrderId);
    if (!o) return '';
    return `
      <div class="overlay overlay-center" data-overlay="confirm">
        <div class="modal">
          <div class="drawer-head">
            <h3>${esc(t('orderSuccess'))}</h3>
            <button class="icon-close" data-action="close-confirm">×</button>
          </div>
          <div class="drawer-body" style="text-align:center;">
            <div style="width:52px;height:52px;border-radius:999px;background:var(--green-soft);color:var(--green);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;margin:4px auto 12px;">✓</div>
            <div style="font-size:12.5px;color:var(--ink-muted);font-weight:700;">${esc(t('orderIdLabel'))}</div>
            <div style="font-size:24px;font-weight:800;margin-bottom:6px;">${esc(o.id)}</div>
            <p style="margin:0 0 16px;font-size:13.5px;color:var(--ink-soft);">${fmtINR(o.total)} • ${o.paymentMode === 'upi' ? 'Online / UPI' : 'Cash on Delivery'}</p>
            <div style="display:grid;gap:8px;">
              <a class="btn btn-whatsapp btn-block" href="${esc(buildWhatsappUrl(o))}" target="_blank" rel="noopener">${ICONS.wa} ${esc(t('orderOnWa'))}</a>
              <button class="btn btn-dark btn-block" data-invoice="${esc(o.id)}">${ICONS.print} ${esc(t('viewInvoice'))}</button>
              <button class="btn btn-outline btn-block" data-track-jump="${esc(o.id)}">${esc(t('navTrack'))}</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderInvoiceModal() {
    if (!state.invoiceOrderId || !canViewOrder(state.invoiceOrderId)) return '';
    const o = state.orders.find((x) => x.id === state.invoiceOrderId);
    if (!o) return '';
    const s = state.settings;
    return `
      <div class="overlay overlay-center" data-overlay="invoice">
        <div class="modal modal-wide" role="dialog" aria-modal="true">
          <div class="drawer-head no-print">
            <h3>${esc(t('viewInvoice'))} — ${esc(o.id)}</h3>
            <button class="icon-close" data-action="close-invoice">×</button>
          </div>
          <div class="drawer-body">
            <div class="invoice-box">
              <div class="invoice-head">
                <div>
                  <div style="font-size:20px;font-weight:800;">${esc(s.shopNameEn)}</div>
                  <div style="font-size:13px;color:var(--ink-soft);">${esc(s.shopNameHi)}</div>
                  <div style="font-size:12.5px;color:var(--ink-muted);margin-top:4px;">${esc(s.addressEn)}<br/>Phone: +91 ${esc(s.phone)}</div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--ink-muted);">ORDER SLIP / ESTIMATE</div>
                  <div style="font-size:18px;font-weight:800;">${esc(o.id)}</div>
                  <div style="font-size:12px;color:var(--ink-muted);">${new Date(o.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:14px;font-size:13px;">
                <div><b>Customer:</b> ${esc(o.customerName)}<br/><b>Mobile:</b> +91 ${esc(o.phone)}<br/><b>Site:</b> ${esc(o.address || 'Self Pickup — Urdauli')}</div>
                <div><b>Payment:</b> ${o.paymentMode === 'upi' ? 'Online / UPI' : 'Cash on Delivery'} (${esc(o.paymentStatus.toUpperCase())})${o.utr ? `<br/><b>UTR:</b> ${esc(o.utr)}` : ''}<br/><b>Status:</b> ${esc(t('status_' + o.status))}</div>
              </div>
              <table>
                <thead><tr><th>#</th><th>Material</th><th>Qty</th><th>Rate</th><th style="text-align:right;">Amount</th></tr></thead>
                <tbody>
                  ${o.items.map((it, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td>${esc(it.nameEn)}${it.variant ? ` (${esc(it.variant)})` : ''}</td>
                      <td>${it.qty} ${esc(it.unitEn)}</td>
                      <td>${fmtINR(it.price)}</td>
                      <td style="text-align:right;font-weight:700;">${fmtINR(it.qty * it.price)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
              <div style="max-width:260px;margin-left:auto;margin-top:14px;">
                <div class="sum-row"><span>Subtotal</span><span>${fmtINR(o.subtotal)}</span></div>
                <div class="sum-row"><span>Delivery</span><span>${o.deliveryFee === 0 ? 'FREE' : fmtINR(o.deliveryFee)}</span></div>
                <div class="sum-grand"><span>Total</span><span>${fmtINR(o.total)}</span></div>
              </div>
              <div style="margin-top:20px;padding-top:10px;border-top:1px dashed var(--border-strong);font-size:11.5px;color:var(--ink-muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                <span>Thank you for choosing ${esc(s.shopNameEn)}!</span>
                <span>For support: +91 ${esc(s.phone)}</span>
              </div>
            </div>
          </div>
          <div class="drawer-foot no-print" style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;">
            <a class="btn btn-whatsapp btn-sm" href="${esc(buildWhatsappUrl(o))}" target="_blank" rel="noopener">${ICONS.wa} Share on WhatsApp</a>
            <button class="btn btn-primary btn-sm" data-action="print-invoice">${ICONS.print} ${esc(t('printBill'))}</button>
          </div>
        </div>
      </div>`;
  }

  function renderAddProductModal() {
    if (!state.addProdModal) return '';
    return `
      <div class="overlay overlay-center" data-overlay="addprod">
        <div class="modal">
          <div class="drawer-head">
            <h3>${esc(t('addProductBtn'))}</h3>
            <button class="icon-close" data-action="close-add-prod">×</button>
          </div>
          <form id="add-prod-form" class="drawer-body">
            <div class="field"><label>Name (English) *</label><input class="input" name="nameEn" required placeholder="e.g. White Cement Putty (20kg)" /></div>
            <div class="field"><label>Name (Hindi) *</label><input class="input" name="nameHi" required placeholder="जैसे: वॉल पुट्टी (20 किलो)" /></div>
            <div class="field-row">
              <div class="field"><label>Category</label>
                <select class="select" name="category">
                  <option value="steel">Sariya / Steel</option>
                  <option value="cement">Cement</option>
                  <option value="aggregate">Gitti & Sand</option>
                  <option value="bricks">Bricks & Wire</option>
                </select>
              </div>
              <div class="field"><label>Price (₹) *</label><input class="input" name="price" type="number" min="1" required /></div>
            </div>
            <div class="field-row">
              <div class="field"><label>Unit (EN)</label><input class="input" name="unitEn" value="bag" required /></div>
              <div class="field"><label>Unit (HI)</label><input class="input" name="unitHi" value="बोरी" required /></div>
            </div>
            <div class="field"><label>Description</label><input class="input" name="descEn" placeholder="Short quality description..." /></div>
            <div class="field"><label>Image</label>
              <select class="select" name="image">
                <option value="assets/cement.jpg">Cement Bags</option>
                <option value="assets/sariya.jpg">TMT Sariya</option>
                <option value="assets/gitti.jpg">Gitti Stone</option>
                <option value="assets/maurang.jpg">Maurang Sand</option>
                <option value="assets/balu.jpg">Balu Sand</option>
                <option value="assets/bricks.jpg">Red Bricks</option>
                <option value="assets/wire.jpg">Binding Wire</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-block">Add Material</button>
          </form>
        </div>
      </div>`;
  }

  function renderFooter() {
    const s = state.settings;
    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <h4>${esc(state.lang === 'hi' ? s.shopNameHi : s.shopNameEn)}</h4>
              <p>${esc(state.lang === 'hi' ? s.addressHi : s.addressEn)}</p>
              <p>${esc(t('hoursLabel'))}: ${esc(state.lang === 'hi' ? s.hoursHi : s.hoursEn)}</p>
              <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
                <a class="btn btn-whatsapp btn-sm" href="${esc(buildWhatsappUrl(null))}" target="_blank" rel="noopener">${ICONS.wa} WhatsApp</a>
                <a class="btn hero-ghost btn-sm" href="tel:+91${esc(s.phone)}">${ICONS.phone} +91 ${esc(s.phone)}</a>
              </div>
            </div>
            <div>
              <h4>${esc(t('quickLinks'))}</h4>
              <ul style="list-style:none;padding:0;margin:0;">
                <li><button class="nav-btn" style="color:inherit;padding:3px 0;" data-nav="catalog">${esc(t('navCatalog'))}</button></li>
                <li><button class="nav-btn" style="color:inherit;padding:3px 0;" data-nav="calc">${esc(t('navCalc'))}</button></li>
                <li><button class="nav-btn" style="color:inherit;padding:3px 0;" data-nav="track">${esc(t('navTrack'))}</button></li>
                <li><button class="nav-btn" style="color:inherit;padding:3px 0;" data-nav="admin">${esc(t('navAdmin'))}</button></li>
              </ul>
            </div>
            <div>
              <h4>${esc(t('paymentMode'))}</h4>
              <p>Cash on Delivery (COD)<br/>UPI / QR (PhonePe, GPay, Paytm)<br/>WhatsApp Direct Order</p>
              <p style="font-size:11.5px;color:rgba(255,255,255,0.62);margin-top:8px;">${esc(t('footerNote'))}</p>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} ${esc(s.shopNameEn)}, Urdauli, Sitapur.</span>
            <span>UPI: ${esc(s.upiId)}</span>
          </div>
        </div>
      </footer>`;
  }

  function renderMobileNav() {
    return `
      <nav class="mobile-nav" aria-label="Mobile navigation">
        <button class="mnav-btn ${state.view === 'home' ? 'active' : ''}" data-nav="home">${ICONS.home}<span>${esc(t('navHome'))}</span></button>
        <button class="mnav-btn ${state.view === 'catalog' ? 'active' : ''}" data-nav="catalog">${ICONS.grid}<span>${esc(t('navCatalog'))}</span></button>
        <button class="mnav-btn ${state.view === 'calc' ? 'active' : ''}" data-nav="calc">${ICONS.calc}<span>${esc(t('navCalc'))}</span></button>
        <button class="mnav-btn ${state.view === 'track' ? 'active' : ''}" data-nav="track">${ICONS.truck}<span>${esc(t('navTrack'))}</span></button>
        <button class="mnav-btn ${state.view === 'admin' ? 'active' : ''}" data-nav="admin">${ICONS.settings}<span>${esc(t('navAdmin'))}</span></button>
      </nav>`;
  }

  function render() {
    const app = document.getElementById('app');
    let mainHtml = '';
    if (state.view === 'home') mainHtml = renderHomeView();
    else if (state.view === 'catalog') mainHtml = `<div class="container">${renderCatalogSection(true)}</div>`;
    else if (state.view === 'calc') mainHtml = renderCalcView();
    else if (state.view === 'track') mainHtml = renderTrackView();
    else if (state.view === 'admin') mainHtml = renderAdminView();

    document.documentElement.lang = state.lang;
    app.innerHTML = `
      ${renderTicker()}
      ${renderHeader()}
      <main>${mainHtml}</main>
      ${renderFooter()}
      ${renderMobileNav()}
      ${renderCartDrawer()}
      ${renderOrderConfirmModal()}
      ${renderInvoiceModal()}
      ${renderAddProductModal()}
    `;
    renderToastOnly();
  }

  // Event delegation
  document.addEventListener('click', (e) => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) {
      state.view = navEl.getAttribute('data-nav');
      state.cartOpen = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    const langEl = e.target.closest('[data-lang]');
    if (langEl) {
      state.lang = langEl.getAttribute('data-lang');
      localStorage.setItem(STORAGE_KEYS.lang, state.lang);
      render();
      return;
    }

    const catEl = e.target.closest('[data-cat]');
    if (catEl) {
      state.category = catEl.getAttribute('data-cat');
      render();
      return;
    }

    const varEl = e.target.closest('[data-variant]');
    if (varEl) {
      const [id, idx] = varEl.getAttribute('data-variant').split(':');
      state.selectedVariants[id] = Number(idx);
      render();
      return;
    }

    const addEl = e.target.closest('[data-add]');
    if (addEl) {
      const [id, label] = addEl.getAttribute('data-add').split('::');
      addToCart(id, label);
      return;
    }

    const decEl = e.target.closest('[data-qty-dec]');
    if (decEl) {
      const [id, label] = decEl.getAttribute('data-qty-dec').split('::');
      updateCartQty(id, label, -1);
      return;
    }

    const incEl = e.target.closest('[data-qty-inc]');
    if (incEl) {
      const [id, label] = incEl.getAttribute('data-qty-inc').split('::');
      updateCartQty(id, label, 1);
      return;
    }

    const calcModeEl = e.target.closest('[data-calc-mode]');
    if (calcModeEl) {
      state.calc.mode = calcModeEl.getAttribute('data-calc-mode');
      render();
      return;
    }

    const fulEl = e.target.closest('[data-fulfill]');
    if (fulEl) {
      state.checkout.fulfillment = fulEl.getAttribute('data-fulfill');
      render();
      return;
    }

    const payEl = e.target.closest('[data-pay]');
    if (payEl) {
      state.checkout.paymentMode = payEl.getAttribute('data-pay');
      render();
      return;
    }

    const trackJump = e.target.closest('[data-track-jump]');
    if (trackJump) {
      const targetId = trackJump.getAttribute('data-track-jump');
      const ord = state.orders.find((x) => x.id === targetId);
      if (ord && canViewOrder(ord.id)) {
        state.trackId = ord.id;
        state.trackPhone = normalizePhone(ord.phone);
        state.trackSearched = true;
        state.trackError = '';
      }
      state.confirmedOrderId = null;
      state.view = 'track';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    const invEl = e.target.closest('[data-invoice]');
    if (invEl) {
      const targetId = invEl.getAttribute('data-invoice');
      if (canViewOrder(targetId)) {
        state.invoiceOrderId = targetId;
        state.confirmedOrderId = null;
        render();
      }
      return;
    }

    const atabEl = e.target.closest('[data-atab]');
    if (atabEl) {
      state.adminTab = atabEl.getAttribute('data-atab');
      render();
      return;
    }

    const ofEl = e.target.closest('[data-ofilter]');
    if (ofEl) {
      state.adminOrderFilter = ofEl.getAttribute('data-ofilter');
      render();
      return;
    }

    const saveProdEl = e.target.closest('[data-save-prod]');
    if (saveProdEl) {
      const id = saveProdEl.getAttribute('data-save-prod');
      const p = state.products.find((x) => x.id === id);
      if (p) {
        const priceEl = document.getElementById('adm-price-' + id);
        const stockEl = document.getElementById('adm-stock-' + id);
        const nextPrice = Math.max(1, Number(priceEl.value) || p.price);
        const diff = nextPrice - p.price;
        p.price = nextPrice;
        if (p.variants && p.variants.length) {
          p.variants = p.variants.map((v) => ({ ...v, price: Math.max(1, v.price + diff) }));
        }
        p.stock = stockEl.value;
        saveJson(STORAGE_KEYS.products, state.products);
        showToast(state.lang === 'hi' ? 'रेट अपडेट हो गया!' : 'Rate & stock updated!');
        render();
      }
      return;
    }

    const delProdEl = e.target.closest('[data-del-prod]');
    if (delProdEl) {
      const id = delProdEl.getAttribute('data-del-prod');
      state.products = state.products.filter((x) => x.id !== id);
      saveJson(STORAGE_KEYS.products, state.products);
      showToast(state.lang === 'hi' ? 'सामग्री हटा दी गई' : 'Material removed');
      render();
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      const act = actionEl.getAttribute('data-action');
      if (act === 'open-cart') { state.cartOpen = true; render(); }
      else if (act === 'close-cart') { state.cartOpen = false; render(); }
      else if (act === 'close-confirm') { state.confirmedOrderId = null; render(); }
      else if (act === 'close-invoice') { state.invoiceOrderId = null; render(); }
      else if (act === 'print-invoice') { window.print(); }
      else if (act === 'open-add-prod') { state.addProdModal = true; render(); }
      else if (act === 'close-add-prod') { state.addProdModal = false; render(); }
      else if (act === 'admin-logout') { state.adminUnlocked = false; render(); }
      else if (act === 'clear-track') {
        state.trackId = '';
        state.trackPhone = '';
        state.trackSearched = false;
        state.trackError = '';
        state.verifiedOrderIds = [];
        state.invoiceOrderId = null;
        render();
      }
      else if (act === 'dismiss-pwa') { state.showPwaBanner = false; render(); }
      else if (act === 'install-pwa') {
        if (state.pwaPrompt) {
          state.pwaPrompt.prompt();
          state.pwaPrompt.userChoice.finally(() => { state.pwaPrompt = null; state.showPwaBanner = false; render(); });
        }
      }
      else if (act === 'copy-upi') {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(state.settings.upiId).catch(() => {});
        }
        showToast((state.lang === 'hi' ? 'UPI कॉपी हुआ: ' : 'Copied UPI: ') + state.settings.upiId);
      }
      else if (act === 'add-estimate') {
        const est = computeEstimate();
        est.rows.forEach((r) => {
          const p = state.products.find((x) => x.id === r.id);
          if (p) {
            const ex = getCartItem(p.id, r.variant);
            if (ex) ex.qty += r.qty;
            else state.cart.push({
              id: p.id, nameEn: p.nameEn, nameHi: p.nameHi, image: p.image,
              variant: r.variant, price: r.price, unitEn: p.unitEn, unitHi: p.unitHi,
              step: p.step || 1, minQty: p.minQty || 1, qty: r.qty
            });
          }
        });
        saveJson(STORAGE_KEYS.cart, state.cart);
        state.cartOpen = true;
        showToast(state.lang === 'hi' ? 'अनुमानित सामग्री कार्ट में जोड़ी गई!' : 'Estimated materials added to cart!');
        render();
      }
      else if (act === 'reset-demo') {
        state.settings = clone(window.GB_DEFAULT_SETTINGS);
        state.products = clone(window.GB_DEFAULT_PRODUCTS);
        state.orders = clone(window.GB_DEMO_ORDERS);
        state.cart = [];
        saveJson(STORAGE_KEYS.settings, state.settings);
        saveJson(STORAGE_KEYS.products, state.products);
        saveJson(STORAGE_KEYS.orders, state.orders);
        saveJson(STORAGE_KEYS.cart, state.cart);
        showToast('Demo data restored!');
        render();
      }
      return;
    }

    // Backdrop click close
    if (e.target.hasAttribute('data-overlay')) {
      const ov = e.target.getAttribute('data-overlay');
      if (ov === 'cart') state.cartOpen = false;
      if (ov === 'confirm') state.confirmedOrderId = null;
      if (ov === 'invoice') state.invoiceOrderId = null;
      if (ov === 'addprod') state.addProdModal = false;
      render();
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.id === 'catalog-search') {
      state.search = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = document.getElementById('catalog-search');
      if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
      return;
    }
    const coField = e.target.getAttribute('data-co');
    if (coField) {
      state.checkout[coField] = e.target.value;
      return;
    }
    const calcField = e.target.getAttribute('data-calc-field');
    if (calcField && e.target.tagName === 'INPUT') {
      state.calc[calcField] = e.target.value;
      const val = e.target.value;
      const id = e.target.id;
      const pos = e.target.selectionStart;
      render();
      const el = document.getElementById(id);
      if (el) { el.focus(); el.value = val; try { el.setSelectionRange(pos, pos); } catch (_) {} }
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'catalog-sort') {
      state.sort = e.target.value;
      render();
      return;
    }
    const calcField = e.target.getAttribute('data-calc-field');
    if (calcField) {
      state.calc[calcField] = e.target.value;
      render();
      return;
    }
    const coField = e.target.getAttribute('data-co');
    if (coField === 'zone') {
      state.checkout.zone = e.target.value;
      render();
      return;
    }
    const ordSt = e.target.getAttribute('data-order-status');
    if (ordSt) {
      const o = state.orders.find((x) => x.id === ordSt);
      if (o) {
        o.status = e.target.value;
        saveJson(STORAGE_KEYS.orders, state.orders);
        showToast('Order status updated!');
        render();
      }
      return;
    }
    const ordPay = e.target.getAttribute('data-order-pay');
    if (ordPay) {
      const o = state.orders.find((x) => x.id === ordPay);
      if (o) {
        o.paymentStatus = e.target.value;
        saveJson(STORAGE_KEYS.orders, state.orders);
        showToast('Payment status updated!');
        render();
      }
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'track-form') {
      e.preventDefault();
      const idVal = (document.getElementById('track-id-input').value || '').trim();
      const phoneVal = normalizePhone(document.getElementById('track-phone-input').value || '');
      state.trackId = idVal;
      state.trackPhone = phoneVal;
      if (!idVal || phoneVal.length !== 10) {
        state.trackError = t('trackNeedBoth');
        state.trackSearched = false;
        render();
        return;
      }
      state.trackError = '';
      state.trackSearched = true;
      const found = state.orders.find((o) =>
        String(o.id || '').toLowerCase() === idVal.toLowerCase() &&
        normalizePhone(o.phone) === phoneVal
      );
      if (found && !state.verifiedOrderIds.includes(found.id)) {
        state.verifiedOrderIds.push(found.id);
      }
      render();
      return;
    }

    if (e.target.id === 'admin-pin-form') {
      e.preventDefault();
      const pin = document.getElementById('admin-pin-input').value.trim();
      if (pin === String(state.settings.adminPin || '1234')) {
        state.adminUnlocked = true;
        state.adminPinError = '';
      } else {
        state.adminPinError = t('adminWrongPin');
      }
      render();
      return;
    }

    if (e.target.id === 'checkout-form') {
      e.preventDefault();
      if (!state.cart.length) return;
      const totals = getCartTotals();
      const nextNum = 1043 + state.orders.length;
      const orderId = `GB-2026-${nextNum}`;
      const newOrder = {
        id: orderId,
        createdAt: new Date().toISOString(),
        customerName: state.checkout.name.trim(),
        phone: normalizePhone(state.checkout.phone.trim()),
        address: state.checkout.fulfillment === 'pickup' ? state.settings.addressEn : state.checkout.address.trim(),
        fulfillment: state.checkout.fulfillment,
        zone: state.checkout.zone,
        deliveryFee: totals.deliveryFee,
        paymentMode: state.checkout.paymentMode,
        paymentStatus: state.checkout.paymentMode === 'upi' && state.checkout.utr.trim() ? 'paid' : 'pending',
        utr: state.checkout.utr.trim(),
        status: 'pending',
        notes: state.checkout.notes.trim(),
        items: clone(state.cart),
        subtotal: totals.subtotal,
        total: totals.total
      };
      state.orders.unshift(newOrder);
      if (!state.verifiedOrderIds.includes(orderId)) state.verifiedOrderIds.push(orderId);
      state.cart = [];
      state.checkout.utr = '';
      state.cartOpen = false;
      state.confirmedOrderId = orderId;
      saveJson(STORAGE_KEYS.orders, state.orders);
      saveJson(STORAGE_KEYS.cart, state.cart);
      render();
      return;
    }

    if (e.target.id === 'add-prod-form') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const price = Math.max(1, Number(fd.get('price')) || 100);
      const newProd = {
        id: 'mat-' + Date.now(),
        category: fd.get('category'),
        image: fd.get('image'),
        nameEn: fd.get('nameEn').trim(),
        nameHi: fd.get('nameHi').trim(),
        descEn: (fd.get('descEn') || 'Quality building material available at Urdauli yard.').trim(),
        descHi: (fd.get('descEn') || 'उरदौली गोदाम पर उपलब्ध गुणवत्तायुक्त बिल्डिंग मटेरियल।').trim(),
        unitEn: fd.get('unitEn').trim(),
        unitHi: fd.get('unitHi').trim(),
        price,
        minQty: 1,
        step: 1,
        stock: 'in',
        featured: false,
        variants: []
      };
      state.products.push(newProd);
      state.addProdModal = false;
      saveJson(STORAGE_KEYS.products, state.products);
      showToast('New material added!');
      render();
      return;
    }

    if (e.target.id === 'settings-form') {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.settings = {
        ...state.settings,
        shopNameEn: fd.get('shopNameEn').trim(),
        shopNameHi: fd.get('shopNameHi').trim(),
        addressEn: fd.get('addressEn').trim(),
        addressHi: fd.get('addressHi').trim(),
        phone: fd.get('phone').trim(),
        whatsapp: fd.get('whatsapp').trim(),
        upiId: fd.get('upiId').trim(),
        adminPin: fd.get('adminPin').trim() || '1234',
        deliveryLocal: Number(fd.get('deliveryLocal')) || 0,
        deliveryNear: Number(fd.get('deliveryNear')) || 0,
        deliverySitapur: Number(fd.get('deliverySitapur')) || 0,
        deliveryFar: Number(fd.get('deliveryFar')) || 0
      };
      saveJson(STORAGE_KEYS.settings, state.settings);
      showToast('Shop settings saved!');
      render();
    }
  });

  // PWA install prompt & service worker registration (skipped in file:// / inline preview)
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.pwaPrompt = e;
    state.showPwaBanner = true;
    render();
  });

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  render();
})();
