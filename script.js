// Bedan Colchões — Loja Online, Preços & Promoções Editáveis pelo Dono & Pagamento Pix

document.addEventListener('DOMContentLoaded', () => {
  const PIX_STORAGE_KEY = 'bedan_pix_override_v1';
  const PROMO_STORAGE_KEY = 'bedan_promo_override_v1';
  const CART_STORAGE_KEY = 'bedan_cart_v1';

  const DEFAULT_PROMO_CONFIG = {
    campanhaAtiva: false,
    campanhaSelo: 'PROMOÇÃO BEDAN',
    campanhaTexto: 'Condições especiais por tempo limitado • Entrega Grátis no Vale e Litoral SC',
    descontoGeralPercent: 0,
    parcelasMax: 12,
    produtos: {
      provenca: {
        Casal: { normal: 3190, promo: null },
        Queen: { normal: 3690, promo: null },
        King: { normal: 4290, promo: null },
      },
      'encaixe-led': {
        Casal: { normal: 3490, promo: null },
        Queen: { normal: 3990, promo: null },
        King: { normal: 4650, promo: null },
      },
      siena: {
        Solteiro: { normal: 1490, promo: null },
        Casal: { normal: 1990, promo: null },
        Queen: { normal: 2450, promo: null },
        King: { normal: 2990, promo: null },
      },
      ortopedico: {
        Solteiro: { normal: 1290, promo: null },
        Casal: { normal: 1690, promo: null },
        Queen: { normal: 2150, promo: null },
      },
      bau: {
        Solteiro: { normal: 849, promo: null },
        Casal: { normal: 1190, promo: null },
        Queen: { normal: 1390, promo: null },
        King: { normal: 1690, promo: null },
      },
      travesseiro: {
        '1 Unidade': { normal: 139.9, promo: null },
        'Kit 2 Un.': { normal: 259.9, promo: null },
      },
    },
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getPixConfig() {
    const base = Object.assign(
      {
        chave: '+5547999088067',
        tipoChave: 'Telefone (exemplo)',
        recebedor: 'BEDAN COLCHOES',
        cidade: 'POUSO REDONDO',
        whatsappPedidos: '5547999088067',
        descontoPixPercent: 0,
        modoDemonstracao: true,
      },
      window.BEDAN_PIX_CONFIG || {}
    );

    try {
      const saved = JSON.parse(localStorage.getItem(PIX_STORAGE_KEY) || 'null');
      if (saved && saved.chave) {
        return Object.assign(base, saved);
      }
    } catch (_) {}
    return base;
  }

  function getBasePromoConfig() {
    const merged = deepClone(DEFAULT_PROMO_CONFIG);
    if (window.BEDAN_PROMO_CONFIG) {
      Object.assign(merged, window.BEDAN_PROMO_CONFIG);
      if (window.BEDAN_PROMO_CONFIG.produtos) {
        merged.produtos = deepClone(DEFAULT_PROMO_CONFIG.produtos);
        Object.keys(window.BEDAN_PROMO_CONFIG.produtos).forEach((pid) => {
          merged.produtos[pid] = deepClone(window.BEDAN_PROMO_CONFIG.produtos[pid]);
        });
      }
    }
    return merged;
  }

  function getPromoConfig() {
    const base = getBasePromoConfig();
    try {
      const saved = JSON.parse(localStorage.getItem(PROMO_STORAGE_KEY) || 'null');
      if (saved && saved.produtos) {
        return Object.assign(base, saved);
      }
    } catch (_) {}
    return base;
  }

  function getWaBase() {
    const cfg = getPixConfig();
    const digits = String(cfg.whatsappPedidos || '5547999088067').replace(/\D/g, '');
    return `https://wa.me/${digits}?text=`;
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
  }

  // Calcula preço efetivo (normal vs promocional individual vs desconto geral %)
  function computeEffectivePrice(productId, size) {
    const promoCfg = getPromoConfig();
    const prodMap = promoCfg.produtos[productId] || {};
    const entry = prodMap[size] || { normal: 0, promo: null };
    const normal = Math.max(0, Number(entry.normal) || 0);
    const individualPromo = entry.promo !== null && entry.promo !== '' && Number(entry.promo) > 0 ? Number(entry.promo) : null;
    const globalPct = Math.max(0, Math.min(70, Number(promoCfg.descontoGeralPercent) || 0));

    let finalPrice = normal;
    let isPromo = false;

    if (individualPromo !== null && individualPromo < normal) {
      finalPrice = individualPromo;
      isPromo = true;
    } else if (globalPct > 0 && normal > 0) {
      finalPrice = Math.round(normal * (1 - globalPct / 100) * 100) / 100;
      isPromo = true;
    }

    const discountPct = isPromo && normal > 0 ? Math.round(((normal - finalPrice) / normal) * 100) : 0;
    const isPillow = productId === 'travesseiro';
    const maxParc = isPillow ? (size === 'Kit 2 Un.' ? 4 : 3) : Number(promoCfg.parcelasMax) || 12;
    const parcVal = finalPrice > 0 ? finalPrice / maxParc : 0;
    const parcText = `${maxParc}x de ${formatBRL(parcVal)}`;

    return {
      normal,
      price: finalPrice,
      isPromo,
      discountPct,
      parcText,
      isPillow,
    };
  }

  // Toast rápido
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3000);
  }

  // =========================================================================
  // GERADOR OFICIAL DE PIX BR CODE (EMV QRCPS-MPM + CRC16-CCITT)
  // =========================================================================
  function sanitizeAscii(str, maxLen) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9 ]/g, '')
      .trim()
      .toUpperCase()
      .slice(0, maxLen);
  }

  function tlv(id, value) {
    const v = String(value);
    const len = String(v.length).padStart(2, '0');
    return `${id}${len}${v}`;
  }

  function crc16ccitt(payload) {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function generatePixBrCode({ chave, recebedor, cidade, valor, txid }) {
    const cleanKey = String(chave || '').trim();
    const cleanName = sanitizeAscii(recebedor || 'BEDAN COLCHOES', 25) || 'BEDAN COLCHOES';
    const cleanCity = sanitizeAscii(cidade || 'POUSO REDONDO', 15) || 'POUSO REDONDO';
    const cleanTxid = String(txid || 'BEDAN').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';

    const merchantAccount = tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', cleanKey));
    const amountField = valor > 0 ? tlv('54', Number(valor).toFixed(2)) : '';
    const additionalData = tlv('62', tlv('05', cleanTxid));

    const partial =
      tlv('00', '01') +
      merchantAccount +
      tlv('52', '0000') +
      tlv('53', '986') +
      amountField +
      tlv('58', 'BR') +
      tlv('59', cleanName) +
      tlv('60', cleanCity) +
      additionalData +
      '6304';

    return partial + crc16ccitt(partial);
  }

  function renderQrSvg(payload, container) {
    if (!container) return;
    if (typeof window.qrcode === 'function') {
      const qr = window.qrcode(0, 'M');
      qr.addData(payload);
      qr.make();
      container.innerHTML = qr.createSvgTag({ scalable: true, margin: 2 });
    } else {
      container.innerHTML = '<small>QR Code indisponível</small>';
    }
  }

  // =========================================================================
  // 1. ANO NO RODAPÉ & PROGRESSO DE ROLAGEM
  // =========================================================================
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const progressBar = document.getElementById('scrollProgress');
  if (progressBar) {
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(100, (window.scrollY / maxScroll) * 100) : 0;
      progressBar.style.width = `${pct}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // =========================================================================
  // 2. MENU MOBILE
  // =========================================================================
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isExpanded));
      mobileNav.hidden = isExpanded;
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      });
    });
  }

  // =========================================================================
  // 3. CARRINHO DE COMPRAS
  // =========================================================================
  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    if (!Array.isArray(cart)) cart = [];
  } catch (_) {
    cart = [];
  }

  const cartTrigger = document.getElementById('cartTrigger');
  const cartCount = document.getElementById('cartCount');
  const cartBackdrop = document.getElementById('cartBackdrop');
  const cartDrawer = document.getElementById('cartDrawer');
  const closeCartBtn = document.getElementById('closeCart');
  const cartItemsEl = document.getElementById('cartItems');
  const cartFooterEl = document.getElementById('cartFooter');
  const cartTotalEl = document.getElementById('cartTotal');
  const proceedCheckoutBtn = document.getElementById('proceedCheckoutBtn');
  const clearCartBtn = document.getElementById('clearCartBtn');

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (_) {}
  }

  function getCartTotals() {
    const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    const cfg = getPixConfig();
    const discountPct = Number(cfg.descontoPixPercent) || 0;
    const discount = subtotal * (discountPct / 100);
    const total = Math.max(0, subtotal - discount);
    const count = cart.reduce((acc, item) => acc + item.qty, 0);
    return { subtotal, discountPct, discount, total, count };
  }

  function renderCart() {
    const { total, count, discountPct } = getCartTotals();
    if (cartCount) cartCount.textContent = String(count);
    if (!cartItemsEl || !cartFooterEl) return;

    if (cart.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <strong>Seu carrinho está vazio</strong>
          <p>Escolha um colchão, cama de encaixe, base ou travesseiro na coleção para finalizar sua compra pelo site.</p>
        </div>
      `;
      cartFooterEl.hidden = true;
      return;
    }

    cartFooterEl.hidden = false;
    cartItemsEl.innerHTML = cart
      .map(
        (item, idx) => `
        <div class="cart-item">
          <img src="${item.img}" alt="${item.name}" />
          <div class="cart-item-info">
            <strong>${item.name}</strong>
            <span class="cart-item-variant">${item.variant}</span>
            <div class="cart-item-bottom">
              <span class="cart-item-price">${formatBRL(item.price * item.qty)}</span>
              <div class="qty-control">
                <button type="button" data-qty-minus="${idx}" aria-label="Diminuir quantidade">−</button>
                <span>${item.qty}</span>
                <button type="button" data-qty-plus="${idx}" aria-label="Aumentar quantidade">+</button>
              </div>
            </div>
            <button type="button" class="cart-remove-btn" data-remove-idx="${idx}">Remover</button>
          </div>
        </div>
      `
      )
      .join('');

    if (cartTotalEl) {
      cartTotalEl.textContent = discountPct > 0 ? `${formatBRL(total)} (-${discountPct}% Pix)` : formatBRL(total);
    }

    cartItemsEl.querySelectorAll('[data-qty-minus]').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.qtyMinus);
        if (cart[i].qty > 1) cart[i].qty -= 1;
        else cart.splice(i, 1);
        saveCart();
        renderCart();
      });
    });

    cartItemsEl.querySelectorAll('[data-qty-plus]').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.qtyPlus);
        cart[i].qty += 1;
        saveCart();
        renderCart();
      });
    });

    cartItemsEl.querySelectorAll('[data-remove-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        cart.splice(Number(b.dataset.removeIdx), 1);
        saveCart();
        renderCart();
      });
    });
  }

  function addToCart(item, openDrawer = true) {
    const key = `${item.id}::${item.variant}`;
    const existing = cart.find((c) => `${c.id}::${c.variant}` === key);
    if (existing) {
      existing.qty += 1;
      existing.price = item.price;
    } else {
      cart.push({ ...item, qty: 1 });
    }
    saveCart();
    renderCart();

    if (cartCount) {
      cartCount.classList.add('bump');
      setTimeout(() => cartCount.classList.remove('bump'), 250);
    }
    showToast(`✓ Adicionado: ${item.name} (${item.variant})`);
    if (openDrawer) openCartDrawer();
  }

  function openCartDrawer() {
    if (!cartDrawer || !cartBackdrop) return;
    renderCart();
    cartBackdrop.hidden = false;
    cartDrawer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    if (!cartDrawer || !cartBackdrop) return;
    cartBackdrop.hidden = true;
    cartDrawer.hidden = true;
    document.body.style.overflow = '';
  }

  if (cartTrigger) cartTrigger.addEventListener('click', openCartDrawer);
  if (closeCartBtn) closeCartBtn.addEventListener('click', closeCartDrawer);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCartDrawer);
  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      cart = [];
      saveCart();
      renderCart();
    });
  }

  // =========================================================================
  // 4. RENDERIZAÇÃO DINÂMICA DE PREÇOS & PROMOÇÕES NOS CARDS E TOPO
  // =========================================================================
  const productCards = document.querySelectorAll('.product-card');
  const announcementBar = document.getElementById('announcementBar');
  const announcementBadge = document.getElementById('announcementBadge');
  const announcementText = document.getElementById('announcementText');
  const demoPriceNote = document.getElementById('demoPriceNote');

  function updateCardPricing(card) {
    const productId = card.dataset.id;
    const productName = card.dataset.name || 'Produto Bedan';
    const activeSizeBtn = card.querySelector('.size-btn.active');
    const size = activeSizeBtn ? activeSizeBtn.dataset.size : 'Casal';
    const info = computeEffectivePrice(productId, size);
    const pixCfg = getPixConfig();

    const priceBox = card.querySelector('.price-box');
    const waBtn = card.querySelector('.product-wa-btn');

    if (priceBox) {
      priceBox.classList.toggle('is-promo', info.isPromo);
      const subSuffix = info.isPillow ? '' : ' • Entrega grátis';
      const demoSmall = pixCfg.modoDemonstracao ? ' <small>(editável)</small>' : '';

      if (info.isPromo) {
        priceBox.innerHTML = `
          <div class="price-promo-row">
            <span class="promo-off-pill">PROMOÇÃO • -${info.discountPct}% OFF</span>
            <span class="price-old">De ${formatBRL(info.normal)}</span>
          </div>
          <strong class="price-main">${formatBRL(info.price)}</strong>
          <span class="price-sub">ou ${info.parcText}${subSuffix}</span>
        `;
      } else {
        priceBox.innerHTML = `
          <span class="price-label">No Pix à vista${demoSmall}</span>
          <strong class="price-main">${formatBRL(info.price)}</strong>
          <span class="price-sub">ou ${info.parcText}${subSuffix}</span>
        `;
      }
    }

    if (waBtn) {
      const promoNote = info.isPromo ? ` (na promoção por ${formatBRL(info.price)})` : '';
      const msg = `Olá! Tenho interesse em: ${productName} (${size})${promoNote} — vi no site da Bedan Colchões.`;
      waBtn.href = getWaBase() + encodeURIComponent(msg);
    }
  }

  function refreshAllPricingAndCampaign() {
    const promoCfg = getPromoConfig();
    const pixCfg = getPixConfig();

    if (announcementBar && announcementBadge && announcementText) {
      const showCampaign = Boolean(promoCfg.campanhaAtiva || Number(promoCfg.descontoGeralPercent) > 0);
      announcementBar.classList.toggle('promo-active', showCampaign);

      if (promoCfg.campanhaAtiva) {
        announcementBadge.textContent = promoCfg.campanhaSelo || 'PROMOÇÃO BEDAN';
        announcementText.textContent =
          promoCfg.campanhaTexto || 'Condições especiais por tempo limitado • Entrega Grátis';
      } else if (Number(promoCfg.descontoGeralPercent) > 0) {
        announcementBadge.textContent = `PROMOÇÃO • ${promoCfg.descontoGeralPercent}% OFF`;
        announcementText.textContent = 'Desconto especial aplicado em toda a coleção • Entrega Grátis no Vale e Litoral SC';
      } else {
        announcementBadge.textContent = 'Compra Online • Pix';
        announcementText.textContent = 'Entrega Grátis em Timbó, Pouso Redondo, Apiúna e até o Litoral Catarinense';
      }
    }

    if (demoPriceNote) {
      demoPriceNote.hidden = !pixCfg.modoDemonstracao;
    }

    productCards.forEach(updateCardPricing);
    renderCart();
  }

  // Filtro da coleção
  const filterButtons = document.querySelectorAll('.filter-btn');
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.filter;
      filterButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', String(isActive));
      });

      productCards.forEach((card) => {
        const matches = selected === 'all' || card.dataset.category === selected;
        card.classList.toggle('is-hidden', !matches);
      });
    });
  });

  function getSelectedCardItem(card) {
    const activeSizeBtn = card.querySelector('.size-btn.active');
    const size = activeSizeBtn ? activeSizeBtn.dataset.size : 'Casal';
    const info = computeEffectivePrice(card.dataset.id, size);
    return {
      id: card.dataset.id,
      name: card.dataset.name,
      variant: size,
      price: info.price,
      normal: info.normal,
      isPromo: info.isPromo,
      discountPct: info.discountPct,
      parcText: info.parcText,
      isPillow: info.isPillow,
      img: card.dataset.img,
    };
  }

  productCards.forEach((card) => {
    const sizeBtns = card.querySelectorAll('.size-btn');
    const addCartBtn = card.querySelector('.btn-add-cart');

    sizeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        sizeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        updateCardPricing(card);
      });
    });

    if (addCartBtn) {
      addCartBtn.addEventListener('click', () => {
        addToCart(getSelectedCardItem(card), true);
      });
    }
  });

  refreshAllPricingAndCampaign();

  // =========================================================================
  // 5. PERSONALIZADOR SOB MEDIDA (TECIDO + LED + ADICIONAR AO CARRINHO)
  // =========================================================================
  const fabricSwatches = document.querySelectorAll('#fabricSwatches .swatch');
  const fabricLabel = document.getElementById('selectedFabricLabel');
  const ledToggle = document.getElementById('ledToggle');
  const customBedCta = document.getElementById('customBedCta');
  const addCustomBedBtn = document.getElementById('addCustomBedBtn');

  let selectedFabric = 'Off-White Bouclé';

  function updateCustomBedLink() {
    if (!customBedCta) return;
    const withLed = ledToggle && ledToggle.checked ? 'com iluminação em LED' : 'sem iluminação em LED';
    const msg = `Olá! Quero fazer um orçamento de Cama de Encaixe sob medida no tecido ${selectedFabric} ${withLed}.`;
    customBedCta.href = getWaBase() + encodeURIComponent(msg);
  }

  fabricSwatches.forEach((sw) => {
    sw.addEventListener('click', () => {
      fabricSwatches.forEach((s) => s.classList.remove('active'));
      sw.classList.add('active');
      selectedFabric = sw.dataset.fabric;
      if (fabricLabel) fabricLabel.textContent = selectedFabric;
      updateCustomBedLink();
    });
  });

  if (ledToggle) ledToggle.addEventListener('change', updateCustomBedLink);
  updateCustomBedLink();

  if (addCustomBedBtn) {
    addCustomBedBtn.addEventListener('click', () => {
      const hasLed = Boolean(ledToggle && ledToggle.checked);
      const baseInfo = computeEffectivePrice(hasLed ? 'encaixe-led' : 'provenca', 'Casal');
      const variant = `Casal • ${selectedFabric} • ${hasLed ? 'Com LED' : 'Sem LED'}`;
      addToCart(
        {
          id: 'custom-encaixe',
          name: 'Cama de Encaixe Sob Medida',
          variant,
          price: baseInfo.price,
          img: hasLed ? 'assets/real/cama-encaixe-led.jpg' : 'assets/real/estofama-provenca-3.jpg',
        },
        true
      );
    });
  }

  // =========================================================================
  // 6. CHECKOUT EM 2 ETAPAS + PAGAMENTO PIX QR CODE
  // =========================================================================
  const checkoutModal = document.getElementById('checkoutModal');
  const checkoutClose = document.getElementById('checkoutClose');
  const checkoutForm = document.getElementById('checkoutForm');
  const checkoutStep2 = document.getElementById('checkoutStep2');
  const checkoutOrderMini = document.getElementById('checkoutOrderMini');
  const stepPill1 = document.getElementById('stepPill1');
  const stepPill2 = document.getElementById('stepPill2');
  const backToStep1Btn = document.getElementById('backToStep1Btn');

  const orderCodeBadge = document.getElementById('orderCodeBadge');
  const step2Title = document.getElementById('step2Title');
  const step2Lead = document.getElementById('step2Lead');
  const demoPixBanner = document.getElementById('demoPixBanner');
  const pixPanel = document.getElementById('pixPanel');
  const nonPixPanel = document.getElementById('nonPixPanel');
  const nonPixMessage = document.getElementById('nonPixMessage');
  const pixQrBox = document.getElementById('pixQrBox');
  const pixAmountValue = document.getElementById('pixAmountValue');
  const pixReceiverName = document.getElementById('pixReceiverName');
  const pixKeyTypeLabel = document.getElementById('pixKeyTypeLabel');
  const pixKeyDisplay = document.getElementById('pixKeyDisplay');
  const pixPayloadText = document.getElementById('pixPayloadText');
  const copyPixCodeBtn = document.getElementById('copyPixCodeBtn');
  const copyPixKeyBtn = document.getElementById('copyPixKeyBtn');
  const sendOrderWaBtn = document.getElementById('sendOrderWaBtn');

  function openCheckout() {
    if (cart.length === 0) {
      showToast('Adicione pelo menos 1 produto ao carrinho primeiro.');
      return;
    }
    closeCartDrawer();
    const { total, count } = getCartTotals();

    if (checkoutOrderMini) {
      const names = cart.map((i) => `${i.qty}x ${i.name} (${i.variant})`).join(' • ');
      checkoutOrderMini.innerHTML = `
        <span><strong>${count} ${count === 1 ? 'item' : 'itens'}:</strong> ${names}</span>
        <strong>Total: ${formatBRL(total)} (Entrega Grátis)</strong>
      `;
    }

    checkoutForm.hidden = false;
    checkoutStep2.hidden = true;
    stepPill1.classList.add('active');
    stepPill2.classList.remove('active');
    checkoutModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeCheckout() {
    if (!checkoutModal) return;
    checkoutModal.hidden = true;
    document.body.style.overflow = '';
  }

  if (proceedCheckoutBtn) proceedCheckoutBtn.addEventListener('click', openCheckout);
  if (checkoutClose) checkoutClose.addEventListener('click', closeCheckout);
  if (checkoutModal) {
    checkoutModal.addEventListener('click', (e) => {
      if (e.target === checkoutModal) closeCheckout();
    });
  }

  if (backToStep1Btn) {
    backToStep1Btn.addEventListener('click', () => {
      checkoutForm.hidden = false;
      checkoutStep2.hidden = true;
      stepPill1.classList.add('active');
      stepPill2.classList.remove('active');
    });
  }

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(checkoutForm);
      const name = String(formData.get('name') || '').trim();
      const phone = String(formData.get('phone') || '').trim();
      const city = String(formData.get('city') || '').trim();
      const address = String(formData.get('address') || '').trim();
      const notes = String(formData.get('notes') || '').trim();
      const paymentMethod = String(formData.get('paymentMethod') || 'pix');

      const cfg = getPixConfig();
      const { total } = getCartTotals();
      const orderNum = Math.floor(1000 + Math.random() * 9000);
      const orderCode = `BDN${orderNum}`;

      orderCodeBadge.textContent = `Pedido #BDN-${orderNum}`;

      const itemsLines = cart
        .map((i) => `• ${i.qty}x ${i.name} (${i.variant}) — ${formatBRL(i.price * i.qty)}`)
        .join('\n');

      const paymentLabels = {
        pix: 'Pix Instantâneo pelo site',
        cartao: 'Cartão de Crédito (até 12x)',
        entrega: 'Pagamento na Entrega',
      };

      if (paymentMethod === 'pix') {
        const brCode = generatePixBrCode({
          chave: cfg.chave,
          recebedor: cfg.recebedor,
          cidade: cfg.cidade,
          valor: total,
          txid: orderCode,
        });

        step2Title.textContent = 'Pague com Pix para confirmar seu pedido';
        step2Lead.textContent = 'Escaneie o QR Code no aplicativo do seu banco ou copie o código Pix abaixo.';
        demoPixBanner.hidden = !cfg.modoDemonstracao;
        pixPanel.hidden = false;
        nonPixPanel.hidden = true;

        pixAmountValue.textContent = formatBRL(total);
        pixReceiverName.textContent = sanitizeAscii(cfg.recebedor, 25);
        pixKeyTypeLabel.textContent = `Chave Pix (${cfg.tipoChave || 'Oficial'})`;
        pixKeyDisplay.textContent = cfg.chave;
        pixPayloadText.value = brCode;
        renderQrSvg(brCode, pixQrBox);

        sendOrderWaBtn.textContent = 'Já paguei • Enviar comprovante e pedido no WhatsApp →';
      } else {
        step2Title.textContent = 'Pedido montado com sucesso!';
        step2Lead.textContent = 'Clique abaixo para enviar seu pedido à equipe Bedan e agendar sua entrega gratuita.';
        demoPixBanner.hidden = true;
        pixPanel.hidden = true;
        nonPixPanel.hidden = false;
        nonPixMessage.textContent =
          paymentMethod === 'cartao'
            ? `Forma escolhida: Cartão de Crédito em até 12x. Total: ${formatBRL(total)} com entrega gratuita para ${city}. Nossa equipe envia o link seguro ou leva a maquininha no ato da entrega.`
            : `Forma escolhida: Pagamento na Entrega. Total: ${formatBRL(total)} com entrega gratuita para ${city}. Combine o melhor horário direto no WhatsApp abaixo.`;
        sendOrderWaBtn.textContent = 'Enviar pedido para a Bedan no WhatsApp →';
      }

      const waSummary = [
        `Olá, Bedan Colchões! Acabei de fazer um pedido pelo site:`,
        ``,
        `*Pedido:* #BDN-${orderNum}`,
        `*Cliente:* ${name} (${phone})`,
        `*Entrega:* ${address} — ${city}`,
        notes ? `*Obs:* ${notes}` : null,
        ``,
        `*Itens:*`,
        itemsLines,
        ``,
        `*Total:* ${formatBRL(total)} (Entrega Grátis)`,
        `*Pagamento:* ${paymentLabels[paymentMethod]}`,
        paymentMethod === 'pix' ? `Vou enviar o comprovante do Pix por aqui!` : `Aguardo confirmação para agendar a entrega.`,
      ]
        .filter((line) => line !== null)
        .join('\n');

      sendOrderWaBtn.href = getWaBase() + encodeURIComponent(waSummary);

      checkoutForm.hidden = true;
      checkoutStep2.hidden = false;
      stepPill1.classList.remove('active');
      stepPill2.classList.add('active');
    });
  }

  async function copyText(text, btn, originalLabel) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    btn.textContent = '✓ Copiado!';
    showToast('✓ Copiado para a área de transferência');
    setTimeout(() => {
      btn.textContent = originalLabel;
    }, 2200);
  }

  if (copyPixCodeBtn) {
    copyPixCodeBtn.addEventListener('click', () => {
      copyText(pixPayloadText.value, copyPixCodeBtn, 'Copiar código Pix Copia e Cola');
    });
  }

  if (copyPixKeyBtn) {
    copyPixKeyBtn.addEventListener('click', () => {
      copyText(pixKeyDisplay.textContent, copyPixKeyBtn, 'Copiar chave');
    });
  }

  // =========================================================================
  // 7. PAINEL DO DONO (PREÇOS, PROMOÇÕES & PIX)
  // =========================================================================
  const pixConfigModal = document.getElementById('pixConfigModal');
  const openPixConfigBtn = document.getElementById('openPixConfig');
  const pixConfigClose = document.getElementById('pixConfigClose');

  const ownerTabBtns = document.querySelectorAll('[data-owner-tab]');
  const ownerTabPanels = document.querySelectorAll('.owner-tab-panel');

  const promoConfigForm = document.getElementById('promoConfigForm');
  const cfgCampaignActive = document.getElementById('cfgCampaignActive');
  const cfgCampaignBadge = document.getElementById('cfgCampaignBadge');
  const cfgGlobalDiscount = document.getElementById('cfgGlobalDiscount');
  const cfgCampaignText = document.getElementById('cfgCampaignText');
  const cfgProductSelect = document.getElementById('cfgProductSelect');
  const priceEditorRows = document.getElementById('priceEditorRows');
  const resetPromosBtn = document.getElementById('resetPromosBtn');
  const downloadConfigBtnPromo = document.getElementById('downloadConfigBtnPromo');

  const pixConfigForm = document.getElementById('pixConfigForm');
  const downloadConfigBtn = document.getElementById('downloadConfigBtn');

  let draftPromoConfig = getPromoConfig();

  // Alternar abas do Painel do Dono
  ownerTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.ownerTab;
      ownerTabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      ownerTabPanels.forEach((panel) => {
        panel.hidden = panel.dataset.panel !== target;
      });
    });
  });

  function captureCurrentProductInputs() {
    if (!cfgProductSelect || !priceEditorRows) return;
    const pid = cfgProductSelect.value;
    if (!draftPromoConfig.produtos[pid]) return;

    priceEditorRows.querySelectorAll('.price-edit-row').forEach((row) => {
      const size = row.dataset.size;
      const normalInput = row.querySelector('[data-field="normal"]');
      const promoInput = row.querySelector('[data-field="promo"]');
      const normalVal = parseFloat(normalInput.value);
      const promoRaw = promoInput.value.trim();
      const promoVal = promoRaw !== '' ? parseFloat(promoRaw) : null;

      draftPromoConfig.produtos[pid][size] = {
        normal: Number.isFinite(normalVal) && normalVal > 0 ? normalVal : 0,
        promo: promoVal !== null && Number.isFinite(promoVal) && promoVal > 0 ? promoVal : null,
      };
    });
  }

  function renderPriceEditorForProduct(pid) {
    if (!priceEditorRows) return;
    const sizesMap = draftPromoConfig.produtos[pid] || {};
    priceEditorRows.innerHTML = Object.keys(sizesMap)
      .map((size) => {
        const entry = sizesMap[size];
        const promoVal = entry.promo !== null && entry.promo !== undefined ? entry.promo : '';
        return `
          <div class="price-edit-row" data-size="${size}">
            <span class="price-edit-size">${size}</span>
            <div class="form-field">
              <label>Preço normal (R$)</label>
              <input type="number" step="0.01" min="1" data-field="normal" value="${entry.normal}" required />
            </div>
            <div class="form-field">
              <label>Preço promocional (R$)</label>
              <input type="number" step="0.01" min="1" data-field="promo" value="${promoVal}" placeholder="Opcional (ex: promo)" />
            </div>
          </div>
        `;
      })
      .join('');
  }

  if (cfgProductSelect) {
    let lastPid = cfgProductSelect.value;
    cfgProductSelect.addEventListener('change', () => {
      // Salva o produto anterior no rascunho antes de trocar
      if (priceEditorRows) {
        priceEditorRows.querySelectorAll('.price-edit-row').forEach((row) => {
          const size = row.dataset.size;
          const normalVal = parseFloat(row.querySelector('[data-field="normal"]').value);
          const promoRaw = row.querySelector('[data-field="promo"]').value.trim();
          const promoVal = promoRaw !== '' ? parseFloat(promoRaw) : null;
          if (draftPromoConfig.produtos[lastPid]) {
            draftPromoConfig.produtos[lastPid][size] = {
              normal: Number.isFinite(normalVal) && normalVal > 0 ? normalVal : 0,
              promo: promoVal !== null && Number.isFinite(promoVal) && promoVal > 0 ? promoVal : null,
            };
          }
        });
      }
      lastPid = cfgProductSelect.value;
      renderPriceEditorForProduct(lastPid);
    });
  }

  function populateOwnerPanel() {
    // Aba 1: Preços & Promoções
    draftPromoConfig = getPromoConfig();
    if (cfgCampaignActive) cfgCampaignActive.checked = Boolean(draftPromoConfig.campanhaAtiva);
    if (cfgCampaignBadge) cfgCampaignBadge.value = draftPromoConfig.campanhaSelo || 'PROMOÇÃO BEDAN';
    if (cfgGlobalDiscount) cfgGlobalDiscount.value = draftPromoConfig.descontoGeralPercent || 0;
    if (cfgCampaignText) cfgCampaignText.value = draftPromoConfig.campanhaTexto || '';
    if (cfgProductSelect) renderPriceEditorForProduct(cfgProductSelect.value);

    // Aba 2: Pix
    const cfg = getPixConfig();
    document.getElementById('cfgPixKey').value = cfg.chave || '';
    document.getElementById('cfgPixType').value = ['CNPJ', 'Telefone', 'E-mail', 'Chave Aleatória', 'CPF'].includes(cfg.tipoChave)
      ? cfg.tipoChave
      : 'CNPJ';
    document.getElementById('cfgPixDiscount').value = cfg.descontoPixPercent || 0;
    document.getElementById('cfgReceiver').value = cfg.recebedor || 'BEDAN COLCHOES';
    document.getElementById('cfgCity').value = cfg.cidade || 'POUSO REDONDO';
    document.getElementById('cfgWhatsapp').value = cfg.whatsappPedidos || '5547999088067';
    document.getElementById('cfgDemoMode').checked = Boolean(cfg.modoDemonstracao);
  }

  function readPixConfigForm() {
    return {
      chave: document.getElementById('cfgPixKey').value.trim(),
      tipoChave: document.getElementById('cfgPixType').value,
      descontoPixPercent: Number(document.getElementById('cfgPixDiscount').value) || 0,
      recebedor: sanitizeAscii(document.getElementById('cfgReceiver').value, 25) || 'BEDAN COLCHOES',
      cidade: sanitizeAscii(document.getElementById('cfgCity').value, 15) || 'POUSO REDONDO',
      whatsappPedidos: document.getElementById('cfgWhatsapp').value.replace(/\D/g, '') || '5547999088067',
      modoDemonstracao: document.getElementById('cfgDemoMode').checked,
    };
  }

  function readPromoConfigForm() {
    captureCurrentProductInputs();
    draftPromoConfig.campanhaAtiva = Boolean(cfgCampaignActive && cfgCampaignActive.checked);
    draftPromoConfig.campanhaSelo = (cfgCampaignBadge && cfgCampaignBadge.value.trim()) || 'PROMOÇÃO BEDAN';
    draftPromoConfig.descontoGeralPercent = Math.max(0, Math.min(70, Number(cfgGlobalDiscount && cfgGlobalDiscount.value) || 0));
    draftPromoConfig.campanhaTexto =
      (cfgCampaignText && cfgCampaignText.value.trim()) ||
      'Condições especiais por tempo limitado • Entrega Grátis no Vale e Litoral SC';
    return deepClone(draftPromoConfig);
  }

  function downloadCombinedConfigFile() {
    const pixCfg = readPixConfigForm();
    const promoCfg = readPromoConfigForm();
    const fileContent =
      `// Configuração Oficial da Loja — Bedan Colchões (Pix + Preços + Promoções)\n` +
      `window.BEDAN_PIX_CONFIG = ${JSON.stringify(pixCfg, null, 2)};\n\n` +
      `window.BEDAN_PROMO_CONFIG = ${JSON.stringify(promoCfg, null, 2)};\n`;
    const blob = new Blob([fileContent], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'config-pix.js';
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ Arquivo config-pix.js (Preços + Promoções + Pix) baixado!');
  }

  if (openPixConfigBtn) {
    openPixConfigBtn.addEventListener('click', () => {
      populateOwnerPanel();
      pixConfigModal.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  }

  function closePixConfig() {
    if (!pixConfigModal) return;
    pixConfigModal.hidden = true;
    document.body.style.overflow = '';
  }

  if (pixConfigClose) pixConfigClose.addEventListener('click', closePixConfig);
  if (pixConfigModal) {
    pixConfigModal.addEventListener('click', (e) => {
      if (e.target === pixConfigModal) closePixConfig();
    });
  }

  if (promoConfigForm) {
    promoConfigForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const updatedPromos = readPromoConfigForm();
      try {
        localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(updatedPromos));
      } catch (_) {}
      window.BEDAN_PROMO_CONFIG = updatedPromos;
      refreshAllPricingAndCampaign();
      closePixConfig();
      showToast('✓ Preços e promoções atualizados em todo o site!');
    });
  }

  if (resetPromosBtn) {
    resetPromosBtn.addEventListener('click', () => {
      try {
        localStorage.removeItem(PROMO_STORAGE_KEY);
      } catch (_) {}
      window.BEDAN_PROMO_CONFIG = deepClone(DEFAULT_PROMO_CONFIG);
      draftPromoConfig = deepClone(DEFAULT_PROMO_CONFIG);
      populateOwnerPanel();
      refreshAllPricingAndCampaign();
      showToast('✓ Preços padrão restaurados.');
    });
  }

  if (pixConfigForm) {
    pixConfigForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const newCfg = readPixConfigForm();
      try {
        localStorage.setItem(PIX_STORAGE_KEY, JSON.stringify(newCfg));
      } catch (_) {}
      window.BEDAN_PIX_CONFIG = newCfg;
      refreshAllPricingAndCampaign();
      closePixConfig();
      showToast('✓ Chave Pix salva! Próximo QR Code já usará os novos dados.');
    });
  }

  if (downloadConfigBtn) downloadConfigBtn.addEventListener('click', downloadCombinedConfigFile);
  if (downloadConfigBtnPromo) downloadConfigBtnPromo.addEventListener('click', downloadCombinedConfigFile);

  // =========================================================================
  // 8. MODAL QUICK-VIEW ("VER DETALHES")
  // =========================================================================
  const modalDetails = {
    provenca: {
      category: 'Cama de Encaixe + Colchão Estofama',
      img: 'assets/real/estofama-provenca-2.jpg',
      desc: 'Cama de encaixe estofada em gomos curvos combinada com o colchão Estofama Provença de visual sofisticado e conforto intermediário acolhedor.',
      bullets: [
        'Colchão Estofama Provença com pillow-top e acabamento premium',
        'Cama de encaixe com curvas delicadas e cabeceira estofada',
        'Personalize cor, tecido, tamanho (Casal, Queen, King) e opção de LED',
        'Entrega rápida e gratuita no Vale do Itajaí e Litoral Catarinense',
      ],
    },
    'encaixe-led': {
      category: 'Fabricação Própria • Sob Medida com LED',
      img: 'assets/real/cama-encaixe-led.jpg',
      desc: 'Cama de encaixe sob medida com iluminação indireta em LED embutida na base. Beleza contemporânea e aconchego imediato para o quarto.',
      bullets: [
        'Iluminação LED aconchegante ao redor da base',
        'Compatível com colchões Estofama e grandes marcas da loja',
        'Escolha livre de cor, tecido (bouclé, linho, suede) e medidas',
        'Fabricação cuidadosa com madeira de reflorestamento',
      ],
    },
    siena: {
      category: 'Colchão de Molas • Linha Siena',
      img: 'assets/product-colchao.jpg',
      desc: 'O Colchão Estofama Siena combina euro-top confortável, lateral matelassada refinada e suporte equilibrado para uma noite leve de sono.',
      bullets: [
        'Conforto intermediário equilibrado para uso diário',
        'Ótima independência de movimentos e durabilidade',
        'Disponível em Solteiro, Casal, Queen e King (com ou sem base)',
        'Disponível para experimentar pessoalmente nas 3 lojas',
      ],
    },
    ortopedico: {
      category: 'Colchão Ortopédico & Terapêutico',
      img: 'assets/product-espuma.jpg',
      desc: 'Indicado para quem busca alinhamento postural mais firme e sustentação estável para a coluna lombar.',
      bullets: [
        'Suporte firme com conforto térmico e tecido antialérgico',
        'Opções de espuma certificada de alta densidade e linha terapêutica',
        'Excelente custo-benefício com longa vida útil',
        'Entrega gratuita na região e Litoral de SC',
      ],
    },
    bau: {
      category: 'Fabricação Própria Bedan',
      img: 'assets/product-bau.jpg',
      desc: 'Bases box e camas baú produzidas com padrão de qualidade Bedan: pistões a gás macios, amplo espaço interno e estrutura em madeira de reflorestamento.',
      bullets: [
        'Abertura leve com pistões hidráulicos de alta durabilidade',
        'Fundo reforçado e amplo espaço para cobertores e roupas de cama',
        'Revestimento em linho, suede ou corino em diversas cores',
        'Versão inteiriça ou bipartida (facilita acesso em escadas e elevadores)',
      ],
    },
    travesseiro: {
      category: 'Linha Completa de Travesseiros • Fibrasca',
      img: 'assets/product-travesseiro.jpg',
      desc: 'Travesseiro NASA Cervical Fibrasca (altura 11cm, suporte firme): formato anatômico e ortopédico que apoia perfeitamente o pescoço e a cervical.',
      bullets: [
        'Espuma viscoelástica NASA que se molda ao contorno da cabeça',
        'Revestimento macio de toque suave em malha',
        'Temos linha completa de travesseiros com diversas alturas e maciez',
        'Retire nas lojas de Timbó, Pouso Redondo e Apiúna ou peça online',
      ],
    },
  };

  const modal = document.getElementById('productModal');
  const modalClose = document.getElementById('modalClose');
  const modalImg = document.getElementById('modalImg');
  const modalCategory = document.getElementById('modalCategory');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalBullets = document.getElementById('modalBullets');
  const modalPriceMain = document.getElementById('modalPriceMain');
  const modalPriceSub = document.getElementById('modalPriceSub');
  const modalCta = document.getElementById('modalCta');
  const modalAddCartBtn = document.getElementById('modalAddCartBtn');

  let currentModalCard = null;

  function openProductModal(id) {
    const info = modalDetails[id];
    const card = document.querySelector(`.product-card[data-id="${id}"]`);
    if (!info || !card || !modal) return;

    currentModalCard = card;
    const selected = getSelectedCardItem(card);
    modalImg.src = info.img;
    modalImg.alt = selected.name;
    modalCategory.textContent = info.category;
    modalTitle.textContent = `${selected.name} (${selected.variant})`;
    modalDesc.textContent = info.desc;
    modalBullets.innerHTML = info.bullets.map((b) => `<li>${b}</li>`).join('');
    modalPriceMain.textContent = selected.isPromo
      ? `${formatBRL(selected.price)} (-${selected.discountPct}% OFF)`
      : formatBRL(selected.price);
    modalPriceSub.textContent = selected.isPromo
      ? `De ${formatBRL(selected.normal)} • ou ${selected.parcText}`
      : `ou ${selected.parcText}${selected.isPillow ? '' : ' • Entrega grátis'}`;
    modalCta.href = card.querySelector('.product-wa-btn')?.href || '#';

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeProductModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-modal]').forEach((btn) => {
    btn.addEventListener('click', () => openProductModal(btn.dataset.openModal));
  });

  if (modalAddCartBtn) {
    modalAddCartBtn.addEventListener('click', () => {
      if (!currentModalCard) return;
      const item = getSelectedCardItem(currentModalCard);
      closeProductModal();
      addToCart(item, true);
    });
  }

  if (modalClose) modalClose.addEventListener('click', closeProductModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeProductModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (modal && !modal.hidden) closeProductModal();
      if (checkoutModal && !checkoutModal.hidden) closeCheckout();
      if (pixConfigModal && !pixConfigModal.hidden) closePixConfig();
      if (cartDrawer && !cartDrawer.hidden) closeCartDrawer();
    }
  });

  // =========================================================================
  // 9. GUIA INTERATIVO "ENCONTRE O COLCHÃO IDEAL"
  // =========================================================================
  const state = {
    position: 'lado',
    feel: 'intermediario',
    size: 'Casal',
  };

  const positionLabels = {
    lado: 'de lado',
    costas: 'de barriga para cima',
    brucos: 'de bruços',
    casal: 'em casal (sem sentir movimentos)',
  };

  const feelLabels = {
    macio: 'macio e acolhedor',
    intermediario: 'equilibrado',
    firme: 'mais firme / ortopédico',
  };

  const resultTitle = document.getElementById('resultTitle');
  const resultDesc = document.getElementById('resultDesc');
  const resultTags = document.getElementById('resultTags');
  const resultCta = document.getElementById('resultCta');

  function updateRecommendation() {
    let title = 'Estofama Provença + Cama de Encaixe';
    let desc =
      'Equilíbrio ideal para quem dorme de lado: alivia a pressão nos ombros e quadris com design sofisticado e opção sob medida.';

    if (state.position === 'casal') {
      title = 'Colchão Estofama Siena + Base Baú Própria';
      desc =
        'Excelente conforto para casais com independência de movimentos e base baú de fabricação própria para organizar o quarto.';
    } else if (state.feel === 'firme' || state.position === 'brucos') {
      title = 'Linha Ortopédica & Terapêutica + NASA Fibrasca';
      desc =
        'Sustentação firme e estável para manter a lombar alinhada, combinado com o Travesseiro NASA Cervical Fibrasca.';
    } else if (state.feel === 'macio') {
      title = 'Cama de Encaixe com LED + Estofama Provença';
      desc =
        'Pillow-top acolhedor que abraça o corpo sobre nossa cama de encaixe curva personalizada com iluminação LED.';
    } else if (state.position === 'costas') {
      title = 'Colchão Estofama Siena + Base Box Própria';
      desc =
        'Apoio uniforme da cabeça aos pés para quem dorme de barriga para cima, unindo leveza, durabilidade e ótimo preço.';
    }

    if (resultTitle) resultTitle.textContent = title;
    if (resultDesc) resultDesc.textContent = desc;

    if (resultTags) {
      resultTags.innerHTML = `
        <span>Medida: ${state.size}</span>
        <span>Sensação: ${feelLabels[state.feel]}</span>
        <span>Entrega grátis</span>
      `;
    }

    if (resultCta) {
      const msg = `Olá! Fiz o guia no site da Bedan Colchões e quero orçamento para: ${title} no tamanho ${state.size}. Costumo dormir ${positionLabels[state.position]} e prefiro conforto ${feelLabels[state.feel]}.`;
      resultCta.href = getWaBase() + encodeURIComponent(msg);
    }
  }

  document.querySelectorAll('.quiz-options').forEach((group) => {
    const key = group.dataset.quiz;
    group.querySelectorAll('.quiz-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        group.querySelectorAll('.quiz-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        state[key] = pill.dataset.value;
        updateRecommendation();
      });
    });
  });

  updateRecommendation();

  // =========================================================================
  // 10. ANIMAÇÃO SUAVE AO ROLAR
  // =========================================================================
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
});
