const express = require('express');
const donHangController = require('../controllers/donHang.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.post('/', donHangController.createOrder);
router.get('/cua-toi', donHangController.getMyOrders);
router.get('/', authorize('admin'), donHangController.getAllOrders);
router.get('/:id', donHangController.getOrderById);
router.patch('/:id/trang-thai', authorize('admin'), donHangController.updateOrderStatus);
router.patch('/:id/huy', donHangController.cancelMyOrder);

module.exports = router;
