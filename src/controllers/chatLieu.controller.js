const ChatLieu = require('../models/ChatLieu');
const SanPham = require('../models/SanPham');
const createCrudController = require('../utils/crudFactory');
const { ConflictError } = require('../errors/AppError');

module.exports = createCrudController(ChatLieu, {
  entityName: 'chất liệu',
  allowedFields: ['ten', 'mo_ta', 'trang_thai'],
  searchFields: ['ten', 'mo_ta'],
  beforeDelete: async (id) => {
    const count = await SanPham.countDocuments({ id_chat_lieu: id });
    if (count > 0) {
      throw new ConflictError(`Không thể xóa chất liệu vì vẫn còn ${count} sản phẩm đang sử dụng`);
    }
  },
});
