const express = require('express');
const danhGiaController = require('../controllers/danhGia.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', danhGiaController.getReviews);
router.get('/san-pham/:id_san_pham', danhGiaController.getReviewsByProduct);

router.post('/', protect, danhGiaController.createReview);
router.put('/:id', protect, danhGiaController.updateReview);
router.delete('/:id', protect, danhGiaController.deleteReview);

module.exports = router;
