const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { UnauthorizedError, ForbiddenError } = require('../errors/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Tạo JWT token cho người dùng đã đăng nhập.
 */
const signToken = (user) => {
  return jwt.sign(
    { id: user._id, vai_tro: user.vai_tro },
    process.env.JWT_SECRET || 'de_tai_06_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Middleware xác thực JWT từ header Authorization: Bearer <token>.
 */
const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('Vui lòng đăng nhập để tiếp tục');
  }

  const token = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET || 'de_tai_06_secret');
  } catch (err) {
    throw new UnauthorizedError('Token không hợp lệ hoặc đã hết hạn');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new UnauthorizedError('Tài khoản gắn với token không còn tồn tại');
  }
  if (!user.trang_thai) {
    throw new ForbiddenError('Tài khoản của bạn đã bị khóa');
  }

  req.user = user;
  next();
});

/**
 * Middleware phân quyền theo vai trò (vd: authorize('admin')).
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.vai_tro)) {
    return next(new ForbiddenError('Bạn không có quyền truy cập chức năng này'));
  }
  next();
};

module.exports = {
  signToken,
  protect,
  authorize,
};
