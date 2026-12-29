const express = require('express');
const sanPhamController = require('../controllers/sanPham.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

const router = express.Router();

// Đặt route tĩnh trước route động /:id
router.get('/goi-y', sanPhamController.suggestForSpace);
router.get('/', sanPhamController.getProducts);
router.get('/:id', sanPhamController.getProductById);

router.post('/', protect, authorize('admin'), sanPhamController.createProduct);
router.put('/:id', protect, authorize('admin'), sanPhamController.updateProduct);
router.delete('/:id', protect, authorize('admin'), sanPhamController.deleteProduct);
router.post(
  '/:id/upload',
  protect,
  authorize('admin'),
  upload.array('hinh_anh', 5),
  sanPhamController.uploadProductImages
);
router.delete('/:id/hinh-anh', protect, authorize('admin'), sanPhamController.deleteProductImage);
router.patch('/:id/ton-kho', protect, authorize('admin'), sanPhamController.updateStock);
router.patch('/:id/noi-bat', protect, authorize('admin'), sanPhamController.toggleFeatured);

module.exports = router;
