process.env.NODE_ENV = 'test';
require('dotenv').config();

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');

const connectDB = require('../src/config/db');
const app = require('../src/app');

let server;
let baseUrl;
let adminToken;
let customerToken;
let createdProductId;
let createdOrderId;
let createdReviewId;
let uploadedImagePaths = [];

async function request(method, path, body = null, token = null) {
  const headers = {};
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  await connectDB();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
});

test('1. Health check & Swagger UI & 404 handler', async () => {
  const health = await request('GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.success, true);

  const docsRes = await fetch(`${baseUrl}/api-docs/`);
  assert.equal(docsRes.status, 200);

  const notFound = await request('GET', '/api/khong-ton-tai');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.data.success, false);
});

test('2. Auth: login admin, login customer, profile, register duplicate check', async () => {
  const adminLogin = await request('POST', '/api/auth/login', {
    email: 'admin@officefurniture.vn',
    mat_khau: '123456',
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.data.data.token;
  assert.ok(adminToken);

  const custLogin = await request('POST', '/api/auth/login', {
    email: 'khoi.nguyen@demo.local',
    mat_khau: '123456',
  });
  assert.equal(custLogin.status, 200);
  customerToken = custLogin.data.data.token;
  assert.ok(customerToken);

  const me = await request('GET', '/api/auth/me', null, customerToken);
  assert.equal(me.status, 200);
  assert.equal(me.data.data.email, 'khoi.nguyen@demo.local');

  const dupReg = await request('POST', '/api/auth/register', {
    ho_ten: 'Test',
    email: 'khoi.nguyen@demo.local',
    mat_khau: '123456',
  });
  assert.equal(dupReg.status, 409);
});

test('3. Authorization: customer cannot access admin endpoints', async () => {
  const usersRes = await request('GET', '/api/users', null, customerToken);
  assert.equal(usersRes.status, 403);

  const adminUsersRes = await request('GET', '/api/users', null, adminToken);
  assert.equal(adminUsersRes.status, 200);
  assert.ok(adminUsersRes.data.pagination.total >= 10);
});

test('4. Topic 06 filters, space/budget suggestion, and CRUD product with upload', async () => {
  const listRes = await request(
    'GET',
    '/api/san-pham?id_chat_lieu=3&co_dieu_chinh_do_cao=true&tai_trong_min=120&page=1&limit=5'
  );
  assert.equal(listRes.status, 200);
  assert.ok(listRes.data.data.length > 0);
  for (const sp of listRes.data.data) {
    assert.equal(sp.id_chat_lieu._id, 3);
    assert.equal(sp.co_dieu_chinh_do_cao, true);
    assert.ok(sp.tai_trong_kg >= 120);
  }

  const suggestRes = await request(
    'GET',
    '/api/san-pham/goi-y?chieu_dai_toi_da_cm=140&chieu_rong_toi_da_cm=75&ngan_sach_toi_da=5000000'
  );
  assert.equal(suggestRes.status, 200);
  assert.ok(suggestRes.data.total > 0);

  const createRes = await request(
    'POST',
    '/api/san-pham',
    {
      ten: 'Ghế Test Tự Động',
      mo_ta: 'Sản phẩm phục vụ kiểm thử',
      gia: 2500000,
      so_luong_ton: 10,
      id_danh_muc: 3,
      id_thuong_hieu: 3,
      id_chat_lieu: 3,
      ds_id_mau_sac: [1, 3],
      chieu_dai_cm: 62,
      chieu_rong_cm: 60,
      chieu_cao_cm: 115,
      tai_trong_kg: 130,
      co_dieu_chinh_do_cao: true,
      thoi_gian_bao_hanh_thang: 24,
    },
    adminToken
  );
  assert.equal(createRes.status, 201);
  createdProductId = createRes.data.data._id;

  // Test upload 1x1 PNG image via Multer
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const form = new FormData();
  form.append('hinh_anh', new Blob([pngBytes], { type: 'image/png' }), 'test-chair.png');
  const uploadRes = await request('POST', `/api/san-pham/${createdProductId}/upload`, form, adminToken);
  assert.equal(uploadRes.status, 200);
  assert.equal(uploadRes.data.data.hinh_anh_moi.length, 1);
  uploadedImagePaths = uploadRes.data.data.hinh_anh_moi;
});

test('5. Cart -> Order -> Email -> Cancel Order (restores stock)', async () => {
  await request('DELETE', '/api/gio-hang', null, customerToken);

  const addCart = await request(
    'POST',
    '/api/gio-hang',
    { id_san_pham: createdProductId, id_mau_sac: 1, so_luong: 2 },
    customerToken
  );
  assert.equal(addCart.status, 201);
  assert.equal(addCart.data.data.tong_tien, 5000000);

  const orderRes = await request(
    'POST',
    '/api/don-hang',
    { phuong_thuc_thanh_toan: 'COD', ghi_chu: 'Test order' },
    customerToken
  );
  assert.equal(orderRes.status, 201);
  assert.equal(orderRes.data.email_sent, true);
  createdOrderId = orderRes.data.data._id;

  // Verify stock deducted from 10 -> 8
  const spAfterOrder = await request('GET', `/api/san-pham/${createdProductId}`);
  assert.equal(spAfterOrder.data.data.so_luong_ton, 8);

  // Cancel order restores stock 8 -> 10
  const cancelRes = await request('PATCH', `/api/don-hang/${createdOrderId}/huy`, null, customerToken);
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.data.data.trang_thai, 'da_huy');

  const spAfterCancel = await request('GET', `/api/san-pham/${createdProductId}`);
  assert.equal(spAfterCancel.data.data.so_luong_ton, 10);
});

test('6. Reviews: create, ownership check, average rating recalculation, delete', async () => {
  const createRev = await request(
    'POST',
    '/api/danh-gia',
    { id_san_pham: createdProductId, so_sao: 4, binh_luan: 'Ngồi rất thoải mái' },
    customerToken
  );
  assert.equal(createRev.status, 201);
  createdReviewId = createRev.data.data._id;

  // Admin cannot edit customer's review (ownership check)
  const forbiddenEdit = await request(
    'PUT',
    `/api/danh-gia/${createdReviewId}`,
    { so_sao: 5 },
    adminToken
  );
  assert.equal(forbiddenEdit.status, 403);

  const customerEdit = await request(
    'PUT',
    `/api/danh-gia/${createdReviewId}`,
    { so_sao: 5 },
    customerToken
  );
  assert.equal(customerEdit.status, 200);

  const spCheck = await request('GET', `/api/san-pham/${createdProductId}`);
  assert.equal(spCheck.data.data.diem_danh_gia_tb, 5);
  assert.equal(spCheck.data.data.so_luot_danh_gia, 1);

  const delRev = await request('DELETE', `/api/danh-gia/${createdReviewId}`, null, customerToken);
  assert.equal(delRev.status, 200);

  // Cleanup test product, test order, and uploaded test image
  await request('DELETE', `/api/san-pham/${createdProductId}`, null, adminToken);
  await mongoose.model('DonHang').findByIdAndDelete(createdOrderId);
  for (const relPath of uploadedImagePaths) {
    const absPath = path.join(process.cwd(), relPath.replace(/^\/+/, ''));
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  }
});

test('7. All 5 Statistics APIs (countDocuments + Aggregation)', async () => {
  const endpoints = [
    '/api/thong-ke/tong-quan',
    '/api/thong-ke/san-pham-theo-danh-muc',
    '/api/thong-ke/don-hang-theo-trang-thai',
    '/api/thong-ke/doanh-thu-theo-thang',
    '/api/thong-ke/san-pham-theo-chat-lieu',
  ];

  for (const ep of endpoints) {
    const res = await request('GET', ep, null, adminToken);
    assert.equal(res.status, 200, `Expected 200 for ${ep}`);
    assert.equal(res.data.success, true);
  }
});

test('8. Admin enhancements: review moderation, delete product image, order status guard', async () => {
  // Customer cannot access /api/danh-gia/admin
  const custAdminRev = await request('GET', '/api/danh-gia/admin', null, customerToken);
  assert.equal(custAdminRev.status, 403);

  // Create temp product + upload image + delete image
  const prodRes = await request(
    'POST',
    '/api/san-pham',
    {
      ten: 'Sản Phẩm Test Admin',
      gia: 1200000,
      so_luong_ton: 5,
      id_danh_muc: 1,
      id_thuong_hieu: 1,
      id_chat_lieu: 1,
      ds_id_mau_sac: [1],
      chieu_dai_cm: 100,
      chieu_rong_cm: 50,
      chieu_cao_cm: 75,
    },
    adminToken
  );
  assert.equal(prodRes.status, 201);
  const tempProdId = prodRes.data.data._id;

  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const form = new FormData();
  form.append('hinh_anh', new Blob([pngBytes], { type: 'image/png' }), 'admin-del-test.png');
  const uploadRes = await request('POST', `/api/san-pham/${tempProdId}/upload`, form, adminToken);
  assert.equal(uploadRes.status, 200);
  const imgPath = uploadRes.data.data.hinh_anh_moi[0];
  const absImgPath = path.join(process.cwd(), imgPath.replace(/^\/+/, ''));
  assert.equal(fs.existsSync(absImgPath), true);

  const delImgRes = await request(
    'DELETE',
    `/api/san-pham/${tempProdId}/hinh-anh`,
    { imagePath: imgPath },
    adminToken
  );
  assert.equal(delImgRes.status, 200);
  assert.equal(delImgRes.data.data.tat_ca_hinh_anh.length, 0);
  assert.equal(fs.existsSync(absImgPath), false);

  // Create review -> admin hides it -> rating drops to 0 -> admin shows it -> rating restored
  const revRes = await request(
    'POST',
    '/api/danh-gia',
    { id_san_pham: tempProdId, so_sao: 4, binh_luan: 'Test ẩn hiện đánh giá' },
    customerToken
  );
  assert.equal(revRes.status, 201);
  const tempRevId = revRes.data.data._id;

  const hideRev = await request('PATCH', `/api/danh-gia/${tempRevId}/trang-thai`, {}, adminToken);
  assert.equal(hideRev.status, 200);
  assert.equal(hideRev.data.data.trang_thai, false);

  const listHidden = await request('GET', '/api/danh-gia/admin?trang_thai=false', null, adminToken);
  assert.equal(listHidden.status, 200);
  assert.ok(listHidden.data.data.some((r) => r._id === tempRevId));

  const prodAfterHide = await request('GET', `/api/san-pham/${tempProdId}`);
  assert.equal(prodAfterHide.data.data.so_luot_danh_gia, 0);
  assert.equal(prodAfterHide.data.data.diem_danh_gia_tb, 0);

  const showRev = await request('PATCH', `/api/danh-gia/${tempRevId}/trang-thai`, { trang_thai: true }, adminToken);
  assert.equal(showRev.status, 200);
  const prodAfterShow = await request('GET', `/api/san-pham/${tempProdId}`);
  assert.equal(prodAfterShow.data.data.so_luot_danh_gia, 1);
  assert.equal(prodAfterShow.data.data.diem_danh_gia_tb, 4);

  // Order transition guard: cannot step backward from dang_giao -> cho_xac_nhan or out of hoan_thanh
  await request('DELETE', '/api/gio-hang', null, customerToken);
  await request('POST', '/api/gio-hang', { id_san_pham: tempProdId, id_mau_sac: 1, so_luong: 1 }, customerToken);
  const ordRes = await request('POST', '/api/don-hang', { phuong_thuc_thanh_toan: 'COD' }, customerToken);
  assert.equal(ordRes.status, 201);
  const tempOrderId = ordRes.data.data._id;

  const detailRes = await request('GET', `/api/don-hang/${tempOrderId}`, null, adminToken);
  assert.equal(detailRes.status, 200);
  assert.equal(detailRes.data.data.chi_tiet_don_hang[0].id_mau_sac._id, 1);

  const toShipping = await request(
    'PATCH',
    `/api/don-hang/${tempOrderId}/trang-thai`,
    { trang_thai: 'dang_giao' },
    adminToken
  );
  assert.equal(toShipping.status, 200);

  const badBack = await request(
    'PATCH',
    `/api/don-hang/${tempOrderId}/trang-thai`,
    { trang_thai: 'cho_xac_nhan' },
    adminToken
  );
  assert.equal(badBack.status, 400);

  const toDone = await request(
    'PATCH',
    `/api/don-hang/${tempOrderId}/trang-thai`,
    { trang_thai: 'hoan_thanh' },
    adminToken
  );
  assert.equal(toDone.status, 200);

  const badFromDone = await request(
    'PATCH',
    `/api/don-hang/${tempOrderId}/trang-thai`,
    { trang_thai: 'da_huy' },
    adminToken
  );
  assert.equal(badFromDone.status, 400);

  // Cleanup
  await request('DELETE', `/api/danh-gia/${tempRevId}`, null, adminToken);
  await request('DELETE', `/api/san-pham/${tempProdId}`, null, adminToken);
  await mongoose.model('DonHang').findByIdAndDelete(tempOrderId);
});
