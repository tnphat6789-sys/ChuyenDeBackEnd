const asyncHandler = require('./asyncHandler');
const { NotFoundError, BadRequestError } = require('../errors/AppError');

/**
 * Tạo bộ controller CRUD chuẩn cho các collection danh mục/phân loại
 * (danh_muc_san_pham, thuong_hieu, chat_lieu, mau_sac).
 */
function createCrudController(Model, options = {}) {
  const {
    entityName = 'Dữ liệu',
    allowedFields = ['ten', 'mo_ta', 'trang_thai'],
    searchFields = ['ten'],
    beforeDelete = null,
  } = options;

  const pickFields = (body) => {
    const data = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        data[field] = body[field];
      }
    }
    return data;
  };

  const getAll = asyncHandler(async (req, res) => {
    const {
      search = '',
      trang_thai,
      sort = '_id',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = {};
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = searchFields.map((field) => ({ [field]: regex }));
    }
    if (trang_thai !== undefined && trang_thai !== '') {
      filter.trang_thai = trang_thai === 'true' || trang_thai === true;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Model.find(filter).sort(sort).skip(skip).limit(limitNum),
      Model.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: items,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  });

  const getById = asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new BadRequestError('ID không hợp lệ');
    }
    const item = await Model.findById(id);
    if (!item) {
      throw new NotFoundError(`Không tìm thấy ${entityName} với ID ${id}`);
    }
    res.json({ success: true, data: item });
  });

  const create = asyncHandler(async (req, res) => {
    const data = pickFields(req.body);
    const item = await Model.create(data);
    res.status(201).json({
      success: true,
      message: `Thêm ${entityName} thành công`,
      data: item,
    });
  });

  const update = asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new BadRequestError('ID không hợp lệ');
    }
    const data = pickFields(req.body);
    const item = await Model.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
    if (!item) {
      throw new NotFoundError(`Không tìm thấy ${entityName} với ID ${id}`);
    }
    res.json({
      success: true,
      message: `Cập nhật ${entityName} thành công`,
      data: item,
    });
  });

  const toggleStatus = asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new BadRequestError('ID không hợp lệ');
    }
    const item = await Model.findById(id);
    if (!item) {
      throw new NotFoundError(`Không tìm thấy ${entityName} với ID ${id}`);
    }
    const nextStatus =
      req.body.trang_thai !== undefined ? Boolean(req.body.trang_thai) : !item.trang_thai;
    item.trang_thai = nextStatus;
    await item.save();

    res.json({
      success: true,
      message: `Cập nhật trạng thái ${entityName} thành công`,
      data: item,
    });
  });

  const remove = asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      throw new BadRequestError('ID không hợp lệ');
    }
    if (beforeDelete) {
      await beforeDelete(id);
    }
    const item = await Model.findByIdAndDelete(id);
    if (!item) {
      throw new NotFoundError(`Không tìm thấy ${entityName} với ID ${id}`);
    }
    res.json({
      success: true,
      message: `Xóa ${entityName} thành công`,
    });
  });

  return {
    getAll,
    getById,
    create,
    update,
    toggleStatus,
    remove,
  };
}

module.exports = createCrudController;
