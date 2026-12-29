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
    admin: {
      prodPage: 1,
      orderPage: 1,
      revPage: 1,
      userPage: 1,
      editingProduct: null,
      catalogCache: {},
    },
  };

  const ORDER_FLOW = {
    cho_xac_nhan: ['cho_xac_nhan', 'da_xac_nhan', 'dang_giao', 'hoan_thanh', 'da_huy'],
    da_xac_nhan: ['da_xac_nhan', 'dang_giao', 'hoan_thanh', 'da_huy'],
    dang_giao: ['dang_giao', 'hoan_thanh', 'da_huy'],
    hoan_thanh: ['hoan_thanh'],
    da_huy: ['da_huy'],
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

    // Admin product modal selects & filter selects
    populateSelect($('adminProdCat'), state.categories, 'Tất cả danh mục');
    populateSelect($('adminProdBrand'), state.brands, 'Tất cả thương hiệu');
    populateSelect($('adminProdMat'), state.materials, 'Tất cả chất liệu');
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
    if (activeSub === 'reviews') await loadAdminReviews();
    if (activeSub === 'users') await loadAdminUsers();
  }

  function renderAdminPagination(containerEl, pagination, onPage) {
    const { page = 1, totalPages = 1, total = 0 } = pagination || {};
    if (totalPages <= 1) {
      containerEl.innerHTML = total ? `<span class="result-summary">Tổng cộng: ${total} mục</span>` : '';
      return;
    }
    const buttons = [`<span class="result-summary" style="margin:0 10px 0 0;align-self:center">Tổng: ${total}</span>`];
    for (let i = 1; i <= totalPages; i += 1) {
      buttons.push(
        `<button type="button" class="page-btn ${i === page ? 'active' : ''}" data-admin-page="${i}">${i}</button>`
      );
    }
    containerEl.innerHTML = buttons.join('');
    containerEl.onclick = (e) => {
      const btn = e.target.closest('[data-admin-page]');
      if (!btn) return;
      onPage(Number(btn.dataset.adminPage));
    };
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
      const groupBy = $('statsGroupBy')?.value || 'danh_muc';
      const year = $('statsYear')?.value || '';
      const groupQuery = groupBy === 'thuong_hieu' ? '?nhom_theo=thuong_hieu' : '';
      const monthQuery = year ? `?nam=${encodeURIComponent(year)}` : '';

      $('chartGroupTitle').textContent =
        groupBy === 'thuong_hieu' ? 'Sản phẩm theo thương hiệu' : 'Sản phẩm theo danh mục';

      const [ov, byCat, byMat, byStatus, byMonth] = await Promise.all([
        api('/thong-ke/tong-quan', { auth: true }),
        api(`/thong-ke/san-pham-theo-danh-muc${groupQuery}`, { auth: true }),
        api('/thong-ke/san-pham-theo-chat-lieu', { auth: true }),
        api('/thong-ke/don-hang-theo-trang-thai', { auth: true }),
        api(`/thong-ke/doanh-thu-theo-thang${monthQuery}`, { auth: true }),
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
    try {
      const params = new URLSearchParams({
        page: String(state.admin.prodPage),
        limit: '10',
        sort: $('adminProdSort')?.value || '-createdAt',
      });
      const search = $('adminProdSearch').value.trim();
      const cat = $('adminProdCat').value;
      const brand = $('adminProdBrand').value;
      const mat = $('adminProdMat').value;
      const status = $('adminProdStatus').value;

      if (search) params.set('search', search);
      if (cat) params.set('id_danh_muc', cat);
      if (brand) params.set('id_thuong_hieu', brand);
      if (mat) params.set('id_chat_lieu', mat);
      if (status !== '') params.set('trang_thai', status);

      const res = await api(`/san-pham?${params.toString()}`);
      const rows = res.data || [];
      if (!rows.length) {
        $('adminProductsBody').innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--ink-muted)">Không tìm thấy sản phẩm phù hợp.</td></tr>`;
      } else {
        $('adminProductsBody').innerHTML = rows
          .map((p) => {
            const hasSale = p.gia_khuyen_mai && p.gia_khuyen_mai < p.gia;
            return `<tr class="${p.trang_thai ? '' : 'row-dim'}">
              <td>
                <div class="prod-cell">
                  <div class="admin-thumb">${renderVisual(p)}</div>
                  <div>
                    <strong>${escapeHtml(p.ten)}</strong>
                    <br><small>#${p._id} • ${p.chieu_dai_cm}×${p.chieu_rong_cm}×${p.chieu_cao_cm} cm</small>
                    ${p.so_luong_ton === 0 ? '<br><span class="stock-badge-out">Hết hàng</span>' : ''}
                  </div>
                </div>
              </td>
              <td>${escapeHtml(p.id_danh_muc?.ten || '')}<br><small>${escapeHtml(p.id_chat_lieu?.ten || '')} • ${escapeHtml(p.id_thuong_hieu?.ten || '')}</small></td>
              <td>
                <strong>${formatVnd(hasSale ? p.gia_khuyen_mai : p.gia)}</strong>
                ${hasSale ? `<br><small style="text-decoration:line-through;color:var(--ink-muted)">${formatVnd(p.gia)}</small>` : ''}
              </td>
              <td>
                <div class="stock-inline">
                  <input type="number" min="0" value="${p.so_luong_ton}" data-stock-input="${p._id}" aria-label="Tồn kho ${escapeHtml(p.ten)}" />
                  <button type="button" class="btn btn-sm btn-outline" data-save-stock="${p._id}" title="Lưu tồn kho">Lưu</button>
                </div>
              </td>
              <td>
                <button type="button" class="btn btn-sm ${p.trang_thai ? 'btn-outline' : 'btn-ghost'}" data-toggle-prod-status="${p._id}" data-next-status="${!p.trang_thai}">
                  ${p.trang_thai ? 'Hiện' : 'Ẩn'}
                </button>
              </td>
              <td>
                <button type="button" class="btn btn-sm ${p.noi_bat ? 'btn-accent' : 'btn-outline'}" data-toggle-featured="${p._id}">
                  ${p.noi_bat ? 'Nổi bật' : 'Thường'}
                </button>
              </td>
              <td>
                <div class="action-group">
                  <button type="button" class="btn btn-sm btn-outline" data-edit-prod="${p._id}">Sửa</button>
                  <button type="button" class="btn btn-sm btn-danger" data-del-prod="${p._id}">Xóa</button>
                </div>
              </td>
            </tr>`;
          })
          .join('');
      }
      renderAdminPagination($('adminProductsPagination'), res.pagination, (p) => {
        state.admin.prodPage = p;
        loadAdminProducts();
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function renderExistingProductImages(product) {
    const imgs = Array.isArray(product?.hinh_anh) ? product.hinh_anh : [];
    const wrap = $('apExistingImagesWrap');
    const container = $('apExistingImages');
    if (!product || imgs.length === 0) {
      wrap.classList.add('hidden');
      container.innerHTML = '';
      return;
    }
    wrap.classList.remove('hidden');
    container.innerHTML = imgs
      .map(
        (img) => `<div class="existing-img-item">
          <img src="${escapeHtml(img)}" alt="Ảnh sản phẩm" />
          <button type="button" class="existing-img-del" data-del-img="${escapeHtml(img)}" title="Xóa ảnh này">✕</button>
        </div>`
      )
      .join('');
  }

  async function loadAdminOrders() {
    try {
      const search = $('adminOrderSearch').value.trim();
      const status = $('adminOrderStatus').value;
      const sort = $('adminOrderSort')?.value || '-ngay_dat';
      const params = new URLSearchParams({
        page: String(state.admin.orderPage),
        limit: '15',
        sort,
      });
      if (search) params.set('search', search);
      if (status) params.set('trang_thai', status);
      const res = await api(`/don-hang?${params.toString()}`, { auth: true });
      const rows = res.data || [];
      if (!rows.length) {
        $('adminOrdersBody').innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--ink-muted)">Không tìm thấy đơn hàng nào.</td></tr>`;
      } else {
        $('adminOrdersBody').innerHTML = rows
          .map((o) => {
            const allowed = ORDER_FLOW[o.trang_thai] || Object.keys(STATUS_LABELS);
            const locked = o.trang_thai === 'da_huy' || o.trang_thai === 'hoan_thanh';
            return `<tr>
              <td><strong>${escapeHtml(o.ma_don_hang)}</strong><br><small>${new Date(o.ngay_dat).toLocaleDateString('vi-VN')}</small></td>
              <td>${escapeHtml(o.nguoi_nhan?.ho_ten || '')}<br><small>${escapeHtml(o.nguoi_nhan?.so_dien_thoai || '')}</small></td>
              <td>${o.chi_tiet_don_hang.length} sản phẩm</td>
              <td><strong>${formatVnd(o.tong_tien)}</strong></td>
              <td>${escapeHtml(o.phuong_thuc_thanh_toan)}</td>
              <td><span class="status-pill status-${escapeHtml(o.trang_thai)}">${escapeHtml(STATUS_LABELS[o.trang_thai] || o.trang_thai)}</span></td>
              <td>
                <div class="order-actions-cell">
                  <button type="button" class="btn btn-sm btn-outline" data-view-order="${o._id}">Chi tiết</button>
                  <select data-order-status-select="${o._id}" data-current-status="${escapeHtml(o.trang_thai)}" ${locked ? 'disabled' : ''}>
                    ${Object.entries(STATUS_LABELS)
                      .filter(([val]) => allowed.includes(val))
                      .map(
                        ([val, label]) =>
                          `<option value="${val}" ${o.trang_thai === val ? 'selected' : ''}>${label}</option>`
                      )
                      .join('')}
                  </select>
                </div>
              </td>
            </tr>`;
          })
          .join('');
      }
      renderAdminPagination($('adminOrdersPagination'), res.pagination, (p) => {
        state.admin.orderPage = p;
        loadAdminOrders();
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function openAdminOrderDetail(orderId) {
    try {
      const res = await api(`/don-hang/${orderId}`, { auth: true });
      const o = res.data;
      $('adminOrderModalContent').innerHTML = `
        <div class="order-head" style="padding-right:36px">
          <div>
            <h3 style="margin:0">Chi tiết đơn hàng #${escapeHtml(o.ma_don_hang)}</h3>
            <small style="color:var(--ink-muted)">Ngày đặt: ${new Date(o.ngay_dat).toLocaleString('vi-VN')}</small>
          </div>
          <span class="status-pill status-${escapeHtml(o.trang_thai)}">${escapeHtml(STATUS_LABELS[o.trang_thai] || o.trang_thai)}</span>
        </div>
        <div class="detail-grid-2">
          <div class="detail-spec-item">
            <span>Người nhận</span>
            <strong>${escapeHtml(o.nguoi_nhan?.ho_ten || '')}</strong><br>
            <small>${escapeHtml(o.nguoi_nhan?.so_dien_thoai || '')} • ${escapeHtml(o.nguoi_nhan?.email || '')}</small>
          </div>
          <div class="detail-spec-item">
            <span>Địa chỉ giao hàng</span>
            <strong>${escapeHtml(o.nguoi_nhan?.dia_chi || '')}</strong>
          </div>
          <div class="detail-spec-item">
            <span>Tài khoản đặt hàng</span>
            <strong>${escapeHtml(o.id_user?.ho_ten || '')}</strong><br>
            <small>${escapeHtml(o.id_user?.email || '')}</small>
          </div>
          <div class="detail-spec-item">
            <span>Thanh toán &amp; Ghi chú</span>
            <strong>${escapeHtml(o.phuong_thuc_thanh_toan)}</strong><br>
            <small>${escapeHtml(o.ghi_chu || 'Không có ghi chú')}</small>
          </div>
        </div>
        <div class="table-wrap" style="margin-top:12px">
          <table class="data-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Màu sắc</th>
                <th>Đơn giá</th>
                <th>SL</th>
                <th>Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              ${o.chi_tiet_don_hang
                .map(
                  (item) => `<tr>
                    <td><strong>${escapeHtml(item.ten_san_pham)}</strong></td>
                    <td>${
                      item.id_mau_sac?.ten
                        ? `<span style="display:inline-flex;align-items:center;gap:6px"><span class="swatch" style="background:${escapeHtml(item.id_mau_sac.ma_mau || '#94a3b8')}"></span>${escapeHtml(item.id_mau_sac.ten)}</span>`
                        : '<small style="color:var(--ink-muted)">Mặc định</small>'
                    }</td>
                    <td>${formatVnd(item.don_gia)}</td>
                    <td>${item.so_luong}</td>
                    <td><strong>${formatVnd(item.thanh_tien)}</strong></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end;align-items:center;gap:12px;margin-top:14px">
          <span>Tổng thanh toán:</span>
          <strong style="font-size:1.25rem;color:var(--accent)">${formatVnd(o.tong_tien)}</strong>
        </div>
      `;
      openModal('adminOrderModal');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadAdminCatalog() {
    try {
      const endpoints = ['danh-muc', 'thuong-hieu', 'chat-lieu', 'mau-sac'];
      const search = $('adminCatalogSearch')?.value.trim() || '';
      const status = $('adminCatalogStatus')?.value ?? '';
      const params = new URLSearchParams({ limit: '100' });
      if (search) params.set('search', search);
      if (status !== '') params.set('trang_thai', status);

      const results = await Promise.all(endpoints.map((ep) => api(`/${ep}?${params.toString()}`)));
      endpoints.forEach((ep, idx) => {
        const items = results[idx].data || [];
        state.admin.catalogCache[ep] = new Map(items.map((item) => [item._id, item]));
        if (!items.length) {
          $(`attrList-${ep}`).innerHTML = '<p style="color:var(--ink-muted);font-size:0.84rem;margin:4px 0">Không có dữ liệu phù hợp.</p>';
          return;
        }
        $(`attrList-${ep}`).innerHTML = items
          .map((item) => {
            const metaParts = [];
            if (item.ma_mau) metaParts.push(item.ma_mau);
            if (item.quoc_gia) metaParts.push(item.quoc_gia);
            if (item.chinh_sach_bao_hanh) metaParts.push(item.chinh_sach_bao_hanh);
            if (item.mo_ta) metaParts.push(item.mo_ta);
            return `<div class="attr-item ${item.trang_thai ? '' : 'row-dim'}">
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:8px">
                  ${item.ma_mau ? `<span class="swatch" style="background:${escapeHtml(item.ma_mau)}"></span>` : ''}
                  <strong>${escapeHtml(item.ten)}</strong>
                </div>
                ${metaParts.length ? `<div class="attr-meta">${escapeHtml(metaParts.join(' • '))}</div>` : ''}
              </div>
              <div class="action-group" style="flex-shrink:0">
                <button type="button" class="btn btn-sm btn-outline" data-edit-attr="${ep}" data-id="${item._id}">Sửa</button>
                <button type="button" class="btn btn-sm ${item.trang_thai ? 'btn-outline' : 'btn-ghost'}" data-toggle-attr="${ep}" data-id="${item._id}">
                  ${item.trang_thai ? 'Hiện' : 'Ẩn'}
                </button>
                <button type="button" class="btn btn-sm btn-danger" data-del-attr="${ep}" data-id="${item._id}">Xóa</button>
              </div>
            </div>`;
          })
          .join('');
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openAttrModal(type, item = null) {
    $('attrType').value = type;
    $('attrId').value = item ? item._id : '';
    $('attrForm').reset();
    $('attrColorHexWrap').classList.toggle('hidden', type !== 'mau-sac');
    $('attrCountryWrap').classList.toggle('hidden', type !== 'thuong-hieu');
    $('attrWarrantyWrap').classList.toggle('hidden', type !== 'thuong-hieu');
    $('attrDescWrap').classList.toggle('hidden', type === 'mau-sac');

    const labels = {
      'danh-muc': 'danh mục',
      'thuong-hieu': 'thương hiệu',
      'chat-lieu': 'chất liệu',
      'mau-sac': 'màu sắc',
    };
    $('attrModalTitle').textContent = `${item ? 'Sửa' : 'Thêm'} ${labels[type] || type}`;
    if (item) {
      $('attrTen').value = item.ten || '';
      $('attrMaMau').value = item.ma_mau || '#1E293B';
      $('attrQuocGia').value = item.quoc_gia || '';
      $('attrBaoHanh').value = item.chinh_sach_bao_hanh || '';
      $('attrMoTa').value = item.mo_ta || '';
    }
    openModal('attrModal');
  }

  async function loadAdminReviews() {
    try {
      const params = new URLSearchParams({
        page: String(state.admin.revPage),
        limit: '15',
      });
      const search = $('adminRevSearch')?.value.trim() || '';
      const stars = $('adminRevStars')?.value || '';
      const status = $('adminRevStatus')?.value ?? '';
      if (search) params.set('search', search);
      if (stars) params.set('so_sao', stars);
      if (status !== '') params.set('trang_thai', status);

      const res = await api(`/danh-gia/admin?${params.toString()}`, { auth: true });
      const rows = res.data || [];
      if (!rows.length) {
        $('adminReviewsBody').innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--ink-muted)">Không tìm thấy đánh giá nào.</td></tr>`;
      } else {
        $('adminReviewsBody').innerHTML = rows
          .map(
            (r) => `<tr class="${r.trang_thai ? '' : 'row-dim'}">
              <td>#${r._id}</td>
              <td><strong>${escapeHtml(r.id_san_pham?.ten || `SP #${r.id_san_pham}`)}</strong></td>
              <td>${escapeHtml(r.id_user?.ho_ten || 'Ẩn danh')}<br><small>${escapeHtml(r.id_user?.email || '')}</small></td>
              <td style="white-space:nowrap">${'★'.repeat(r.so_sao)}${'☆'.repeat(5 - r.so_sao)}</td>
              <td class="comment-cell">${escapeHtml(r.binh_luan || '(Không có bình luận)')}</td>
              <td>${new Date(r.createdAt).toLocaleDateString('vi-VN')}</td>
              <td>
                <button type="button" class="btn btn-sm ${r.trang_thai ? 'btn-outline' : 'btn-ghost'}" data-toggle-rev="${r._id}">
                  ${r.trang_thai ? 'Đang hiện' : 'Đang ẩn'}
                </button>
              </td>
              <td>
                <button type="button" class="btn btn-sm btn-danger" data-admin-del-rev="${r._id}">Xóa</button>
              </td>
            </tr>`
          )
          .join('');
      }
      renderAdminPagination($('adminReviewsPagination'), res.pagination, (p) => {
        state.admin.revPage = p;
        loadAdminReviews();
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function loadAdminUsers() {
    try {
      const params = new URLSearchParams({
        page: String(state.admin.userPage),
        limit: '15',
        sort: $('adminUserSort')?.value || '_id',
      });
      const search = $('adminUserSearch')?.value.trim() || '';
      const role = $('adminUserRole')?.value || '';
      const status = $('adminUserStatus')?.value ?? '';
      if (search) params.set('search', search);
      if (role) params.set('vai_tro', role);
      if (status !== '') params.set('trang_thai', status);

      const res = await api(`/users?${params.toString()}`, { auth: true });
      const rows = res.data || [];
      if (!rows.length) {
        $('adminUsersBody').innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--ink-muted)">Không tìm thấy người dùng nào.</td></tr>`;
      } else {
        $('adminUsersBody').innerHTML = rows
          .map((u) => {
            const isSelf = state.user && u._id === state.user._id;
            return `<tr class="${u.trang_thai ? '' : 'row-dim'}">
              <td>#${u._id}</td>
              <td><strong>${escapeHtml(u.ho_ten)}</strong>${isSelf ? ' <small style="color:var(--accent)">(Bạn)</small>' : ''}</td>
              <td>${escapeHtml(u.email)}<br><small>${escapeHtml(u.so_dien_thoai || '')}</small></td>
              <td>
                <select data-user-role="${u._id}" ${isSelf ? 'disabled title="Không thể tự hạ quyền chính mình"' : ''}>
                  <option value="khach_hang" ${u.vai_tro === 'khach_hang' ? 'selected' : ''}>Khách hàng</option>
                  <option value="admin" ${u.vai_tro === 'admin' ? 'selected' : ''}>Admin</option>
                </select>
              </td>
              <td><span class="status-pill ${u.trang_thai ? 'status-hoan_thanh' : 'status-da_huy'}">${u.trang_thai ? 'Hoạt động' : 'Đã khóa'}</span></td>
              <td>
                <div class="action-group">
                  <button type="button" class="btn btn-sm btn-outline" data-view-user="${u._id}">Chi tiết</button>
                  <button type="button" class="btn btn-sm ${u.trang_thai ? 'btn-danger' : 'btn-outline'}" data-toggle-user-status="${u._id}" ${isSelf ? 'disabled title="Không thể tự khóa tài khoản đang đăng nhập"' : ''}>
                    ${u.trang_thai ? 'Khóa' : 'Mở khóa'}
                  </button>
                </div>
              </td>
            </tr>`;
          })
          .join('');
      }
      renderAdminPagination($('adminUsersPagination'), res.pagination, (p) => {
        state.admin.userPage = p;
        loadAdminUsers();
      });
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  async function openAdminUserDetail(userId) {
    try {
      const res = await api(`/users/${userId}`, { auth: true });
      const u = res.data;
      const initial = (u.ho_ten || 'U').trim().charAt(0).toUpperCase();
      const avatarHtml = u.anh_dai_dien
        ? `<img src="${escapeHtml(u.anh_dai_dien)}" alt="${escapeHtml(u.ho_ten)}" />`
        : escapeHtml(initial);
      $('adminUserModalContent').innerHTML = `
        <div class="profile-avatar-row" style="padding-right:36px">
          <div class="profile-avatar-lg">${avatarHtml}</div>
          <div>
            <h3 style="margin:0">${escapeHtml(u.ho_ten)}</h3>
            <small style="color:var(--ink-muted)">ID #${u._id} • ${escapeHtml(u.email)}</small><br>
            <span class="status-pill ${u.trang_thai ? 'status-hoan_thanh' : 'status-da_huy'}" style="margin-top:6px">
              ${u.trang_thai ? 'Đang hoạt động' : 'Đã khóa'}
            </span>
          </div>
        </div>
        <div class="detail-grid-2">
          <div class="detail-spec-item">
            <span>Vai trò</span>
            <strong>${u.vai_tro === 'admin' ? 'Quản trị viên (Admin)' : 'Khách hàng'}</strong>
          </div>
          <div class="detail-spec-item">
            <span>Số điện thoại</span>
            <strong>${escapeHtml(u.so_dien_thoai || 'Chưa cập nhật')}</strong>
          </div>
          <div class="detail-spec-item" style="grid-column:1 / -1">
            <span>Địa chỉ</span>
            <strong>${escapeHtml(u.dia_chi || 'Chưa cập nhật')}</strong>
          </div>
          <div class="detail-spec-item">
            <span>Ngày tạo tài khoản</span>
            <strong>${u.createdAt ? new Date(u.createdAt).toLocaleString('vi-VN') : '-'}</strong>
          </div>
          <div class="detail-spec-item">
            <span>Cập nhật lần cuối</span>
            <strong>${u.updatedAt ? new Date(u.updatedAt).toLocaleString('vi-VN') : '-'}</strong>
          </div>
        </div>
      `;
      openModal('adminUserModal');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function openAdminProductForm(product = null) {
    state.admin.editingProduct = product;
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
    $('apTrangThai').checked = product ? product.trang_thai !== false : true;
    $('apMoTa').value = product?.mo_ta || '';
    $('apImages').value = '';
    renderExistingProductImages(product);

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

    // Admin Stats filters
    $('statsGroupBy').addEventListener('change', loadAdminStats);
    $('statsYear').addEventListener('change', loadAdminStats);

    // Admin Products filters
    const resetAndLoadProds = () => {
      state.admin.prodPage = 1;
      loadAdminProducts();
    };
    $('adminProdSearch').addEventListener('input', resetAndLoadProds);
    ['adminProdCat', 'adminProdBrand', 'adminProdMat', 'adminProdStatus', 'adminProdSort'].forEach((id) => {
      $(id).addEventListener('change', resetAndLoadProds);
    });

    // Admin Orders filters
    const resetAndLoadOrders = () => {
      state.admin.orderPage = 1;
      loadAdminOrders();
    };
    $('adminOrderSearch').addEventListener('input', resetAndLoadOrders);
    $('adminOrderStatus').addEventListener('change', resetAndLoadOrders);
    $('adminOrderSort').addEventListener('change', resetAndLoadOrders);

    // Admin Catalog filters
    $('adminCatalogSearch').addEventListener('input', loadAdminCatalog);
    $('adminCatalogStatus').addEventListener('change', loadAdminCatalog);

    // Admin Reviews filters
    const resetAndLoadReviews = () => {
      state.admin.revPage = 1;
      loadAdminReviews();
    };
    $('adminRevSearch').addEventListener('input', resetAndLoadReviews);
    $('adminRevStars').addEventListener('change', resetAndLoadReviews);
    $('adminRevStatus').addEventListener('change', resetAndLoadReviews);

    // Admin Users filters
    const resetAndLoadUsers = () => {
      state.admin.userPage = 1;
      loadAdminUsers();
    };
    $('adminUserSearch').addEventListener('input', resetAndLoadUsers);
    ['adminUserRole', 'adminUserStatus', 'adminUserSort'].forEach((id) => {
      $(id).addEventListener('change', resetAndLoadUsers);
    });

    $('openNewProductBtn').addEventListener('click', () => openAdminProductForm(null));

    $('adminProductsBody').addEventListener('click', async (e) => {
      const saveStock = e.target.closest('[data-save-stock]');
      const togStatus = e.target.closest('[data-toggle-prod-status]');
      const feat = e.target.closest('[data-toggle-featured]');
      const edit = e.target.closest('[data-edit-prod]');
      const del = e.target.closest('[data-del-prod]');
      try {
        if (saveStock) {
          const id = saveStock.dataset.saveStock;
          const input = $('adminProductsBody').querySelector(`[data-stock-input="${id}"]`);
          const val = Number(input?.value);
          if (Number.isNaN(val) || val < 0) return toast('Tồn kho phải là số không âm', 'error');
          await api(`/san-pham/${id}/ton-kho`, {
            method: 'PATCH',
            body: { so_luong_ton: val },
            auth: true,
          });
          toast('Đã cập nhật tồn kho', 'success');
          loadAdminProducts();
          loadProducts();
        } else if (togStatus) {
          const nextStatus = togStatus.dataset.nextStatus === 'true';
          await api(`/san-pham/${togStatus.dataset.toggleProdStatus}`, {
            method: 'PUT',
            body: { trang_thai: nextStatus },
            auth: true,
          });
          toast(nextStatus ? 'Đã hiển thị sản phẩm' : 'Đã ẩn sản phẩm', 'success');
          loadAdminProducts();
          loadProducts();
        } else if (feat) {
          await api(`/san-pham/${feat.dataset.toggleFeatured}/noi-bat`, { method: 'PATCH', auth: true });
          toast('Đã cập nhật trạng thái nổi bật', 'success');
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

    $('apExistingImages').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-del-img]');
      const prodId = $('apId').value;
      if (!btn || !prodId) return;
      if (!confirm('Xóa hình ảnh này khỏi sản phẩm?')) return;
      try {
        const res = await api(`/san-pham/${prodId}/hinh-anh`, {
          method: 'DELETE',
          body: { imagePath: btn.dataset.delImg },
          auth: true,
        });
        if (state.admin.editingProduct) {
          state.admin.editingProduct.hinh_anh = res.data.tat_ca_hinh_anh;
          renderExistingProductImages(state.admin.editingProduct);
        }
        toast('Đã xóa hình ảnh', 'success');
        loadAdminProducts();
        loadProducts();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('adminProductForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = $('apId').value;
      const gia = Number($('apGia').value);
      const giaKm = $('apGiaKm').value ? Number($('apGiaKm').value) : null;
      if (giaKm !== null && giaKm >= gia) {
        return toast('Giá khuyến mãi phải nhỏ hơn giá gốc', 'error');
      }
      const colors = Array.from(document.querySelectorAll('input[name="apColor"]:checked')).map((c) => Number(c.value));
      const payload = {
        ten: $('apTen').value.trim(),
        id_danh_muc: Number($('apDanhMuc').value),
        id_thuong_hieu: Number($('apThuongHieu').value),
        id_chat_lieu: Number($('apChatLieu').value),
        gia,
        gia_khuyen_mai: giaKm,
        so_luong_ton: Number($('apTon').value),
        thoi_gian_bao_hanh_thang: Number($('apBaoHanh').value || 12),
        chieu_dai_cm: Number($('apDai').value),
        chieu_rong_cm: Number($('apRong').value),
        chieu_cao_cm: Number($('apCao').value),
        tai_trong_kg: Number($('apTaiTrong').value || 100),
        ds_id_mau_sac: colors,
        co_dieu_chinh_do_cao: $('apDieuChinh').checked,
        noi_bat: $('apNoiBat').checked,
        trang_thai: $('apTrangThai').checked,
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

    $('adminOrdersBody').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view-order]');
      if (btn) openAdminOrderDetail(btn.dataset.viewOrder);
    });

    $('adminOrdersBody').addEventListener('change', async (e) => {
      const sel = e.target.closest('[data-order-status-select]');
      if (!sel) return;
      const nextStatus = sel.value;
      const prevStatus = sel.dataset.currentStatus;
      if (
        nextStatus === 'da_huy' &&
        !confirm('Xác nhận hủy đơn hàng? Tồn kho sẽ được hoàn lại và không thể khôi phục đơn hàng.')
      ) {
        sel.value = prevStatus;
        return;
      }
      if (
        nextStatus === 'hoan_thanh' &&
        !confirm('Xác nhận đánh dấu đơn hàng đã hoàn thành? Sau đó sẽ không thể đổi trạng thái.')
      ) {
        sel.value = prevStatus;
        return;
      }
      try {
        await api(`/don-hang/${sel.dataset.orderStatusSelect}/trang-thai`, {
          method: 'PATCH',
          body: { trang_thai: nextStatus },
          auth: true,
        });
        toast('Cập nhật trạng thái đơn hàng thành công', 'success');
        loadAdminOrders();
        if (nextStatus === 'da_huy') loadProducts();
      } catch (err) {
        toast(err.message, 'error');
        loadAdminOrders();
      }
    });

    // Admin Catalog Attributes (Add + Edit)
    document.querySelectorAll('[data-add-attr]').forEach((btn) => {
      btn.addEventListener('click', () => openAttrModal(btn.dataset.addAttr, null));
    });

    $('attrForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const type = $('attrType').value;
      const id = $('attrId').value;
      const body = { ten: $('attrTen').value.trim() };
      if (type === 'mau-sac') body.ma_mau = $('attrMaMau').value;
      else body.mo_ta = $('attrMoTa').value.trim();
      if (type === 'thuong-hieu') {
        body.quoc_gia = $('attrQuocGia').value.trim();
        body.chinh_sach_bao_hanh = $('attrBaoHanh').value.trim();
      }
      try {
        await api(id ? `/${type}/${id}` : `/${type}`, {
          method: id ? 'PUT' : 'POST',
          body,
          auth: true,
        });
        closeModal('attrModal');
        toast(id ? 'Cập nhật thành công' : 'Thêm thành công', 'success');
        await loadLookups();
        await loadAdminCatalog();
        await loadProducts();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    $('admin-catalog').addEventListener('click', async (e) => {
      const edit = e.target.closest('[data-edit-attr]');
      const tog = e.target.closest('[data-toggle-attr]');
      const del = e.target.closest('[data-del-attr]');
      try {
        if (edit) {
          const type = edit.dataset.editAttr;
          const id = Number(edit.dataset.id);
          const item = state.admin.catalogCache[type]?.get(id);
          if (item) openAttrModal(type, item);
        } else if (tog) {
          await api(`/${tog.dataset.toggleAttr}/${tog.dataset.id}/trang-thai`, { method: 'PATCH', auth: true });
          toast('Đã cập nhật trạng thái', 'success');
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

    // Admin Reviews actions
    $('adminReviewsBody').addEventListener('click', async (e) => {
      const tog = e.target.closest('[data-toggle-rev]');
      const del = e.target.closest('[data-admin-del-rev]');
      try {
        if (tog) {
          await api(`/danh-gia/${tog.dataset.toggleRev}/trang-thai`, {
            method: 'PATCH',
            auth: true,
          });
          toast('Đã cập nhật trạng thái đánh giá', 'success');
          loadAdminReviews();
          loadProducts();
        } else if (del) {
          if (!confirm('Xác nhận xóa đánh giá này? Điểm trung bình sản phẩm sẽ được tính lại.')) return;
          await api(`/danh-gia/${del.dataset.adminDelRev}`, { method: 'DELETE', auth: true });
          toast('Đã xóa đánh giá', 'success');
          loadAdminReviews();
          loadProducts();
        }
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    // Admin Users actions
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
      const viewBtn = e.target.closest('[data-view-user]');
      const statusBtn = e.target.closest('[data-toggle-user-status]');
      try {
        if (viewBtn) {
          await openAdminUserDetail(viewBtn.dataset.viewUser);
        } else if (statusBtn) {
          await api(`/users/${statusBtn.dataset.toggleUserStatus}/status`, { method: 'PATCH', auth: true });
          toast('Đã cập nhật trạng thái tài khoản', 'success');
          loadAdminUsers();
        }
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
