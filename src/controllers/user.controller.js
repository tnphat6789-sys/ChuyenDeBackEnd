const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { BadRequestError, NotFoundError } = require('../errors/AppError');

exports.getUsers = asyncHandler(async (req, res) => {
  const {
    search = '',
    vai_tro,
    trang_thai,
    sort = '_id',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {};
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ ho_ten: regex }, { email: regex }, { so_dien_thoai: regex }];
  }
  if (vai_tro) filter.vai_tro = vai_tro;
  if (trang_thai !== undefined && trang_thai !== '') {
    filter.trang_thai = trang_thai === 'true' || trang_thai === true;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).select('-gio_hang').sort(sort).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: users,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.getUserById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID người dùng không hợp lệ');

  const user = await User.findById(id).select('-gio_hang');
  if (!user) throw new NotFoundError('Không tìm thấy người dùng');

  res.json({ success: true, data: user });
});

exports.updateUserRole = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { vai_tro } = req.body;

  if (Number.isNaN(id)) throw new BadRequestError('ID người dùng không hợp lệ');
  if (!['admin', 'khach_hang'].includes(vai_tro)) {
    throw new BadRequestError('Vai trò chỉ chấp nhận: admin hoặc khach_hang');
  }
  if (id === req.user._id && vai_tro !== 'admin') {
    throw new BadRequestError('Không thể tự hạ quyền của chính tài khoản đang đăng nhập');
  }

  const user = await User.findByIdAndUpdate(
    id,
    { vai_tro },
    { new: true, runValidators: true }
  ).select('-gio_hang');

  if (!user) throw new NotFoundError('Không tìm thấy người dùng');

  res.json({
    success: true,
    message: 'Cập nhật phân quyền người dùng thành công',
    data: user,
  });
});

exports.updateUserStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID người dùng không hợp lệ');

  const user = await User.findById(id).select('-gio_hang');
  if (!user) throw new NotFoundError('Không tìm thấy người dùng');

  if (id === req.user._id && req.body.trang_thai === false) {
    throw new BadRequestError('Không thể tự khóa tài khoản đang đăng nhập');
  }

  user.trang_thai =
    req.body.trang_thai !== undefined ? Boolean(req.body.trang_thai) : !user.trang_thai;
  await user.save();

  res.json({
    success: true,
    message: `Đã ${user.trang_thai ? 'mở khóa' : 'khóa'} tài khoản thành công`,
    data: user,
  });
});
