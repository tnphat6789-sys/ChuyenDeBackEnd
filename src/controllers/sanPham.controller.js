const fs = require('fs');
const path = require('path');
const SanPham = require('../models/SanPham');
const DanhMucSanPham = require('../models/DanhMucSanPham');
const ThuongHieu = require('../models/ThuongHieu');
const ChatLieu = require('../models/ChatLieu');
const MauSac = require('../models/MauSac');
const asyncHandler = require('../utils/asyncHandler');
const { BadRequestError, NotFoundError } = require('../errors/AppError');

const PRODUCT_POPULATE = [
  { path: 'id_danh_muc', select: '_id ten' },
  { path: 'id_thuong_hieu', select: '_id ten quoc_gia chinh_sach_bao_hanh' },
  { path: 'id_chat_lieu', select: '_id ten' },
  { path: 'ds_id_mau_sac', select: '_id ten ma_mau' },
];

/**
 * Gán điều kiện lọc khoảng số (min/max) cho truy vấn Mongoose.
 */
const applyNumberRange = (filter, field, minVal, maxVal) => {
  const range = {};
  if (minVal !== undefined && minVal !== '' && !Number.isNaN(Number(minVal))) {
    range.$gte = Number(minVal);
  }
  if (maxVal !== undefined && maxVal !== '' && !Number.isNaN(Number(maxVal))) {
    range.$lte = Number(maxVal);
  }
  if (Object.keys(range).length > 0) {
    filter[field] = range;
  }
};

/**
 * Kiểm tra sự tồn tại của các ID liên kết trước khi thêm/cập nhật sản phẩm.
 */
const validateReferences = async ({
  id_danh_muc,
  id_thuong_hieu,
  id_chat_lieu,
  ds_id_mau_sac,
}) => {
  if (id_danh_muc !== undefined) {
    const exists = await DanhMucSanPham.exists({ _id: Number(id_danh_muc) });
    if (!exists) throw new BadRequestError(`Danh mục ID ${id_danh_muc} không tồn tại`);
  }
  if (id_thuong_hieu !== undefined) {
    const exists = await ThuongHieu.exists({ _id: Number(id_thuong_hieu) });
    if (!exists) throw new BadRequestError(`Thương hiệu ID ${id_thuong_hieu} không tồn tại`);
  }
  if (id_chat_lieu !== undefined) {
    const exists = await ChatLieu.exists({ _id: Number(id_chat_lieu) });
    if (!exists) throw new BadRequestError(`Chất liệu ID ${id_chat_lieu} không tồn tại`);
  }
  if (Array.isArray(ds_id_mau_sac) && ds_id_mau_sac.length > 0) {
    const uniqueIds = [...new Set(ds_id_mau_sac.map(Number))];
    const count = await MauSac.countDocuments({ _id: { $in: uniqueIds } });
    if (count !== uniqueIds.length) {
      throw new BadRequestError('Một hoặc nhiều ID màu sắc không tồn tại');
    }
  }
};

exports.getProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    id_danh_muc,
    id_thuong_hieu,
    id_chat_lieu,
    id_mau_sac,
    gia_min,
    gia_max,
    chieu_dai_min,
    chieu_dai_max,
    chieu_rong_min,
    chieu_rong_max,
    chieu_cao_min,
    chieu_cao_max,
    tai_trong_min,
    tai_trong_max,
    co_dieu_chinh_do_cao,
    noi_bat,
    trang_thai,
    sort = '-createdAt',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ ten: regex }, { mo_ta: regex }];
  }
  if (id_danh_muc) filter.id_danh_muc = Number(id_danh_muc);
  if (id_thuong_hieu) filter.id_thuong_hieu = Number(id_thuong_hieu);
  if (id_chat_lieu) filter.id_chat_lieu = Number(id_chat_lieu);
  if (id_mau_sac) filter.ds_id_mau_sac = Number(id_mau_sac);

  applyNumberRange(filter, 'gia', gia_min, gia_max);
  applyNumberRange(filter, 'chieu_dai_cm', chieu_dai_min, chieu_dai_max);
  applyNumberRange(filter, 'chieu_rong_cm', chieu_rong_min, chieu_rong_max);
  applyNumberRange(filter, 'chieu_cao_cm', chieu_cao_min, chieu_cao_max);
  applyNumberRange(filter, 'tai_trong_kg', tai_trong_min, tai_trong_max);

  if (co_dieu_chinh_do_cao !== undefined && co_dieu_chinh_do_cao !== '') {
    filter.co_dieu_chinh_do_cao = co_dieu_chinh_do_cao === 'true';
  }
  if (noi_bat !== undefined && noi_bat !== '') {
    filter.noi_bat = noi_bat === 'true';
  }
  if (trang_thai !== undefined && trang_thai !== '') {
    filter.trang_thai = trang_thai === 'true';
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    SanPham.find(filter)
      .populate(PRODUCT_POPULATE)
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    SanPham.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

/**
 * Chức năng mở rộng Đề tài 06:
 * Tìm bàn ghế phù hợp với kích thước không gian và ngân sách do khách hàng nhập.
 */
exports.suggestForSpace = asyncHandler(async (req, res) => {
  const {
    chieu_dai_toi_da_cm,
    chieu_rong_toi_da_cm,
    chieu_cao_toi_da_cm,
    ngan_sach_toi_da,
    id_danh_muc,
    id_chat_lieu,
    co_dieu_chinh_do_cao,
    limit = 10,
  } = req.query;

  if (!chieu_dai_toi_da_cm && !chieu_rong_toi_da_cm && !ngan_sach_toi_da) {
    throw new BadRequestError(
      'Vui lòng cung cấp ít nhất một tiêu chí không gian (chieu_dai_toi_da_cm, chieu_rong_toi_da_cm) hoặc ngân sách (ngan_sach_toi_da)'
    );
  }

  const filter = {
    trang_thai: true,
    so_luong_ton: { $gt: 0 },
  };

  if (chieu_dai_toi_da_cm) filter.chieu_dai_cm = { $lte: Number(chieu_dai_toi_da_cm) };
  if (chieu_rong_toi_da_cm) filter.chieu_rong_cm = { $lte: Number(chieu_rong_toi_da_cm) };
  if (chieu_cao_toi_da_cm) filter.chieu_cao_cm = { $lte: Number(chieu_cao_toi_da_cm) };
  if (ngan_sach_toi_da) filter.gia = { $lte: Number(ngan_sach_toi_da) };
  if (id_danh_muc) filter.id_danh_muc = Number(id_danh_muc);
  if (id_chat_lieu) filter.id_chat_lieu = Number(id_chat_lieu);
  if (co_dieu_chinh_do_cao !== undefined && co_dieu_chinh_do_cao !== '') {
    filter.co_dieu_chinh_do_cao = co_dieu_chinh_do_cao === 'true';
  }

  const maxResults = Math.min(50, Math.max(1, Number(limit) || 10));
  const products = await SanPham.find(filter)
    .populate(PRODUCT_POPULATE)
    .sort('-diem_danh_gia_tb gia')
    .limit(maxResults)
    .lean();

  const budget = Number(ngan_sach_toi_da) || null;
  const maxArea =
    chieu_dai_toi_da_cm && chieu_rong_toi_da_cm
      ? Number(chieu_dai_toi_da_cm) * Number(chieu_rong_toi_da_cm)
      : null;

  const enriched = products.map((p) => {
    const effectivePrice = p.gia_khuyen_mai && p.gia_khuyen_mai < p.gia ? p.gia_khuyen_mai : p.gia;
    const productArea = p.chieu_dai_cm * p.chieu_rong_cm;
    return {
      ...p,
      gia_thuc_te: effectivePrice,
      dien_tich_cm2: productArea,
      ty_le_ngan_sach_phan_tram: budget ? Number(((effectivePrice / budget) * 100).toFixed(1)) : null,
      ty_le_dien_tich_phan_tram: maxArea ? Number(((productArea / maxArea) * 100).toFixed(1)) : null,
    };
  });

  res.json({
    success: true,
    tieu_chi_tim_kiem: {
      chieu_dai_toi_da_cm: chieu_dai_toi_da_cm ? Number(chieu_dai_toi_da_cm) : null,
      chieu_rong_toi_da_cm: chieu_rong_toi_da_cm ? Number(chieu_rong_toi_da_cm) : null,
      chieu_cao_toi_da_cm: chieu_cao_toi_da_cm ? Number(chieu_cao_toi_da_cm) : null,
      ngan_sach_toi_da: budget,
    },
    total: enriched.length,
    data: enriched,
  });
});

exports.getProductById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');

  const product = await SanPham.findById(id).populate(PRODUCT_POPULATE);
  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  res.json({ success: true, data: product });
});

exports.createProduct = asyncHandler(async (req, res) => {
  await validateReferences(req.body);

  const product = await SanPham.create({
    ten: req.body.ten,
    mo_ta: req.body.mo_ta,
    gia: req.body.gia,
    gia_khuyen_mai: req.body.gia_khuyen_mai,
    so_luong_ton: req.body.so_luong_ton ?? 0,
    hinh_anh: Array.isArray(req.body.hinh_anh) ? req.body.hinh_anh : [],
    noi_bat: Boolean(req.body.noi_bat),
    trang_thai: req.body.trang_thai !== undefined ? Boolean(req.body.trang_thai) : true,
    id_danh_muc: req.body.id_danh_muc,
    id_thuong_hieu: req.body.id_thuong_hieu,
    id_chat_lieu: req.body.id_chat_lieu,
    ds_id_mau_sac: req.body.ds_id_mau_sac || [],
    chieu_dai_cm: req.body.chieu_dai_cm,
    chieu_rong_cm: req.body.chieu_rong_cm,
    chieu_cao_cm: req.body.chieu_cao_cm,
    tai_trong_kg: req.body.tai_trong_kg,
    co_dieu_chinh_do_cao: Boolean(req.body.co_dieu_chinh_do_cao),
    thoi_gian_bao_hanh_thang: req.body.thoi_gian_bao_hanh_thang ?? 12,
  });

  const populated = await SanPham.findById(product._id).populate(PRODUCT_POPULATE);
  res.status(201).json({
    success: true,
    message: 'Thêm sản phẩm thành công',
    data: populated,
  });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');

  await validateReferences(req.body);

  const allowedUpdates = [
    'ten',
    'mo_ta',
    'gia',
    'gia_khuyen_mai',
    'so_luong_ton',
    'hinh_anh',
    'noi_bat',
    'trang_thai',
    'id_danh_muc',
    'id_thuong_hieu',
    'id_chat_lieu',
    'ds_id_mau_sac',
    'chieu_dai_cm',
    'chieu_rong_cm',
    'chieu_cao_cm',
    'tai_trong_kg',
    'co_dieu_chinh_do_cao',
    'thoi_gian_bao_hanh_thang',
  ];

  const updates = {};
  for (const field of allowedUpdates) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const product = await SanPham.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).populate(PRODUCT_POPULATE);

  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  res.json({
    success: true,
    message: 'Cập nhật sản phẩm thành công',
    data: product,
  });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');

  const product = await SanPham.findByIdAndDelete(id);
  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  res.json({
    success: true,
    message: 'Xóa sản phẩm thành công',
  });
});

exports.uploadProductImages = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');

  const product = await SanPham.findById(id);
  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  const files = req.files || (req.file ? [req.file] : []);
  if (files.length === 0) {
    throw new BadRequestError('Vui lòng chọn ít nhất một tệp hình ảnh để upload');
  }

  const uploadedPaths = files.map((file) => `/uploads/${file.filename}`);
  product.hinh_anh.push(...uploadedPaths);
  await product.save();

  res.json({
    success: true,
    message: `Upload ${uploadedPaths.length} hình ảnh thành công`,
    data: {
      _id: product._id,
      hinh_anh_moi: uploadedPaths,
      tat_ca_hinh_anh: product.hinh_anh,
    },
  });
});

exports.deleteProductImage = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const imagePath = String(req.body?.imagePath || req.query?.imagePath || '').trim();
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');
  if (!imagePath) throw new BadRequestError('Vui lòng cung cấp đường dẫn hình ảnh cần xóa');

  const product = await SanPham.findById(id);
  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  if (!product.hinh_anh.includes(imagePath)) {
    throw new NotFoundError('Không tìm thấy hình ảnh này trong sản phẩm');
  }

  product.hinh_anh = product.hinh_anh.filter((img) => img !== imagePath);
  await product.save();

  // Xóa file vật lý an toàn nếu nằm trong thư mục uploads/
  if (imagePath.startsWith('/uploads/')) {
    const uploadsDir = path.resolve(process.cwd(), 'uploads');
    const targetPath = path.resolve(process.cwd(), imagePath.replace(/^\/+/, ''));
    if (targetPath.startsWith(`${uploadsDir}${path.sep}`) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  }

  res.json({
    success: true,
    message: 'Xóa hình ảnh sản phẩm thành công',
    data: {
      _id: product._id,
      hinh_anh_da_xoa: imagePath,
      tat_ca_hinh_anh: product.hinh_anh,
    },
  });
});

exports.updateStock = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { so_luong_ton } = req.body;
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');
  if (so_luong_ton === undefined || Number(so_luong_ton) < 0 || Number.isNaN(Number(so_luong_ton))) {
    throw new BadRequestError('Số lượng tồn kho phải là số không âm');
  }

  const product = await SanPham.findByIdAndUpdate(
    id,
    { so_luong_ton: Number(so_luong_ton) },
    { new: true }
  );
  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  res.json({
    success: true,
    message: 'Cập nhật số lượng tồn kho thành công',
    data: product,
  });
});

exports.toggleFeatured = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID sản phẩm không hợp lệ');

  const product = await SanPham.findById(id);
  if (!product) throw new NotFoundError(`Không tìm thấy sản phẩm với ID ${id}`);

  product.noi_bat =
    req.body.noi_bat !== undefined ? Boolean(req.body.noi_bat) : !product.noi_bat;
  await product.save();

  res.json({
    success: true,
    message: 'Cập nhật trạng thái sản phẩm nổi bật thành công',
    data: product,
  });
});
