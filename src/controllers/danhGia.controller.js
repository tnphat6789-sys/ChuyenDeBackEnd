const DanhGiaSanPham = require('../models/DanhGiaSanPham');
const SanPham = require('../models/SanPham');
const asyncHandler = require('../utils/asyncHandler');
const {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} = require('../errors/AppError');

/**
 * Tính lại điểm đánh giá trung bình và tổng số lượt đánh giá cho sản phẩm.
 */
const recalculateProductRating = async (productId) => {
  const stats = await DanhGiaSanPham.aggregate([
    { $match: { id_san_pham: Number(productId), trang_thai: true } },
    {
      $group: {
        _id: '$id_san_pham',
        avgRating: { $avg: '$so_sao' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0] ? Number(stats[0].avgRating.toFixed(2)) : 0;
  const total = stats[0] ? stats[0].totalReviews : 0;

  await SanPham.findByIdAndUpdate(productId, {
    diem_danh_gia_tb: avg,
    so_luot_danh_gia: total,
  });
};

exports.getReviews = asyncHandler(async (req, res) => {
  const { id_san_pham, so_sao, page = 1, limit = 20 } = req.query;
  const filter = { trang_thai: true };

  if (id_san_pham) filter.id_san_pham = Number(id_san_pham);
  if (so_sao) filter.so_sao = Number(so_sao);

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    DanhGiaSanPham.find(filter)
      .populate('id_user', '_id ho_ten anh_dai_dien')
      .populate('id_san_pham', '_id ten')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum),
    DanhGiaSanPham.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: reviews,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.getAdminReviews = asyncHandler(async (req, res) => {
  const {
    id_san_pham,
    so_sao,
    trang_thai,
    search = '',
    sort = '-createdAt',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {};
  if (id_san_pham) filter.id_san_pham = Number(id_san_pham);
  if (so_sao) filter.so_sao = Number(so_sao);
  if (trang_thai !== undefined && trang_thai !== '') {
    filter.trang_thai = trang_thai === 'true' || trang_thai === true;
  }
  if (search.trim()) {
    filter.binh_luan = new RegExp(search.trim(), 'i');
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [reviews, total] = await Promise.all([
    DanhGiaSanPham.find(filter)
      .populate('id_user', '_id ho_ten email anh_dai_dien')
      .populate('id_san_pham', '_id ten')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    DanhGiaSanPham.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: reviews,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.toggleReviewStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID đánh giá không hợp lệ');

  const review = await DanhGiaSanPham.findById(id);
  if (!review) throw new NotFoundError('Không tìm thấy đánh giá');

  review.trang_thai =
    req.body.trang_thai !== undefined ? Boolean(req.body.trang_thai) : !review.trang_thai;
  await review.save();
  await recalculateProductRating(review.id_san_pham);

  res.json({
    success: true,
    message: `Đã ${review.trang_thai ? 'hiển thị' : 'ẩn'} đánh giá thành công`,
    data: review,
  });
});

exports.getReviewsByProduct = asyncHandler(async (req, res) => {
  const id_san_pham = Number(req.params.id_san_pham);
  if (Number.isNaN(id_san_pham)) throw new BadRequestError('ID sản phẩm không hợp lệ');

  const product = await SanPham.findById(id_san_pham).select('_id ten diem_danh_gia_tb so_luot_danh_gia');
  if (!product) throw new NotFoundError('Không tìm thấy sản phẩm');

  const { page = 1, limit = 10 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const filter = { id_san_pham, trang_thai: true };
  const [reviews, total] = await Promise.all([
    DanhGiaSanPham.find(filter)
      .populate('id_user', '_id ho_ten anh_dai_dien')
      .sort('-createdAt')
      .skip(skip)
      .limit(limitNum),
    DanhGiaSanPham.countDocuments(filter),
  ]);

  res.json({
    success: true,
    san_pham: product,
    data: reviews,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.createReview = asyncHandler(async (req, res) => {
  const id_san_pham = Number(req.body.id_san_pham);
  const so_sao = Number(req.body.so_sao);
  const binh_luan = req.body.binh_luan || '';

  if (Number.isNaN(id_san_pham)) throw new BadRequestError('ID sản phẩm không hợp lệ');
  if (Number.isNaN(so_sao) || so_sao < 1 || so_sao > 5) {
    throw new BadRequestError('Số sao đánh giá phải từ 1 đến 5');
  }

  const product = await SanPham.findById(id_san_pham);
  if (!product) throw new NotFoundError('Không tìm thấy sản phẩm để đánh giá');

  const review = await DanhGiaSanPham.create({
    id_san_pham,
    id_user: req.user._id,
    so_sao,
    binh_luan,
  });

  await recalculateProductRating(id_san_pham);
  const populated = await DanhGiaSanPham.findById(review._id).populate('id_user', '_id ho_ten');

  res.status(201).json({
    success: true,
    message: 'Thêm đánh giá sản phẩm thành công',
    data: populated,
  });
});

exports.updateReview = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID đánh giá không hợp lệ');

  const review = await DanhGiaSanPham.findById(id);
  if (!review) throw new NotFoundError('Không tìm thấy đánh giá');

  if (review.id_user !== req.user._id) {
    throw new ForbiddenError('Bạn chỉ có thể chỉnh sửa đánh giá của chính mình');
  }

  if (req.body.so_sao !== undefined) {
    const so_sao = Number(req.body.so_sao);
    if (Number.isNaN(so_sao) || so_sao < 1 || so_sao > 5) {
      throw new BadRequestError('Số sao đánh giá phải từ 1 đến 5');
    }
    review.so_sao = so_sao;
  }
  if (req.body.binh_luan !== undefined) {
    review.binh_luan = req.body.binh_luan;
  }

  await review.save();
  await recalculateProductRating(review.id_san_pham);

  res.json({
    success: true,
    message: 'Cập nhật đánh giá thành công',
    data: review,
  });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID đánh giá không hợp lệ');

  const review = await DanhGiaSanPham.findById(id);
  if (!review) throw new NotFoundError('Không tìm thấy đánh giá');

  if (req.user.vai_tro !== 'admin' && review.id_user !== req.user._id) {
    throw new ForbiddenError('Bạn không có quyền xóa đánh giá này');
  }

  const productId = review.id_san_pham;
  await DanhGiaSanPham.findByIdAndDelete(id);
  await recalculateProductRating(productId);

  res.json({
    success: true,
    message: 'Xóa đánh giá thành công',
  });
});
