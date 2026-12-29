const express = require('express');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const danhMucRoutes = require('./danhMuc.routes');
const thuongHieuRoutes = require('./thuongHieu.routes');
const chatLieuRoutes = require('./chatLieu.routes');
const mauSacRoutes = require('./mauSac.routes');
const sanPhamRoutes = require('./sanPham.routes');
const gioHangRoutes = require('./gioHang.routes');
const donHangRoutes = require('./donHang.routes');
const danhGiaRoutes = require('./danhGia.routes');
const thongKeRoutes = require('./thongKe.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API Website Bán Bàn Ghế Văn Phòng đang hoạt động bình thường',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/danh-muc', danhMucRoutes);
router.use('/thuong-hieu', thuongHieuRoutes);
router.use('/chat-lieu', chatLieuRoutes);
router.use('/mau-sac', mauSacRoutes);
router.use('/san-pham', sanPhamRoutes);
router.use('/gio-hang', gioHangRoutes);
router.use('/don-hang', donHangRoutes);
router.use('/danh-gia', danhGiaRoutes);
router.use('/thong-ke', thongKeRoutes);

module.exports = router;
