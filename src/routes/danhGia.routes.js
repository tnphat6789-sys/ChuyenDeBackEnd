const express = require('express');
const danhGiaController = require('../controllers/danhGia.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', danhGiaController.getReviews);
router.get('/admin', protect, authorize('admin'), danhGiaController.getAdminReviews);
router.get('/san-pham/:id_san_pham', danhGiaController.getReviewsByProduct);

router.post('/', protect, danhGiaController.createReview);
router.put('/:id', protect, danhGiaController.updateReview);
router.patch('/:id/trang-thai', protect, authorize('admin'), danhGiaController.toggleReviewStatus);
router.delete('/:id', protect, danhGiaController.deleteReview);

module.exports = router;
