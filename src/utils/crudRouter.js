const express = require('express');
const { protect, authorize } = require('../middlewares/auth.middleware');

/**
 * Tạo router CRUD chuẩn cho các tài nguyên danh mục/phân loại.
 */
function createCrudRouter(controller) {
  const router = express.Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);

  router.post('/', protect, authorize('admin'), controller.create);
  router.put('/:id', protect, authorize('admin'), controller.update);
  router.patch('/:id/trang-thai', protect, authorize('admin'), controller.toggleStatus);
  router.delete('/:id', protect, authorize('admin'), controller.remove);

  return router;
}

module.exports = createCrudRouter;
