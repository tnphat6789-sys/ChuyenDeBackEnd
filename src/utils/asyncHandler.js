/**
 * Bọc hàm async của Express route/controller để tự động chuyển lỗi về Error Handler middleware.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
