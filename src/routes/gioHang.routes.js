const express = require('express');
const gioHangController = require('../controllers/gioHang.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/', gioHangController.getCart);
router.post('/', gioHangController.addToCart);
router.put('/:id_san_pham', gioHangController.updateCartItem);
router.delete('/:id_san_pham', gioHangController.removeCartItem);
router.delete('/', gioHangController.clearCart);

module.exports = router;
