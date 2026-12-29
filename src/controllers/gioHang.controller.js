const User = require('../models/User');
const SanPham = require('../models/SanPham');
const MauSac = require('../models/MauSac');
const asyncHandler = require('../utils/asyncHandler');
const { BadRequestError, NotFoundError } = require('../errors/AppError');

/**
 * Định dạng và tính tổng tiền giỏ hàng từ document User.
 */
const buildCartResponse = async (userId) => {
  const user = await User.findById(userId)
    .populate({
      path: 'gio_hang.id_san_pham',
      select: '_id ten gia gia_khuyen_mai so_luong_ton hinh_anh trang_thai',
    })
    .populate({
      path: 'gio_hang.id_mau_sac',
      select: '_id ten ma_mau',
    });

  let tong_tien = 0;
  let tong_so_luong = 0;

  const items = user.gio_hang
    .filter((item) => item.id_san_pham)
    .map((item) => {
      const sp = item.id_san_pham;
      const don_gia =
        sp.gia_khuyen_mai && sp.gia_khuyen_mai < sp.gia ? sp.gia_khuyen_mai : sp.gia;
      const thanh_tien = don_gia * item.so_luong;
      tong_tien += thanh_tien;
      tong_so_luong += item.so_luong;

      return {
        san_pham: sp,
        mau_sac: item.id_mau_sac || null,
        so_luong: item.so_luong,
        don_gia,
        thanh_tien,
      };
    });

  return {
    items,
    tong_so_luong,
    tong_tien,
  };
};

exports.getCart = asyncHandler(async (req, res) => {
  const cart = await buildCartResponse(req.user._id);
  res.json({
    success: true,
    data: cart,
  });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const id_san_pham = Number(req.body.id_san_pham);
  const so_luong = Number(req.body.so_luong || 1);
  const id_mau_sac = req.body.id_mau_sac ? Number(req.body.id_mau_sac) : null;

  if (Number.isNaN(id_san_pham) || Number.isNaN(so_luong) || so_luong < 1) {
    throw new BadRequestError('ID sản phẩm và số lượng (>= 1) không hợp lệ');
  }

  const product = await SanPham.findById(id_san_pham);
  if (!product || !product.trang_thai) {
    throw new NotFoundError('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh');
  }

  if (id_mau_sac) {
    const colorExists = await MauSac.exists({ _id: id_mau_sac });
    if (!colorExists) throw new BadRequestError(`Màu sắc ID ${id_mau_sac} không tồn tại`);
    if (product.ds_id_mau_sac.length > 0 && !product.ds_id_mau_sac.includes(id_mau_sac)) {
      throw new BadRequestError('Sản phẩm này không có màu sắc đã chọn');
    }
  }

  const user = await User.findById(req.user._id);
  const existingIndex = user.gio_hang.findIndex(
    (item) =>
      item.id_san_pham === id_san_pham &&
      (item.id_mau_sac || null) === (id_mau_sac || null)
  );

  const newQuantity =
    existingIndex > -1 ? user.gio_hang[existingIndex].so_luong + so_luong : so_luong;

  if (newQuantity > product.so_luong_ton) {
    throw new BadRequestError(
      `Số lượng tồn kho không đủ. Hiện chỉ còn ${product.so_luong_ton} sản phẩm`
    );
  }

  if (existingIndex > -1) {
    user.gio_hang[existingIndex].so_luong = newQuantity;
  } else {
    user.gio_hang.push({ id_san_pham, id_mau_sac, so_luong });
  }

  await user.save();
  const cart = await buildCartResponse(req.user._id);

  res.status(201).json({
    success: true,
    message: 'Đã thêm sản phẩm vào giỏ hàng',
    data: cart,
  });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const id_san_pham = Number(req.params.id_san_pham);
  const so_luong = Number(req.body.so_luong);
  const id_mau_sac = req.body.id_mau_sac ? Number(req.body.id_mau_sac) : null;

  if (Number.isNaN(id_san_pham) || Number.isNaN(so_luong) || so_luong < 1) {
    throw new BadRequestError('Số lượng cập nhật phải lớn hơn hoặc bằng 1');
  }

  const product = await SanPham.findById(id_san_pham);
  if (!product) throw new NotFoundError('Sản phẩm không tồn tại');

  if (so_luong > product.so_luong_ton) {
    throw new BadRequestError(
      `Số lượng tồn kho không đủ. Hiện chỉ còn ${product.so_luong_ton} sản phẩm`
    );
  }

  const user = await User.findById(req.user._id);
  const item = user.gio_hang.find(
    (entry) =>
      entry.id_san_pham === id_san_pham &&
      (id_mau_sac === null || (entry.id_mau_sac || null) === id_mau_sac)
  );

  if (!item) {
    throw new NotFoundError('Sản phẩm không có trong giỏ hàng');
  }

  item.so_luong = so_luong;
  await user.save();

  const cart = await buildCartResponse(req.user._id);
  res.json({
    success: true,
    message: 'Cập nhật số lượng trong giỏ hàng thành công',
    data: cart,
  });
});

exports.removeCartItem = asyncHandler(async (req, res) => {
  const id_san_pham = Number(req.params.id_san_pham);
  const id_mau_sac = req.query.id_mau_sac ? Number(req.query.id_mau_sac) : null;

  if (Number.isNaN(id_san_pham)) {
    throw new BadRequestError('ID sản phẩm không hợp lệ');
  }

  const user = await User.findById(req.user._id);
  const originalLen = user.gio_hang.length;

  user.gio_hang = user.gio_hang.filter((entry) => {
    if (entry.id_san_pham !== id_san_pham) return true;
    if (id_mau_sac !== null) return (entry.id_mau_sac || null) !== id_mau_sac;
    return false;
  });

  if (user.gio_hang.length === originalLen) {
    throw new NotFoundError('Sản phẩm không có trong giỏ hàng');
  }

  await user.save();
  const cart = await buildCartResponse(req.user._id);

  res.json({
    success: true,
    message: 'Đã xóa sản phẩm khỏi giỏ hàng',
    data: cart,
  });
});

exports.clearCart = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { gio_hang: [] });
  res.json({
    success: true,
    message: 'Đã làm rỗng giỏ hàng',
    data: { items: [], tong_so_luong: 0, tong_tien: 0 },
  });
});
