const DanhMucSanPham = require('../models/DanhMucSanPham');
const SanPham = require('../models/SanPham');
const createCrudController = require('../utils/crudFactory');
const { ConflictError } = require('../errors/AppError');

module.exports = createCrudController(DanhMucSanPham, {
  entityName: 'danh mục sản phẩm',
  allowedFields: ['ten', 'mo_ta', 'trang_thai'],
  searchFields: ['ten', 'mo_ta'],
  beforeDelete: async (id) => {
    const count = await SanPham.countDocuments({ id_danh_muc: id });
    if (count > 0) {
      throw new ConflictError(`Không thể xóa danh mục vì vẫn còn ${count} sản phẩm thuộc danh mục này`);
    }
  },
});
