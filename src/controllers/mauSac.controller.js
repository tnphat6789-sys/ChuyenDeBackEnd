const MauSac = require('../models/MauSac');
const SanPham = require('../models/SanPham');
const createCrudController = require('../utils/crudFactory');
const { ConflictError } = require('../errors/AppError');

module.exports = createCrudController(MauSac, {
  entityName: 'màu sắc',
  allowedFields: ['ten', 'ma_mau', 'trang_thai'],
  searchFields: ['ten', 'ma_mau'],
  beforeDelete: async (id) => {
    const count = await SanPham.countDocuments({ ds_id_mau_sac: id });
    if (count > 0) {
      throw new ConflictError(`Không thể xóa màu sắc vì vẫn còn ${count} sản phẩm đang sử dụng`);
    }
  },
});
