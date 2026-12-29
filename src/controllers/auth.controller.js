const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middlewares/auth.middleware');
const {
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
} = require('../errors/AppError');

const sanitizeUser = (user) => ({
  _id: user._id,
  ho_ten: user.ho_ten,
  email: user.email,
  so_dien_thoai: user.so_dien_thoai,
  dia_chi: user.dia_chi,
  anh_dai_dien: user.anh_dai_dien,
  vai_tro: user.vai_tro,
  trang_thai: user.trang_thai,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

exports.register = asyncHandler(async (req, res) => {
  const { ho_ten, email, mat_khau, so_dien_thoai, dia_chi } = req.body;

  if (!ho_ten || !email || !mat_khau) {
    throw new BadRequestError('Vui lòng nhập đầy đủ họ tên, email và mật khẩu');
  }

  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new ConflictError('Email này đã được đăng ký');
  }

  const user = await User.create({
    ho_ten,
    email,
    mat_khau,
    so_dien_thoai: so_dien_thoai || '',
    dia_chi: dia_chi || '',
    vai_tro: 'khach_hang',
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công',
    data: {
      user: sanitizeUser(user),
      token,
    },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, mat_khau } = req.body;
  if (!email || !mat_khau) {
    throw new BadRequestError('Vui lòng nhập email và mật khẩu');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+mat_khau');
  if (!user) {
    throw new UnauthorizedError('Email hoặc mật khẩu không chính xác');
  }

  const isMatch = await user.comparePassword(mat_khau);
  if (!isMatch) {
    throw new UnauthorizedError('Email hoặc mật khẩu không chính xác');
  }

  if (!user.trang_thai) {
    throw new ForbiddenError('Tài khoản của bạn đã bị khóa');
  }

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Đăng nhập thành công',
    data: {
      user: sanitizeUser(user),
      token,
    },
  });
});

exports.logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Đăng xuất thành công (vui lòng xóa JWT token ở phía client)',
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: sanitizeUser(req.user),
  });
});

exports.updateMe = asyncHandler(async (req, res) => {
  const { ho_ten, so_dien_thoai, dia_chi } = req.body;
  const updates = {};

  if (ho_ten !== undefined) updates.ho_ten = ho_ten;
  if (so_dien_thoai !== undefined) updates.so_dien_thoai = so_dien_thoai;
  if (dia_chi !== undefined) updates.dia_chi = dia_chi;

  const updated = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Cập nhật thông tin cá nhân thành công',
    data: sanitizeUser(updated),
  });
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new BadRequestError('Vui lòng chọn tệp hình ảnh để tải lên');
  }
  const avatarPath = `/uploads/${req.file.filename}`;
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { anh_dai_dien: avatarPath },
    { new: true }
  );

  res.json({
    success: true,
    message: 'Cập nhật ảnh đại diện thành công',
    data: sanitizeUser(updated),
  });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { mat_khau_cu, mat_khau_moi } = req.body;
  if (!mat_khau_cu || !mat_khau_moi) {
    throw new BadRequestError('Vui lòng nhập mật khẩu cũ và mật khẩu mới');
  }
  if (mat_khau_moi.length < 6) {
    throw new BadRequestError('Mật khẩu mới phải có ít nhất 6 ký tự');
  }

  const user = await User.findById(req.user._id).select('+mat_khau');
  const isMatch = await user.comparePassword(mat_khau_cu);
  if (!isMatch) {
    throw new UnauthorizedError('Mật khẩu cũ không chính xác');
  }

  user.mat_khau = mat_khau_moi;
  await user.save();

  res.json({
    success: true,
    message: 'Đổi mật khẩu thành công',
  });
});
