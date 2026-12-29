const DonHang = require('../models/DonHang');
const SanPham = require('../models/SanPham');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { sendOrderEmail } = require('../config/mailer');
const {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} = require('../errors/AppError');

const VALID_STATUSES = ['cho_xac_nhan', 'da_xac_nhan', 'dang_giao', 'hoan_thanh', 'da_huy'];
const ALLOWED_TRANSITIONS = {
  cho_xac_nhan: ['da_xac_nhan', 'dang_giao', 'hoan_thanh', 'da_huy'],
  da_xac_nhan: ['dang_giao', 'hoan_thanh', 'da_huy'],
  dang_giao: ['hoan_thanh', 'da_huy'],
  hoan_thanh: [],
  da_huy: [],
};

/**
 * Hoàn trả tồn kho cho các sản phẩm trong đơn hàng bị hủy.
 */
const restoreStockForOrder = async (order) => {
  for (const item of order.chi_tiet_don_hang) {
    await SanPham.findByIdAndUpdate(item.id_san_pham, {
      $inc: { so_luong_ton: item.so_luong },
    });
  }
};

exports.createOrder = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user.gio_hang || user.gio_hang.length === 0) {
    throw new BadRequestError('Giỏ hàng đang trống, không thể tạo đơn hàng');
  }

  const ho_ten = req.body.ho_ten || user.ho_ten;
  const so_dien_thoai = req.body.so_dien_thoai || user.so_dien_thoai;
  const dia_chi = req.body.dia_chi || user.dia_chi;
  const email = req.body.email || user.email;

  if (!ho_ten || !so_dien_thoai || !dia_chi || !email) {
    throw new BadRequestError(
      'Vui lòng cung cấp đầy đủ thông tin người nhận (ho_ten, so_dien_thoai, dia_chi, email)'
    );
  }

  const productIds = user.gio_hang.map((item) => item.id_san_pham);
  const products = await SanPham.find({ _id: { $in: productIds } });
  const productMap = new Map(products.map((p) => [p._id, p]));

  const chi_tiet_don_hang = [];
  let tong_tien = 0;

  for (const cartItem of user.gio_hang) {
    const sp = productMap.get(cartItem.id_san_pham);
    if (!sp || !sp.trang_thai) {
      throw new BadRequestError(`Sản phẩm ID ${cartItem.id_san_pham} không còn khả dụng`);
    }
    if (cartItem.so_luong > sp.so_luong_ton) {
      throw new BadRequestError(
        `Sản phẩm "${sp.ten}" chỉ còn ${sp.so_luong_ton} trong kho`
      );
    }

    const don_gia =
      sp.gia_khuyen_mai && sp.gia_khuyen_mai < sp.gia ? sp.gia_khuyen_mai : sp.gia;
    const thanh_tien = don_gia * cartItem.so_luong;
    tong_tien += thanh_tien;

    chi_tiet_don_hang.push({
      id_san_pham: sp._id,
      ten_san_pham: sp.ten,
      id_mau_sac: cartItem.id_mau_sac || null,
      so_luong: cartItem.so_luong,
      don_gia,
      thanh_tien,
    });
  }

  // Trừ tồn kho
  for (const item of chi_tiet_don_hang) {
    await SanPham.findByIdAndUpdate(item.id_san_pham, {
      $inc: { so_luong_ton: -item.so_luong },
    });
  }

  const ma_don_hang = `DH${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`;

  const order = await DonHang.create({
    ma_don_hang,
    id_user: user._id,
    chi_tiet_don_hang,
    tong_tien,
    nguoi_nhan: { ho_ten, so_dien_thoai, dia_chi, email },
    ghi_chu: req.body.ghi_chu || '',
    phuong_thuc_thanh_toan: req.body.phuong_thuc_thanh_toan || 'COD',
    trang_thai: 'cho_xac_nhan',
  });

  // Làm rỗng giỏ hàng sau khi tạo đơn
  user.gio_hang = [];
  await user.save();

  // Gửi Email thông tin đơn hàng
  let email_sent = false;
  try {
    const itemsHtml = chi_tiet_don_hang
      .map(
        (i) =>
          `<li>${i.ten_san_pham} x ${i.so_luong} - ${i.thanh_tien.toLocaleString('vi-VN')} VNĐ</li>`
      )
      .join('');

    await sendOrderEmail({
      to: email,
      subject: `Xác nhận đơn hàng ${ma_don_hang} - Nội thất văn phòng`,
      text: `Cảm ơn ${ho_ten} đã đặt đơn hàng ${ma_don_hang}. Tổng tiền: ${tong_tien.toLocaleString('vi-VN')} VNĐ.`,
      html: `
        <h2>Xác nhận đặt hàng thành công</h2>
        <p>Xin chào <strong>${ho_ten}</strong>,</p>
        <p>Mã đơn hàng của bạn là: <strong>${ma_don_hang}</strong></p>
        <ul>${itemsHtml}</ul>
        <p><strong>Tổng thanh toán: ${tong_tien.toLocaleString('vi-VN')} VNĐ</strong></p>
        <p>Địa chỉ giao hàng: ${dia_chi}</p>
      `,
    });
    email_sent = true;
  } catch (err) {
    console.error('Lỗi gửi email đơn hàng:', err.message);
  }

  res.status(201).json({
    success: true,
    message: 'Đặt hàng thành công',
    email_sent,
    data: order,
  });
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const { trang_thai, page = 1, limit = 10 } = req.query;
  const filter = { id_user: req.user._id };
  if (trang_thai) filter.trang_thai = trang_thai;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    DonHang.find(filter).sort('-ngay_dat').skip(skip).limit(limitNum),
    DonHang.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.getAllOrders = asyncHandler(async (req, res) => {
  const { trang_thai, search = '', sort = '-ngay_dat', page = 1, limit = 20 } = req.query;
  const filter = {};
  if (trang_thai) filter.trang_thai = trang_thai;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { ma_don_hang: regex },
      { 'nguoi_nhan.ho_ten': regex },
      { 'nguoi_nhan.so_dien_thoai': regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    DonHang.find(filter)
      .populate('id_user', '_id ho_ten email')
      .sort(sort)
      .skip(skip)
      .limit(limitNum),
    DonHang.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID đơn hàng không hợp lệ');

  const order = await DonHang.findById(id)
    .populate('id_user', '_id ho_ten email')
    .populate('chi_tiet_don_hang.id_san_pham', '_id ten hinh_anh')
    .populate('chi_tiet_don_hang.id_mau_sac', '_id ten ma_mau');

  if (!order) throw new NotFoundError(`Không tìm thấy đơn hàng với ID ${id}`);

  const ownerId = order.id_user?._id ?? order.id_user;
  if (req.user.vai_tro !== 'admin' && ownerId !== req.user._id) {
    throw new ForbiddenError('Bạn không có quyền xem đơn hàng này');
  }

  res.json({ success: true, data: order });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { trang_thai } = req.body;

  if (Number.isNaN(id)) throw new BadRequestError('ID đơn hàng không hợp lệ');
  if (!VALID_STATUSES.includes(trang_thai)) {
    throw new BadRequestError(`Trạng thái phải thuộc: ${VALID_STATUSES.join(', ')}`);
  }

  const order = await DonHang.findById(id);
  if (!order) throw new NotFoundError(`Không tìm thấy đơn hàng với ID ${id}`);

  if (order.trang_thai === trang_thai) {
    return res.json({
      success: true,
      message: 'Trạng thái đơn hàng không thay đổi',
      email_sent: false,
      data: order,
    });
  }

  if (order.trang_thai === 'da_huy') {
    throw new BadRequestError('Đơn hàng đã hủy không thể khôi phục trạng thái');
  }

  if (order.trang_thai === 'hoan_thanh') {
    throw new BadRequestError('Đơn hàng đã hoàn thành không thể đổi trạng thái');
  }

  const allowedNext = ALLOWED_TRANSITIONS[order.trang_thai] || [];
  if (!allowedNext.includes(trang_thai)) {
    throw new BadRequestError(
      `Không thể chuyển trạng thái từ "${order.trang_thai}" sang "${trang_thai}"`
    );
  }

  if (trang_thai === 'da_huy') {
    await restoreStockForOrder(order);
  }

  order.trang_thai = trang_thai;
  await order.save();

  // Gửi email thông báo cập nhật trạng thái
  let email_sent = false;
  try {
    await sendOrderEmail({
      to: order.nguoi_nhan.email,
      subject: `Cập nhật trạng thái đơn hàng ${order.ma_don_hang}`,
      text: `Đơn hàng ${order.ma_don_hang} hiện có trạng thái: ${trang_thai}.`,
      html: `<p>Xin chào <strong>${order.nguoi_nhan.ho_ten}</strong>,</p><p>Đơn hàng <strong>${order.ma_don_hang}</strong> đã được cập nhật trạng thái thành: <strong>${trang_thai}</strong>.</p>`,
    });
    email_sent = true;
  } catch (err) {
    console.error('Lỗi gửi email cập nhật đơn hàng:', err.message);
  }

  res.json({
    success: true,
    message: 'Cập nhật trạng thái đơn hàng thành công',
    email_sent,
    data: order,
  });
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (Number.isNaN(id)) throw new BadRequestError('ID đơn hàng không hợp lệ');

  const order = await DonHang.findById(id);
  if (!order) throw new NotFoundError(`Không tìm thấy đơn hàng với ID ${id}`);

  if (req.user.vai_tro !== 'admin' && order.id_user !== req.user._id) {
    throw new ForbiddenError('Bạn không có quyền hủy đơn hàng này');
  }

  if (order.trang_thai !== 'cho_xac_nhan') {
    throw new BadRequestError('Chỉ được phép hủy đơn hàng khi đang ở trạng thái chờ xác nhận');
  }

  await restoreStockForOrder(order);
  order.trang_thai = 'da_huy';
  await order.save();

  res.json({
    success: true,
    message: 'Hủy đơn hàng thành công và đã hoàn lại tồn kho',
    data: order,
  });
});
