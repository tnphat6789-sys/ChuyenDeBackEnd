const ThuongHieu = require('../models/ThuongHieu');
const SanPham = require('../models/SanPham');
const createCrudController = require('../utils/crudFactory');
const { ConflictError } = require('../errors/AppError');

module.exports = createCrudController(ThuongHieu, {
  entityName: 'thương hiệu',
  allowedFields: ['ten', 'mo_ta', 'quoc_gia', 'chinh_sach_bao_hanh', 'trang_thai'],
  searchFields: ['ten', 'quoc_gia', 'mo_ta'],
  beforeDelete: async (id) => {
    const count = await SanPham.countDocuments({ id_thuong_hieu: id });
    if (count > 0) {
      throw new ConflictError(`Không thể xóa thương hiệu vì vẫn còn ${count} sản phẩm thuộc thương hiệu này`);
    }
  },
});
