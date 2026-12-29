const { AppError, NotFoundError } = require('../errors/AppError');

/**
 * Middleware xử lý route không tồn tại (404 Not Found).
 */
const notFound = (req, res, next) => {
  next(new NotFoundError(`Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`));
};

/**
 * Middleware xử lý lỗi tập trung (Error Handler).
 */
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof AppError)) {
    if (err.name === 'CastError') {
      error = new AppError(`Giá trị không hợp lệ cho trường ${err.path}: ${err.value}`, 400);
    } else if (err.code === 11000) {
      const duplicateField = Object.keys(err.keyValue || {}).join(', ');
      error = new AppError(`Dữ liệu bị trùng lặp ở trường: ${duplicateField}`, 409);
    } else if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors || {}).map((item) => item.message);
      error = new AppError('Dữ liệu không hợp lệ', 400, messages);
    } else if (err.name === 'MulterError') {
      error = new AppError(`Lỗi upload tệp tin: ${err.message}`, 400);
    } else {
      error = new AppError(err.message || 'Lỗi máy chủ nội bộ', err.statusCode || 500);
    }
  }

  const response = {
    success: false,
    status: error.status,
    message: error.message,
  };

  if (error.details) {
    response.details = error.details;
  }

  if (process.env.NODE_ENV === 'development' && !error.isOperational) {
    response.stack = err.stack;
  }

  res.status(error.statusCode).json(response);
};

module.exports = {
  notFound,
  errorHandler,
};
