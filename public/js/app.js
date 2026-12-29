(() => {
  const TOKEN_KEY = 'ergospace_jwt';

  const state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: null,
    categories: [],
    brands: [],
    materials: [],
    colors: [],
    products: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
    filters: {
      search: '',
      id_danh_muc: '',
      id_thuong_hieu: '',
      id_chat_lieu: '',
      id_mau_sac: '',
      gia_min: '',
      gia_max: '',
      tai_trong_min: '',
      co_dieu_chinh_do_cao: '',
      sort: '-createdAt',
      page: 1,
      limit: 12,
    },
    cart: { items: [], tong_so_luong: 0, tong_tien: 0 },
    activeProduct: null,
    selectedColorId: null,
  };

  const STATUS_LABELS = {
    cho_xac_nhan: 'Chờ xác nhận',
    da_xac_nhan: 'Đã xác nhận',
    dang_giao: 'Đang giao',
    hoan_thanh: 'Hoàn thành',
    da_huy: 'Đã hủy',
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatVnd(amount) {
    return `${Number(amount || 0).toLocaleString('vi-VN')} đ`;
  }

  function toast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toastContainer').appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  async function api(path, { method = 'GET', body = null, auth = false } = {}) {
    const headers = {};
    const isForm = body instanceof FormData;
    if (body && !isForm) headers['Content-Type'] = 'application/json';
    if (auth || state.token) {
      if (state.token) headers.Authorization = `Bearer ${state.token}`;
    }

    const res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Lỗi máy chủ (${res.status})`);
    }
    return data;
  }

  function getFurnitureSvg(categoryName = '') {
    const lower = categoryName.toLowerCase();
    if (lower.includes('ghế')) {
      return `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M40 24h40c5 0 8 4 8 9v27c0 5-4 9-9 9H41c-5 0-9-4-9-9V33c0-5 3-9 8-9z"/>
        <path d="M30 74h60v8H30z"/>
        <path d="M26 52h10v22M94 52H84v22"/>
        <path d="M60 82v22M36 104h48M36 104l-4 6M84 104l4 6M60 104v6"/>
      </svg>`;
    }
    if (lower.includes('nâng hạ')) {
      return `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <rect x="16" y="34" width="88" height="10" rx="3"/>
        <path d="M30 44v56M90 44v56M22 100h16M82 100h16"/>
        <path d="M60 14v12M54 20l6-6 6 6M54 24l6 6 6-6"/>
      </svg>`;
    }
    if (lower.includes('họp')) {
      return `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="60" cy="48" rx="46" ry="14"/>
        <path d="M26 57v38M94 57v38M60 62v33M20 95h80"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
      <rect x="16" y="40" width="88" height="10" rx="3"/>
      <path d="M26 50v46M94 50v46M26 66h68"/>
      <rect x="70" y="50" width="22" height="24" rx="2"/>
    </svg>`;
  }

  function renderVisual(product) {
    if (Array.isArray(product.hinh_anh) && product.hinh_anh.length > 0) {
      return `<img src="${escapeHtml(product.hinh_anh[0])}" alt="${escapeHtml(product.ten)}" loading="lazy" />`;
    }
    return getFurnitureSvg(product.id_danh_muc?.ten || '');
  }

  function openModal(id) {
    $(id).classList.remove('hidden');
  }

  function closeModal(id) {
    $(id).classList.add('hidden');
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab-section').forEach((s) => s.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
    const section = $(`tab-${tabName}`);
    if (section) section.classList.add('active');
    const navBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
    if (navBtn) navBtn.classList.add('active');

    if (tabName === 'orders' && state.user) loadMyOrders();
    if (tabName === 'admin' && state.user?.vai_tro === 'admin') loadAdminDashboard();
  }

  /* ==================== BOOTSTRAP & LOOKUPS ==================== */
  async function loadLookups() {
    const [cats, brands, mats, cols] = await Promise.all([
      api('/danh-muc?limit=100&trang_thai=true'),
      api('/thuong-hieu?limit=100&trang_thai=true'),
      api('/chat-lieu?limit=100&trang_thai=true'),
      api('/mau-sac?limit=100&trang_thai=true'),
    ]);

    state.categories = cats.data || [];
    state.brands = brands.data || [];
    state.materials = mats.data || [];
    state.colors = cols.data || [];

    $('heroBrandCount').textContent = state.brands.length;
    renderLookupsUI();
  }

  function populateSelect(selectEl, items, defaultLabel = 'Tất cả') {
    const current = selectEl.value;
    selectEl.innerHTML = `<option value="">${escapeHtml(defaultLabel)}</option>` +
      items.map((item) => `<option value="${item._id}">${escapeHtml(item.ten)}</option>`).join('');
    if (current) selectEl.value = current;
  }

  function renderLookupsUI() {
    // Category quick pills
    const pills = ['<button type="button" class="pill active" data-cat="">Tất cả sản phẩm</button>']
      .concat(
        state.categories.map(
          (c) => `<button type="button" class="pill" data-cat="${c._id}">${escapeHtml(c.ten)}</button>`
        )
      );
    $('categoryPills').innerHTML = pills.join('');

    populateSelect($('fBrand'), state.brands);
    populateSelect($('fMaterial'), state.materials);
    populateSelect($('fColor'), state.colors);
    populateSelect($('sCategory'), state.categories);
    populateSelect($('sMaterial'), state.materials);

    // Admin product modal selects
    populateSelect($('apDanhMuc'), state.categories, '-- Chọn danh mục --');
    populateSelect($('apThuongHieu'), state.brands, '-- Chọn thương hiệu --');
    populateSelect($('apChatLieu'), state.materials, '-- Chọn chất liệu --');
    $('apColorsWrap').innerHTML = state.colors
      .map(
        (c) => `<label class="checkbox-pill">
          <input type="checkbox" name="apColor" value="${c._id}" />
          <span class="swatch" style="background:${escapeHtml(c.ma_mau)}"></span>
          ${escapeHtml(c.ten)}
        </label>`
      )
      .join('');
  }

  /* ==================== AUTH & USER ==================== */
  async function syncAuth() {
    if (!state.token) {
      state.user = null;
      renderAuthHeader();
      return;
    }
    try {
      const res = await api('/auth/me', { auth: true });
      state.user = res.data;
      await loadCart();
    } catch {
      state.token = '';
      localStorage.removeItem(TOKEN_KEY);
      state.user = null;
    }
    renderAuthHeader();
  }

  function renderAuthHeader() {
    const user = state.user;
    if (!user) {
      $('guestActions').classList.remove('hidden');
      $('userMenu').classList.add('hidden');
      $('navOrdersBtn').classList.add('hidden');
      $('navAdminBtn').classList.add('hidden');
      $('cartBadge').textContent = '0';
      return;
    }
    $('guestActions').classList.add('hidden');
    $('userMenu').classList.remove('hidden');
    $('navOrdersBtn').classList.remove('hidden');
    $('navAdminBtn').classList.toggle('hidden', user.vai_tro !== 'admin');
    $('headerUserName').textContent = user.ho_ten;

    const initial = (user.ho_ten || 'U').trim().charAt(0).toUpperCase();
    const avatarHtml = user.anh_dai_dien
      ? `<img src="${escapeHtml(user.anh_dai_dien)}" alt="${escapeHtml(user.ho_ten)}" />`
      : escapeHtml(initial);
    $('headerAvatar').innerHTML = avatarHtml;
    $('profileAvatarPreview').innerHTML = avatarHtml;
    $('profName').value = user.ho_ten || '';
    $('profPhone').value = user.so_dien_thoai || '';
    $('profAddress').value = user.dia_chi || '';
  }

  /* ==================== PRODUCTS & STOREFRONT ==================== */
  async function loadProducts() {
    const params = new URLSearchParams();
    Object.entries(state.filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) params.set(k, v);
    });
    params.set('trang_thai', 'true');

    const res = await api(`/san-pham?${params.toString()}`);
    state.products = res.data || [];
    state.pagination = res.pagination || { page: 1, totalPages: 1, total: 0 };

    if (!state.filters.search && !state.filters.id_danh_muc) {
      $('heroProductCount').textContent = state.pagination.total;
    }
    $('productSummary').textContent = `Hiển thị ${state.products.length} / ${state.pagination.total} sản phẩm`;
    renderProductGrid($('productGrid'), state.products);
    renderPagination();
  }

  function renderProductGrid(container, products, isSuggestMode = false) {
    if (!products.length) {
      container.innerHTML = `<div class="empty-state">Không tìm thấy sản phẩm phù hợp với tiêu chí đã chọn.</div>`;
      return;
    }

    container.innerHTML = products
      .map((p) => {
        const hasSale = p.gia_khuyen_mai && p.gia_khuyen_mai < p.gia;
        const priceNow = hasSale ? p.gia_khuyen_mai : p.gia;
        const outOfStock = p.so_luong_ton <= 0;
        const colors = Array.isArray(p.ds_id_mau_sac) ? p.ds_id_mau_sac : [];

        const badgesLeft = [
          p.noi_bat ? '<span class="tag tag-featured">Nổi bật</span>' : '',
          hasSale ? '<span class="tag tag-sale">Giảm giá</span>' : '',
        ]
          .filter(Boolean)
          .join('');
        const badgeRight = outOfStock
          ? '<span class="tag tag-out">Hết hàng</span>'
          : `<span class="tag">★ ${Number(p.diem_danh_gia_tb || 0).toFixed(1)} (${p.so_luot_danh_gia || 0})</span>`;

        const fitHtml = isSuggestMode
          ? `<div class="fit-meters">
              ${
                p.ty_le_ngan_sach_phan_tram != null
                  ? `<div class="meter-line"><span>Ngân sách sử dụng</span><strong>${p.ty_le_ngan_sach_phan_tram}%</strong></div>
                     <div class="meter-track"><div class="meter-fill" style="width:${Math.min(100, p.ty_le_ngan_sach_phan_tram)}%"></div></div>`
                  : ''
              }
              ${
                p.ty_le_dien_tich_phan_tram != null
                  ? `<div class="meter-line"><span>Chiếm diện tích tối đa</span><strong>${p.ty_le_dien_tich_phan_tram}%</strong></div>
                     <div class="meter-track"><div class="meter-fill" style="width:${Math.min(100, p.ty_le_dien_tich_phan_tram)}%"></div></div>`
                  : ''
              }
            </div>`
          : '';

        return `<article class="product-card" data-product-id="${p._id}">
          <div class="product-thumb" data-action="view-product" data-id="${p._id}">
            ${renderVisual(p)}
            <div class="thumb-badges">
              <div>${badgesLeft}</div>
              <div>${badgeRight}</div>
            </div>
          </div>
          <div class="product-body">
            <div class="product-meta">
              <span>${escapeHtml(p.id_danh_muc?.ten || '')}</span>
              <span>${escapeHtml(p.id_thuong_hieu?.ten || '')}</span>
            </div>
            <h3 class="product-title" data-action="view-product" data-id="${p._id}">${escapeHtml(p.ten)}</h3>
            <div class="spec-chips">
              <span class="spec-chip">${p.chieu_dai_cm}×${p.chieu_rong_cm}×${p.chieu_cao_cm} cm</span>
              <span class="spec-chip">${p.tai_trong_kg} kg</span>
              ${p.co_dieu_chinh_do_cao ? '<span class="spec-chip">Nâng hạ</span>' : ''}
            </div>
            <div class="swatches">
              ${colors
                .map(
                  (c) =>
                    `<span class="swatch" title="${escapeHtml(c.ten)}" style="background:${escapeHtml(c.ma_mau)}"></span>`
                )
                .join('')}
            </div>
            ${fitHtml}
            <div class="price-row">
              <span class="price-now">${formatVnd(priceNow)}</span>
              ${hasSale ? `<span class="price-old">${formatVnd(p.gia)}</span>` : ''}
            </div>
            <div class="card-actions">
              <button type="button" class="btn btn-primary btn-sm" data-action="quick-add" data-id="${p._id}" ${
                outOfStock ? 'disabled' : ''
              }>${outOfStock ? 'Hết hàng' : '+ Thêm vào giỏ'}</button>
              <button type="button" class="btn btn-outline btn-sm" data-action="view-product" data-id="${p._id}">Chi tiết</button>
            </div>
          </div>
        </article>`;
      })
      .join('');
  }

  function renderPagination() {
    const { page, totalPages } = state.pagination;
    if (totalPages <= 1) {
      $('paginationBar').innerHTML = '';
      return;
    }
    const buttons = [];
    for (let i = 1; i <= totalPages; i += 1) {
      buttons.push(
        `<button type="button" class="page-btn ${i === page ? 'active' : ''}" data-page="${i}">${i}</button>`
      );
    }
    $('paginationBar').innerHTML = buttons.join('');
  }

  /* ==================== PRODUCT DETAIL & REVIEWS ==================== */
  async function openProductDetail(productId) {
    try {
      const [prodRes, revRes] = await Promise.all([
        api(`/san-pham/${productId}`),
        api(`/danh-gia/san-pham/${productId}?limit=20`),
      ]);
      const p = prodRes.data;
      const reviews = revRes.data || [];
      state.activeProduct = p;
      const colors = Array.isArray(p.ds_id_mau_sac) ? p.ds_id_mau_sac : [];
      state.selectedColorId = colors[0]?._id || null;

      const hasSale = p.gia_khuyen_mai && p.gia_khuyen_mai < p.gia;
      const priceNow = hasSale ? p.gia_khuyen_mai : p.gia;

      $('productModalContent').innerHTML = `
        <div class="detail-grid">
          <div class="detail-visual">${renderVisual(p)}</div>
          <div>
            <span class="eyebrow">${escapeHtml(p.id_danh_muc?.ten || '')} • ${escapeHtml(p.id_thuong_hieu?.ten || '')}</span>
            <h2 style="margin:4px 0 8px">${escapeHtml(p.ten)}</h2>
            <p style="margin:0 0 10px;color:var(--ink-muted)">${escapeHtml(p.mo_ta || '')}</p>
            <div class="price-row" style="margin-bottom:10px">
              <span class="price-now" style="font-size:1.45rem">${formatVnd(priceNow)}</span>
              ${hasSale ? `<span class="price-old">${formatVnd(p.gia)}</span>` : ''}
            </div>
            <div class="detail-specs">
              <div class="detail-spec-item"><span>Kích thước (D×R×C)</span><strong>${p.chieu_dai_cm} × ${p.chieu_rong_cm} × ${p.chieu_cao_cm} cm</strong></div>
              <div class="detail-spec-item"><span>Chất liệu</span><strong>${escapeHtml(p.id_chat_lieu?.ten || '')}</strong></div>
              <div class="detail-spec-item"><span>Tải trọng tối đa</span><strong>${p.tai_trong_kg} kg</strong></div>
              <div class="detail-spec-item"><span>Điều chỉnh độ cao</span><strong>${p.co_dieu_chinh_do_cao ? 'Có' : 'Không'}</strong></div>
              <div class="detail-spec-item"><span>Bảo hành</span><strong>${p.thoi_gian_bao_hanh_thang} tháng</strong></div>
              <div class="detail-spec-item"><span>Tồn kho</span><strong>${p.so_luong_ton > 0 ? `${p.so_luong_ton} sản phẩm` : 'Hết hàng'}</strong></div>
            </div>
            ${
              colors.length
                ? `<div><label style="font-size:0.82rem;font-weight:600">Chọn màu sắc:</label>
                   <div class="color-picker" id="detailColorPicker">
                     ${colors
                       .map(
                         (c, idx) => `<button type="button" class="color-option ${idx === 0 ? 'selected' : ''}" data-color-id="${c._id}">
                           <span class="swatch" style="background:${escapeHtml(c.ma_mau)}"></span>${escapeHtml(c.ten)}
                         </button>`
                       )
                       .join('')}
                   </div></div>`
                : ''
            }
            <div style="display:flex;gap:10px;align-items:center;margin-top:8px">
              <input type="number" id="detailQty" min="1" max="${Math.max(1, p.so_luong_ton)}" value="1" style="width:82px;padding:9px;border:1px solid var(--border);border-radius:9px" />
              <button type="button" class="btn btn-primary" id="detailAddCartBtn" ${p.so_luong_ton <= 0 ? 'disabled' : ''}>
                ${p.so_luong_ton > 0 ? 'Thêm vào giỏ hàng' : 'Tạm hết hàng'}
              </button>
            </div>
          </div>
        </div>
        <div class="reviews-section">
          <h3 style="margin:0 0 12px">Đánh giá sản phẩm (★ ${Number(p.diem_danh_gia_tb || 0).toFixed(1)} • ${p.so_luot_danh_gia || 0} lượt)</h3>
          ${
            state.user
              ? `<form id="reviewForm" class="card" style="margin-bottom:14px">
                  <div class="form-grid-2" style="margin-bottom:8px">
                    <div class="field">
                      <label for="revStars">Số sao</label>
                      <select id="revStars">
                        <option value="5">5 sao — Tuyệt vời</option>
                        <option value="4">4 sao — Rất tốt</option>
                        <option value="3">3 sao — Khá ổn</option>
                        <option value="2">2 sao — Chưa ưng ý</option>
                        <option value="1">1 sao — Tệ</option>
                      </select>
                    </div>
                    <div class="field">
                      <label for="revComment">Nhận xét</label>
                      <input type="text" id="revComment" placeholder="Chia sẻ trải nghiệm thực tế..." />
                    </div>
                  </div>
                  <button type="submit" class="btn btn-outline btn-sm">Gửi đánh giá</button>
                </form>`
              : '<p style="color:var(--ink-muted);font-size:0.88rem">Đăng nhập để viết đánh giá cho sản phẩm này.</p>'
          }
          <div id="reviewsList">
            ${
              reviews.length
                ? reviews
                    .map(
                      (r) => `<div class="review-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                          <strong>${escapeHtml(r.id_user?.ho_ten || 'Khách hàng')}</strong>
                          <span>${'★'.repeat(r.so_sao)}${'☆'.repeat(5 - r.so_sao)}</span>
                        </div>
                        <p style="margin:6px 0 4px">${escapeHtml(r.binh_luan || '(Không có bình luận)')}</p>
                        <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;color:var(--ink-muted)">
                          <span>${new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                          ${
                            state.user && (state.user._id === r.id_user?._id || state.user.vai_tro === 'admin')
                              ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-review" data-review-id="${r._id}">Xóa</button>`
                              : ''
                          }
                        </div>
                      </div>`
                    )
                    .join('')
                : '<p style="color:var(--ink-muted)">Chưa có đánh giá nào.</p>'
            }
          </div>
        </div>
      `;
      openModal('productModal');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== CART & CHECKOUT ==================== */
  async function loadCart() {
    if (!state.token) return;
    const res = await api('/gio-hang', { auth: true });
    state.cart = res.data || { items: [], tong_so_luong: 0, tong_tien: 0 };
    $('cartBadge').textContent = state.cart.tong_so_luong || 0;
    renderCartDrawer();
  }

  async function addToCart(productId, qty = 1, colorId = null) {
    if (!state.user) {
      openModal('authModal');
      toast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng', 'info');
      return;
    }
    try {
      const res = await api('/gio-hang', {
        method: 'POST',
        body: {
          id_san_pham: Number(productId),
          so_luong: Number(qty) || 1,
          id_mau_sac: colorId ? Number(colorId) : null,
        },
        auth: true,
      });
      state.cart = res.data;
      $('cartBadge').textContent = state.cart.tong_so_luong || 0;
      renderCartDrawer();
      toast('Đã thêm vào giỏ hàng', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openCartDrawer() {
    if (!state.user) {
      openModal('authModal');
      toast('Vui lòng đăng nhập để xem giỏ hàng', 'info');
      return;
    }
    renderCartDrawer();
    $('cartOverlay').classList.remove('hidden');
    $('cartDrawer').classList.remove('hidden');
  }

  function closeCartDrawer() {
    $('cartOverlay').classList.add('hidden');
    $('cartDrawer').classList.add('hidden');
  }

  function renderCartDrawer() {
    const { items, tong_tien } = state.cart;
    if (!items.length) {
      $('cartBody').innerHTML = `<div class="empty-state">Giỏ hàng của bạn đang trống.</div>`;
      $('cartFooter').innerHTML = '';
      return;
    }

    $('cartBody').innerHTML = items
      .map((item) => {
        const sp = item.san_pham;
        const colorId = item.mau_sac?._id || '';
        return `<div class="cart-item">
          <div>
            <strong>${escapeHtml(sp.ten)}</strong>
            ${item.mau_sac ? `<div style="font-size:0.8rem;color:var(--ink-muted)">Màu: ${escapeHtml(item.mau_sac.ten)}</div>` : ''}
            <div style="font-size:0.86rem;color:var(--accent);font-weight:700;margin-top:4px">${formatVnd(item.don_gia)} × ${item.so_luong} = ${formatVnd(item.thanh_tien)}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <div class="qty-control">
              <button type="button" data-cart-dec="${sp._id}" data-color="${colorId}" data-qty="${item.so_luong}">-</button>
              <span>${item.so_luong}</span>
              <button type="button" data-cart-inc="${sp._id}" data-color="${colorId}" data-qty="${item.so_luong}">+</button>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-cart-del="${sp._id}" data-color="${colorId}">Xóa</button>
          </div>
        </div>`;
      })
      .join('');

    $('cartFooter').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <span>Tổng thanh toán:</span>
        <strong style="font-size:1.2rem;color:var(--accent)">${formatVnd(tong_tien)}</strong>
      </div>
      <form id="checkoutForm" class="stack-form">
        <div class="field">
          <label for="coName">Người nhận *</label>
          <input type="text" id="coName" required value="${escapeHtml(state.user?.ho_ten || '')}" />
        </div>
        <div class="form-grid-2">
          <div class="field">
            <label for="coPhone">SĐT *</label>
            <input type="text" id="coPhone" required value="${escapeHtml(state.user?.so_dien_thoai || '')}" />
          </div>
          <div class="field">
            <label for="coPay">Thanh toán</label>
            <select id="coPay">
              <option value="COD">COD (Khi nhận hàng)</option>
              <option value="CHUYEN_KHOAN">Chuyển khoản</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label for="coAddress">Địa chỉ giao hàng *</label>
          <input type="text" id="coAddress" required value="${escapeHtml(state.user?.dia_chi || '')}" />
        </div>
        <div class="field">
          <label for="coNote">Ghi chú</label>
          <input type="text" id="coNote" placeholder="Giao giờ hành chính..." />
        </div>
        <button type="submit" class="btn btn-accent btn-full">Đặt hàng ngay</button>
      </form>
    `;
  }

  /* ==================== SUGGESTION (TOPIC 06) ==================== */
  async function runSuggest() {
    const params = new URLSearchParams();
    const fields = {
      chieu_dai_toi_da_cm: $('sMaxLen').value,
      chieu_rong_toi_da_cm: $('sMaxWid').value,
      chieu_cao_toi_da_cm: $('sMaxHei').value,
      ngan_sach_toi_da: $('sBudget').value,
      id_danh_muc: $('sCategory').value,
      id_chat_lieu: $('sMaterial').value,
      co_dieu_chinh_do_cao: $('sAdjustable').value,
    };
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== '') params.set(k, v);
    });

    try {
      const res = await api(`/san-pham/goi-y?${params.toString()}`);
      $('suggestSummary').textContent = `Tìm thấy ${res.total} mẫu bàn ghế phù hợp với không gian và ngân sách của bạn.`;
      renderProductGrid($('suggestGrid'), res.data || [], true);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== MY ORDERS ==================== */
  async function loadMyOrders() {
    const status = $('myOrderStatusFilter').value;
    const qs = status ? `?trang_thai=${status}` : '';
    try {
      const res = await api(`/don-hang/cua-toi${qs}`, { auth: true });
      const orders = res.data || [];
      if (!orders.length) {
        $('myOrdersList').innerHTML = `<div class="empty-state">Bạn chưa có đơn hàng nào.</div>`;
        return;
      }
      $('myOrdersList').innerHTML = orders
        .map(
          (o) => `<div class="order-card">
            <div class="order-head">
              <div>
                <strong>#${escapeHtml(o.ma_don_hang)}</strong>
                <span style="margin-left:10px;font-size:0.84rem;color:var(--ink-muted)">${new Date(o.ngay_dat).toLocaleString('vi-VN')}</span>
              </div>
              <span class="status-pill status-${escapeHtml(o.trang_thai)}">${escapeHtml(STATUS_LABELS[o.trang_thai] || o.trang_thai)}</span>
            </div>
            <ul style="margin:0 0 10px;padding-left:18px;font-size:0.9rem">
              ${o.chi_tiet_don_hang
                .map(
                  (i) => `<li>${escapeHtml(i.ten_san_pham)} × ${i.so_luong} — <strong>${formatVnd(i.thanh_tien)}</strong></li>`
                )
                .join('')}
            </ul>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
              <div style="font-size:0.86rem;color:var(--ink-muted)">
                Giao tới: ${escapeHtml(o.nguoi_nhan?.dia_chi || '')} • ${escapeHtml(o.phuong_thuc_thanh_toan)}
              </div>
              <div style="display:flex;align-items:center;gap:12px">
                <strong style="font-size:1.05rem;color:var(--accent)">${formatVnd(o.tong_tien)}</strong>
                ${
                  o.trang_thai === 'cho_xac_nhan'
                    ? `<button type="button" class="btn btn-danger btn-sm" data-cancel-order="${o._id}">Hủy đơn</button>`
                    : ''
                }
              </div>
            </div>
          </div>`
        )
        .join('');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  /* ==================== ADMIN PANEL ==================== */
  async function loadAdminDashboard() {
    const activeSub = document.querySelector('#adminSubnav .pill.active')?.dataset.adminTab || 'stats';
    if (activeSub === 'stats') await loadAdminStats();
    if (activeSub === 'products') await loadAdminProducts();
    if (activeSub === 'orders') await loadAdminOrders();
    if (activeSub === 'catalog') await loadAdminCatalog();
    if (activeSub === 'users') await loadAdminUsers();
  }

  function renderBarChart(containerEl, rows, labelKey, valueKey, formatter = (v) => v) {
    if (!rows.length) {
      containerEl.innerHTML = '<p style="color:var(--ink-muted)">Chưa có dữ liệu</p>';
      return;
    }
    const max = Math.max(...rows.map((r) => Number(r[valueKey]) || 0), 1);
    containerEl.innerHTML = rows
      .map((r) => {
        const val = Number(r[valueKey]) || 0;
        const pct = Math.round((val / max) * 100);
        return `<div class="bar-row">
          <div class="bar-row-head">
            <span>${escapeHtml(r[labelKey])}</span>
            <strong>${escapeHtml(formatter(val, r))}</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>`;
      })
      .join('');
  }

  async function loadAdminStats() {
    try {
      const [ov, byCat, byMat, byStatus, byMonth] = await Promise.all([
        api('/thong-ke/tong-quan', { auth: true }),
        api('/thong-ke/san-pham-theo-danh-muc', { auth: true }),
        api('/thong-ke/san-pham-theo-chat-lieu', { auth: true }),
        api('/thong-ke/don-hang-theo-trang-thai', { auth: true }),
        api('/thong-ke/doanh-thu-theo-thang', { auth: true }),
      ]);
      const d = ov.data;
      $('adminKpis').innerHTML = [
        ['Tổng doanh thu', formatVnd(d.tong_doanh_thu)],
        ['Đơn hàng hoàn thành', `${d.so_don_hoan_thanh} / ${d.tong_don_hang}`],
        ['Tổng sản phẩm', `${d.tong_san_pham} (Hết hàng: ${d.san_pham_het_hang})`],
        ['Khách hàng / Người dùng', `${d.tong_khach_hang} / ${d.tong_nguoi_dung}`],
        ['Đánh giá sản phẩm', d.tong_danh_gia],
      ]
        .map(([k, v]) => `<div class="kpi-card"><span>${k}</span><strong>${escapeHtml(v)}</strong></div>`)
        .join('');

      renderBarChart($('chartCategory'), byCat.data || [], 'ten', 'so_luong_san_pham', (v) => `${v} SP`);
      renderBarChart($('chartMaterial'), byMat.data || [], 'ten_chat_lieu', 'so_luong_san_pham', (v) => `${v} SP`);

      const statusRows = (byStatus.data || []).map((x) => ({
        ...x,
        label: STATUS_LABELS[x.trang_thai] || x.trang_thai,
      }));
      renderBarChart($('chartOrderStatus'), statusRows, 'label', 'so_luong_don', (v) => `${v} đơn`);

      const monthRows = (byMonth.data || []).map((x) => ({
        ...x,
        label: `Tháng ${x.thang}/${x.nam}`,
      }));
      renderBarChart($('chartMonthlyRevenue'), monthRows, 'label', 'tong_doanh_thu', (v) => formatVnd(v));
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadAdminProducts() {
    const search = $('adminProdSearch').value.trim();
    const res = await api(`/san-pham?limit=100&search=${encodeURIComponent(search)}`);
    const rows = res.data || [];
    $('adminProductsBody').innerHTML = rows
      .map(
        (p) => `<tr>
          <td>#${p._id}</td>
          <td><strong>${escapeHtml(p.ten)}</strong><br><small>${p.chieu_dai_cm}×${p.chieu_rong_cm}×${p.chieu_cao_cm}cm</small></td>
          <td>${escapeHtml(p.id_danh_muc?.ten || '')}<br><small>${escapeHtml(p.id_chat_lieu?.ten || '')}</small></td>
          <td>${formatVnd(p.gia_khuyen_mai || p.gia)}</td>
          <td>${p.so_luong_ton}</td>
          <td>
            <button type="button" class="btn btn-sm ${p.noi_bat ? 'btn-accent' : 'btn-outline'}" data-toggle-featured="${p._id}">
              ${p.noi_bat ? 'Nổi bật' : 'Thường'}
            </button>
          </td>
          <td>
            <button type="button" class="btn btn-sm btn-outline" data-edit-prod="${p._id}">Sửa</button>
            <button type="button" class="btn btn-sm btn-danger" data-del-prod="${p._id}">Xóa</button>
          </td>
        </tr>`
      )
      .join('');
  }

  async function loadAdminOrders() {
    const search = $('adminOrderSearch').value.trim();
    const status = $('adminOrderStatus').value;
    const params = new URLSearchParams({ limit: '50' });
    if (search) params.set('search', search);
    if (status) params.set('trang_thai', status);
    const res = await api(`/don-hang?${params.toString()}`, { auth: true });
    $('adminOrdersBody').innerHTML = (res.data || [])
      .map(
        (o) => `<tr>
          <td><strong>${escapeHtml(o.ma_don_hang)}</strong></td>
          <td>${escapeHtml(o.nguoi_nhan?.ho_ten || '')}<br><small>${escapeHtml(o.nguoi_nhan?.so_dien_thoai || '')}</small></td>
          <td>${o.chi_tiet_don_hang.length} sản phẩm</td>
          <td><strong>${formatVnd(o.tong_tien)}</strong></td>
          <td>${escapeHtml(o.phuong_thuc_thanh_toan)}</td>
          <td><span class="status-pill status-${escapeHtml(o.trang_thai)}">${escapeHtml(STATUS_LABELS[o.trang_thai] || o.trang_thai)}</span></td>
          <td>
            <select data-order-status-select="${o._id}" ${o.trang_thai === 'da_huy' ? 'disabled' : ''}>
              ${Object.entries(STATUS_LABELS)
                .map(
                  ([val, label]) =>
                    `<option value="${val}" ${o.trang_thai === val ? 'selected' : ''}>${label}</option>`
                )
                .join('')}
            </select>
          </td>
        </tr>`
      )
      .join('');
  }

  async function loadAdminCatalog() {
    const endpoints = ['danh-muc', 'thuong-hieu', 'chat-lieu', 'mau-sac'];
    const results = await Promise.all(endpoints.map((ep) => api(`/${ep}?limit=100`)));
    endpoints.forEach((ep, idx) => {
      const items = results[idx].data || [];
      $(`attrList-${ep}`).innerHTML = items
        .map(
          (item) => `<div class="attr-item">
            <div style="display:flex;align-items:center;gap:8px">
              ${item.ma_mau ? `<span class="swatch" style="background:${escapeHtml(item.ma_mau)}"></span>` : ''}
              <span>${escapeHtml(item.ten)}</span>
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="btn btn-sm ${item.trang_thai ? 'btn-outline' : 'btn-ghost'}" data-toggle-attr="${ep}" data-id="${item._id}">
                ${item.trang_thai ? 'Hiện' : 'Ẩn'}
              </button>
              <button type="button" class="btn btn-sm btn-danger" data-del-attr="${ep}" data-id="${item._id}">Xóa</button>
            </div>
          </div>`
        )
        .join('');
    });
  }

  async function loadAdminUsers() {
    const res = await api('/users?limit=100', { auth: true });
    $('adminUsersBody').innerHTML = (res.data || [])
      .map(
        (u) => `<tr>
          <td>#${u._id}</td>
          <td><strong>${escapeHtml(u.ho_ten)}</strong></td>
          <td>${escapeHtml(u.email)}<br><small>${escapeHtml(u.so_dien_thoai || '')}</small></td>
          <td>
            <select data-user-role="${u._id}">
              <option value="khach_hang" ${u.vai_tro === 'khach_hang' ? 'selected' : ''}>Khách hàng</option>
              <option value="admin" ${u.vai_tro === 'admin' ? 'selected' : ''}>Admin</option>
            </select>
          </td>
          <td><span class="status-pill ${u.trang_thai ? 'status-hoan_thanh' : 'status-da_huy'}">${u.trang_thai ? 'Hoạt động' : 'Đã khóa'}</span></td>
          <td>
            <button type="button" class="btn btn-sm btn-outline" data-toggle-user-status="${u._id}">
              ${u.trang_thai ? 'Khóa' : 'Mở khóa'}
            </button>
          </td>
        </tr>`
      )
      .join('');
  }

  function openAdminProductForm(product = null) {
    $('apId').value = product ? product._id : '';
    $('adminProductModalTitle').textContent = product ? `Sửa sản phẩm #${product._id}` : 'Thêm sản phẩm mới';
    $('apTen').value = product?.ten || '';
    $('apDanhMuc').value = product?.id_danh_muc?._id || product?.id_danh_muc || '';
    $('apThuongHieu').value = product?.id_thuong_hieu?._id || product?.id_thuong_hieu || '';
    $('apChatLieu').value = product?.id_chat_lieu?._id || product?.id_chat_lieu || '';
    $('apGia').value = product?.gia ?? '';
    $('apGiaKm').value = product?.gia_khuyen_mai ?? '';
    $('apTon').value = product?.so_luong_ton ?? 10;
    $('apBaoHanh').value = product?.thoi_gian_bao_hanh_thang ?? 12;
    $('apDai').value = product?.chieu_dai_cm ?? 120;
    $('apRong').value = product?.chieu_rong_cm ?? 60;
    $('apCao').value = product?.chieu_cao_cm ?? 75;
    $('apTaiTrong').value = product?.tai_trong_kg ?? 120;
    $('apDieuChinh').checked = Boolean(product?.co_dieu_chinh_do_cao);
    $('apNoiBat').checked = Boolean(product?.noi_bat);
    $('apMoTa').value = product?.mo_ta || '';
    $('apImages').value = '';

    const selectedColors = new Set((product?.ds_id_mau_sac || []).map((c) => c._id || c));
    document.querySelectorAll('input[name="apColor"]').forEach((cb) => {
      cb.checked = selectedColors.has(Number(cb.value));
    });
    openModal('adminProductModal');
  }

  /* ==================== EVENT LISTENERS ==================== */
  function bindEvents() {
    // Top nav
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    $('heroExploreBtn').addEventListener('click', () => {
      $('filterForm').scrollIntoView({ behavior: 'smooth' });
    });
    $('heroSuggestBtn').addEventListener('click', () => {
      switchTab('suggest');
      runSuggest();
    });

    // Category pills
    $('categoryPills').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      state.filters.id_danh_muc = btn.dataset.cat;
      state.filters.page = 1;
      loadProducts();
    });

    // Filters
    $('filterForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.filters.search = $('fSearch').value.trim();
      state.filters.id_thuong_hieu = $('fBrand').value;
      state.filters.id_chat_lieu = $('fMaterial').value;
      state.filters.id_mau_sac = $('fColor').value;
      state.filters.sort = $('fSort').value;
      state.filters.gia_min = $('fGiaMin').value;
      state.filters.gia_max = $('fGiaMax').value;
      state.filters.tai_trong_min = $('fTaiTrongMin').value;
      state.filters.co_dieu_chinh_do_cao = $('fAdjustable').value;
      state.filters.page = 1;
      loadProducts();
    });

    $('resetFilterBtn').addEventListener('click', () => {
      $('filterForm').reset();
      state.filters = { ...state.filters, search: '', id_danh_muc: '', id_thuong_hieu: '', id_chat_lieu: '', id_mau_sac: '', gia_min: '', gia_max: '', tai_trong_min: '', co_dieu_chinh_do_cao: '', sort: '-createdAt', page: 1 };
      document.querySelectorAll('#categoryPills .pill').forEach((p, idx) => p.classList.toggle('active', idx === 0));
      loadProducts();
    });

    // Pagination
    $('paginationBar').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-page]');
      if (!btn) return;
      state.filters.page = Number(btn.dataset.page);
      loadProducts();
      window.scrollTo({ top: 320, behavior: 'smooth' });
    });

    // Product grid delegation (storefront + suggest)
    [$('productGrid'), $('suggestGrid')].forEach((grid) => {
      grid.addEventListener('click', (e) => {
        const actionEl = e.target.closest('[data-action]');
        if (!actionEl) return;
        const id = Number(actionEl.dataset.id);
        if (actionEl.dataset.action === 'view-product') openProductDetail(id);
        if (actionEl.dataset.action === 'quick-add') addToCart(id, 1);
      });
    });

    // Suggest form
    $('suggestForm').addEventListener('submit', (e) => {
      e.preventDefault();
      runSuggest();
    });

    // Modal closes
    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => closeModal(el.dataset.closeModal));
    });

    // Product modal interactions (color select, add cart, review)
    $('productModalContent').addEventListener('click', async (e) => {
      const colorBtn = e.target.closest('[data-color-id]');
      if (colorBtn) {
        document.querySelectorAll('#detailColorPicker .color-option').forEach((b) => b.classList.remove('selected'));
        colorBtn.classList.add('selected');
        state.selectedColorId = Number(colorBtn.dataset.colorId);
        return;
      }
      if (e.target.id === 'detailAddCartBtn' && state.activeProduct) {
        const qty = Number($('detailQty')?.value || 1);
        await addToCart(state.activeProduct._id, qty, state.selectedColorId);
        return;
      }
      const delRevBtn = e.target.closest('[data-action="delete-review"]');
      if (delRevBtn && state.activeProduct) {
        try {
          await api(`/danh-gia/${delRevBtn.dataset.reviewId}`, { method: 'DELETE', auth: true });
          toast('Đã xóa đánh giá', 'success');
          openProductDetail(state.activeProduct._id);
          loadProducts();
        } catch (err) {
          toast(err.message, 'error');
        }
      }
    });

    $('productModalContent').addEventListener('submit', async (e) => {
      if (e.target.id !== 'reviewForm' || !state.activeProduct) return;
      e.preventDefault();
      try {
        await api('/danh-gia', {
          method: 'POST',
          body: {
            id_san_pham: state.activeProduct._id,
            so_sao: Number($('revStars').value),
            binh_luan: $('revComment').value.trim(),
          },
          auth: true,
        });
        toast('Cảm ơn bạn đã đánh giá!', 'success');
        openProductDetail(state.activeProduct._id);
        loadProducts();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    // Cart Drawer
    $('openCartBtn').addEventListener('click', openCartDrawer);
    $('closeCartBtn').addEventListener('click', closeCartDrawer);
    $('cartOverlay').addEventListener('click', closeCartDrawer);

    $('cartBody').addEventListener('click', async (e) => {
      const dec = e.target.closest('[data-cart-dec]');
      const inc = e.target.closest('[data-cart-inc]');
      const del = e.target.closest('[data-cart-del]');
      try {
        if (dec || inc) {
          const el = dec || inc;
          const id = el.dataset.cartDec || el.dataset.cartInc;
          const curQty = Number(el.dataset.qty);
          const colorId = el.dataset.color ? Number(el.dataset.color) : null;
          const nextQty = inc ? curQty + 1 : curQty - 1;
          if (nextQty <= 0) {
            const q = colorId ? `?id_mau_sac=${colorId}` : '';
            const res = await api(`/gio-hang/${id}${q}`, { method: 'DELETE', auth: true });
            state.cart = res.data;
          } else {
            const res = await api(`/gio-hang/${id}`, {
              method: 'PUT',
              body: { so_luong: nextQty, id_mau_sac: colorId },
              auth: true,
            });
            state.cart = res.data;
          }
          $('cartBadge').textContent = state.cart.tong_so_luong || 0;
          renderCartDrawer();
        } else if (del) {
          const colorId = del.dataset.color ? `?id_mau_sac=${del.dataset.color}` : '';
          const res = await api(`/gio-hang/${del.dataset.cartDel}${colorId}`, { method: 'DELETE', auth: true });
          state.cart = res.data;
          $('cartBadge').textContent = state.cart.tong_so_luong || 0;
          renderCartDrawer();
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('cartFooter').addEventListener('submit', async (e) => {
      if (e.target.id !== 'checkoutForm') return;
      e.preventDefault();
      try {
        const res = await api('/don-hang', {
          method: 'POST',
          body: {
            ho_ten: $('coName').value.trim(),
            so_dien_thoai: $('coPhone').value.trim(),
            dia_chi: $('coAddress').value.trim(),
            email: state.user.email,
            phuong_thuc_thanh_toan: $('coPay').value,
            ghi_chu: $('coNote').value.trim(),
          },
          auth: true,
        });
        toast(`Đặt hàng thành công! Mã đơn: ${res.data.ma_don_hang}`, 'success');
        closeCartDrawer();
        await loadCart();
        await loadProducts();
        switchTab('orders');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    // Auth Modal & Forms
    $('openLoginBtn').addEventListener('click', () => {
      $('tabLoginBtn').click();
      openModal('authModal');
    });
    $('openRegisterBtn').addEventListener('click', () => {
      $('tabRegisterBtn').click();
      openModal('authModal');
    });
    $('tabLoginBtn').addEventListener('click', () => {
      $('tabLoginBtn').classList.add('active');
      $('tabRegisterBtn').classList.remove('active');
      $('loginForm').classList.remove('hidden');
      $('registerForm').classList.add('hidden');
    });
    $('tabRegisterBtn').addEventListener('click', () => {
      $('tabRegisterBtn').classList.add('active');
      $('tabLoginBtn').classList.remove('active');
      $('registerForm').classList.remove('hidden');
      $('loginForm').classList.add('hidden');
    });

    $('fillCustomerDemo').addEventListener('click', () => {
      $('loginEmail').value = 'khoi.nguyen@demo.local';
      $('loginPass').value = '123456';
    });
    $('fillAdminDemo').addEventListener('click', () => {
      $('loginEmail').value = 'admin@officefurniture.vn';
      $('loginPass').value = '123456';
    });

    $('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/auth/login', {
          method: 'POST',
          body: { email: $('loginEmail').value.trim(), mat_khau: $('loginPass').value },
        });
        state.token = res.data.token;
        localStorage.setItem(TOKEN_KEY, state.token);
        state.user = res.data.user;
        renderAuthHeader();
        await loadCart();
        closeModal('authModal');
        toast(`Xin chào ${state.user.ho_ten}!`, 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/auth/register', {
          method: 'POST',
          body: {
            ho_ten: $('regName').value.trim(),
            email: $('regEmail').value.trim(),
            mat_khau: $('regPass').value,
            so_dien_thoai: $('regPhone').value.trim(),
            dia_chi: $('regAddress').value.trim(),
          },
        });
        state.token = res.data.token;
        localStorage.setItem(TOKEN_KEY, state.token);
        state.user = res.data.user;
        renderAuthHeader();
        await loadCart();
        closeModal('authModal');
        toast('Đăng ký tài khoản thành công!', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('logoutBtn').addEventListener('click', () => {
      state.token = '';
      state.user = null;
      state.cart = { items: [], tong_so_luong: 0, tong_tien: 0 };
      localStorage.removeItem(TOKEN_KEY);
      renderAuthHeader();
      switchTab('store');
      toast('Đã đăng xuất');
    });

    // Profile
    $('openProfileBtn').addEventListener('click', () => openModal('profileModal'));
    $('profileForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await api('/auth/me', {
          method: 'PUT',
          body: {
            ho_ten: $('profName').value.trim(),
            so_dien_thoai: $('profPhone').value.trim(),
            dia_chi: $('profAddress').value.trim(),
          },
          auth: true,
        });
        state.user = res.data;
        renderAuthHeader();
        toast('Cập nhật hồ sơ thành công', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('avatarForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = $('avatarInput').files[0];
      if (!file) return toast('Vui lòng chọn ảnh', 'error');
      const form = new FormData();
      form.append('anh_dai_dien', file);
      try {
        const res = await api('/auth/me/avatar', { method: 'POST', body: form, auth: true });
        state.user = res.data;
        renderAuthHeader();
        toast('Đã cập nhật ảnh đại diện', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('changePasswordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/auth/change-password', {
          method: 'PUT',
          body: { mat_khau_cu: $('oldPass').value, mat_khau_moi: $('newPass').value },
          auth: true,
        });
        $('changePasswordForm').reset();
        toast('Đổi mật khẩu thành công', 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    // My orders
    $('myOrderStatusFilter').addEventListener('change', loadMyOrders);
    $('myOrdersList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-cancel-order]');
      if (!btn) return;
      try {
        await api(`/don-hang/${btn.dataset.cancelOrder}/huy`, { method: 'PATCH', auth: true });
        toast('Đã hủy đơn hàng và hoàn lại tồn kho', 'success');
        loadMyOrders();
        loadProducts();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    // Admin Subnav
    $('adminSubnav').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-admin-tab]');
      if (!btn) return;
      document.querySelectorAll('#adminSubnav .pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.admin-pane').forEach((p) => p.classList.remove('active'));
      $(`admin-${btn.dataset.adminTab}`).classList.add('active');
      loadAdminDashboard();
    });

    $('adminProdSearch').addEventListener('input', loadAdminProducts);
    $('adminOrderSearch').addEventListener('input', loadAdminOrders);
    $('adminOrderStatus').addEventListener('change', loadAdminOrders);

    $('openNewProductBtn').addEventListener('click', () => openAdminProductForm(null));

    $('adminProductsBody').addEventListener('click', async (e) => {
      const feat = e.target.closest('[data-toggle-featured]');
      const edit = e.target.closest('[data-edit-prod]');
      const del = e.target.closest('[data-del-prod]');
      try {
        if (feat) {
          await api(`/san-pham/${feat.dataset.toggleFeatured}/noi-bat`, { method: 'PATCH', auth: true });
          loadAdminProducts();
          loadProducts();
        } else if (edit) {
          const res = await api(`/san-pham/${edit.dataset.editProd}`);
          openAdminProductForm(res.data);
        } else if (del) {
          if (!confirm('Bạn chắc chắn muốn xóa sản phẩm này?')) return;
          await api(`/san-pham/${del.dataset.delProd}`, { method: 'DELETE', auth: true });
          toast('Đã xóa sản phẩm', 'success');
          loadAdminProducts();
          loadProducts();
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('adminProductForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = $('apId').value;
      const colors = Array.from(document.querySelectorAll('input[name="apColor"]:checked')).map((c) => Number(c.value));
      const payload = {
        ten: $('apTen').value.trim(),
        id_danh_muc: Number($('apDanhMuc').value),
        id_thuong_hieu: Number($('apThuongHieu').value),
        id_chat_lieu: Number($('apChatLieu').value),
        gia: Number($('apGia').value),
        gia_khuyen_mai: $('apGiaKm').value ? Number($('apGiaKm').value) : null,
        so_luong_ton: Number($('apTon').value),
        thoi_gian_bao_hanh_thang: Number($('apBaoHanh').value || 12),
        chieu_dai_cm: Number($('apDai').value),
        chieu_rong_cm: Number($('apRong').value),
        chieu_cao_cm: Number($('apCao').value),
        tai_trong_kg: Number($('apTaiTrong').value || 100),
        ds_id_mau_sac: colors,
        co_dieu_chinh_do_cao: $('apDieuChinh').checked,
        noi_bat: $('apNoiBat').checked,
        mo_ta: $('apMoTa').value.trim(),
      };

      try {
        const res = id
          ? await api(`/san-pham/${id}`, { method: 'PUT', body: payload, auth: true })
          : await api('/san-pham', { method: 'POST', body: payload, auth: true });

        const savedId = res.data._id;
        const files = $('apImages').files;
        if (files && files.length > 0) {
          const form = new FormData();
          Array.from(files).slice(0, 5).forEach((f) => form.append('hinh_anh', f));
          await api(`/san-pham/${savedId}/upload`, { method: 'POST', body: form, auth: true });
        }

        closeModal('adminProductModal');
        toast(id ? 'Cập nhật sản phẩm thành công' : 'Thêm sản phẩm thành công', 'success');
        loadAdminProducts();
        loadProducts();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('adminOrdersBody').addEventListener('change', async (e) => {
      const sel = e.target.closest('[data-order-status-select]');
      if (!sel) return;
      try {
        await api(`/don-hang/${sel.dataset.orderStatusSelect}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: sel.value },
          auth: true,
        });
        toast('Cập nhật trạng thái đơn hàng thành công', 'success');
        loadAdminOrders();
      } catch (err) {
        toast(err.message, 'error');
        loadAdminOrders();
      }
    });

    // Admin Catalog Attributes
    document.querySelectorAll('[data-add-attr]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.addAttr;
        $('attrType').value = type;
        $('attrForm').reset();
        $('attrColorHexWrap').classList.toggle('hidden', type !== 'mau-sac');
        $('attrCountryWrap').classList.toggle('hidden', type !== 'thuong-hieu');
        $('attrWarrantyWrap').classList.toggle('hidden', type !== 'thuong-hieu');
        $('attrDescWrap').classList.toggle('hidden', type === 'mau-sac');
        $('attrModalTitle').textContent = `Thêm ${type.replace('-', ' ')}`;
        openModal('attrModal');
      });
    });

    $('attrForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = $('attrType').value;
      const body = { ten: $('attrTen').value.trim() };
      if (type === 'mau-sac') body.ma_mau = $('attrMaMau').value;
      else body.mo_ta = $('attrMoTa').value.trim();
      if (type === 'thuong-hieu') {
        body.quoc_gia = $('attrQuocGia').value.trim();
        body.chinh_sach_bao_hanh = $('attrBaoHanh').value.trim();
      }
      try {
        await api(`/${type}`, { method: 'POST', body, auth: true });
        closeModal('attrModal');
        toast('Thêm thành công', 'success');
        await loadLookups();
        await loadAdminCatalog();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('admin-catalog').addEventListener('click', async (e) => {
      const tog = e.target.closest('[data-toggle-attr]');
      const del = e.target.closest('[data-del-attr]');
      try {
        if (tog) {
          await api(`/${tog.dataset.toggleAttr}/${tog.dataset.id}/trang-thai`, { method: 'PATCH', auth: true });
          await loadLookups();
          await loadAdminCatalog();
        } else if (del) {
          if (!confirm('Xác nhận xóa mục này?')) return;
          await api(`/${del.dataset.delAttr}/${del.dataset.id}`, { method: 'DELETE', auth: true });
          toast('Đã xóa thành công', 'success');
          await loadLookups();
          await loadAdminCatalog();
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('adminUsersBody').addEventListener('change', async (e) => {
      const sel = e.target.closest('[data-user-role]');
      if (!sel) return;
      try {
        await api(`/users/${sel.dataset.userRole}/role`, {
          method: 'PUT',
          body: { vai_tro: sel.value },
          auth: true,
        });
        toast('Cập nhật vai trò thành công', 'success');
        loadAdminUsers();
      } catch (err) {
        toast(err.message, 'error');
        loadAdminUsers();
      }
    });

    $('adminUsersBody').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-toggle-user-status]');
      if (!btn) return;
      try {
        await api(`/users/${btn.dataset.toggleUserStatus}/status`, { method: 'PATCH', auth: true });
        toast('Đã cập nhật trạng thái tài khoản', 'success');
        loadAdminUsers();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  /* ==================== INIT ==================== */
  async function init() {
    bindEvents();
    try {
      await Promise.all([loadLookups(), loadProducts(), syncAuth()]);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  init();
})();
