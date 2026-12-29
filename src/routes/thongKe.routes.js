const express = require('express');
const thongKeController = require('../controllers/thongKe.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/tong-quan', thongKeController.getOverviewStats);
router.get('/san-pham-theo-danh-muc', thongKeController.getProductsByCategoryOrBrand);
router.get('/don-hang-theo-trang-thai', thongKeController.getOrdersByStatus);
router.get('/doanh-thu-theo-thang', thongKeController.getMonthlyCompletedRevenue);
router.get('/san-pham-theo-chat-lieu', thongKeController.getProductsByMaterial);

module.exports = router;
